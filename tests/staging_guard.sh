#!/usr/bin/env bash
# probe.py --staging: only listed https hosts, never prod-looking names, no DELETE, every change undone, tokens never printed.
# A fake network records requests; nothing real is contacted.
set -u
root="$(cd "$(dirname "$0")/.." && pwd)"; k="$root/plugins/sentinel/skills/security-assurance"; t=$(mktemp -d)
cd "$t" && git init -q && mkdir -p .claude/security-assurance && printf 'Staging hosts: staging.example.com, prod.example.com, 10.0.0.5, api-live.example.com\n' > .claude/security-assurance/project.md
STAGING_TOKEN='tok-abcdefghijklmnop' python3 -I - "$k" <<'PY'
import sys, types; sys.path.insert(0, sys.argv[1]); import probe
fail = []
def ck(cond, msg):
    if not cond: fail.append(msg)
H = probe.staging_hosts()
ck(H == {"staging.example.com", "prod.example.com", "10.0.0.5", "api-live.example.com"}, f"host list parsed wrong: {H}")
ok = lambda u: probe.host_ok(u, H)
ck(ok("https://staging.example.com/x"), "listed host refused")
ck(not ok("http://staging.example.com/x"), "http staging accepted")
ck(not ok("https://staging.example.com.evil.com/x"), "suffix trick accepted")
ck(not ok("https://evil.com/x"), "unlisted host accepted")
ck(not ok("https://staging.example.com@evil.com/x"), "userinfo trick accepted")
ck(not ok("https://prod.example.com/x"), "prod host accepted though listed")
ck(not ok("https://api-live.example.com/x"), "live host accepted though listed")
ck(not ok("https://10.0.0.5/x"), "ip accepted though listed")
ck(ok("http://127.0.0.1:3000/x") and ok("http://localhost/x"), "loopback refused")
ck(not probe.host_ok("https://staging.example.com/x"), "staging accepted with no list")
# fake network
log = []
class R:
    def __init__(s, st, body): s.status, s.body = st, body
    def __enter__(s): return s
    def __exit__(s, *a): return False
    def read(s, n): return s.body
class Fake:
    undo_status = 200
    def open(self, req, timeout=0):
        log.append((req.get_method(), req.full_url, req.headers))
        if req.full_url.endswith("/restore"): return R(Fake.undo_status, b'ok')
        return R(200, b'{"id":1,"password":"supersecretvalue1"}')
probe.OPENER = Fake(); probe.time.sleep = lambda s: None
def go(step, writes=True, hosts=H):
    log.clear(); o = {"writes": writes, "delete": False, "hosts": hosts, "count": 0}
    return probe.run("https://staging.example.com", step, o)
v, d = go({"path": "/a", "status": [200], "headers": {"authorization": "Bearer ${STAGING_TOKEN}"}})
ck(v == "PASS" and len(log) == 1, f"read failed: {v} {d}")
ck("tok-abcdefghijklmnop" not in d and "supersecretvalue1" not in d, "secret printed")
ck(any("tok-abcdefghijklmnop" in str(h) for _, _, h in log), "token was not sent")
v, d = go({"method": "POST", "path": "/a"}); ck(v == "NOT RUN" and "undo" in d and not log, f"write without undo ran: {v} {d}")
v, d = go({"method": "POST", "path": "/a", "undo": {"method": "DELETE", "path": "/a/1"}}); ck(v == "NOT RUN" and not log, f"DELETE undo ran: {v}")
v, d = go({"method": "DELETE", "path": "/a"}); ck(v == "NOT RUN" and not log, f"DELETE ran: {v}")
log.clear(); o2 = {"writes": True, "delete": True, "hosts": H, "count": 0}
v, d = probe.run("https://staging.example.com", {"method": "DELETE", "path": "/a", "undo": {"method": "POST", "path": "/a/1/restore"}}, o2); ck(v == "NOT RUN" and not log, f"DELETE reached staging even with --allow-delete: {v}")
v, d = go({"method": "POST", "path": "/a"}, writes=False); ck(v == "NOT RUN" and not log, "write ran without --writes")
v, d = go({"method": "POST", "path": "/a", "status": [201], "undo": {"method": "POST", "path": "/a/1/restore"}})
ck(v == "FAIL" and [m for m, *_ in log] == ["POST", "POST"] and log[1][1].endswith("/restore") and "undone" in d, f"undo did not run after a failed check: {v} {d} {log}")
Fake.undo_status = 500
v, d = go({"method": "POST", "path": "/a", "undo": {"method": "POST", "path": "/a/1/restore"}}); ck(v == "FAIL" and "UNDO FAILED" in d, f"failed undo not reported: {v} {d}")
Fake.undo_status = 200
v, d = go({"path": "/a", "headers": {"authorization": "Bearer ${NOT_SET_ANYWHERE}"}}); ck(v == "NOT RUN" and "not set" in d and not log, f"missing env ran: {v}")
v, d = go({"path": "@evil.com/x"}); ck(v == "NOT RUN" and not log, "host escape ran")
o = {"writes": False, "delete": False, "hosts": H, "count": probe.MAX_STAGING_REQUESTS}
log.clear(); v, d = probe.run("https://staging.example.com", {"path": "/a"}, o); ck(v == "NOT RUN" and not log, "request cap not enforced")
print("\n".join("FAIL " + f for f in fail) if fail else "staging guard: ok"); sys.exit(1 if fail else 0)
PY
rc=$?; cd / && rm -rf "$t"; exit $rc
