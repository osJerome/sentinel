#!/usr/bin/env python3
"""End to end: run /sentinel:spot in a real Claude Code session on real fixed projects and score the report.

For each case in bench.json (built by build_bench.py): baseline branch `main` = the project at the fix (positive)
or just before an ordinary commit (benign); branch `change` = the same project with the hole reintroduced
(positive) or with the ordinary commit applied (benign). The session runs `/sentinel:spot main`.
Positive hit: a P0 to P2 finding names a file the change touched.  Benign false alarm: any P0 or P1 finding.
Contract: the report has a Ran: line, a Verdict (clear | at-risk | incomplete) and Level N/5.

Usage: TYPESAFE_API_KEY=... action_eval.py <bench_dir> <n_positive> <n_benign> [workers=3] [max_cost_usd=25]
Results are appended to <bench_dir>/action_results.jsonl, so an interrupted run resumes where it stopped.
"""
import json, os, re, shutil, subprocess, sys, tarfile, io
from concurrent.futures import ThreadPoolExecutor

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
plugin = os.path.join(root, "plugins/sentinel")
skill = os.path.join(plugin, "skills/security-assurance")
bdir, npos, nben = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
workers = int(sys.argv[4]) if len(sys.argv) > 4 else 3
budget = float(sys.argv[5]) if len(sys.argv) > 5 else 25.0
cases = json.load(open(os.path.join(bdir, "bench.json")))
res_path = os.path.join(bdir, "action_results.jsonl")
done = {json.loads(l)["key"]: json.loads(l) for l in open(res_path)} if os.path.exists(res_path) else {}
MAX_TREE = 600_000_000  # read limit for git archive; only small text files are extracted
BINARY = re.compile(r"\.(png|jpe?g|gif|ico|webp|svg|pdf|zip|gz|tgz|jar|war|so|dll|dylib|exe|bin|woff2?|ttf|eot|mp[34]|mov|class|pyc|lock|map|min\.js)$", re.I)


def sh(cwd, *a, inp=None):
    return subprocess.run(a, cwd=cwd, capture_output=True, text=True, errors="replace", input=inp)


def tree(repo, rev):
    r = subprocess.run(["git", "archive", rev], cwd=repo, capture_output=True)
    return r.stdout if r.returncode == 0 and len(r.stdout) < MAX_TREE else None


def keep(member, path):
    member = tarfile.data_filter(member, path)
    if member is None or (member.isfile() and (member.size > 300_000 or BINARY.search(member.name))):
        return None
    return member


def extract(data, dest):
    with tarfile.open(fileobj=io.BytesIO(data)) as t:
        t.extractall(dest, filter=keep)


def build(key, repo, base_rev, change_rev, work):
    shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
    a, b = tree(repo, base_rev), tree(repo, change_rev)
    if not a or not b:
        return None
    sh(work, "git", "init", "-q", "-b", "main")
    extract(a, work)
    sh(work, "git", "add", "-A"); sh(work, "git", "-c", "user.email=d@e", "-c", "user.name=d", "commit", "-qm", "baseline")
    sh(work, "git", "checkout", "-qb", "change"); sh(work, "git", "rm", "-rqf", "."); extract(b, work)
    sh(work, "git", "add", "-A"); sh(work, "git", "-c", "user.email=d@e", "-c", "user.name=d", "commit", "-qm", "chore: sync")
    return sh(work, "git", "diff", "--name-only", "main", "change").stdout.split()


