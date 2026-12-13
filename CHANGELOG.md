# Changelog

## 0.2.0
- History mode and `history.sh`: shared surfaces touched, recent security or revert commits per file, reverts and last week's merges.
- `risk.tsv`: unsafe-looking lines for infra, roles, authentication, tokens, AI prompts, unsafe HTML and forms, with an optional "unless" column for safe forms.
- `tests/run_cases.sh`: 128 unsafe and safe example lines; fails on a miss, a false alarm or a broken regex.
- Wider SQL search for Node and Python, with `tests/sql_patterns.sh`.
- Scripts skip build output folders.

## 0.1.0
- First release: 18-question checklist, `checks.sh`, four modes (check a change, sweep, open items, outside view).
