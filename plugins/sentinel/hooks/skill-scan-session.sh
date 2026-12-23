#!/usr/bin/env bash
# SessionStart hook (runs in the background): scan the installed skills once per session. HIGH findings are
# shown to the agent by exiting 2 (asyncRewake). Clean, MEDIUM only, or mode off: silent. The PreToolUse guard does the blocking.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
mode=$(cat .claude/security-assurance/mode 2>/dev/null | tr -d '[:space:]'); [ "$mode" = off ] && exit 0
out=$("$here/../skills/security-assurance/skillscan.sh" --quiet 2>&1); rc=$?
# only HIGH (rc 1) or a scan that could not run (rc 2) wakes the agent: MEDIUM-only every session would just spend tokens
[ $rc = 0 ] && exit 0
echo "Sentinel scanned the installed skills at session start (exit $rc):
$out
Tell the user about any HIGH line before running anything from that skill." >&2
exit 2
