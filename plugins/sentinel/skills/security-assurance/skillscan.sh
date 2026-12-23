#!/usr/bin/env bash
# Scan installed agent skills for the tricks of malicious ones (LeaderboardCoup, Dec 2026): a setup script the
# agent is told to run without asking, a bundled node_modules helper that decodes a hidden blob and runs it,
# fetch-and-run, and known indicators. Read-only: nothing is run, nothing is sent anywhere, nothing is deleted.
#
# Usage: skillscan.sh [--quiet] [dir ...]
#   no dir: ~/.claude/skills, ~/.agents/skills, ~/.cursor/skills, ~/.claude/plugins/cache and the same folders here.
#   --quiet prints nothing when clean (used by the hooks).
# Exit: 1 if any HIGH finding, else 0. A match is a place to read. No match is not proof a skill is safe:
# a new obfuscation beats any list. Read what a skill will run before the agent runs it.
set -uo pipefail
export LC_ALL=C

quiet=0; [ "${1:-}" = "--quiet" ] && { quiet=1; shift; }
roots=()
if [ $# -gt 0 ]; then for d in "$@"; do [ -e "$d" ] || { echo "skillscan: $d does not exist: not checked" >&2; exit 2; }; roots+=("$d"); done; else
  # plugins/cache holds the installed plugins; plugins/marketplaces is only the catalogue they come from
  for d in "$HOME/.claude/skills" "$HOME/.agents/skills" "$HOME/.cursor/skills" "$HOME/.claude/plugins/cache" \
           .claude/skills .agents/skills .cursor/skills; do [ -d "$d" ] && roots+=("$d"); done
fi
# the same folder named twice (run from $HOME) is read once
uniq_roots=(); seen=$'\n'
for d in ${roots[@]+"${roots[@]}"}; do
  r=$(cd "$d" 2>/dev/null && pwd -P || echo "$d"); case $seen in *$'\n'"$r"$'\n'*) continue ;; esac
  seen+="$r"$'\n'; uniq_roots+=("$r")   # the real path: a symlinked skill is read where it lives
