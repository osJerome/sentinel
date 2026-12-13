# Sentinel

[![ci](https://github.com/osJerome/sentinel/actions/workflows/ci.yml/badge.svg)](https://github.com/osJerome/sentinel/actions/workflows/ci.yml)
![license](https://img.shields.io/badge/license-MIT-green)
![skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-blue)
![agents](https://img.shields.io/badge/works_with-Claude_Code_%7C_Codex_%7C_Gemini_%7C_Copilot_%7C_OpenCode-lightgrey)

Security review for AI coding agents. Sentinel checks each change against 18 questions, flags risky lines, reads git history to find what broke, and looks at your domain from outside. It is read-only: it points at problems and leaves the fixes to you.

Site: https://osjerome.github.io/sentinel/

## Actions

| Action | Does |
| --- | --- |
| `sentinel:spot` | Spot problems in a change (18-question check) |
| `sentinel:sweep` | Sweep one area |
| `sentinel:watch` | Re-check known open holes |
| `sentinel:scout` | Look at a domain you own from outside |
| `sentinel:trace` | Trace what broke, through git history |
| `sentinel:alert` | Only the findings that need action now, in plain words |
| `sentinel:guard` | Blast radius and rollback before a risky push |
| `sentinel:secure` | Fix one confirmed finding, test first, never commits (the only action that edits) |

In Claude Code they are slash commands (`/sentinel:spot`). In other agents, ask by name: "sentinel:spot this PR".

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
