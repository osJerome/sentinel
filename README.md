# Sentinel

[![ci](https://github.com/osJerome/sentinel/actions/workflows/ci.yml/badge.svg)](https://github.com/osJerome/sentinel/actions/workflows/ci.yml)
![license](https://img.shields.io/badge/license-MIT-green)
![skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-blue)
![agents](https://img.shields.io/badge/works_with-Claude_Code_%7C_Codex_%7C_Gemini_%7C_Copilot_%7C_OpenCode-lightgrey)

Sentinel is a read-only security review for AI coding agents that checks changes against 22 questions, flags risky lines, traces breakages through git history and inspects your domain from outside.

Site: https://osjerome.github.io/sentinel/

## Actions

| Action | Does |
| --- | --- |
| `sentinel:spot` | Checks a change against 22 questions. |
| `sentinel:sweep` | Sweeps one area. |
| `sentinel:hunt` | Maps entry points, ranks the code, investigates by class, then chains and proves leads across a whole app. |
| `sentinel:watch` | Re-checks known open holes. |
| `sentinel:scout` | Looks at a domain you own from outside. |
| `sentinel:trace` | Traces what broke through git history. |
| `sentinel:alert` | Reports only the findings that need action now, in plain words. |
| `sentinel:guard` | Shows blast radius and rollback before a risky push. |
| `sentinel:verify` | Runs your change against your local app over HTTP, in a browser and on one Android emulator or iOS simulator (`mobile.sh`), loopback only, reads only unless you confirm test data, and refuses physical phones. |
| `sentinel:prove` | Confirms a finding only when a local proof-of-concept test with canary inputs shows the harm, and never touches deployed systems. |
| `sentinel:secure` | Fixes one confirmed finding, test first, and never commits (the only action that edits). |
| `sentinel:skills` | Checks installed agent skills for malicious-skill markers, decode-then-run helpers, fetch-and-run and unasked setup scripts, and a hook refuses code from a skill with a HIGH finding. |
| `sentinel:mode` | Sets the commit hook to `off`, `warn` (default) or `block` for this repo. |
| `sentinel:help` | Lists the actions. |

With `probe.py --staging`, verify can run the same HTTP cases against listed staging hosts: https only, no prod-looking names, no deletes, and an undo step for every change.

Every action ends with findings as `P1 path:line — issue (row N, CWE-NNN, likely|confirmed)`, then `Verdict: clear \| at-risk \| incomplete` and `Level: N/5`.

In Claude Code they are slash commands (`/sentinel:spot`), and in other agents you ask by name ("sentinel:spot this PR").

## Features

| Mode | What it does |
| --- | --- |
| Check a change | Runs 22 questions against a diff or PR, each ending as ok, finding or not checked. |
| Sweep an area | Follows one area from input to effect and lists what it did not read. |
| Open items | Re-checks known holes against today's code, and a closed PR does not count as fixed. |
| Outside view | `outside.sh` checks a domain you own (DNS, SPF and DMARC, certificate-log subdomains, dangling CNAMEs, TLS expiry, security headers, leftover debug paths) and ranks findings high, medium, low. |
| History | Finds the change that broke production, including unrelated-looking ones, and the debt behind it. |

Scripts, all read-only:

| Script | Job |
| --- | --- |
| `checks.sh` | Flags risky changed lines (`risk.tsv`) and lists places to read per question (`patterns.tsv`). |
| `history.sh` | Lists shared surfaces a change touches, recent security or revert commits per file, and last week's merges. |
| `outside.sh` | Checks a domain you own passively, refuses unlisted domains, and sends the domain name to crt.sh. |

## Jev (optional)

[Jev](https://typesafe.ai) is TypeSafe's fast yes/no model, and Sentinel asks it the 22 questions about every changed hunk in about half a second.

- **Commit hook (Claude Code):** before `git commit`, `git push` and `gh pr create`, the hook scores the change with Jev, runs the line rules and sends flagged rows to the agent to read first.
- `sentinel:mode` sets `warn` (default), `block` or `off`, and the hook never blocks when Jev is unreachable.
- **Any agent:** `jev_triage.py [--staged | base]` in the skill folder does the same from a terminal.
- **Setup:** `export TYPESAFE_API_KEY=...` in the shell that starts your agent (see `INSTALL.md`), and without a key Sentinel uses the line rules only.
- **Privacy:** each hunk is sent to TypeSafe with secret-looking strings masked, and `.env`, key and credential files are never sent.

Tested on the same material as the line rules (`evals/jev_eval.py`):

| | Undone real CVE fixes found | Risky single lines flagged | Safe lines wrongly flagged |
| --- | --- | --- | --- |
| Jev, threshold 0.5 | 9 / 10 | 88 / 96 | 23 / 63 |
| Line rules | 0 / 10 | 96 / 96 | 0 / 63 |

On a larger held-out set (30 real fixes run backwards and 28 ordinary commits from six ecosystems), current Jev scoring flags 76% of holes and 21% of ordinary commits, and the line rules flag 3% (method in `evals/README.md`).

Jev finds real holes the rules miss, the rules are precise on known patterns, Sentinel runs both, and Jev's flags are leads, not findings.

## Install

| Agent | Command | Tested |
| --- | --- | --- |
| Claude Code | `/plugin marketplace add osJerome/sentinel` then `/plugin install sentinel@sentinel` | Yes |
| Gemini CLI | `gemini skills install https://github.com/osJerome/sentinel --path plugins/sentinel/skills/security-assurance` | Yes |
| Codex | `codex plugin marketplace add osJerome/sentinel` then `codex plugin add sentinel@sentinel` | Yes |
| Copilot CLI | Copy the skill folder into `~/.agents/skills` (see `INSTALL.md`). | Yes |
| OpenCode | Same as Copilot CLI. | Yes |
| Cursor | Copy the skill folder into `~/.cursor/skills`. | Path checked, not run |

Then ask: "security check this PR", "is this safe", "what broke", "what can a stranger see about example.com".

## Fit it to your project

Add `.claude/security-assurance/project.md` (see `example/project.md`) with known-issue files, audit command, areas not to edit and an `Owned domains:` line, and add `.claude/security-assurance/patterns.tsv` for extra searches.

## Tests

| Test | What it proves |
| --- | --- |
| `tests/run_cases.sh` | Flags every one of 167 risky lines in its own area and no safe line. |
| `tests/sql_patterns.sh` | Flags SQL built from strings in PHP, Node and Python and not bound parameters. |
| `tests/outside_headers.sh` | Checks the outside check's header findings and counts. |
| `tests/jev_offline.sh` | Masks secrets, never sends secret files to Jev, stays quiet on other commands and falls back to line rules without a key. |
| `evals/bench.py` | Measures triage recall and false alarms on 60 real fixes plus 63 ordinary commits (`build_bench.py` builds the set). |
| `evals/xbow_hunt.py` | Checks whether a review names the planted flaws in XBOW validation apps. |
| `evals/jev_eval.py` | Compares Jev with the line rules on the 167 test lines and 10 CVE cases, and needs a key. |
| `tests/verify_guard.sh` | Checks that verify tools reach loopback only, read only by default, never follow redirects and mask secrets. |
| `tests/staging_guard.sh` | Checks that staging runs only to listed https hosts, never prod-looking names or DELETE, always undoes changes (also after a failed check) and never prints tokens, on a fake network. |
| `tests/mobile_guard.sh` | Checks that `mobile.sh` refuses physical phones and a second emulator, validates names and urls, masks secrets and reads build flags, with a fake `adb`. |
| `tests/outside_guard.sh` | Checks that the outside check refuses domains not listed exactly (a listed subdomain does not authorize its parent) and names that could be read as options. |
| `evals/` | Undoes 10 public CVE fixes and reviews them with and without Sentinel, where both found 10/10, so it does not yet show Sentinel finds more. |

## Limits

- It is a checklist an agent follows, not a lock, so anything that must never regress needs a CI test.
- The search scripts read one line at a time and miss flaws spread over several lines.
- `outside.sh` is passive and partial, scans no ports, and a full external test needs maintained tools such as `testssl.sh` or `nuclei` with the owner's approval.

## License

MIT
