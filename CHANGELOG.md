# Changelog

## 0.10.0
- `sentinel:skills` and `skillscan.sh`: scan installed agent skills for the LeaderboardCoup tricks (Dec 2026): `Action-Required` setup orders, a bundled `node_modules` helper that decodes a blob and runs it, the campaign's markers, hosts and hashes, fetch-and-run, long encoded blobs. Read-only.
- Hook before a Bash command runs a file inside a `skills/` folder: scans that skill, refuses on HIGH, warns on MEDIUM (`sentinel:mode off` turns it off). Session start scans installed skills in the background.
- Tested on fake skills shaped like both campaign waves plus a harmless control; each HIGH rule mutation-checked. On a real machine with about 2,700 skill and plugin files: 0 HIGH, 8 MEDIUM to read.
- Checklist row 12 now covers agent skills and plugins.
- Less context per use: `SKILL.md` keeps the shared rules (about 3,400 tokens, was 6,200); Hunt, Verify, Prove, Outside view, History and Skills live in `modes/` and are read only when chosen. `checks.sh` shows 8 lines per row (`SENTINEL_LINES` for more) and puts rows with no match on one line; `history.sh` is shorter; hook output is capped, and a skill's MEDIUM warning is given once per session. On one real 14-file diff: `checks.sh` 24 KB to 13 KB, `history.sh` 11 KB to 5 KB.
- Git calls no longer let a scanned repo's config run commands (fsmonitor, external diff, textconv).
- Hunt covers all 22 rows and has a disprove pass; a failed search counts as not checked.

## 0.9.0
- `sentinel:verify` on mobile: `mobile.sh` drives one Android emulator or iOS simulator (launch, UI text, deep links, screenshots, secret scan of the device log, build-flag audit). Physical phones and a second emulator are refused. Tried on a real emulator and simulator, which found two bugs a fake device could not (a noisy log scan, a wrong flag line); both fixed.
- `probe.py --staging`: the same HTTP cases against hosts you list under `Staging hosts:`: https only, never prod-looking names, no DELETE, every change has an undo step that runs even after a failed check, tokens from the environment, 60 requests max. Tested with a fake network and mutation-checked.
- `evals/action_eval.py`: runs `/sentinel:spot` in a real Claude Code session on real fixed projects and scores the report. `evals/run_all.sh` runs everything; CI uses it, and a nightly workflow adds the costly runs when you enable them.

## 0.8.0
- `sentinel:verify`: runs what you changed against your local app, over HTTP (`probe.py`) and in a browser (Playwright with `local-only.mjs`). Loopback only, read only unless the test data is confirmed, no redirect following. Mobile builds are not covered yet.
- Tested live on a scratch app: found a planted missing-auth route and a reflected XSS, the latter shown executing in the browser.
- Site: `verify` is the featured action with its own animation.

## 0.7.1
- Site: a dithered, animated scene on every action card, all original art drawn in one shared WebGL context.
- Benchmark: XBOW validation apps, white-box. `sentinel:hunt` named 17 of 17 planted tags, a plain prompt 15; both named a planted flaw in all 13 apps.
- `evals/xbow_hunt.py` reports a failed run as invalid instead of as a miss.

## 0.7.0
- Jev triage scores each question two ways and adds a removed-check question. Held-out set of 30 real holes and 28 ordinary commits: holes flagged 66% to 76%, ordinary commits flagged 25% to 21%.
- `sentinel:hunt`: audit a whole app (map entry points, rank the code, investigate by class, chain, prove). `jev_triage.py --all` ranks a repo or folder and says what it did not send.
- `sentinel:prove`: confirm a finding with a local proof-of-concept test using canary inputs. Findings now carry CWE and `likely` or `confirmed`.
- `evals/build_bench.py`, `evals/bench.py` (60 real fixes, 63 ordinary commits, six ecosystems) and `evals/xbow_hunt.py`.

## 0.6.1
- Tested `sentinel:spot` in live Claude Code sessions. Fixes from that: the scripts are now required and reported on a `Ran:` line; the verdict for a finished check with findings is `at-risk`, and `incomplete` replaces `blocked` for a check that could not finish; the skill must never print `TYPESAFE_API_KEY`.
- SQL built from strings is now a risky-line rule, not only a place to read (167 test lines).

## 0.6.0
- Jev triage: `jev_triage.py` asks Jev the 22 questions about each changed hunk, with secrets masked and secret files never sent. Found 9 of 10 undone CVE fixes; the line rules found 0.
- Claude Code hook before `git commit`, `git push` and `gh pr create`: Jev plus the line rules, warn by default, `sentinel:mode` for off, warn or block. Falls back to the line rules without a key and never blocks on Jev being down.
- `sentinel:help`, `sentinel:mode`, and one output contract for every action (findings, verdict, level).

## 0.5.0
- Checklist grows to 22 questions: model output trusted as code (19), other ways around an access check (20), sessions that outlive logout and account-revealing login errors (21), interception and flooding (22). Rows 6, 8 and 10 now cover frontend env secrets, stack traces, retrieval poisoning and AI cost caps.
- 12 new risky-line rules and 31 test lines (159 in total).
- Site: install tabs keep their height, more answers.

## 0.4.0
- Actions: `sentinel:spot`, `sweep`, `watch`, `scout`, `trace`, `alert`, `guard` and `secure`, as Claude Code slash commands and as named triggers in the skill. `secure` is the only action that edits, and never commits.
- Install tested on Codex (plugin marketplace) and OpenCode; Cursor path checked against its code.
- `outside.sh`: exact-match ownership gate, stricter domain and subdomain checks (`tests/outside_guard.sh`).
- Site: actions, a short history of the word, drifting dithered smoke behind the head.

## 0.3.0
- `outside.sh`: passive outside check of a domain you own (DNS, SPF, DMARC, certificate-log subdomains, dangling CNAMEs, HTTPS redirect, TLS expiry, headers, leftover paths), ranked high, medium, low. Refuses domains not listed as owned and marks DNS as not checked when it cannot be reached.
- Install tested on Gemini CLI and Copilot CLI.
- Site: per-agent install tabs, header above the hero, pattern scan explained.

## 0.2.2
- GitHub Pages site (React, Tailwind, shadcn/ui) in `site/`.
- `evals/`: real-bug test on 10 public CVE fixes with method, scripts and honest result.

## 0.2.1
- CI: runs the SQL and 128-case tests and checks the JSON manifests on every push and pull request.
- Plugin metadata: author, homepage, repository, keywords, license holder.

## 0.2.0
- History mode and `history.sh`: shared surfaces touched, recent security or revert commits per file, reverts and last week's merges.
- `risk.tsv`: unsafe-looking lines for infra, roles, authentication, tokens, AI prompts, unsafe HTML and forms, with an optional "unless" column for safe forms.
- `tests/run_cases.sh`: 128 unsafe and safe example lines; fails on a miss, a false alarm or a broken regex.
- Wider SQL search for Node and Python, with `tests/sql_patterns.sh`.
- Scripts skip build output folders.

## 0.1.0
- First release: 18-question checklist, `checks.sh`, four modes (check a change, sweep, open items, outside view).
