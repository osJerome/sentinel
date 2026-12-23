# Shared helpers for Sentinel's scripts and hooks; plain bash 3.2+ so it runs on macOS, Linux, WSL and Git Bash.

# Git that ignores the scanned repo's config hooks (fsmonitor, hooksPath, pager, external diff).
git() { command git -c core.fsmonitor=false -c core.hooksPath=/dev/null -c core.pager=cat -c diff.external= --no-pager "$@"; }

# A string field of the hook JSON on stdin-captured $hook_in, unescaped enough to read paths.
hook_field() {
  local v
  v=$(printf '%s' "${hook_in:-}" | tr '\n' ' ' | sed -nE "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"(([^\"\\\\]|\\\\.)*)\".*/\\1/p")
  # Escaped backslashes go first through a placeholder, so C:\\tmp is not read as a tab.
  v=${v//\\\\/$'\001'}; v=${v//\\n/$'\n'}; v=${v//\\t/ }; v=${v//\\\"/\"}; v=${v//\\\//\/}; v=${v//$'\001'/\\}
  printf '%s' "$v"
}

# A Windows path (C:\x) in the shell's form, with ~ and $HOME expanded.
norm_path() {
  local p=$1
  case $p in [A-Za-z]:[\\/]*) p=${p//\\//}; command -v cygpath >/dev/null 2>&1 && p=$(cygpath -u "$p") ;; esac
  case $p in "~"|"~/"*) p="$HOME${p#\~}" ;; esac
  p=${p//\$\{HOME\}/$HOME}; p=${p//\$HOME/$HOME}
  printf '%s' "$p"
}

# The repo's hook mode (off, warn or block; default warn) read from folder $1.
hook_mode() { local m; m=$(cat "${1:-.}/.claude/security-assurance/mode" 2>/dev/null | tr -d '[:space:]'); printf '%s' "${m:-warn}"; }

# Text escaped for a JSON string.
json_esc() { local s=$1; s=${s//\\/\\\\}; s=${s//\"/\\\"}; s=${s//$'\t'/\\t}; s=${s//$'\r'/}; s=${s//$'\n'/\\n}; printf '%s' "$s"; }

# Print a PreToolUse decision: deny with a reason, or warn as added context; $3 is the line the user sees.
hook_out() {
  if [ "$1" = deny ]; then
    printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"%s"},"systemMessage":"%s"}\n' "$(json_esc "$2")" "$(json_esc "$3")"
  else
    printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"%s"},"systemMessage":"%s"}\n' "$(json_esc "$2")" "$(json_esc "$3")"
  fi
}
