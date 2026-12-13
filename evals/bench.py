#!/usr/bin/env python3
"""Score triage systems on bench.json (from build_bench.py).

Recall: share of cases where at least one hunk of the change that reintroduces the hole is flagged.
False alarms: share of benign commits (same repos) with at least one flagged hunk.
Cases split by position: even = dev (tune here), odd = test (report this).
Usage: TYPESAFE_API_KEY=... bench.py <bench_dir> [systems...]   Jev answers are cached in <bench_dir>/jev_cache.json.
"""
import functools, hashlib, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
skill = os.path.join(root, "plugins/sentinel/skills/security-assurance")
sys.path.insert(0, skill)
import jev_triage as j  # noqa: E402

bdir = sys.argv[1]
cases = json.load(open(os.path.join(bdir, "bench.json")))
cache_path = os.path.join(bdir, "jev_cache.json")
cache = json.load(open(cache_path)) if os.path.exists(cache_path) else {}

PREAMBLE = ("This is a code change in unified diff format. Lines starting with - are removed, lines starting with + are added, "
            "other lines are unchanged context. Judge what the code does after the change.\n\n")
Q23 = "Does this change remove or weaken a check that was there before: an authorization or ownership check, input validation, escaping, a signature or token check, a size or rate limit, or a safe default?"
SETS = {
    "v1": (dict(j.QUESTIONS), ""),
    "v2": ({**j.QUESTIONS, 23: Q23}, PREAMBLE),
    "v3": ({n: q.rstrip("?") + ", including by removing or weakening code that used to prevent it?" for n, q in j.QUESTIONS.items()}, PREAMBLE),
}


def hunks(diff):
    out, f, cur = [], None, []
    for l in diff.split("\n") + ["diff --git END"]:
        if l.startswith("diff --git") or l.startswith("@@"):
            if f and cur and not j.NEVER_SEND.search(f):
                out.append((f, "\n".join(cur)[:j.MAX_STATE]))
            cur = [l] if l.startswith("@@") else []
            if l.startswith("diff --git"):
                f = None
        elif l.startswith("+++ "):
            f = l[6:] if l.startswith("+++ b/") else None
        elif cur:
            cur.append(l)
    return out


def ask(qset, state):
    qs, pre = SETS[qset]
    st = pre + state
    key = hashlib.sha1((qset + "\n" + st).encode()).hexdigest()
    if key not in cache:
        body = {"model": j.MODEL, "state": st, "questions": {f"r{n}": {"type": "noul", "instructions": q} for n, q in qs.items()}}
        import urllib.request
        req = urllib.request.Request(j.URL, data=json.dumps(body).encode(), headers={
            "authorization": "Bearer " + os.environ["TYPESAFE_API_KEY"], "content-type": "application/json"})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    a = json.load(r)["answers"]
                cache[key] = {k[1:]: float(v["noul"]) for k, v in a.items()}
                break
            except Exception:
                if attempt == 2:
                    raise
    return cache[key]


rules = [l.rstrip("\n").split("\t") for l in open(os.path.join(skill, "risk.tsv")) if "\t" in l]


@functools.lru_cache(maxsize=None)  # one grep per rule per hunk is slow; every system reuses the answer
def rule_hit(hunk):
    added = "\n".join(l[1:] for l in hunk.split("\n") if l.startswith("+") and not l.startswith("+++"))
    for r in rules:
        pat, unless = r[1], (r[2] if len(r) > 2 else "")
        hits = subprocess.run(["grep", "-E", "-e", pat], input=added, capture_output=True, text=True).stdout
        if unless and hits:
            hits = subprocess.run(["grep", "-vE", "-e", unless], input=hits, capture_output=True, text=True).stdout
        if hits.strip():
            return True
    return False


def score_sets():
    """Collect every (qset, state) we need and ask in parallel."""
    todo = []
    for c in cases:
        for f, h in hunks(c["undo"]):
            todo.append(f"File: {f}\n{j.mask(h)}")
        for b in c["benign"]:
            for f, h in hunks(b["diff"]):
                todo.append(f"File: {f}\n{j.mask(h)}")
    jobs = [(q, s) for q in SETS for s in todo]
    with ThreadPoolExecutor(max_workers=8) as ex:
        list(ex.map(lambda qs: ask(*qs), jobs))
        list(ex.map(shipped, todo))
    json.dump(cache, open(cache_path, "w"))


def flagged(system, f, h, th):
    state = f"File: {f}\n{j.mask(h)}"
    if system == "rules":
        return rule_hit(h)
    qset = system.split("@")[0].replace("+rules", "")
    s = {str(k): v for k, v in shipped(state).items()} if qset == "ship" else ask(qset, state)
    jev = max(p for r, p in s.items() if r != "12") >= th
    return jev or (system.endswith("+rules") and rule_hit(h))


def shipped(state):
    """Exactly what jev_triage.py sends and returns, cached."""
    key = "ship:" + hashlib.sha1(state.encode()).hexdigest()
    if key not in cache:
        cache[key] = j.ask(state)
    return cache[key]


def evaluate(system, th, part):
    sel = [c for i, c in enumerate(cases) if (i % 2 == 0) == (part == "dev")] if part != "all" else cases
    rec = sum(any(flagged(system, f, h, th) for f, h in hunks(c["undo"])) for c in sel)
    bens = [b for c in sel for b in c["benign"]]
    fa = sum(any(flagged(system, f, h, th) for f, h in hunks(b["diff"])) for b in bens)
    return rec, len(sel), fa, len(bens)


if __name__ == "__main__":
    score_sets()
    systems = sys.argv[2:] or ["rules", "v1", "ship", "ship+rules"]
    print(f"{len(cases)} cases, {sum(len(c['benign']) for c in cases)} benign commits")
    for part in ("dev", "test"):
        print(f"== {part}")
        for s in systems:
            for th in ([0.5] if s == "rules" else [0.5, 0.6, 0.7, 0.8]):
                r, n, fa, nb = evaluate(s, th, part)
                print(f"  {s:9} th {th}: recall {r}/{n} ({100*r//max(n,1)}%)   false alarms {fa}/{nb} ({100*fa//max(nb,1)}%)")
