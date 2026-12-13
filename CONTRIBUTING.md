# Contributing

1. Add the failing line to `tests/cases.tsv` (`area<TAB>bad|good<TAB>line`).
2. Run `tests/run_cases.sh` and `tests/sql_patterns.sh`; fix `risk.tsv` or `patterns.tsv` until both pass.
3. Run `claude plugin validate .`.
4. Update `CHANGELOG.md`.
