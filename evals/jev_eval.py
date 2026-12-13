#!/usr/bin/env python3
"""Compare Jev triage with the line rules (risk.tsv).

Part 1: every line in tests/cases.tsv as its own one-line change. A risky line should get at least one
row at or above the threshold; a safe line should get none.
Part 2 (optional): CVE case repos built by setup_cases.py, with the fix undone in the working tree.
Pass the folder that holds truth.json. A case counts as found when a flagged hunk overlaps the undone fix.

Usage: TYPESAFE_API_KEY=... evals/jev_eval.py [cases_dir]
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
skill = os.path.join(root, "plugins/sentinel/skills/security-assurance")
sys.path.insert(0, skill)
import jev_triage as j  # noqa: E402

TH = j.THRESHOLD
rules = []
for l in open(os.path.join(skill, "risk.tsv")):
    parts = l.rstrip("\n").split("\t")
    if len(parts) >= 2:
        rules.append((parts[1], parts[2] if len(parts) > 2 else ""))


def rule_hit(text):
    for line in text.split("\n"):
        for pat, unless in rules:
            if subprocess.run(["grep", "-Eq", "-e", pat], input=line, text=True).returncode == 0 and not (
                unless and subprocess.run(["grep", "-Eq", "-e", unless], input=line, text=True).returncode == 0):
                return True
    return False


cases = [l.rstrip("\n").split("\t", 2) for l in open(os.path.join(root, "tests/cases.tsv")) if l.strip()]
with ThreadPoolExecutor(max_workers=8) as ex:
    scores = list(ex.map(lambda c: j.ask(f"File: change (one line)\n+{j.mask(c[2])}"), cases))
res = {"jev": {"bad": 0, "good": 0}, "rules": {"bad": 0, "good": 0}}
n = {"bad": 0, "good": 0}
misses = []
for (area, kind, line), s in zip(cases, scores):
    n[kind] += 1
    jev = max(p for r, p in s.items() if r != 12) >= TH
    rule = rule_hit(line)
    ok_j = jev if kind == "bad" else not jev
    res["jev"][kind] += ok_j
    res["rules"][kind] += rule if kind == "bad" else not rule
    if not ok_j:
        misses.append((kind, area, line, round(max(s.values()), 2)))
print(f"Part 1: {n['bad']} risky and {n['good']} safe lines, threshold {TH}")
for who in ("jev", "rules"):
    print(f"  {who:5}  risky flagged {res[who]['bad']}/{n['bad']}   safe left alone {res[who]['good']}/{n['good']}")
print("  Jev mistakes:")
for m in misses:
    print("   ", m)

if len(sys.argv) > 1:
    cdir = sys.argv[1]
    truth = json.load(open(os.path.join(cdir, "truth.json")))
    found = {"jev": 0, "rules": 0}
    for cid, t in sorted(truth.items()):
        d = t["dir"]
        diff = subprocess.run(["git", "-C", d, "diff", "-U3", "--no-color"], capture_output=True, text=True).stdout
        hunks, f, cur, start = [], None, [], 0
        for l in diff.split("\n") + ["diff --git end"]:
            if l.startswith("diff --git") or l.startswith("@@"):
                if f and cur:
                    hunks.append((f, start, "\n".join(cur)))
                cur = []
                if l.startswith("@@"):
                    cur = [l]; start = int(re.match(r"@@ -\d+(?:,\d+)? \+(\d+)", l)[1])
            elif l.startswith("+++ "):
                f = l[6:] if l.startswith("+++ b/") else None
            elif cur:
                cur.append(l)
        def near(f, s):
            return any(f == tf and abs(s - a) < 60 for tf, a, b in t["ranges"])
        rel = [h for h in hunks if near(h[0], h[1])]
        js = [j.ask(f"File: {h[0]} (from line {h[1]})\n{j.mask(h[2])}") for h in rel]
        hit_j = any(max(p for r, p in s.items() if r != 12) >= TH for s in js)
        hit_r = any(rule_hit("\n".join(x[1:] for x in h[2].split("\n") if x.startswith("+"))) for h in rel)
        found["jev"] += hit_j; found["rules"] += hit_r
        top = sorted(((p, r) for s in js for r, p in s.items()), reverse=True)[:2]
        print(f"  {cid} {t['cwe']:8} jev={'Y' if hit_j else 'n'} rules={'Y' if hit_r else 'n'}  top rows {[(r, round(p, 2)) for p, r in top]}")
    print(f"Part 2: undone CVE fixes flagged  jev {found['jev']}/{len(truth)}   rules {found['rules']}/{len(truth)}")
