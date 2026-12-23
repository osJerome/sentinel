#!/usr/bin/env bash
# PreToolUse hook: before git commit / git push / gh pr create, ask Jev which checklist rows the change likely touches.
# Mode from .claude/security-assurance/mode (off | warn | block; default warn) or SENTINEL_JEV_BLOCK=1. No key or Jev down: falls back to checks.sh.
# Never fails the tool call on its own errors.
set -uo pipefail
skill="$(cd "$(dirname "$0")/../skills/security-assurance" && pwd)"
in=$(cat)
field() { python3 -c 'import json,sys; d=json.load(sys.stdin); print(eval(sys.argv[1]))' "$1" <<<"$in" 2>/dev/null; }
cmd=$(field 'd.get("tool_input",{}).get("command","")') || exit 0
cwd=$(field 'd.get("cwd",".")') || exit 0
if   grep -qE '(^|[;&|[:space:]])git[[:space:]]+commit([[:space:]]|$)' <<<"$cmd"; then target=--staged
elif grep -qE '(^|[;&|[:space:]])(git[[:space:]]+push|gh[[:space:]]+pr[[:space:]]+create)([[:space:]]|$)' <<<"$cmd"; then target=
else exit 0; fi
cd "$cwd" 2>/dev/null && git rev-parse --git-dir >/dev/null 2>&1 || exit 0

mode=$(cat .claude/security-assurance/mode 2>/dev/null | tr -d '[:space:]'); mode=${mode:-warn}
[ "${SENTINEL_JEV_BLOCK:-}" = 1 ] && mode=block
[ "$mode" = off ] && exit 0
out=$(python3 "$skill/jev_triage.py" $target 2>&1); rc=$?
# capped: this text stays in the agent's context (and in every compaction summary) for the rest of the session
out=$(printf '%s\n' "$out" | head -30 | cut -c1-200)
# the line rules are cheap and precise on known patterns, so they always run alongside Jev
base=$([ "$target" = --staged ] && echo HEAD || echo "")
risk=$("$skill/checks.sh" $base 2>/dev/null | sed -n '/^== Unsafe-looking lines/,/^== Places to read/p' | sed '1d;$d' | grep -v '^RISK: no unsafe' | head -15)
[ $rc = 0 ] && [ -z "$risk" ] && exit 0
[ -n "$risk" ] && out="$out
Line rules (risk.tsv):
$risk"
msg="Sentinel check before \`$cmd\`:
$out
Read each flagged row with the security-assurance skill (sentinel:spot) before going ahead. Scores are leads, not findings."
decision=warn; [ "$mode" = block ] && [ $rc -ne 2 ] && decision=deny   # never block on Jev being unavailable
python3 -c 'import json,sys
decision,msg=sys.argv[1:3]; h={"hookEventName":"PreToolUse"}
if decision=="deny": h.update(permissionDecision="deny", permissionDecisionReason=msg)
else: h["additionalContext"]=msg
print(json.dumps({"hookSpecificOutput":h,"systemMessage":"Sentinel flagged checklist rows before this command"}))' "$decision" "$msg"
exit 0
