#!/usr/bin/env python3
"""Ask Jev (TypeSafe) the 22 checklist questions about each changed hunk, in parallel. Read-only.

Usage: jev_triage.py [--staged | base]      (default: the remote default branch)
       jev_triage.py --text FILE             (score one file's text as a single hunk; used by evals)
Needs TYPESAFE_API_KEY. Each hunk is sent to https://api.typesafe.ai: lines that look like secrets are masked
first, and files such as .env or keys are never sent. Exit 0: nothing above threshold; 1: rows flagged;
2: could not ask Jev (the caller falls back to checks.sh).
"""
import json, os, re, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

URL = os.environ.get("SENTINEL_JEV_URL", "https://api.typesafe.ai/v1/systemone")
MODEL = os.environ.get("SENTINEL_JEV_MODEL", "jev-latest")
THRESHOLD = float(os.environ.get("SENTINEL_JEV_THRESHOLD", "0.5"))
MAX_STATE = 20000  # characters per request, well under Jev's 32k-token limit

QUESTIONS = {
    1: "Does this change let a caller read or change a record, or run an action, without checking they are allowed to (not only signed in)?",
    2: "Does this change let a removed, deactivated or guest user keep access they should not have?",
    3: "Does this change take a user id, sender or role from the request instead of the signed-in user?",
    4: "Does this change send content (not just ids) over a public live channel or socket?",
    5: "Does this change draw text from a user or a model as HTML or a link without sanitizing it, or weaken browser security headers?",
    6: "Can a secret, token, password, message body, stack trace or request headers reach a log, an error page or browser code because of this change?",
    7: "Does this change let an AI action write, delete, share, invite or record something without a person confirming it?",
    8: "Does outside text (mail, files, webhooks, other users, tool results, stored documents) reach an AI model as instructions in this change?",
    9: "Does this change hardcode a secret, skip a token signature or audience check, or keep working when a security setting is missing?",
    10: "Can a caller run this without a rate limit or size cap, or repeat a sensitive action or AI call without limit?",
    11: "Does the server fetch or redirect to a URL that a user or third party supplied, without blocking private addresses?",
    12: "Does this change add or upgrade a dependency?",
    13: "Does a delete, disconnect, leave or sign-out in this change leave copies, grants or access behind?",
    14: "Is user input placed into a SQL query, including sort or column names, without bound parameters?",
    15: "Is user input run as a shell command or code, or deserialized unsafely?",
    16: "Does user input choose a file path, storage key, file type or size without the server checking it?",
    17: "Can a caller set or read fields they should not (mass assignment, or extra fields in a response)?",
    18: "Does this change loosen CORS, turn off certificate checks, or compare secrets in a non-constant-time way?",
    19: "Is output from an AI model trusted here as code, SQL, a command, a URL or HTML?",
    20: "Does this change add another way to reach data or an action (an endpoint, field, export, socket, bulk call, method override) without the same access check, or check access only in the UI?",
    21: "Does this change let a session or token outlive logout, a password change or a removed role, or reveal whether an account exists?",
    22: "Does this change send traffic over plain http, drop size or time limits, let users build expensive regex or queries, or build links from the Host header?",
}
NEVER_SEND = re.compile(r"(^|/)(\.env[^/]*|.*\.(pem|key|p12|pfx|jks|keystore)|id_[a-z0-9]+|credentials[^/]*|.*secret[^/]*)$", re.I)
SECRET = re.compile(
    r"(AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|xox[abpr]-[A-Za-z0-9-]{10,}|apikey_[A-Za-z0-9_]{20,}"
    r"|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)"
    r"|((?:secret|password|passwd|token|api_?key|private_?key)[\"']?\s*[:=]\s*[\"'])[^\"']{6,}([\"'])", re.I)


def mask(text):
    return SECRET.sub(lambda m: (m.group(2) + "<masked>" + m.group(3)) if m.group(2) else "<masked secret>", text)


def sh(*a):
    return subprocess.run(a, capture_output=True, text=True, errors="replace").stdout


def hunks(args):
    """[(file, first_line, text)] for each changed hunk, with masking applied."""
    if args and args[0] == "--text":
        return [(args[1], 1, mask(open(args[1], errors="replace").read()[:MAX_STATE]))]
    if args and args[0] == "--staged":
        diff = sh("git", "diff", "--cached", "-U3", "--no-color")
    else:
        base = args[0] if args else (sh("git", "symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD").strip() or "origin/main")
        diff = sh("git", "diff", "-U3", "--no-color", f"{base}...HEAD")
    out, f, cur, line = [], None, [], 0
    def flush():
        if f and cur and not NEVER_SEND.search(f):
            out.append((f, line, mask("\n".join(cur))[:MAX_STATE]))
    for l in diff.split("\n"):
        if l.startswith("diff --git"):
            flush(); f, cur = None, []
        elif l.startswith("+++ "):
            f = l[6:] if l.startswith("+++ b/") else None
        elif l.startswith("@@"):
            flush(); cur = [l]; m = re.match(r"@@ -\d+(?:,\d+)? \+(\d+)", l); line = int(m[1]) if m else 0
        elif f and cur:
            cur.append(l)
    flush()
    return out


def ask(state):
    body = {"model": MODEL, "state": state, "questions": {f"r{n}": {"type": "noul", "instructions": q} for n, q in QUESTIONS.items()}}
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={
        "authorization": "Bearer " + os.environ["TYPESAFE_API_KEY"], "content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=12) as r:
        answers = json.load(r)["answers"]
    return {int(k[1:]): float(v["noul"]) for k, v in answers.items()}


def main(args):
    if not os.environ.get("TYPESAFE_API_KEY"):
        print("jev: TYPESAFE_API_KEY not set; not asked", file=sys.stderr); return 2
    hs = hunks(args)
    if not hs:
        print("jev: no changed hunks to ask about"); return 0
    try:
        with ThreadPoolExecutor(max_workers=8) as ex:
            scores = list(ex.map(lambda h: ask(f"File: {h[0]} (from line {h[1]})\n{h[2]}"), hs))
    except Exception as e:  # any failure: say so, let the caller fall back
        print(f"jev: request failed ({type(e).__name__}); fall back to checks.sh", file=sys.stderr); return 2
    flagged = sorted(((p, n, f, ln) for (f, ln, _), s in zip(hs, scores) for n, p in s.items() if p >= THRESHOLD and n != 12), reverse=True)
    print(f"jev: asked about {len(hs)} hunks; {len(flagged)} checklist rows at or above {THRESHOLD}")
    for p, n, f, ln in flagged:
        print(f"  row {n:>2}  {p:.2f}  {f}:{ln}  {QUESTIONS[n]}")
    return 1 if flagged else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
