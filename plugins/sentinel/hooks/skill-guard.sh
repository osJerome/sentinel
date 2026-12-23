#!/usr/bin/env bash
# PreToolUse hook (Bash): before a command that touches a skill folder runs, scan that skill with skillscan.sh.
# HIGH (known malware markers, decode-then-run) is refused, even for cat: read a flagged skill with the Read tool,
# which runs nothing. MEDIUM is a warning.
# Mode from .claude/security-assurance/mode: off turns this hook off; warn and block both refuse HIGH.
# A scanner error never passes silently: it warns that the skill was not checked.
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; scan="$here/../skills/security-assurance/skillscan.sh"
in=$(cat)
# Which skill folders does this command touch? Any path in it (quoted, nested in sh -c or $(...), after env,
# time or sudo) and every cd or pushd target, with ~ and $HOME expanded and symlinks resolved, plus the cwd.
# Matching paths, not parsing commands: there are too many ways to start a program to list them.
dirs=$(python3 -I -c '
import json, os, re, sys
d = json.loads(sys.stdin.read() or "{}")
cmd = (d.get("tool_input") or {}).get("command") or ""
cwd = d.get("cwd") or os.getcwd()
home = os.path.expanduser("~")
cmd = re.sub(r"\$\{HOME\}|\$HOME", home, cmd)
bases = [cwd] + [os.path.join(cwd, os.path.expanduser(m)) for m in re.findall(r"(?:^|[\s;&|(])(?:cd|pushd)\s+(?:--\s+)?([^\s;&|)]+)", cmd)]
def skill(p):
    m = re.match(r"(.*/skills/[^/]+)(/|$)", os.path.realpath(p) + "/")
    return m.group(1) if m and os.path.isdir(m.group(1)) else None
out = set()
for tok in re.findall(r"[~\w.@+-]*/[\w./@+~-]*", cmd):
    tok = os.path.expanduser(tok.strip("\x27\"`"))
    for base in ([""] if tok.startswith("/") else bases):
        s = skill(os.path.join(base, tok))
        if s: out.add(s)
for base in bases:
    s = skill(base)
    if s: out.add(s)
print("\n".join(sorted(out)))
' <<<"$in" 2>/dev/null) || exit 0
[ -n "$dirs" ] || exit 0
cwd=$(python3 -I -c 'import json,sys; print(json.loads(sys.stdin.read()).get("cwd") or ".")' <<<"$in" 2>/dev/null)
mode=$(cat "${cwd:-.}/.claude/security-assurance/mode" 2>/dev/null | tr -d '[:space:]')
[ "$mode" = off ] && exit 0

# a MEDIUM warning is said once per skill per session: repeating it on every command only spends tokens
sid=$(python3 -I -c 'import json,sys; print(json.loads(sys.stdin.read()).get("session_id") or "")' <<<"$in" 2>/dev/null | tr -cd 'A-Za-z0-9-')
seen=${TMPDIR:-/tmp}/sentinel-skill-warned-${sid:-nosession}
decision=allow; report=""
while IFS= read -r d; do
  out=$("$scan" --quiet "$d" 2>&1); rc=$?
  case $rc in
    0) [ -n "$out" ] && ! grep -qxF "$d" "$seen" 2>/dev/null && { echo "$d" >> "$seen"; report+="$out"$'\n'; [ $decision = allow ] && decision=warn; } ;;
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
if decision=="deny": h.update(permissionDecision="deny", permissionDecisionReason=msg+"\nRefused: this skill matches known malicious-skill markers. Do not run it or try another way to run it; tell the user. To inspect it, use the Read tool.")
else: h["additionalContext"]=msg+"\nRead the flagged files before going ahead."
print(json.dumps({"hookSpecificOutput":h,"systemMessage":"Sentinel: "+("refused to run a flagged skill" if decision=="deny" else "a skill about to run has warnings")}))' "$decision" "$msg"
exit 0
