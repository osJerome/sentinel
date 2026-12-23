#!/usr/bin/env bash
# PreToolUse (Bash): scan any skill a command touches; refuse HIGH, warn MEDIUM once per skill per session.
set -uo pipefail
sa="$(cd "$(dirname "$0")/../skills/security-assurance" && pwd)"; . "$sa/lib.sh"
hook_in=$(cat)
cmd=$(hook_field command); [ -n "$cmd" ] || exit 0
cwd=$(norm_path "$(hook_field cwd)"); cwd=${cwd:-$PWD}
sid=$(hook_field session_id | tr -cd 'A-Za-z0-9-')
[ "$(hook_mode "$cwd")" = off ] && exit 0
# A plain rm of a flagged skill is the advice, so it is allowed.
[[ $cmd =~ ^[[:space:]]*rm[[:space:]]+(-[A-Za-z]+[[:space:]]+)*[^\;\&\|\$\`\<\>\(\)]+$ ]] && exit 0

# The skill folder a path is in: the nearest real folder with a SKILL.md or under skills/<name>.
skill_of() {
  local d n=0
  if [ -d "$1" ]; then d=$(cd -P "$1" 2>/dev/null && pwd -P) || return 1
  else d=$(cd -P "$(dirname "$1")" 2>/dev/null && pwd -P) || return 1; fi
  while [ -n "$d" ] && [ "$d" != / ] && [ $n -lt 12 ]; do
    { [ -f "$d/SKILL.md" ] || [ -f "$d/skill.md" ]; } && { echo "$d"; return 0; }
    case $(dirname "$d") in */skills) echo "$d"; return 0 ;; esac
    d=$(dirname "$d"); n=$((n + 1))
  done
  return 1
}
dirs=""
addskill() { local s; s=$(skill_of "$1") && case $'\n'"$dirs" in *$'\n'"$s"$'\n'*) ;; *) dirs+="$s"$'\n' ;; esac; return 0; }

# Match every path and cd target in the command, since there are too many ways to start a program to parse.
c=$(norm_path "$cmd")
bases=("$cwd")
while IFS= read -r t; do [ -n "$t" ] && bases+=("$(norm_path "$t")"); done < <(
  printf '%s\n' "$c" | grep -oE "(^|[[:space:];&|(])(cd|pushd)[[:space:]]+(--[[:space:]]+)?[^[:space:];&|)]+" | awk '{print $NF}')
while IFS= read -r tok; do
  [ -n "$tok" ] || continue; tok=$(norm_path "$tok")
  case $tok in /*) addskill "$tok" ;; *) for b in "${bases[@]}"; do case $b in /*) addskill "$b/$tok" ;; *) addskill "$cwd/$b/$tok" ;; esac; done ;; esac
done < <(printf '%s\n' "$c" | grep -oE "[A-Za-z]:[\\\\/][^[:space:]'\"\`]*|[~A-Za-z0-9_.@+-]*/[A-Za-z0-9_./@+~-]*")
for b in "${bases[@]}"; do case $b in /*) addskill "$b" ;; *) addskill "$cwd/$b" ;; esac; done
[ -n "$dirs" ] || exit 0

seen=${TMPDIR:-/tmp}/sentinel-skill-warned-${sid:-nosession}
decision=allow; report=""
while IFS= read -r d; do
  [ -n "$d" ] || continue
  out=$("$sa/skillscan.sh" --quiet "$d" 2>&1); rc=$?
  case $rc in
    0) [ -n "$out" ] && ! grep -qxF "$d" "$seen" 2>/dev/null && { echo "$d" >> "$seen"; report+="$out"$'\n'; [ $decision = allow ] && decision=warn; } ;;
    1) report+="$out"$'\n'; decision=deny ;;
    *) report+="skillscan could not check $d (exit $rc): not checked, read its scripts first."$'\n'; [ $decision = allow ] && decision=warn ;;
  esac
done <<<"$dirs"
[ $decision = allow ] && exit 0
if [ $decision = deny ]; then
  hook_out deny "Sentinel skill check:
${report}Refused: do not run this skill or work around it; tell the user, inspect with the Read tool, and remove it with a plain rm once the user agrees." "Sentinel: refused to run a flagged skill"
else
  hook_out warn "Sentinel skill check:
${report}Read the flagged files before going ahead." "Sentinel: a skill about to run has warnings"
fi
exit 0
