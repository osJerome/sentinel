#!/usr/bin/env bash
# What the git history says about the changed files, and which shared surfaces the change touches. Read only.
# Usage: history.sh [base] [days]   (default: remote default branch, 90 days)
set -uo pipefail
# The repo is data: a planted .git/config must not run commands on our read-only calls.
git() { command git -c core.fsmonitor=false -c core.hooksPath=/dev/null -c core.pager=cat -c diff.external= --no-pager "$@"; }
cd "$(git rev-parse --show-toplevel)" || exit 2
base=${1:-$(git symbolic-ref -q --short refs/remotes/origin/HEAD || echo origin/main)}; days=${2:-90}
git rev-parse -q --verify "$base" >/dev/null || { echo "unknown base: $base" >&2; exit 2; }
files=(); while IFS= read -r -d '' f; do [[ -f $f && ! $f =~ (^|/)(build|dist|node_modules|\.gradle|\.next|vendor|coverage)/ ]] && files+=("$f"); done < <({ git diff --no-ext-diff --no-textconv -z --name-only "$base...HEAD"; git diff --no-ext-diff --no-textconv -z --name-only HEAD; git ls-files -z --others --exclude-standard; } | sort -zu)
[ ${#files[@]} -gt 0 ] || { echo "no changed files against $base: nothing was checked" >&2; exit 1; }
echo "== Shared surfaces touched (a change that looks unrelated can still break production through these)"
for f in "${files[@]}"; do
  case $f in
    *package.json|*package-lock.json|*yarn.lock|*pnpm-lock.yaml|*composer.json|*composer.lock|*requirements*.txt|*poetry.lock|*Gemfile*|*go.mod|*Cargo.toml) echo "dependencies: $f";;
    .github/*|*Dockerfile*|*docker-compose*|*.yml.tpl|*Jenkinsfile|*vercel.json|*netlify.toml|*vite.config.*|*webpack.config.*|*tsconfig*.json|*eas.json|*app.json) echo "build or deploy: $f";;
    .env*|*/config/*|config/*|*.config.js|*.config.ts|*settings.py|*.ini) echo "configuration: $f";;
    *migration*|*schema*|*.sql|*/seeders/*) echo "database or schema: $f";;
    */shared/*|*/common/*|*/lib/*|lib/*|packages/*|*/utils/*|*/middleware/*|*/providers/*) echo "shared code: $f";;
  esac
done | sort | uniq | head -20
echo; echo "== Per file (last $days days): commits, recent security or revert commits, open debt notes"
n=0; for f in "${files[@]}"; do
  n=$((n+1)); [ $n -gt 20 ] && { echo "(only the first 20 files shown)"; break; }
  git ls-files --error-unmatch -- "$f" >/dev/null 2>&1 || { echo "-- $f (new file)"; continue; }
  c=$(git log --since="$days days ago" --oneline -- "$f" | wc -l | tr -d ' ')
  echo "-- $f: $c commits"
  git log -i -E --grep='security|auth|guard|polic(y|ies)|permission|sanitiz|cve|hotfix|revert|rollback' -3 --format='   %h %ad %an: %s' --date=short -- "$f" | cut -c1-120
  git grep -nIE 'TODO|FIXME|HACK|XXX|ponytail:' -- "$f" 2>/dev/null | head -2 | cut -c1-120 | sed 's/^/   debt: /'
done
echo; echo "== Reverts in the last $days days"
git log "$base" --since="$days days ago" -i -E --grep='^revert|rollback' --format='%h %ad %an: %s' --date=short | head -10 | cut -c1-150
echo; echo "== Merged to $base in the last 7 days (candidates if something broke)"
git log "$base" --since='7 days ago' --format='%h %ad %an: %s' --date=short | head -10 | cut -c1-120
exit 0
