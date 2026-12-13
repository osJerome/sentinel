#!/usr/bin/env python3
"""Build a triage benchmark from public GitHub security advisories.

For each picked advisory with a single small fix commit: clone at the fix, record the fix hunks (where the
hole was), and keep up to two nearby non-security commits from the same repo as negatives.
Output: <out>/bench.json with, per case, the vulnerable version of each changed file region (the fix undone)
and the benign diffs. Usage: build_bench.py <out_dir> [max_cases] [max_per_ecosystem]
"""
import json, os, re, subprocess, sys
out = sys.argv[1]; MAX = int(sys.argv[2]) if len(sys.argv) > 2 else 40
PER_ECO = int(sys.argv[3]) if len(sys.argv) > 3 else MAX  # cap per ecosystem, for a language mix
def gh(*a):
    r = subprocess.run(["gh", "api", *a], capture_output=True, text=True); return r.stdout if r.returncode == 0 else ""
def sh(cwd, *a):
    return subprocess.run(a, cwd=cwd, capture_output=True, text=True, errors="replace")
SRC = re.compile(r"\.(js|ts|tsx|jsx|mjs|py|php|go|rb|java|kt|cs)$")
SKIP = re.compile(r"(test|spec|__tests__|fixture|mock|\.md$|docs?/|CHANGELOG|vendor/|dist/)", re.I)
seen_cwe, cases = {}, []
for eco in ("npm", "pip", "composer", "go", "rubygems", "maven"):
    for page in (1, 2, 3):
        try: adv = json.loads(gh(f"/advisories?type=reviewed&ecosystem={eco}&per_page=100&page={page}") or "[]")
        except Exception: continue
        for a in adv:
            if len(cases) >= MAX or sum(x["eco"] == eco for x in cases) >= PER_ECO: break
            if a.get("severity") not in ("high", "critical", "medium"): continue
            commits = {m for r in a.get("references", []) if isinstance(r, str) for m in re.findall(r"github\.com/([\w.-]+/[\w.-]+)/commit/([0-9a-f]{40})", r)}
            if len(commits) != 1: continue
            repo, sha = commits.pop()
            cwe = (a.get("cwes") or [{"cwe_id": "?"}])[0]["cwe_id"]
            if seen_cwe.get(cwe, 0) >= 3: continue
            try: c = json.loads(gh(f"repos/{repo}/commits/{sha}") or "{}")
            except Exception: continue
            files = [f for f in c.get("files", []) if SRC.search(f["filename"]) and not SKIP.search(f["filename"])]
            if not files or len(c.get("files", [])) > 5 or not (4 <= c.get("stats", {}).get("total", 0) <= 80): continue
            d = os.path.join(out, "repos", a["ghsa_id"])
            if not os.path.isdir(d):
                os.makedirs(d); sh(d, "git", "init", "-q"); sh(d, "git", "remote", "add", "origin", f"https://github.com/{repo}.git")
                if sh(d, "git", "fetch", "-q", "--depth", "8", "origin", sha).returncode: continue
            src = [f["filename"] for f in files]
            fix = sh(d, "git", "diff", "-U3", "--no-color", f"{sha}^", sha, "--", *src).stdout
            if not fix.strip(): continue
            undo = sh(d, "git", "diff", "-U3", "--no-color", sha, f"{sha}^", "--", *src).stdout  # the change that would reintroduce the hole
            benign = []
            for b in sh(d, "git", "log", "--format=%H %s", "-8", f"{sha}^").stdout.splitlines():
                bsha, msg = b.split(" ", 1)
                if re.search(r"secur|vuln|cve|xss|inject|auth|sanitiz|escape|fix", msg, re.I): continue
                bd = sh(d, "git", "diff", "-U3", "--no-color", f"{bsha}^", bsha, "--", ".").stdout
                bd = "\n".join(bd.split("\n")[:400])
                if bd.strip() and SRC.search(bd.split("\n")[0]):
                    benign.append({"sha": bsha, "msg": msg[:80], "diff": bd})
                if len(benign) >= 2: break
            seen_cwe[cwe] = seen_cwe.get(cwe, 0) + 1
            cases.append({"id": a["ghsa_id"], "eco": eco, "cwe": cwe, "repo": repo, "sha": sha, "files": src, "undo": undo, "benign": benign})
            print(len(cases), a["ghsa_id"], eco, cwe, repo, "benign", len(benign), flush=True)
json.dump(cases, open(os.path.join(out, "bench.json"), "w"))
print("cases", len(cases), "benign diffs", sum(len(c["benign"]) for c in cases))
