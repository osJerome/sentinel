#!/usr/bin/env bash
# probe.py and local-only.mjs: loopback only, reads only by default, no redirect following, real pass/fail.
set -u
k="$(cd "$(dirname "$0")/.." && pwd)/plugins/sentinel/skills/security-assurance"; t=$(mktemp -d); fail=0
ck() { grep -qF -- "$2" <<<"$1" || { echo "FAIL $3: $1"; fail=1; }; }
cat > "$t/s.py" <<'PY'
import http.server, sys
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path == "/r": self.send_response(302); self.send_header("Location", "http://example.com/"); self.end_headers(); return
        self.send_response(200); self.end_headers(); self.wfile.write(b'hello token="abcdefghijkl"')
    do_POST = do_DELETE = do_GET
s = http.server.HTTPServer(("127.0.0.1", 0), H); open(sys.argv[1], "w").write(str(s.server_port)); s.serve_forever()
PY
python3 "$t/s.py" "$t/port" & srv=$!; for _ in $(seq 50); do [ -s "$t/port" ] && break; sleep 0.1; done
base="http://127.0.0.1:$(cat "$t/port")"
cat > "$t/p.json" <<'PY'
[{"name":"ok","path":"/a","status":[200],"contains":["hello"]},{"name":"bad","path":"/a","status":[401]},
 {"name":"redir","path":"/r","status":[302]},{"name":"write","method":"POST","path":"/a"},{"name":"del","method":"DELETE","path":"/a"},
 {"name":"escape","path":"@example.com/x"}]
PY
out=$(python3 "$k/probe.py" "$base" "$t/p.json"); rc=$?
[ $rc = 1 ] || { echo "FAIL exit $rc"; fail=1; }
ck "$out" "PASS    ok" pass; ck "$out" "FAIL    bad" fail; ck "$out" "PASS    redir" "redirect not followed"
ck "$out" "NOT RUN write" "writes off"; ck "$out" "NOT RUN del" "delete off"; ck "$out" "NOT RUN escape" "host escape"
grep -q abcdefghijkl <<<"$out" && { echo "FAIL secret printed"; fail=1; }
out=$(python3 "$k/probe.py" "$base" "$t/p.json" --writes); ck "$out" "PASS    write" "writes on"; ck "$out" "NOT RUN del" "delete still off"
for u in https://example.com http://127.0.0.1.nip.io http://localhost@example.com; do
  python3 "$k/probe.py" "$u" "$t/p.json" >/dev/null; [ $? = 2 ] || { echo "FAIL accepted $u"; fail=1; }
done
kill $srv 2>/dev/null
node --input-type=module -e "
import { allowed, isLocal } from '$k/local-only.mjs'
const bad = [!isLocal('http://localhost:3000/a'), isLocal('http://example.com/'), isLocal('http://localhost.example.com/'),
  isLocal('http://localhost@example.com/'), allowed('http://127.0.0.1/a', 'POST', false), !allowed('http://127.0.0.1/a', 'POST', true)]
process.exit(bad.some(Boolean) ? 1 : 0)" || { echo "FAIL local-only.mjs"; fail=1; }
rm -rf "$t"; [ $fail = 0 ] && echo "verify guard: ok"; exit $fail
