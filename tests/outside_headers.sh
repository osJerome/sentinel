#!/usr/bin/env bash
# outside.sh header check: safe headers give no findings; weak headers give the expected ones.
set -u
o="$(dirname "$0")/../plugins/sentinel/skills/security-assurance/outside.sh"; t=$(mktemp -d); fail=0
printf 'HTTP/2 200\r\nStrict-Transport-Security: max-age=63072000\r\nContent-Security-Policy: default-src self; frame-ancestors none\r\nX-Content-Type-Options: nosniff\r\nServer: nginx\r\n' > "$t/good"
printf 'HTTP/1.1 200 OK\r\nServer: Apache/2.4.41 (Ubuntu)\r\nX-Powered-By: PHP/7.4.3\r\n' > "$t/bad"
out=$("$o" --headers-from "$t/good"); grep -q 'Summary: 0 high, 0 medium, 0 low' <<<"$out" || { echo "FAIL good headers: $out"; fail=1; }
out=$("$o" --headers-from "$t/bad")
for want in 'Strict-Transport-Security' 'Content-Security-Policy header' 'X-Frame-Options' 'nosniff' 'Software version'; do
  grep -q "$want" <<<"$out" || { echo "FAIL bad headers missing: $want"; fail=1; }
done
grep -q 'Summary: 0 high, 3 medium, 2 low' <<<"$out" || { echo "FAIL counts: $(head -1 <<<"$out")"; fail=1; }
rm -rf "$t"; [ $fail = 0 ] && echo "outside headers: ok"; exit $fail
