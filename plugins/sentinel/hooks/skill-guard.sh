#!/usr/bin/env bash
# PreToolUse hook (Bash): before a command that touches a skill folder runs, scan that skill with skillscan.sh.
# HIGH (known malware markers, decode-then-run) is refused, even for cat: read a flagged skill with the Read tool,
# which runs nothing. MEDIUM is a warning, once per skill per session.
# Mode from .claude/security-assurance/mode: off turns this hook off; warn and block both refuse HIGH.
# Plain bash (3.2 and up) and coreutils only, no Python: it runs the same in macOS, Linux, WSL and Git Bash on
# Windows. A scanner error never passes silently: it warns that the skill was not checked.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; scan="$here/../skills/security-assurance/skillscan.sh"
in=$(cat)

field() { # a string field of the hook's JSON, unescaped enough to read paths in it
  local v
  v=$(printf '%s' "$in" | tr '\n' ' ' | sed -nE "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"(([^\"\\\\]|\\\\.)*)\".*/\\1/p")
  v=${v//\\n/$'\n'}; v=${v//\\t/ }; v=${v//\\\"/\"}; v=${v//\\\//\/}; v=${v//\\\\/\\}
  printf '%s' "$v"
}
cmd=$(field command); cwd=$(field cwd); sid=$(field session_id | tr -cd 'A-Za-z0-9-')
[ -n "$cmd" ] || exit 0

norm() { # Windows path (C:\x or C:/x) to the shell's form; expand ~ and $HOME
  local p=$1
  case $p in [A-Za-z]:[\\/]*) p=${p//\\//}; command -v cygpath >/dev/null 2>&1 && p=$(cygpath -u "$p") ;; esac
  case $p in "~"|"~/"*) p="$HOME${p#\~}" ;; esac
  p=${p//\$\{HOME\}/$HOME}; p=${p//\$HOME/$HOME}
  printf '%s' "$p"
}
cwd=$(norm "${cwd:-$PWD}")
mode=$(cat "$cwd/.claude/security-assurance/mode" 2>/dev/null | tr -d '[:space:]')
[ "$mode" = off ] && exit 0
# removing a flagged skill is what we ask for: a plain rm (no other command in it) is not checked
[[ $cmd =~ ^[[:space:]]*rm[[:space:]]+(-[A-Za-z]+[[:space:]]+)*[^\;\&\|\$\`\<\>\(\)]+$ ]] && exit 0

skill_of() { # the skill folder a path is in: resolved, then the nearest folder with a SKILL.md or under skills/<name>
  local p=$1 d n=0
  if [ -d "$p" ]; then d=$(cd -P "$p" 2>/dev/null && pwd -P) || return 1
  else d=$(cd -P "$(dirname "$p")" 2>/dev/null && pwd -P) || return 1; fi
  while [ -n "$d" ] && [ "$d" != / ] && [ $n -lt 12 ]; do
    { [ -f "$d/SKILL.md" ] || [ -f "$d/skill.md" ]; } && { echo "$d"; return 0; }
    case $(dirname "$d") in */skills) echo "$d"; return 0 ;; esac
    d=$(dirname "$d"); n=$((n + 1))
  done
  return 1
}

# Which skill folders does this command touch? Any path in it (quoted, nested in sh -c or $(...), after env,
# time or sudo), every cd or pushd target, and the cwd. Matching paths, not parsing commands: there are too many
# ways to start a program to list them.
c=${cmd//\$\{HOME\}/$HOME}; c=${c//\$HOME/$HOME}
bases=("$cwd")
while IFS= read -r t; do [ -n "$t" ] && bases+=("$(norm "$t")"); done < <(
  printf '%s\n' "$c" | grep -oE "(^|[[:space:];&|(])(cd|pushd)[[:space:]]+(--[[:space:]]+)?[^[:space:];&|)]+" | awk '{print $NF}')
dirs=""
addskill() { local s; s=$(skill_of "$1") && case $'\n'"$dirs" in *$'\n'"$s"$'\n'*) ;; *) dirs+="$s"$'\n' ;; esac; return 0; }
while IFS= read -r tok; do
  [ -n "$tok" ] || continue
  tok=$(norm "$tok")
  case $tok in
    /*) addskill "$tok" ;;
    *) for b in "${bases[@]}"; do case $b in /*) addskill "$b/$tok" ;; *) addskill "$cwd/$b/$tok" ;; esac; done ;;
  esac
done < <(printf '%s\n' "$c" | grep -oE "[A-Za-z]:[\\\\/][^[:space:]'\"\`]*|[~A-Za-z0-9_.@+-]*/[A-Za-z0-9_./@+~-]*")
for b in "${bases[@]}"; do case $b in /*) addskill "$b" ;; *) addskill "$cwd/$b" ;; esac; done
[ -n "$dirs" ] || exit 0

# a MEDIUM warning is said once per skill per session: repeating it on every command only spends tokens
seen=${TMPDIR:-/tmp}/sentinel-skill-warned-${sid:-nosession}
decision=allow; report=""
while IFS= read -r d; do
  [ -n "$d" ] || continue
  out=$("$scan" --quiet "$d" 2>&1); rc=$?
  case $rc in
    0) [ -n "$out" ] && ! grep -qxF "$d" "$seen" 2>/dev/null && { echo "$d" >> "$seen"; report+="$out"$'\n'; [ $decision = allow ] && decision=warn; } ;;
    1) report+="$out"$'\n'; decision=deny ;;
    *) report+="skillscan could not check $d (exit $rc): not checked. Read its scripts before running them."$'\n'
       [ $decision = allow ] && decision=warn ;;
  esac
done <<<"$dirs"
[ $decision = allow ] && exit 0

esc() { local s=$1; s=${s//\\/\\\\}; s=${s//\"/\\\"}; s=${s//$'\t'/\\t}; s=${s//$'\r'/}; s=${s//$'\n'/\\n}; printf '%s' "$s"; }
msg="Sentinel skill check before running code from a skill:
$report"
if [ $decision = deny ]; then
  msg+="Refused: this skill matches known malicious-skill markers. Do not run it or try another way to run it; tell the user. To inspect it, use the Read tool. To remove it, a plain rm of its folder is allowed once the user agrees."
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"%s"},"systemMessage":"Sentinel: refused to run a flagged skill"}\n' "$(esc "$msg")"
else
  msg+="Read the flagged files before going ahead."
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"%s"},"systemMessage":"Sentinel: a skill about to run has warnings"}\n' "$(esc "$msg")"
fi
exit 0
