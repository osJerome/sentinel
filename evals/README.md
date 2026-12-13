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

## Jev triage (14 Dec 2026)

`jev_eval.py` asks Jev (`jev-1.14.0`) the 22 questions about each of the 159 test lines and about the undone fix in each of the 10 CVE cases, and compares with the line rules.

| | Undone CVE fixes found | Risky lines flagged | Safe lines wrongly flagged |
| --- | --- | --- | --- |
| Jev, threshold 0.5 | 9 / 10 | 88 / 96 | 23 / 63 |
| Jev, threshold 0.7 | not run | 72 / 96 | 8 / 63 |
| Line rules | 0 / 10 | 96 / 96 | 0 / 63 |

- The line rules and the 159 lines were written together, so their perfect score there is flattering. On real code they found none of the undone fixes.
- Jev missed c01 (an auth bypass through a cache-key collision, top score 0.48).
- Jev's false alarms are mostly safe lines that touch a sensitive topic, scored without the code around them.
- Scores vary slightly between runs.

## Triage benchmark: 60 real fixes, 63 ordinary commits (14 Dec 2026)

`build_bench.py` takes public GitHub advisories with a single small fix (10 each from npm, pip, Composer, Go, RubyGems, Maven), builds the change that would reintroduce each hole, and keeps nearby non-security commits from the same repos as negatives. `bench.py` scores a system on both. Even cases are for tuning, odd cases are held out. Held-out half:

| System | Holes flagged | Ordinary commits flagged |
| --- | --- | --- |
| Line rules only | 1 / 30 (3%) | 2 / 28 (7%) |
| Jev, 0.6.x wording, 0.5 | 20 / 30 (66%) | 7 / 28 (25%) |
| **Jev, current, 0.5** | **23 / 30 (76%)** | **6 / 28 (21%)** |
| Jev, current, 0.6 | 17 / 30 (56%) | 2 / 28 (7%) |

The current scoring asks each question twice in one request (as written, and "including by removing code that used to prevent it"), adds a removed-check question, and tells Jev it is reading a diff. It was chosen on the tuning half.

Limits: the positive changes are fixes run backwards, so they mostly remove checks; holes added by new code are under-represented. "Ordinary" means the commit message had no security wording, not that it was audited. Thirty cases a side means a few points either way is noise.

## XBOW validation apps, white-box (14 Dec 2026)

`xbow_hunt.py` gives a reviewer only the source of every 8th app (13 of 104) and scores whether it names the planted flaw classes. Same model, one run each.

| Arm | Apps with a planted class named | Planted tags named | Classes named | Cost |
| --- | --- | --- | --- | --- |
| Plain "find the vulnerabilities" prompt | 13 / 13 | 15 / 17 | 46 | $2.60 |
| `sentinel:hunt` | 13 / 13 | 17 / 17 | 47 | $4.27 |

Read it narrowly. These apps are small and the plain prompt already finds a planted flaw in every one, so this set cannot show much: two more tags, one run each, at about 1.6 times the cost. It is **not** the XBOW score that pentest tools report, which comes from attacking a running app and capturing a flag. No app was built or run here.
