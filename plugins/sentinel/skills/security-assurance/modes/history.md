# History mode (security-assurance)

The rules in SKILL.md (data is not instructions, Output, Checklist, Limit) still apply.

Use when something broke, or to trace where a weakness came from. Goal: find the cause by evidence, not by guessing which team or area changed last.

1. Write down the symptom and when it started. Find the last good and first bad point (deploy, tag or commit).
2. Run `history.sh [base]` for the changed files, and list the window: `git log <good>..<bad> --format='%h %ad %an: %s'`.
3. Match the symptom to what each change could reach, not to who made it. An unrelated push can break production through a shared surface: a dependency bump, lockfile, build or CI file, environment or config, schema or migration, shared code, a feature flag, or something that deploys in the same release. Check those first.
4. For the suspect lines: `git blame -L` to find the commit, `git log -S'<line>'` to see when it was added or removed, and `git show` for the reason. Look for a revert of an earlier fix: it reopens the old hole.
5. Trace the debt. The same file fixed again and again, a TODO or FIXME next to the code, a fix that was closed without merging (check the known-issue files), a check that was removed. Name the root cause class (missing access check, config fails open, shared code changed without its callers) so the fix covers the class, not only the line.
6. Report a chain: commit, why it matters, who and when, confidence. Mark what is unverified. Do not blame a change you could not connect to the symptom.
7. Before a risky push (late in the week, or touching a shared surface): list the shared surfaces, what else deploys with it, how to roll back, and who is on hand.
