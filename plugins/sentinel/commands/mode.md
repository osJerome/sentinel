---
description: Set how strict Sentinel's commit hook is for this repo - off, warn (default) or block.
argument-hint: "[off|warn|block]"
---

Argument: $ARGUMENTS

- No argument: print the current mode from `.claude/security-assurance/mode` (default `warn`) and stop.
- `off`, `warn` or `block`: write exactly that word to `.claude/security-assurance/mode` (create the folder if needed), then confirm in one line. Anything else: say the three choices and stop.

What they mean, before `git commit`, `git push` and `gh pr create`:
- `off`: no check.
- `warn`: Jev and the line rules run; flagged rows are passed to you to read; the command still runs.
- `block`: same check, but the command is stopped until the flagged rows are read. Never blocks when Jev is unreachable; it warns instead.
