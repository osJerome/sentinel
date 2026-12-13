---
description: Spot problems in a change: run the 22-question check on a diff or PR. Read-only.
argument-hint: [PR number, branch or base]
---

Use the security-assurance skill in **Check a change** mode on: $ARGUMENTS (default: the current branch against the default branch). Read-only. Run `jev_triage.py` (when `TYPESAFE_API_KEY` is set), `checks.sh` and `history.sh` from the skill folder against that base before reading, and report them on the `Ran:` line. Answer every checklist row the change touches as ok, finding or not checked. End with the skill's output format.
