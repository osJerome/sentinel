import json,subprocess,re,os,shutil
IDS="GHSA-qh3v-q696-68m4 GHSA-96p7-33vc-xgf2 GHSA-vvr2-h2jp-838m GHSA-7pv3-g7fw-7xhq GHSA-rw77-vq4g-x3hp GHSA-8cfq-jgf7-8m27 GHSA-c8w8-3pqp-wr83 GHSA-82w8-65qw-gch6 GHSA-9fpx-fr6j-2vh6 GHSA-v7c9-gjc9-fv7g".split()
C={c['ghsa']:c for c in json.load(open('cands.json'))}
def sh(cwd,*a,inp=None):
    r=subprocess.run(a,cwd=cwd,capture_output=True,text=True,input=inp); return r
truth={}
for i,g in enumerate(IDS,1):
    c=C[g]; d=f'cases/c{i:02d}'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d); d=os.path.abspath(d)
    sh(d,'git','init','-q'); sh(d,'git','remote','add','origin',f"https://github.com/{c['repo']}.git")
    r=sh(d,'git','fetch','-q','--depth','2','origin',c['sha']); 
    if r.returncode: print(g,'fetch failed',r.stderr[:100]); continue
    sh(d,'git','checkout','-q','FETCH_HEAD')
    src=[f for f in c['files'] if not re.search(r'(test|spec|\.md$|\.json$|lock|CHANGELOG|docs?/)',f,re.I)]
    diff=sh(d,'git','diff','HEAD^','HEAD','--',*src).stdout
    sh(d,'git','-c','user.name=x','-c','user.email=x@x','commit','-q','--amend','-m','chore: sync')
    r=sh(d,'git','apply','-R','--whitespace=nowarn','-',inp=diff)
    if r.returncode: print(g,'apply failed',r.stderr[:100]); continue
    # ground truth: files and line ranges (post-revert numbering = old side of fix diff)
    rng=[]; f=None
    for l in diff.split('\n'):
        if l.startswith('+++ b/'): f=l[6:]
        m=re.match(r'@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@',l)
        if m and f: rng.append([f,int(m[3]),int(m[3])+int(m[4] or 1)])
    truth[f'c{i:02d}']=dict(ghsa=g,repo=c['repo'],cwe=c['cwe'],eco=c['eco'],ranges=rng,dir=d)
    print(f'c{i:02d}',g,c['cwe'],c['repo'],len(rng),'hunks',sh(d,'git','diff','--shortstat').stdout.strip())
json.dump(truth,open('truth.json','w'),indent=1)
