---
description: List Sentinel's actions, the commit hook mode and how Jev is used.
---

Print this, then stop:

```
Sentinel actions
  /sentinel:spot [PR|base]     check a change against 22 questions
  /sentinel:sweep <area>       review one area end to end
  /sentinel:hunt [folder]      find holes across the whole app, then prove them
  /sentinel:watch [file]       re-check known open holes
  /sentinel:scout <domain>     outside view of a domain you own
  /sentinel:trace <symptom>    find what broke, through git history
  /sentinel:alert [target]     only what needs action now, in plain words
  /sentinel:guard [base]       blast radius and rollback before a risky push
  /sentinel:verify [url]       run what you changed on your local app (HTTP, browser, emulator)
  /sentinel:prove <finding>    prove a finding with a local proof-of-concept test
  /sentinel:secure <finding>   fix one confirmed finding, test first, no commit
  /sentinel:skills [folder]    check installed skills before they run
  /sentinel:mode [off|warn|block]  commit hook strictness (default warn)
  /sentinel:help               this list

Every action ends with:  Verdict: clear | at-risk | incomplete   Level: N/5
Jev: set TYPESAFE_API_KEY to score each changed hunk before commit and push.
```

Then add one line with the current hook mode (read `.claude/security-assurance/mode`, default `warn`) and whether `TYPESAFE_API_KEY` is set (yes or no, never its value).
