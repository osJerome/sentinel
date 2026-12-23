---
description: Set the commit hook mode to off, warn (default) or block.
argument-hint: "[off|warn|block]"
---

Argument: $ARGUMENTS

- No argument: print the current mode from `.claude/security-assurance/mode` (default `warn`) and stop.
- `off`, `warn` or `block`: write exactly that word to `.claude/security-assurance/mode` (create the folder if needed) and confirm in one line.
- Anything else: name the three choices and stop.

Before `git commit`, `git push` and `gh pr create`:
- `off`: no check.
- `warn`: Jev and the line rules run, flagged rows are passed to you to read, and the command still runs.
- `block`: the same check, but the command stops until flagged rows are read, and it only warns when Jev is unreachable.
