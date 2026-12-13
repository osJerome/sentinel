# security-assurance

A Claude Code skill that reviews a change, sweeps an area, re-checks known holes, or looks from outside. It reports and never fixes.

## Install

```
/plugin marketplace add osJerome/security-assurance
/plugin install security-assurance@security-assurance
```

Then ask: "security check this PR", "is this safe", "security sweep of the billing code".

## What it is, and is not

- An 18-question checklist from the OWASP API Top 10 and past fixes, plus a method: look at removed lines, check other callers, try to disprove each finding.
- `checks.sh` greps the changed files and lists places to read for each question. It is a reading aid: in a test on one codebase its matches landed near a past fix only a little more often than random lines. It is not coverage.
- Instructions, not a lock. Anything that must never regress needs a test in CI.
- Not tested: whether Claude finds more real bugs with it than without.

## Make it fit your project

Add `.claude/security-assurance/project.md` to your repo (see `example/project.md`) and optionally `.claude/security-assurance/patterns.tsv` (`row<TAB>regex`, searched in addition to the built-in ones).
