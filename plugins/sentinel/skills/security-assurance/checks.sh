#!/usr/bin/env bash
# Point at places to read for each checklist row. Read only.
# Usage: checks.sh [base]   (default: the remote default branch; includes uncommitted and new files)
# Searches: patterns.tsv next to this script, plus .claude/security-assurance/patterns.tsv in the repo if present.
set -uo pipefail
# The repo is data: a planted .git/config must not run commands on our read-only calls.
git() { command git -c core.fsmonitor=false -c core.hooksPath=/dev/null -c core.pager=cat -c diff.external= --no-pager "$@"; }
dir=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 2
base=${1:-$(git symbolic-ref -q --short refs/remotes/origin/HEAD || echo origin/main)}
git rev-parse -q --verify "$base" >/dev/null || { echo "unknown base: $base" >&2; exit 2; }
files=()
while IFS= read -r -d '' f; do
  [[ -f $f && ! $f =~ (\.test\.|\.spec\.|__tests__|/tests/|\.(md|lock|csv|tsv|json|excalidraw)$|^docs/|^\.claude/|package-lock\.json|(^|/)(build|dist|node_modules|\.gradle|\.next|vendor|coverage)/) ]] && files+=("$f")
done < <({ git diff --no-ext-diff --no-textconv -z --name-only "$base...HEAD"; git diff --no-ext-diff --no-textconv -z --name-only HEAD; git ls-files -z --others --exclude-standard; } | sort -zu)
[ ${#files[@]} -gt 0 ] || { echo "no changed source files against $base: nothing was checked" >&2; exit 1; }
echo "${#files[@]} changed files against $base"
# Output goes into the agent's context, so it is capped: SENTINEL_LINES lines per row (default 8), 160 characters
# a line, and rows with no match on one line. Raise SENTINEL_LINES to see more.
max=${SENTINEL_LINES:-8}; [[ $max =~ ^[0-9]+$ ]] || max=8
run() { # file label
  local none=""
  while IFS=$'\t' read -r row pattern; do
    [ -z "$row" ] && continue
    out=$(git grep --untracked -nIE -e "$pattern" -- "${files[@]}"); rc=$?
    [ $rc -gt 1 ] && { echo "row $row$2: SEARCH FAILED" >&2; exit 2; }
    [ -z "$out" ] && { none+="${none:+, }$row"; continue; }
    n=$(printf '%s\n' "$out" | wc -l | tr -d ' ')
    echo "row $row$2: $n matches$([ "$n" -gt "$max" ] && echo ", first $max")"
    printf '%s\n' "$out" | head -"$max" | cut -c1-160
  done < "$1"
  [ -n "$none" ] && echo "no match$2: rows $none"
  return 0
}
risk() { # high-precision unsafe forms, with an optional "unless" column
  local any=0 area pat un out
  while IFS=$'\t' read -r area pat un; do
    out=$(git grep --untracked -nIE -e "$pat" -- "${files[@]}"); rc=$?
    [ $rc -gt 1 ] && { echo "risk $area: SEARCH FAILED" >&2; exit 2; }
    [ -n "$un" ] && out=$(printf '%s\n' "$out" | grep -vE -e "$un")
    [ -z "$out" ] && continue
    any=1; echo "RISK $area: $(printf '%s\n' "$out" | wc -l | tr -d ' ') unsafe-looking lines"; printf '%s\n' "$out" | head -10 | cut -c1-160
  done < "$dir/risk.tsv"
  [ $any = 0 ] && echo "RISK: no unsafe-looking lines (still read the diff)"
}
echo "== Unsafe-looking lines (read these first)"; risk
echo "== Places to read, by checklist row"
run "$dir/patterns.tsv" ""
[ -f .claude/security-assurance/patterns.tsv ] && run .claude/security-assurance/patterns.tsv " (project)"
exit 0
