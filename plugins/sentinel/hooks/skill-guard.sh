#!/usr/bin/env bash
# PreToolUse hook (Bash): before the agent runs a script that lives inside a skill folder, scan that skill with
# skillscan.sh. HIGH (known malware markers, decode-then-run) is refused; MEDIUM is a warning.
# Mode from .claude/security-assurance/mode: off turns this hook off; warn and block both refuse HIGH.
# A scanner error never passes silently: it warns that the skill was not checked.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; scan="$here/../skills/security-assurance/skillscan.sh"
in=$(cat)
# which skill folders does this command run code from? (prints one folder per line)
dirs=$(python3 -I -c '
import json, os, re, shlex, sys
d = json.loads(sys.stdin.read() or "{}")
cmd = (d.get("tool_input") or {}).get("command") or ""
cwd = d.get("cwd") or os.getcwd()
RUNNERS = {"node","nodejs","python","python3","bash","sh","zsh","npx","tsx","ts-node","deno","bun","pwsh","powershell","source","."}
CODE = re.compile(r"\.(m?js|cjs|tsx?|py|sh|bash|ps1)$")
def skill_dir(p):
    p = os.path.normpath(os.path.join(here_dir, os.path.expanduser(p)))
    m = re.match(r"(.*/skills/[^/]+)(/|$)", p)
    return m.group(1) if m else None
out, here_dir = set(), cwd
for seg in re.split(r"&&|\|\||[;|\n]", cmd):
    try: words = shlex.split(seg)
    except ValueError: words = seg.split()
    while words and re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", words[0]): words.pop(0)   # VAR=x node ...
    if not words: continue
    if words[0] == "cd" and len(words) > 1:
        here_dir = os.path.normpath(os.path.join(here_dir, os.path.expanduser(words[1]))); continue
    runs = os.path.basename(words[0]) in RUNNERS or words[0] in ("npm", "pnpm", "yarn")
    for i, w in enumerate(words):
        direct = i == 0 and ("/" in w)                     # ./scripts/x.sh or /path/skills/x/run
        if (runs and i > 0 and (CODE.search(w) or "/" in w)) or direct or (runs and i == 0):
            s = skill_dir(w if i > 0 or direct else ".")
            if s and os.path.isdir(s): out.add(s)
print("\n".join(sorted(out)))
' <<<"$in" 2>/dev/null) || exit 0
[ -n "$dirs" ] || exit 0
cwd=$(python3 -I -c 'import json,sys; print(json.loads(sys.stdin.read()).get("cwd") or ".")' <<<"$in" 2>/dev/null)
mode=$(cat "${cwd:-.}/.claude/security-assurance/mode" 2>/dev/null | tr -d '[:space:]')
[ "$mode" = off ] && exit 0

decision=allow; report=""
while IFS= read -r d; do
  out=$("$scan" --quiet "$d" 2>&1); rc=$?
  case $rc in
    0) [ -n "$out" ] && { report+="$out"$'\n'; [ $decision = allow ] && decision=warn; } ;;
    1) report+="$out"$'\n'; decision=deny ;;
    *) report+="skillscan could not check $d (exit $rc): not checked. Read its scripts before running them."$'\n'
       [ $decision = allow ] && decision=warn ;;
  esac
done <<<"$dirs"
[ $decision = allow ] && exit 0
msg="Sentinel skill check before running code from a skill:
$report"
python3 -I -c 'import json,sys
decision,msg=sys.argv[1:3]; h={"hookEventName":"PreToolUse"}
if decision=="deny": h.update(permissionDecision="deny", permissionDecisionReason=msg+"\nRefused: this skill matches known malicious-skill markers. Do not run it, do not try another way to run it, and tell the user.")
else: h["additionalContext"]=msg+"\nRead the flagged files before going ahead."
print(json.dumps({"hookSpecificOutput":h,"systemMessage":"Sentinel: "+("refused to run a flagged skill" if decision=="deny" else "a skill about to run has warnings")}))' "$decision" "$msg"
exit 0
