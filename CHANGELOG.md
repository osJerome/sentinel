# Changelog

## 0.2.2
- GitHub Pages site (React, Tailwind, shadcn/ui) in `site/`.
- `evals/`: real-bug test on 10 public CVE fixes with method, scripts and honest result.

## 0.2.1
- CI: runs the SQL and 128-case tests and checks the JSON manifests on every push and pull request.
- Plugin metadata: author, homepage, repository, keywords, license holder.

## 0.2.0
- History mode and `history.sh`: shared surfaces touched, recent security or revert commits per file, reverts and last week's merges.
- `risk.tsv`: unsafe-looking lines for infra, roles, authentication, tokens, AI prompts, unsafe HTML and forms, with an optional "unless" column for safe forms.
- `tests/run_cases.sh`: 128 unsafe and safe example lines; fails on a miss, a false alarm or a broken regex.
- Wider SQL search for Node and Python, with `tests/sql_patterns.sh`.
- Scripts skip build output folders.

## 0.1.0
- First release: 18-question checklist, `checks.sh`, four modes (check a change, sweep, open items, outside view).
