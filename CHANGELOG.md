# Changelog

## 0.10.0
- Added `sentinel:skills` and `skillscan.sh`, a read-only scan of installed agent skills for the LeaderboardCoup tricks (Dec 2026): `Action-Required` setup orders, bundled `node_modules` decode-and-run helpers, the campaign's markers, hosts and hashes, fetch-and-run, and long encoded blobs.
- Added a hook that scans a skill before a Bash command runs a file inside a `skills/` folder, refusing on HIGH and warning on MEDIUM (`sentinel:mode off` disables it).
- Session start now scans installed skills in the background.
- Tested on fake skills shaped like both campaign waves plus a harmless control, with each HIGH rule mutation-checked.
- A real machine with about 2,700 skill and plugin files gave 0 HIGH and 8 MEDIUM to read.
- Checklist row 12 now covers agent skills and plugins.
- `SKILL.md` now holds only the shared rules (about 3,400 tokens, was 6,200), and Hunt, Verify, Prove, Outside view, History and Skills load from `modes/` when chosen.
- `checks.sh` shows 8 lines per row (`SENTINEL_LINES` for more) and puts rows with no match on one line.
- `history.sh` output is shorter, hook output is capped, and a skill's MEDIUM warning shows once per session.
- On one real 14-file diff, `checks.sh` output fell from 24 KB to 13 KB and `history.sh` from 11 KB to 5 KB.
- Git calls no longer let a scanned repo's config run commands (fsmonitor, external diff, textconv).
- Hunt covers all 22 rows and has a disprove pass, and a failed search counts as not checked.

## 0.9.0
- Added mobile support to `sentinel:verify`: `mobile.sh` drives one Android emulator or iOS simulator (launch, UI text, deep links, screenshots, device-log secret scan, build-flag audit) and refuses physical phones and a second emulator.
- Real emulator and simulator runs found two bugs a fake device could not (a noisy log scan, a wrong flag line), and both are fixed.
- Added `probe.py --staging`, which runs the same HTTP cases against hosts listed under `Staging hosts:`: https only, no prod-looking names, no DELETE, an undo step for every change that runs even after a failed check, tokens from the environment, 60 requests max.
- Staging was tested with a fake network and mutation-checked.
- Added `evals/action_eval.py`, which runs `/sentinel:spot` in a real Claude Code session on real fixed projects and scores the report.
- Added `evals/run_all.sh`, which runs everything, is used by CI, and is extended by a nightly workflow with the costly runs when enabled.

## 0.8.0
- Added `sentinel:verify`, which runs your change against your local app over HTTP (`probe.py`) and in a browser (Playwright with `local-only.mjs`).
- Verify is loopback only, read only unless the test data is confirmed, and never follows redirects.
- Mobile builds were not covered yet.
- A live test on a scratch app found a planted missing-auth route and a reflected XSS, shown executing in the browser.
- The site features `verify` with its own animation.

## 0.7.1
- Site: added a dithered, animated scene on every action card, all original art in one shared WebGL context.
- Benchmark on XBOW validation apps, white-box: `sentinel:hunt` named 17 of 17 planted tags and a plain prompt 15, and both named a planted flaw in all 13 apps.
- `evals/xbow_hunt.py` now reports a failed run as invalid, not as a miss.

## 0.7.0
- Jev triage scores each question two ways and adds a removed-check question.
- On the held-out set of 30 real holes and 28 ordinary commits, holes flagged rose from 66% to 76% and ordinary commits flagged fell from 25% to 21%.
- Added `sentinel:hunt` to audit a whole app (map entry points, rank the code, investigate by class, chain, prove).
- `jev_triage.py --all` ranks a repo or folder and says what it did not send.
- Added `sentinel:prove`, which confirms a finding with a local proof-of-concept test using canary inputs.
- Findings now carry CWE and `likely` or `confirmed`.
- Added `evals/build_bench.py`, `evals/bench.py` (60 real fixes, 63 ordinary commits, six ecosystems) and `evals/xbow_hunt.py`.

## 0.6.1
- Tested `sentinel:spot` in live Claude Code sessions.
- The scripts are now required and reported on a `Ran:` line.
- A finished check with findings now gets verdict `at-risk`, and `incomplete` replaces `blocked` for a check that could not finish.
- The skill must never print `TYPESAFE_API_KEY`.
- SQL built from strings is now a risky-line rule, not only a place to read (167 test lines).

## 0.6.0
- Added Jev triage: `jev_triage.py` asks Jev the 22 questions about each changed hunk, masks secrets and never sends secret files.
- Jev found 9 of 10 undone CVE fixes, and the line rules found 0.
- Added a Claude Code hook before `git commit`, `git push` and `gh pr create` that runs Jev plus the line rules, warns by default, and is set with `sentinel:mode` (off, warn or block).
- The hook falls back to the line rules without a key and never blocks when Jev is down.
- Added `sentinel:help`, `sentinel:mode` and one output contract (findings, verdict, level) for every action.

## 0.5.0
- The checklist grows to 22 questions: model output trusted as code (19), other ways around an access check (20), sessions that outlive logout and account-revealing login errors (21), and interception and flooding (22).
- Rows 6, 8 and 10 now cover frontend env secrets, stack traces, retrieval poisoning and AI cost caps.
- Added 12 risky-line rules and 31 test lines (159 in total).
- Site: install tabs keep their height, and there are more answers.

## 0.4.0
- Added the actions `sentinel:spot`, `sweep`, `watch`, `scout`, `trace`, `alert`, `guard` and `secure`, as Claude Code slash commands and named triggers in the skill.
- `secure` is the only action that edits, and it never commits.
- Install was tested on Codex (plugin marketplace) and OpenCode, and the Cursor path was checked against its code.
- `outside.sh` now has an exact-match ownership gate and stricter domain and subdomain checks (`tests/outside_guard.sh`).
- Site: added actions, a short history of the word, and drifting dithered smoke behind the head.

## 0.3.0
- Added `outside.sh`, a passive outside check of a domain you own (DNS, SPF, DMARC, certificate-log subdomains, dangling CNAMEs, HTTPS redirect, TLS expiry, headers, leftover paths) ranked high, medium, low.
- `outside.sh` refuses domains not listed as owned and marks DNS as not checked when it is unreachable.
- Install was tested on Gemini CLI and Copilot CLI.
- Site: added per-agent install tabs, a header above the hero, and an explanation of the pattern scan.

## 0.2.2
- Added a GitHub Pages site (React, Tailwind, shadcn/ui) in `site/`.
- Added `evals/`, a real-bug test on 10 public CVE fixes with method, scripts and honest result.

## 0.2.1
- CI runs the SQL and 128-case tests and checks the JSON manifests on every push and pull request.
- Added plugin metadata: author, homepage, repository, keywords, license holder.

## 0.2.0
- Added History mode and `history.sh`: shared surfaces touched, recent security or revert commits per file, reverts and last week's merges.
- Added `risk.tsv`: unsafe-looking lines for infra, roles, authentication, tokens, AI prompts, unsafe HTML and forms, with an optional "unless" column for safe forms.
- Added `tests/run_cases.sh` with 128 unsafe and safe example lines, failing on a miss, a false alarm or a broken regex.
- Widened the SQL search for Node and Python, with `tests/sql_patterns.sh`.
- Scripts now skip build output folders.

## 0.1.0
- First release: 18-question checklist, `checks.sh`, and four modes (check a change, sweep, open items, outside view).
