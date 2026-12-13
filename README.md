# Sentinel

[![ci](https://github.com/osJerome/sentinel/actions/workflows/ci.yml/badge.svg)](https://github.com/osJerome/sentinel/actions/workflows/ci.yml)
![license](https://img.shields.io/badge/license-MIT-green)
![skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-blue)
![agents](https://img.shields.io/badge/works_with-Claude_Code_%7C_Gemini_CLI_%7C_Copilot_CLI-lightgrey)

Security review for AI coding agents. Sentinel checks each change against 18 questions, flags risky lines, reads git history to find what broke, and looks at your domain from outside. It is read-only: it points at problems and leaves the fixes to you.

Site: https://osjerome.github.io/sentinel/

## Features

| Mode | What it does |
| --- | --- |
| Check a change | Runs 18 questions against a diff or PR. Every question ends as ok, finding or not checked. |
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

## Install

| Agent | Command | Tested |
| --- | --- | --- |
| Claude Code | `/plugin marketplace add osJerome/sentinel` then `/plugin install sentinel@sentinel` | Yes |
| Gemini CLI | `gemini skills install https://github.com/osJerome/sentinel --path plugins/sentinel/skills/security-assurance` | Yes |
| Copilot CLI | Copy the skill folder into `~/.agents/skills` (see `INSTALL.md`) | Yes |
| OpenCode, Codex, Cursor | See `INSTALL.md` | Not yet |

Then ask: "security check this PR", "is this safe", "what broke", "what can a stranger see about example.com".

## Fit it to your project

Add `.claude/security-assurance/project.md` (see `example/project.md`): known-issue files, audit command, areas not to edit, and an `Owned domains:` line for the outside view. Add `.claude/security-assurance/patterns.tsv` for extra searches.

## Tests

| Test | What it proves |
| --- | --- |
| `tests/run_cases.sh` | 128 risky and safe lines across infra, roles, auth, tokens, AI prompts, HTML and forms. Every risky line is flagged in its own area, every safe line nowhere. |
| `tests/sql_patterns.sh` | SQL built from strings in PHP, Node and Python is flagged; bound parameters are not. |
| `tests/outside_headers.sh` | The outside check's header findings and counts. |
| `tests/outside_guard.sh` | The outside check refuses domains not listed exactly (a listed subdomain does not authorize its parent) and names that could be read as options. |
| `evals/` | Real-fix test: 10 public CVE fixes undone, reviewed with and without Sentinel. Both found 10/10, so it does not yet show Sentinel finds more. |

## Limits

- It is a checklist an agent follows, not a lock. Anything that must never regress needs a test in CI.
- The search scripts read one line at a time and miss flaws spread over several lines.
- `outside.sh` is passive and partial. It does not scan ports. Use maintained tools such as `testssl.sh` or `nuclei` for a full external test, with the owner's approval.

## License

MIT
