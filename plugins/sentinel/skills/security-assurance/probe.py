#!/usr/bin/env python3
"""Run a JSON plan of HTTP checks against a LOCAL app, or a STAGING host you listed, and print evidence for each.

Usage: probe.py <base_url> <plan.json> [--writes] [--allow-delete] [--staging]
Plan: [{"name": "...", "method": "GET", "path": "/x", "headers": {"authorization": "Bearer ${STAGING_TOKEN}"},
        "body": {} or "text", "status": [200], "contains": ["..."], "absent": ["..."],
        "undo": {"method": "POST", "path": "/x/1/restore"}}]

Local (default): loopback hosts only (localhost, 127.0.0.1, ::1).
Staging (--staging): https only, and the host must be listed exactly on a `Staging hosts:` line in
  .claude/security-assurance/project.md; names containing prod, production or live are refused even if listed;
  IP addresses and user@host urls are refused; at most 60 requests, paced; DELETE is never sent;
  every step that changes data needs an "undo" step (it inherits the step's headers), which runs right after it,
  also when the check failed. No undo, no run.
Everywhere: redirects are never followed, no proxy is used, only GET, HEAD and OPTIONS run unless --writes,
and local DELETE also needs --allow-delete. Header values may use ${NAME} from the environment so tokens never
sit in the plan; request headers are never printed.
Exit 0: all passed; 1: something failed; 2: not run (bad target, bad plan, app unreachable).
"""
import json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

import jev_triage  # same secret masking as everywhere else

LOCAL = {"localhost", "127.0.0.1", "::1"}
SAFE = {"GET", "HEAD", "OPTIONS"}
PRODISH = re.compile(r"(^|[.-])(prod|production|live)([.-]|$)", re.I)
IPISH = re.compile(r"^[\d.]+$|^[0-9a-f:]+$", re.I)
MAX_STAGING_REQUESTS = 60


def staging_hosts():
    root = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip() or "."
    try:
        lines = open(os.path.join(root, ".claude/security-assurance/project.md"), errors="replace").read().splitlines()
    except OSError:
        return set()
    out = set()
    for l in lines:
        if l.lower().startswith("staging hosts:"):
            out |= {h.strip().lower() for h in re.split(r"[,\s]+", l.split(":", 1)[1]) if h.strip()}
    return out


def host_ok(url, hosts=frozenset()):
    """Loopback over http(s), or a listed staging host over https. Nothing else."""
    try:
        u = urllib.parse.urlsplit(url)
        host = (u.hostname or "").lower()
    except ValueError:
        return False
    if u.username or u.password or u.scheme not in ("http", "https"):
        return False
    if host in LOCAL:
        return True
    return u.scheme == "https" and host in hosts and not PRODISH.search(host) and not IPISH.match(host)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


# ProxyHandler({}) so a system proxy can never carry a "local" request off the machine
OPENER = urllib.request.build_opener(NoRedirect, urllib.request.ProxyHandler({}))


def expand(headers):
    try:
        return {k: re.sub(r"\$\{([A-Z][A-Z0-9_]*)\}", lambda m: os.environ[m[1]], v) for k, v in headers.items()}, None
    except KeyError as e:
        return None, f"environment variable {e.args[0]} is not set"


def send(base, step, hosts):
    """((status, body), None) or (None, why not)."""
    path = step.get("path", "/")
    url = base.rstrip("/") + path
    if not path.startswith("/") or not host_ok(url, hosts):
        return None, "path must start with / and stay on the allowed host"
    headers, err = expand(step.get("headers", {}))
    if err:
        return None, err
    body = step.get("body")
    if body is not None and not isinstance(body, str):
        body = json.dumps(body); headers.setdefault("content-type", "application/json")
    req = urllib.request.Request(url, method=step.get("method", "GET").upper(), headers=headers,
                                 data=body.encode() if body is not None else None)
    try:
        with OPENER.open(req, timeout=15) as r:
            return (r.status, r.read(200_000).decode(errors="replace")), None
    except urllib.error.HTTPError as e:
        return (e.code, e.read(200_000).decode(errors="replace")), None


def run(base, step, o):
    method = step.get("method", "GET").upper()
    remote = not host_ok(base)  # a listed staging host; main() already refused everything else
    if method == "DELETE" and (remote or not (o["writes"] and o["delete"])):
        return "NOT RUN", "DELETE is never sent to staging" if remote else "DELETE needs --writes and --allow-delete"
    if method not in SAFE and not o["writes"]:
        return "NOT RUN", f"{method} changes data: needs --writes"
    undo = None
    if remote and method not in SAFE:
        undo = dict(step.get("undo") or {})
        if not undo.get("path"):
            return "NOT RUN", f"{method} on staging needs an undo step so it can be reversed"
        if undo.get("method", "GET").upper() == "DELETE":
            return "NOT RUN", "an undo step may not be DELETE on staging"
        undo.setdefault("headers", step.get("headers", {}))
    if remote:
        if o["count"] + (2 if undo else 1) > MAX_STAGING_REQUESTS:
            return "NOT RUN", f"more than {MAX_STAGING_REQUESTS} staging requests in one run"
        o["count"] += 2 if undo else 1
        time.sleep(0.25)
    res, err = send(base, step, o["hosts"])
    if err:
        return "NOT RUN", err
    status, text = res
    problems = []
    if step.get("status") and status not in step["status"]:
        problems.append(f"status {status}, expected {step['status']}")
    problems += [f"missing {s!r}" for s in step.get("contains", []) if s not in text]
    problems += [f"found {s!r}" for s in step.get("absent", []) if s in text]
    evidence = f"{method} {step.get('path', '/')} -> {status} {jev_triage.mask(text[:200])!r}"
    verdict, detail = ("FAIL", f"{'; '.join(problems)} | {evidence}") if problems else ("PASS", evidence)
    if undo:  # reverse it, always, even when the check failed
        time.sleep(0.25)
        ures, uerr = send(base, undo, o["hosts"])
        if uerr or not 200 <= ures[0] < 300:
            return "FAIL", f"{detail} | UNDO FAILED ({uerr or ures[0]}): reverse this change by hand on staging"
        detail += f" | undone ({undo.get('method', 'GET').upper()} {undo['path']} -> {ures[0]})"
    return verdict, detail


def main(argv):
    flags = {a for a in argv if a.startswith("--")}
    args = [a for a in argv if not a.startswith("--")]
    if len(args) != 2:
        print(__doc__); return 2
    base, plan = args
    hosts = staging_hosts() if "--staging" in flags else frozenset()
    if not host_ok(base, hosts):
        why = ("is not a listed staging host (list it exactly under `Staging hosts:` in .claude/security-assurance/project.md; "
               "names with prod, production or live are never allowed)") if "--staging" in flags else \
              "is not a loopback address (localhost, 127.0.0.1 or ::1); for staging pass --staging"
        print(f"refused: {base} {why}"); return 2
    o = {"writes": "--writes" in flags, "delete": "--allow-delete" in flags, "hosts": hosts, "count": 0}
    try:
        steps = json.load(open(plan))
        results = [(s.get("name", "?"), *run(base, s, o)) for s in steps]
    except (OSError, ValueError, urllib.error.URLError) as e:
        print(f"not run: {type(e).__name__}: {e}"); return 2
    for name, verdict, detail in results:
        print(f"{verdict:7} {name}: {detail}")
    count = {v: sum(r[1] == v for r in results) for v in ("PASS", "FAIL", "NOT RUN")}
    print(f"== {count['PASS']} passed, {count['FAIL']} failed, {count['NOT RUN']} not run")
    return 1 if count["FAIL"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
