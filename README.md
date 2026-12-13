# sentinel

Site: https://osjerome.github.io/sentinel/

[![ci](https://github.com/osJerome/sentinel/actions/workflows/ci.yml/badge.svg)](https://github.com/osJerome/sentinel/actions/workflows/ci.yml)

Its skill, `security-assurance`, is a Claude Code skill that reviews a change, sweeps an area, re-checks known holes, or looks from outside. It reports and never fixes.

## Install

Claude Code:

```
/plugin marketplace add osJerome/sentinel
/plugin install sentinel@sentinel
```

Copilot CLI, Gemini CLI, OpenCode, Codex, Cursor: see `INSTALL.md`.

Then ask: "security check this PR", "is this safe", "what broke".

## What it is, and is not

- An 18-question checklist from the OWASP API Top 10 and past fixes, plus a method: look at removed lines, check other callers, try to disprove each finding.
- `checks.sh` greps the changed files and lists places to read for each question. It is a reading aid: in a test on one codebase its matches landed near a past fix only a little more often than random lines. It is not coverage.
- Instructions, not a lock. Anything that must never regress needs a test in CI.
- Tested on 10 public CVE fixes (see `evals/`): found 10/10 with the skill and 10/10 without. A guard removal is easy to see in a diff, so this does not show it finds more. Harder cases are the next test.

## Test loop

`tests/run_cases.sh` runs 128 unsafe and safe example lines across infra, roles, authentication, tokens, AI prompts, unsafe HTML and forms. Every unsafe line must be flagged in its own area and every safe line must be flagged nowhere. Add a case when a real miss or false alarm turns up, fix `risk.tsv` until it passes, and keep the case. `tests/sql_patterns.sh` does the same for SQL.

## History mode

Ask "what broke", "why is prod down" or "trace this". It reads git history to find the change that caused it, even when that change looks unrelated (a frontend push that bumps a dependency or edits shared config), and follows reverts and repeated fixes to the root cause. `history.sh` lists the shared surfaces a change touches, recent security or revert commits per file, and open TODO notes.

## Make it fit your project

Add `.claude/security-assurance/project.md` to your repo (see `example/project.md`) and optionally `.claude/security-assurance/patterns.tsv` (`row<TAB>regex`, searched in addition to the built-in ones).
