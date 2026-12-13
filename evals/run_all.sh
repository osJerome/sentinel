#!/usr/bin/env bash
# Run everything, in order, and exit non-zero if anything fails.
#   evals/run_all.sh            offline tests only (no key, no network, no device): what CI runs on every push
#   evals/run_all.sh --full     also the triage benchmark and the end-to-end action runs (needs TYPESAFE_API_KEY and
#                               the claude CLI; builds the benchmark if BENCH_DIR is empty; costs money)
# Env: BENCH_DIR (default ~/.cache/sentinel-bench), ACTION_POSITIVES (default 30), ACTION_BENIGN (default 15), ACTION_BUDGET (default 25)
set -uo pipefail
cd "$(dirname "$0")/.." || exit 2
fail=0
for t in tests/*.sh; do
  out=$("$t" 2>&1); rc=$?
  printf '%-34s %s\n' "$t" "$([ $rc = 0 ] && echo ok || echo FAIL)"
  [ $rc = 0 ] || { fail=1; echo "$out" | head -8 | sed 's/^/    /'; }
done
[ "${1:-}" = --full ] || exit $fail
[ -n "${TYPESAFE_API_KEY:-}" ] || { echo "--full needs TYPESAFE_API_KEY"; exit 2; }
B=${BENCH_DIR:-$HOME/.cache/sentinel-bench}; mkdir -p "$B"
[ -f "$B/bench.json" ] || python3 evals/build_bench.py "$B" "${BENCH_CASES:-120}" 20 || exit 2
echo "== triage benchmark"; python3 -I evals/bench.py "$B" ship ship+rules || fail=1
echo "== end-to-end actions"; python3 -I evals/action_eval.py "$B" "${ACTION_POSITIVES:-30}" "${ACTION_BENIGN:-15}" 3 "${ACTION_BUDGET:-25}" || fail=1
exit $fail
