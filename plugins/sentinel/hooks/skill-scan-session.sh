#!/usr/bin/env bash
# SessionStart (background): scan installed skills and wake the agent (exit 2) only for HIGH or a failed scan.
set -uo pipefail
sa="$(cd "$(dirname "$0")/../skills/security-assurance" && pwd)"; . "$sa/lib.sh"
[ "$(hook_mode .)" = off ] && exit 0
out=$("$sa/skillscan.sh" --quiet 2>&1); rc=$?
[ $rc = 0 ] && exit 0
echo "Sentinel skill scan at session start (exit $rc):
$out
Tell the user about any HIGH line before running anything from that skill." >&2
exit 2