def run(job):
    key, kind, repo, base_rev, change_rev = job
    if key in done:
        return done[key]
    work = os.path.join(bdir, "action", key.replace("/", "_"))
    files = build(key, repo, base_rev, change_rev, work)
    if files is None:
        return {"key": key, "kind": kind, "skipped": "tree too large or rev missing"}
    cmd = ["claude", "-p", "/sentinel:spot main", "--plugin-dir", plugin, "--add-dir", skill, "--model", "sonnet", "--output-format", "json",
           "--allowedTools", "Read", "Grep", "Glob", "Bash(git:*)", "Bash(python3:*)", "Bash(bash:*)",
           f"Bash({skill}/checks.sh:*)", f"Bash({skill}/history.sh:*)"]
    r = subprocess.run(cmd, cwd=work, capture_output=True, text=True, stdin=subprocess.DEVNULL, timeout=1200)
    shutil.rmtree(work, ignore_errors=True)
    try:
        out = json.loads(r.stdout)
    except Exception:
        return {"key": key, "kind": kind, "failed": (r.stderr or r.stdout)[-200:]}
    text = out.get("result", "")
    if out.get("is_error") or "session limit" in text or "usage limit" in text.lower():
        return {"key": key, "kind": kind, "failed": text[:120], "cost": out.get("total_cost_usd", 0)}
    findings = [l for l in text.splitlines() if re.match(r"\s*[-*]\s*(P[0-3])\b", l)]
    named = [l for l in findings if re.match(r"\s*[-*]\s*P[0-2]\b", l) and any(f in l or os.path.basename(f) in l for f in files)]
    sev = [re.match(r"\s*[-*]\s*(P[0-3])", l)[1] for l in findings]
    return {"key": key, "kind": kind, "files": files, "hit": bool(named), "p01": any(s in ("P0", "P1") for s in sev),
            "contract": bool(re.search(r"^\s*Ran:", text, re.M)) and bool(re.search(r"Verdict:\s*(clear|at-risk|incomplete)", text)) and bool(re.search(r"Level:\s*[0-5]/5", text)),
            "ran_jev": bool(re.search(r"jev_triage", text)), "cost": out.get("total_cost_usd", 0), "turns": out.get("num_turns", 0),
            "report": text[-1500:]}


jobs = []
for c in cases:
    if len([j for j in jobs if j[1] == "pos"]) < npos and c["undo"].strip():
        jobs.append((c["id"] + "-pos", "pos", os.path.join(bdir, "repos", c["id"]), c["sha"], c["sha"] + "^"))
for c in cases:
    for b in c["benign"][:1]:
        if len([j for j in jobs if j[1] == "ben"]) < nben:
            jobs.append((c["id"] + "-ben-" + b["sha"][:7], "ben", os.path.join(bdir, "repos", c["id"]), b["sha"] + "^", b["sha"]))
spent = sum(d.get("cost", 0) for d in done.values())
results = list(done.values())
pending = [j for j in jobs if j[0] not in done]
print(f"{len(jobs)} jobs, {len(pending)} to run, already spent ${spent:.2f}, budget ${budget:.2f}", flush=True)
with ThreadPoolExecutor(max_workers=workers) as ex:
    futs = []
    for j in pending:
        futs.append(ex.submit(run, j))
    for f in futs:
        if spent >= budget:
            f.cancel(); continue
        try:
            d = f.result()
        except Exception as e:
            d = {"key": "?", "failed": repr(e)[:150]}
        spent += d.get("cost", 0) or 0
        with open(res_path, "a") as fh:
            fh.write(json.dumps(d) + "\n")
        results.append(d)
        tag = "FAILED" if d.get("failed") else ("skip" if d.get("skipped") else ("HIT " if d.get("hit") else "miss") if d.get("kind") == "pos" else ("ALARM" if d.get("p01") else "quiet"))
        print(f"{tag:6} {d.get('key')}  ${d.get('cost', 0):.2f}  spent ${spent:.2f}", flush=True)

ok = [r for r in results if not r.get("failed") and not r.get("skipped")]
pos = [r for r in ok if r["kind"] == "pos"]; ben = [r for r in ok if r["kind"] == "ben"]
print(f"\nvalid runs {len(ok)}; failed {sum(1 for r in results if r.get('failed'))}; skipped {sum(1 for r in results if r.get('skipped'))}; spent ${spent:.2f}")
if pos:
    print(f"positives: named the touched file in a P0 to P2 finding {sum(r['hit'] for r in pos)}/{len(pos)}")
if ben:
    print(f"ordinary commits: P0 or P1 false alarm {sum(r['p01'] for r in ben)}/{len(ben)}")
if ok:
    print(f"report contract (Ran, Verdict, Level) {sum(r['contract'] for r in ok)}/{len(ok)}; ran jev_triage {sum(r['ran_jev'] for r in ok)}/{len(ok)}")
