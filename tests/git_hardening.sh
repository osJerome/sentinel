#!/usr/bin/env bash
# A repo can carry config that runs commands on read-only git calls: core.fsmonitor, diff.external and a
# textconv driver. Scanning such a repo (a downloaded archive, a PR checkout with planted .git/config) must not
# run them. Each would create a canary file; none may appear.
set -u
root="$(cd "$(dirname "$0")/.." && pwd)"; k="$root/plugins/sentinel/skills/security-assurance"
t=$(mktemp -d); c=$t/canary; fail=0
cd "$t" && git init -q -b main r && cd r
g() { git -c user.email=t@t -c user.name=t "$@"; }
printf 'a = 1\n' > a.py; g add a.py; g commit -qm base; git update-ref refs/remotes/origin/main HEAD
printf 'a.py diff=evil\n' > .gitattributes
printf 'a = 2\nel.innerHTML = req.query.x\n' > a.py; g add a.py .gitattributes; g commit -qm change -n
printf 'a = 3\n' >> a.py; git add a.py
# plant the config last: the setup above must not trip it
git config core.fsmonitor "touch $c.fsmonitor; false"
git config diff.external "sh -c 'touch $c.external'"
git config diff.evil.textconv "sh -c 'touch $c.textconv; cat \"\$0\"'"
"$k/checks.sh" main >/dev/null 2>&1
"$k/history.sh" main >/dev/null 2>&1
python3 -I - "$k" <<'PY' >/dev/null 2>&1
import sys; sys.path.insert(0, sys.argv[1]); import jev_triage as j
j.hunks(["main"]); j.hunks(["--staged"])
PY
for x in fsmonitor external textconv; do [ -e "$c.$x" ] && { echo "FAIL: repo config ran ($x)"; fail=1; }; done
# the scripts must still see the change (hardening must not blind them)
out=$("$k/checks.sh" main 2>&1); grep -q 'innerHTML' <<<"$out" || { echo "FAIL: checks.sh no longer sees the diff"; fail=1; }
cd / && rm -rf "$t"; [ $fail = 0 ] && echo "git hardening: ok"; exit $fail
