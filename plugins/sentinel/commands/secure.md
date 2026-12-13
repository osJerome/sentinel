---
description: Secure one confirmed finding: write a failing test, make the smallest fix, show the diff. Never commits.
argument-hint: <finding>
---

Fix one confirmed security finding: $ARGUMENTS. This is the only Sentinel action that edits code, and only because it was asked for. Steps: (1) restate the finding with actor, input and path to harm; if you cannot, stop. (2) Write a test that fails because of it, and run it. (3) Make the smallest fix. (4) Run the test again, plus a nearby legitimate case. (5) Show the diff. Never commit, push or change CI, auth design or secrets without asking. Respect any "do not edit" areas in the project file.
