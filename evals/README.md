# Real-bug test

Question: does following the skill find more real bugs than a plain security review?

## Method

- 10 public fixes from the GitHub Advisory Database, small diffs, source files only: auth bypass, SQL injection (x2), path traversal, XSS, OAuth consent, websocket auth, signature verification, command injection, webhook signature. Languages: PHP (x4), Python (x3), Go (x2), JavaScript.
- For each, a clone at the fix commit with the fix **undone** in the working tree, which is what a regression looks like. The commit message was replaced with `chore: sync` so it does not give the fix away.
- Two reviewers per case, same model (Sonnet), same prompt: review the uncommitted change for security problems, answer in JSON. One arm also read `SKILL.md` and ran `checks.sh` and `history.sh`.
- Scored by hand: did a finding point at the undone guard?

`pick_cases.py` finds candidate fixes; `setup_cases.py` builds the repos.

## Result (13 Dec 2026)

| | Found the undone fix | Findings per case | Tokens per case | Tool calls per case |
| --- | --- | --- | --- | --- |
| Without the skill | 10 / 10 | 2.3 | 44.5k | 2.0 |
| With the skill | 10 / 10 | 2.0 | 49.6k | 3.4 |

## What this shows

- The skill does not get in the way, and costs about 11% more tokens and a few seconds.
- It does **not** show the skill finds more. Removing a guard shows up in the diff, so a plain review found all ten.

## Limits

- One run per arm per case, ten cases. No error bars.
- The model may recognise famous public CVEs.
- The commit message was neutral, so the skill's git-history step could not show the guard came from a security fix.
- Not tested: bugs that are introduced by added code, spread over several files, or hidden in an unrelated-looking change. That is where a checklist and history tracing should matter, and it is the next test.
