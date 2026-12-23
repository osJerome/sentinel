---
description: Fix one confirmed finding, test first, never commit.
argument-hint: <finding>
---

Fix one confirmed security finding: $ARGUMENTS. This is the only Sentinel action that edits code. Steps: (1) restate the finding as actor, input and path to harm, and stop if you cannot; (2) write a test that fails because of it and run it; (3) make the smallest fix; (4) run the test again plus a nearby legitimate case; (5) show the diff. Never commit or push, never change CI, auth design or secrets without asking, and respect any "do not edit" areas in the project file.
