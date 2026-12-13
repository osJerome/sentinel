#!/usr/bin/env bash
# Offline checks for the Jev triage and hook: masking, never-send files, routing and fallback. No network.
set -u
root="$(cd "$(dirname "$0")/.." && pwd)"; k="$root/plugins/sentinel/skills/security-assurance"; hook="$root/plugins/sentinel/hooks/jev-guard.sh"; fail=0
ck() { [ "$1" = ok ] || { echo "FAIL: $2"; fail=1; }; }
r=$(python3 -I - "$k" <<'PY'
import sys; sys.path.insert(0, sys.argv[1]); import jev_triage as j
cases = {'const k = "AKIAIOSFODNN7EXAMPLE"': "AKIA", 'password: "hunter2hunter2"': "hunter2", 'Authorization: Bearer eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.SflKxwRJSMeKKF2QT4f': "eyJhbGci", "-----BEGIN RSA PRIVATE KEY-----": "BEGIN RSA"}
bad = [c for c, s in cases.items() if s in j.mask(c)]
safe = 'const url = process.env.API_URL'; bad += [] if j.mask(safe) == safe else ["over-masked"]
never = [f for f in [".env", "config/.env.production", "certs/server.pem", "id_rsa", "aws/credentials.json"] if not j.NEVER_SEND.search(f)]
never += [f for f in ["src/app.ts", "env.ts"] if j.NEVER_SEND.search(f)]
print("ok" if not bad and not never else f"bad={bad} never={never}")
PY
); ck "$r" "masking or never-send: $r"
t=$(mktemp -d); cd "$t" && git init -q && git -c user.email=t@t -c user.name=t commit -q --allow-empty -m i
printf 'el.innerHTML = req.query.msg\n' > a.js; printf 'SECRET=x\n' > .env; git add a.js .env
out=$(printf '{"tool_input":{"command":"ls -la"},"cwd":"%s"}' "$t" | env -u TYPESAFE_API_KEY "$hook"); [ -z "$out" ] && ck ok || ck no "hook spoke on an unrelated command"
out=$(printf '{"tool_input":{"command":"git commit -m x"},"cwd":"%s"}' "$t" | env -u TYPESAFE_API_KEY "$hook")
grep -q '"additionalContext"' <<<"$out" && grep -q 'innerHTML' <<<"$out" && grep -q 'not set' <<<"$out" && ck ok || ck no "no-key fallback did not warn with the line rules: $out"
out=$(printf '{"tool_input":{"command":"git commit -m x"},"cwd":"%s"}' "$t" | env -u TYPESAFE_API_KEY SENTINEL_JEV_BLOCK=1 "$hook")
grep -q '"deny"' <<<"$out" && ck no "fallback must warn, not block" || ck ok
cd / && rm -rf "$t"; [ $fail = 0 ] && echo "jev offline: ok"; exit $fail
