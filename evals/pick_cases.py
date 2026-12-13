import json,subprocess,re,sys
def gh(*a):
    r=subprocess.run(['gh','api',*a],capture_output=True,text=True); return r.stdout if r.returncode==0 else ''
cands=[]
for eco in ('npm','pip','composer','go'):
    for page in (1,2):
        out=gh(f'/advisories?type=reviewed&severity=high&ecosystem={eco}&per_page=100&page={page}')
        try: adv=json.loads(out)
        except Exception: continue
        for a in adv:
            cwes=[c['cwe_id'] for c in a.get('cwes',[])]
            commits=[m for r in a.get('references',[]) if isinstance(r,str) for m in re.findall(r'github\.com/([\w.-]+/[\w.-]+)/commit/([0-9a-f]{40})',r)]
            if len(set(commits))==1: cands.append((a['ghsa_id'],eco,cwes,commits[0]))
print(len(cands),file=sys.stderr)
seen=set(); res=[]
for ghsa,eco,cwes,(repo,sha) in cands:
    cls=cwes[0] if cwes else '?'
    if (cls,eco) in seen: continue
    c=gh(f'repos/{repo}/commits/{sha}')
    try: c=json.loads(c)
    except Exception: continue
    fs=[f for f in c.get('files',[]) if not re.search(r'(test|spec|\.md$|\.json$|lock|CHANGELOG|docs?/)',f['filename'],re.I)]
    if not fs or len(c['files'])>3 or c['stats']['total']>60 or c['stats']['total']<6: continue
    seen.add((cls,eco)); res.append(dict(ghsa=ghsa,eco=eco,cwe=cls,repo=repo,sha=sha,total=c['stats']['total'],files=[f['filename'] for f in c['files']]))
json.dump(res,open('cands.json','w'),indent=0)
for r in res: print(r['ghsa'],r['eco'],r['cwe'],r['repo'],r['total'],r['files'][0][:40])
