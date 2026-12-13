#!/usr/bin/env python3
"""Run a JSON plan of HTTP checks against a LOCAL app and print evidence for each.

Usage: probe.py <base_url> <plan.json> [--writes] [--allow-delete]
Plan: [{"name": "...", "method": "GET", "path": "/x", "headers": {}, "body": {} or "text",
        "status": [200], "contains": ["..."], "absent": ["..."]}]
Guards: the base URL must be loopback; redirects are never followed; only GET, HEAD and OPTIONS run unless
--writes (the owner confirmed the local data is test data); DELETE also needs --allow-delete.
Exit 0: all passed; 1: something failed; 2: not run (bad target, bad plan, app unreachable).
"""
import json, sys, urllib.error, urllib.parse, urllib.request

import jev_triage  # same secret masking as everywhere else

LOCAL = {"localhost", "127.0.0.1", "::1"}
SAFE = {"GET", "HEAD", "OPTIONS"}


def is_local(url):
    u = urllib.parse.urlsplit(url)
    return u.scheme in ("http", "https") and u.hostname in LOCAL


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


# ProxyHandler({}) so a system proxy can never carry a "local" request off the machine
OPENER = urllib.request.build_opener(NoRedirect, urllib.request.ProxyHandler({}))


def run(base, step, writes, delete):
    method = step.get("method", "GET").upper()
    if method == "DELETE" and not (writes and delete):
        return "NOT RUN", "DELETE needs --writes and --allow-delete"
    if method not in SAFE and not writes:
        return "NOT RUN", f"{method} changes data: needs --writes"
    path = step.get("path", "/")
    url = base.rstrip("/") + path
    if not path.startswith("/") or not is_local(url):
        return "NOT RUN", "path must start with / and stay on the local host"
    body, headers = step.get("body"), dict(step.get("headers", {}))
    if body is not None and not isinstance(body, str):
        body = json.dumps(body); headers.setdefault("content-type", "application/json")
    req = urllib.request.Request(url, method=method, headers=headers, data=body.encode() if body is not None else None)
    try:
        with OPENER.open(req, timeout=15) as r:
            status, text = r.status, r.read(200_000).decode(errors="replace")
    except urllib.error.HTTPError as e:
        status, text = e.code, e.read(200_000).decode(errors="replace")
    problems = []
    if step.get("status") and status not in step["status"]:
        problems.append(f"status {status}, expected {step['status']}")
    problems += [f"missing {s!r}" for s in step.get("contains", []) if s not in text]
    problems += [f"found {s!r}" for s in step.get("absent", []) if s in text]
    evidence = f"{method} {path} -> {status} {jev_triage.mask(text[:200])!r}"
    return ("FAIL", f"{'; '.join(problems)} | {evidence}") if problems else ("PASS", evidence)


def main(argv):
    flags = {a for a in argv if a.startswith("--")}
    args = [a for a in argv if not a.startswith("--")]
    if len(args) != 2:
        print(__doc__); return 2
    base, plan = args
    if not is_local(base):
        print(f"refused: {base} is not a loopback address (localhost, 127.0.0.1 or ::1)"); return 2
    try:
        steps = json.load(open(plan))
        results = [(s.get("name", "?"), *run(base, s, "--writes" in flags, "--allow-delete" in flags)) for s in steps]
    except (OSError, ValueError, urllib.error.URLError) as e:
        print(f"not run: {type(e).__name__}: {e}"); return 2
    for name, verdict, detail in results:
        print(f"{verdict:7} {name}: {detail}")
    count = {v: sum(r[1] == v for r in results) for v in ("PASS", "FAIL", "NOT RUN")}
    print(f"== {count['PASS']} passed, {count['FAIL']} failed, {count['NOT RUN']} not run")
    return 1 if count["FAIL"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
