#!/usr/bin/env bash
# Loop check: every "bad" line must hit its own area in risk.tsv; every "good" line must hit none.
# risk.tsv columns: area, regex, optional "unless" regex (a line matching it is considered safe).
# Usage: tests/run_cases.sh   (exit 1 on any miss or false hit)
set -u
d=$(cd "$(dirname "$0")/.." && pwd); risk=$d/plugins/sentinel/skills/security-assurance/risk.tsv; fail=0; n=0
hit() { # area("" = any) line
  local a pat un
  while IFS=$'\t' read -r a pat un; do
    [ -n "$1" ] && [ "$a" != "$1" ] && continue
    printf '%s\n' "$2" | grep -Eq -e "$pat"; rc=$?; [ $rc -gt 1 ] && { echo "BAD REGEX in risk.tsv: $pat" >&2; exit 2; }; [ $rc = 0 ] || continue
    [ -n "$un" ] && printf '%s\n' "$2" | grep -Eq -e "$un" && continue
    return 0
  done < "$risk"; return 1
}
while IFS=$'\t' read -r cat kind line; do
  n=$((n+1))
  if [ "$kind" = bad ]; then hit "$cat" "$line" || { echo "MISS  [$cat] $line"; fail=$((fail+1)); }
  else hit "" "$line" && { echo "FALSE [$cat] $line"; fail=$((fail+1)); }; fi
done < "$d/tests/cases.tsv"
echo "$n cases, $fail failing"; [ $fail = 0 ]
