# Changelog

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
