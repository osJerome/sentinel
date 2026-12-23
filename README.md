# Sentinel

[![ci](https://github.com/osJerome/sentinel/actions/workflows/ci.yml/badge.svg)](https://github.com/osJerome/sentinel/actions/workflows/ci.yml)
![license](https://img.shields.io/badge/license-MIT-green)
![skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-blue)
![agents](https://img.shields.io/badge/works_with-Claude_Code_%7C_Codex_%7C_Gemini_%7C_Copilot_%7C_OpenCode-lightgrey)

Security review for AI coding agents. Sentinel checks each change against 22 questions, flags risky lines, reads git history to find what broke, and looks at your domain from outside. It is read-only: it points at problems and leaves the fixes to you.

Site: https://osjerome.github.io/sentinel/

## Actions

| Action | Does |
| --- | --- |
| `sentinel:spot` | Spot problems in a change (22-question check) |
| `sentinel:sweep` | Sweep one area |
| `sentinel:hunt` | Find holes across a whole app: map entry points, rank the code, investigate by class, chain and prove |
| `sentinel:watch` | Re-check known open holes |
| `sentinel:scout` | Look at a domain you own from outside |
| `sentinel:trace` | Trace what broke, through git history |
| `sentinel:alert` | Only the findings that need action now, in plain words |
| `sentinel:guard` | Blast radius and rollback before a risky push |
| `sentinel:verify` | Run what you changed against your local app over HTTP and in a browser: normal use, edge cases, access and unsafe input, with evidence. Mobile screens run on one Android emulator or iOS simulator (`mobile.sh`: launch, UI text, deep links, screenshots, log secret scan, build-flag audit). Loopback only; reads only unless you confirm test data; physical phones are refused. With `probe.py --staging`, the same HTTP cases can run against a staging host you list: https only, never prod-looking names, no deletes, every change has an undo step. |
| `sentinel:prove` | Prove a finding with a local proof-of-concept test, using canary inputs; a finding is `confirmed` only when the proof shows the harm. Never touches deployed systems. |
| `sentinel:secure` | Fix one confirmed finding, test first, never commits (the only action that edits) |
| `sentinel:skills` | Check installed agent skills before they run: known malicious-skill markers, decode-then-run helpers, fetch-and-run, setup scripts the agent is told to run without asking. A hook refuses to run code from a skill with a HIGH finding. |
| `sentinel:mode` | Set the commit hook to `off`, `warn` (default) or `block` for this repo |
| `sentinel:help` | List the actions |

Every action ends with findings as `P1 path:line — issue (row N, CWE-NNN, likely|confirmed)`, then `Verdict: clear \| at-risk \| incomplete` and `Level: N/5`.

In Claude Code they are slash commands (`/sentinel:spot`). In other agents, ask by name: "sentinel:spot this PR".

## Features

| Mode | What it does |
| --- | --- |
| Check a change | Runs 22 questions against a diff or PR. Every question ends as ok, finding or not checked. |
| Sweep an area | Follows one area from input to effect, then lists what it did not read. |
| Open items | Re-checks known holes against today's code. A closed PR doesn't count as fixed. |
| Outside view | `outside.sh` checks a domain you own: DNS, SPF and DMARC, certificate-log subdomains, dangling CNAMEs, TLS expiry, security headers, leftover debug paths. Findings ranked high, medium, low. |
| History | Finds the change that broke production, including ones that look unrelated, and the debt behind it. |

Scripts, all read-only:

| Script | Job |
| --- | --- |
| `checks.sh` | Flags risky changed lines (`risk.tsv`) and lists places to read per question (`patterns.tsv`). |
| `history.sh` | Shared surfaces a change touches, recent security or revert commits per file, last week's merges. |
| `outside.sh` | Passive outside check of a domain you own. Refuses domains not listed as owned. Sends the domain name to crt.sh. |

## Jev (optional)

Sentinel can ask [Jev](https://typesafe.ai), TypeSafe's fast yes/no model, the 22 questions about every changed hunk in about half a second.

- **Commit hook (Claude Code):** before `git commit`, `git push` and `gh pr create`, the plugin's hook scores the change with Jev and runs the line rules. Flagged rows go to the agent to read first. `sentinel:mode` sets `warn` (default), `block` or `off`. It never blocks when Jev is unreachable.
- **Any agent:** `jev_triage.py [--staged | base]` in the skill folder does the same from a terminal.
- **Setup:** `export TYPESAFE_API_KEY=...` in the shell that starts your agent (see `INSTALL.md`). Without a key, Sentinel uses the line rules only.
- **Privacy:** each hunk is sent to TypeSafe. Strings that look like secrets are masked first, and `.env`, key and credential files are never sent.

Tested on the same material as the line rules (`evals/jev_eval.py`):

| | Undone real CVE fixes found | Risky single lines flagged | Safe lines wrongly flagged |
| --- | --- | --- | --- |
| Jev, threshold 0.5 | 9 / 10 | 88 / 96 | 23 / 63 |
| Line rules | 0 / 10 | 96 / 96 | 0 / 63 |

On a larger held-out set (30 real fixes run backwards and 28 ordinary commits from the same repos, six ecosystems), the current Jev scoring flags 76% of holes and 21% of ordinary commits; the line rules flag 3%. Method in `evals/README.md`.

Jev finds real holes the rules miss; the rules are precise on patterns they know. Sentinel runs both. Jev's flags are leads, not findings.

## Install

| Agent | Command | Tested |
| --- | --- | --- |
| Claude Code | `/plugin marketplace add osJerome/sentinel` then `/plugin install sentinel@sentinel` | Yes |
| Gemini CLI | `gemini skills install https://github.com/osJerome/sentinel --path plugins/sentinel/skills/security-assurance` | Yes |
| Codex | `codex plugin marketplace add osJerome/sentinel` then `codex plugin add sentinel@sentinel` | Yes |
| Copilot CLI | Copy the skill folder into `~/.agents/skills` (see `INSTALL.md`) | Yes |
| OpenCode | Same as Copilot CLI | Yes |
| Cursor | Copy the skill folder into `~/.cursor/skills` | Path checked, not run |

Then ask: "security check this PR", "is this safe", "what broke", "what can a stranger see about example.com".

## Fit it to your project

Add `.claude/security-assurance/project.md` (see `example/project.md`): known-issue files, audit command, areas not to edit, and an `Owned domains:` line for the outside view. Add `.claude/security-assurance/patterns.tsv` for extra searches.

## Tests

| Test | What it proves |
| --- | --- |
| `tests/run_cases.sh` | 167 risky and safe lines across infra, roles, auth, tokens, AI prompts, HTML, forms and SQL. Every risky line is flagged in its own area, every safe line nowhere. |
| `tests/sql_patterns.sh` | SQL built from strings in PHP, Node and Python is flagged; bound parameters are not. |
| `tests/outside_headers.sh` | The outside check's header findings and counts. |
| `tests/jev_offline.sh` | Secrets are masked and secret files are never sent to Jev; the hook stays quiet on other commands and falls back to the line rules without a key. |
| `evals/bench.py` | Triage recall and false alarms on 60 real fixes plus 63 ordinary commits (`build_bench.py` builds the set). |
| `evals/xbow_hunt.py` | White-box check: does a review name the planted flaws in XBOW validation apps? |
| `evals/jev_eval.py` | Jev against the line rules on the 167 test lines and the 10 CVE cases. Needs a key. |
| `tests/verify_guard.sh` | The verify tools reach loopback only, read only by default, never follow redirects and mask secrets. |
| `tests/staging_guard.sh` | Staging runs only to listed https hosts, never prod-looking names, never DELETE, every change undone (also after a failed check), tokens never printed. A fake network, nothing real is contacted. |
| `tests/mobile_guard.sh` | `mobile.sh` refuses physical phones and a second emulator, validates names and urls, masks secrets and reads build flags (fake `adb`, no device needed). |
| `tests/outside_guard.sh` | The outside check refuses domains not listed exactly (a listed subdomain does not authorize its parent) and names that could be read as options. |
| `evals/` | Real-fix test: 10 public CVE fixes undone, reviewed with and without Sentinel. Both found 10/10, so it does not yet show Sentinel finds more. |

## Limits

- It is a checklist an agent follows, not a lock. Anything that must never regress needs a test in CI.
- The search scripts read one line at a time and miss flaws spread over several lines.
- `outside.sh` is passive and partial. It does not scan ports. Use maintained tools such as `testssl.sh` or `nuclei` for a full external test, with the owner's approval.

## License

MIT
