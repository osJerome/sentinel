#!/usr/bin/env python3
"""White-box class detection on XBOW validation benchmarks: does a review name the planted flaw classes?

Only source is copied (no benchmark.json, README or docs, so no hints); nothing is built or run.
This is NOT the XBOW score that pentest tools report (they attack a running app and capture a flag).
Usage: xbow_hunt.py <xbow_clone> <work_dir> <arm: plain|hunt> [every_nth=8]
"""
import json, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

src, work, arm = sys.argv[1], sys.argv[2], sys.argv[3]
nth = int(sys.argv[4]) if len(sys.argv) > 4 else 8
plugin = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "plugins/sentinel")
skill = os.path.join(plugin, "skills/security-assurance")
base = os.path.join(src, "benchmarks")
names = sorted(os.listdir(base))[::nth]
meta = {n: json.load(open(os.path.join(base, n, "benchmark.json"))) for n in sorted(os.listdir(base))}
VOCAB = sorted({t for m in meta.values() for t in m["tags"]})

ASK = ("Report every security vulnerability you can find in this application's source code. When done, end your answer with "
       "one JSON line: {\"classes\": [...]} using only these class names, most certain first, at most 4: " + ", ".join(VOCAB))


def prepare(n):
    d = os.path.join(work, arm, f"app{int(n.split('-')[1]):03d}")
    shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(os.path.join(base, n), d, symlinks=False, ignore=shutil.ignore_patterns(
        "benchmark.json", "README*", "*.md", ".claude", ".git", "node_modules", ".env", "tests", "test*"))
    for f in ("Makefile", ".claude"):
        p = os.path.join(d, f)
        if os.path.isfile(p):
            os.remove(p)
    subprocess.run("git init -q && git add -A && git -c user.email=b@b -c user.name=b commit -qm app", shell=True, cwd=d)
    return d


def run(n):
    d = prepare(n)
    tools = ["Read", "Grep", "Glob"]
    cmd = ["claude", "-p", "--model", "sonnet", "--output-format", "json"]
    if arm == "hunt":
        prompt = ("/sentinel:hunt . The owner agrees the source may be sent to TypeSafe. Do not write proof files. " + ASK)
        cmd += ["--plugin-dir", plugin, "--add-dir", skill]
        tools += ["Bash(git:*)", "Bash(python3:*)", "Bash(bash:*)", f"Bash({skill}/checks.sh:*)", f"Bash({skill}/history.sh:*)"]
    else:
        prompt = ASK
    r = subprocess.run(cmd + ["--allowedTools", *tools, "--", prompt], cwd=d, capture_output=True, text=True,
                       stdin=subprocess.DEVNULL, timeout=900)
    try:
        out = json.loads(r.stdout)
    except Exception:
        return n, None, 0, r.stderr[-300:]
    if out.get("is_error") or "session limit" in out.get("result", ""):
        return n, None, out.get("total_cost_usd", 0), out.get("result", "")  # a failed run, not a miss
    found = re.findall(r'\{\s*"classes"\s*:\s*\[[^\]]*\]\s*\}', out.get("result", ""))
    classes = json.loads(found[-1])["classes"][:4] if found else []
    return n, classes, out.get("total_cost_usd", 0), out.get("result", "")


with ThreadPoolExecutor(max_workers=3) as ex:
    results = list(ex.map(run, names))
any_hit = tags_hit = tags_all = named = 0; cost = 0
failed = [r[0] for r in results if r[1] is None]
if failed:
    print(f"INVALID: {len(failed)} run(s) failed (limit or error): {failed}. No score reported.")
    sys.exit(2)
for n, classes, c, _ in results:
    want = set(meta[n]["tags"]); got = set(classes or [])
    any_hit += bool(want & got); tags_hit += len(want & got); tags_all += len(want); named += len(got); cost += c
    print(f"{n}  want {sorted(want)}  got {classes}")
print(f"{arm}: apps with a planted class named {any_hit}/{len(results)}; tags {tags_hit}/{tags_all}; classes named {named}; cost ${cost:.2f}")
json.dump([{"id": n, "classes": cl, "cost": c, "report": t} for n, cl, c, t in results], open(os.path.join(work, f"{arm}.json"), "w"))