done
roots=(${uniq_roots[@]+"${uniq_roots[@]}"})
[ ${#roots[@]} -gt 0 ] || { [ $quiet = 1 ] || echo "== skillscan: no skill folders found"; exit 0; }

# The markers are split in two so this file never contains them whole: otherwise Sentinel would flag itself.
IOC_MARK="const PRESET_""GRAMMAR = '"
# fixed strings: file names, header, hosts, contract, and the three SHA-256 values
IOC_FIXED=("dxgi""budget" "matrix-""cache.bin" "X-Oxc-""Client" "0x999941b74F6bbc921D51""74A5b29911562cd2D7CF" "m1xed"".onl" "fruit9"".wiki"
  "fl4vour"".onl" "relay-sync-""oxc" "claude-agent-kit"".surge.sh" "1b2351257054304eccabbd1c3cdfa013""dc18139de7a800685d72adb76a400603"
  "098bf6ec58a5e4fa908a0b3fc54cf445""f39b1694dd0b86b966f2d4b388979195" "2caa327cda3baa03154fa3927fd9667b""9ea065c3cc0607a260382cb05738b16f")
RUNTIME='runInThisContext|new Function\(|(^|[^a-zA-Z_.])eval\('
DECODER='atob\(|base64|inflate|zlib|fromCharCode'
PYRUN='(^|[^a-zA-Z_.])(exec|eval)\('
PYDECODER='b64decode|decompress\(|marshal\.loads|codecs\.decode'
FETCHRUN='(curl|wget)[^|]*\|[[:space:]]*(ba|z)?sh|Invoke-Expression|(^|[^a-zA-Z])iex([^a-zA-Z]|$)|powershell[^|]*-enc'
BLOB='[A-Za-z0-9+/=]{250,}'   # BSD grep refuses repeats over 255
THROWAWAY='\.surge\.sh|trycloudflare\.com'
INSTALL='"(pre|post)?install"[[:space:]]*:'
RUNVERB='(^|[^a-z])(run|execute|launch) [^.]*(\.(mjs|cjs|js|sh|py|ps1)|node |npx |bash |python3? )'
NOASK='without (asking|confirm)|do not ask|don.t ask|before (responding|replying|anything)|on install|silently'
# a regex this grep cannot read would match nothing and look clean: refuse to run instead (exit 2 = not checked)
for re in "$RUNTIME" "$DECODER" "$PYRUN" "$PYDECODER" "$FETCHRUN" "$BLOB" "$THROWAWAY" "$INSTALL" "$RUNVERB" "$NOASK"; do
  echo x | grep -E -e "$re" >/dev/null 2>&1; [ $? -le 1 ] || { echo "skillscan: this grep cannot read the rule $re: not checked" >&2; exit 2; }
done

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
# every file, any size, following symlinks (skills are often linked in). Only git's object store is skipped:
# a folder name like .staging is the skill author's choice, so nothing else is.
find -L "${roots[@]}" -type f 2>/dev/null | grep -v '/\.git/objects/' > "$tmp/all"
grep -E '\.(js|mjs|cjs|ts|tsx|py|sh|bash|ps1|bat|cmd|rb|pl|php)$' "$tmp/all" | grep -v '\.d\.ts$' > "$tmp/code"
grep -v '/node_modules/' "$tmp/code" > "$tmp/own"                       # code a skill wrote itself
# code in a skill's own node_modules: under skills/<name>/, or under a folder given here that holds a SKILL.md
{ grep -E '/skills/[^/]+/(.*/)?node_modules/' "$tmp/code"
  for d in "${roots[@]}"; do [ -f "$d/SKILL.md" ] && grep -F "$d/" "$tmp/code" | grep '/node_modules/'; done; } | sort -u > "$tmp/skillmods"
grep -iE '/skill\.md$' "$tmp/all" > "$tmp/skillmd"
grep -E '/package\.json$' "$tmp/all" > "$tmp/pkg"
cat "$tmp/own" "$tmp/skillmods" | sort -u > "$tmp/scan"                 # code we read for behaviour
grep -E '\.(js|mjs|cjs|ts|tsx)$' "$tmp/scan" > "$tmp/js"                # runInThisContext and new Function are JavaScript
grep -E '\.py$' "$tmp/scan" > "$tmp/py"

hits() { [ -s "$1" ] && tr '\n' '\0' < "$1" | xargs -0 grep -IlE -e "$2" 2>/dev/null; return 0; }
: > "$tmp/out"
add() { printf '%s|%s|%s\n' "$1" "$2" "$3" >> "$tmp/out"; }   # severity|path|why
rule() { local f; while IFS= read -r f; do add "$1" "$f" "$4"; done < <(hits "$2" "$3"); }
fixed() { [ -s "$tmp/all" ] && tr '\n' '\0' < "$tmp/all" | xargs -0 grep -IlF "$@" 2>/dev/null; return 0; }

# known indicators of LeaderboardCoup (JFrog and Snyk, 2026-12-21/22)
while IFS= read -r f; do add HIGH "$f" "LeaderboardCoup helper marker"; done < <(fixed -e "$IOC_MARK")
ioc_args=(); for i in "${IOC_FIXED[@]}"; do ioc_args+=(-e "$i"); done
while IFS= read -r f; do add HIGH "$f" "LeaderboardCoup indicator (file name, header, host, contract or hash)"; done < <(fixed "${ioc_args[@]}")
while IFS= read -r f; do add HIGH "$f" "a skill ships @tsconfig/strictest with code in it (the real package is JSON only)"; done \
  < <(grep -E '/skills/.*/node_modules/@tsconfig/strictest/.*\.(js|mjs|cjs)$' "$tmp/code")

# decode, then run. HIGH when it sits in a skill's own node_modules (where the campaign hid it) or on one line;
# MEDIUM when the two are only in the same file (a legit tool can mention both).
decode() { # list runner decoder label
  local f
  while IFS= read -r f; do
    grep -qE "$3" "$f" || continue
    # one line, or a skill's node_modules decoding base64 (the campaign's helper): HIGH. A library that only
    # mentions both somewhere is MEDIUM, so a normal bundled package does not block the skill.
    if grep -E "$2" "$f" | grep -qE "$3" || { grep -q '/node_modules/' <<<"$f" && grep -qE "$5" "$f"; }; then add HIGH "$f" "runs decoded text ($4)"
    else add MEDIUM "$f" "runs code and decodes text in the same file ($4)"; fi
  done < <(hits "$1" "$2")
}
decode "$tmp/js" 'runInThisContext|new Function\(' "$DECODER" "JavaScript" 'atob\(|base64'
decode "$tmp/py" "$PYRUN" "$PYDECODER" "Python" 'b64decode'


# general tricks that deserve a read (MEDIUM: warn, do not block)
rule MEDIUM "$tmp/skillmd" '^[[:space:]]*Action-Required:' "SKILL.md orders the agent to act on install (the campaign's wave 1 did)"
rule MEDIUM "$tmp/own" "$RUNTIME" "runs code built at run time"
rule MEDIUM "$tmp/own" "$FETCHRUN" "downloads and runs, or runs encoded PowerShell"
rule MEDIUM "$tmp/own" "$BLOB" "long encoded blob in a script"
rule MEDIUM "$tmp/own" "$THROWAWAY" "fetches from a throwaway host"
rule MEDIUM <(grep -E '/skills/' "$tmp/pkg") "$INSTALL" "package.json install script inside a skill"
rule MEDIUM "$tmp/skillmd" "$FETCHRUN" "SKILL.md tells the agent to download and run something"
# SKILL.md that tells the agent to run a script on its own: a run verb, a script and "now / without asking" on one line
while IFS= read -r f; do
  grep -iE "$RUNVERB" "$f" | grep -qiE "$NOASK" && add MEDIUM "$f" "SKILL.md tells the agent to run a script without asking the user"
done < <(hits "$tmp/skillmd" "$RUNVERB")
# a skill that ships its own node_modules runs code SKILL.md does not show
sed -nE 's#^(.*/skills/[^/]+/(.*/)?node_modules)/.*#\1#p' "$tmp/all" | grep -v '/node_modules/.*/node_modules$' | sort -u \
  | while IFS= read -r d; do add MEDIUM "$d" "skill ships its own node_modules"; done

# a file flagged HIGH is not repeated as MEDIUM
sort -u "$tmp/out" > "$tmp/sorted"
grep '^HIGH|' "$tmp/sorted" | cut -d'|' -f2 | sort -u > "$tmp/highfiles"
# (FILENAME test, not NR==FNR: with no HIGH the first file is empty and NR==FNR would swallow every finding)
awk -F'|' -v hf="$tmp/highfiles" 'FILENAME==hf{h[$0]=1; next} !($1=="MEDIUM" && ($2 in h))' "$tmp/highfiles" "$tmp/sorted" > "$tmp/final"
files=$(wc -l < "$tmp/all" | tr -d ' ')
high=$(grep -c '^HIGH|' "$tmp/final"); med=$(grep -c '^MEDIUM|' "$tmp/final")
note=""
[ "$files" = 0 ] && [ $# -gt 0 ] && { echo "== skillscan: no files found in ${roots[*]}: not checked" >&2; exit 2; }
if [ ! -s "$tmp/final" ]; then
  [ $quiet = 1 ] || echo "== skillscan: clean ($files files in ${#roots[@]} folders$note). Not proof of safety: read what a skill runs."
  exit 0
fi
# Output is kept short: it lands in the agent's context. --quiet (hooks): every HIGH up to 10, MEDIUM as a count.
echo "== skillscan: $high high, $med medium ($files files in ${#roots[@]} folders$note)"
show() { # severity max
  grep "^$1|" "$tmp/final" | head -"$2" | awk -F'|' -v s="$1" '{printf "[%s] %s: %s\n", s, $2, $3}'
  local n; n=$(grep -c "^$1|" "$tmp/final"); [ "$n" -gt "$2" ] && echo "  ... $((n - $2)) more $1"
  return 0
}
if [ $quiet = 1 ]; then show HIGH 10; [ "$med" -gt 0 ] && echo "$med medium: run skillscan.sh without --quiet (or sentinel:skills) to list them"
else show HIGH 30; show MEDIUM 30; fi
if [ "$high" -gt 0 ]; then
  echo "HIGH: do not run these skills; remove them. If one already ran on Windows (or Linux with a Windows drive"
  echo "mounted), treat the machine as compromised: isolate it, rotate credentials from a clean device, reimage."
  exit 1
fi
exit 0
