#!/usr/bin/env bash
# PreToolUse (Bash): before git commit, git push or gh pr create, run Jev triage and the line rules; warn by default, never block on its own errors.
set -uo pipefail
sa="$(cd "$(dirname "$0")/../skills/security-assurance" && pwd)"; . "$sa/lib.sh"
hook_in=$(cat)
cmd=$(hook_field command); cwd=$(norm_path "$(hook_field cwd)")
if   grep -qE '(^|[;&|[:space:]])git[[:space:]]+commit([[:space:]]|$)' <<<"$cmd"; then target=--staged
elif grep -qE '(^|[;&|[:space:]])(git[[:space:]]+push|gh[[:space:]]+pr[[:space:]]+create)([[:space:]]|$)' <<<"$cmd"; then target=
else exit 0; fi
cd "${cwd:-.}" 2>/dev/null && git rev-parse --git-dir >/dev/null 2>&1 || exit 0
mode=$(hook_mode .); [ "${SENTINEL_JEV_BLOCK:-}" = 1 ] && mode=block
[ "$mode" = off ] && exit 0

# A working Python runs Jev; without one (or a Windows Store stub) the line rules still run and nothing blocks.
py=""; for p in python3 python; do "$p" -c 'import sys; sys.exit(sys.version_info[0] < 3)' >/dev/null 2>&1 && { py=$p; break; }; done
if [ -n "$py" ]; then out=$("$py" "$sa/jev_triage.py" $target 2>&1); rc=$?; else out="jev_triage.py not run (no python3)"; rc=2; fi
# Hook text stays in context through compaction, so it is capped.
out=$(printf '%s\n' "$out" | head -30 | cut -c1-200)
base=$([ "$target" = --staged ] && echo HEAD || echo "")
risk=$("$sa/checks.sh" $base 2>/dev/null | sed -n '/^== Unsafe-looking lines/,/^== Places to read/p' | sed '1d;$d' | grep -v '^RISK: no unsafe' | head -15)
[ $rc = 0 ] && [ -z "$risk" ] && exit 0
[ -n "$risk" ] && out="$out
Line rules (risk.tsv):
$risk"
decision=warn; [ "$mode" = block ] && [ $rc -ne 2 ] && decision=deny
hook_out "$decision" "Sentinel check before \`$cmd\`:
$out
Read each flagged row with sentinel:spot before going ahead; scores are leads, not findings." "Sentinel flagged checklist rows before this command"
exit 0
