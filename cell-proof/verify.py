"""Reproduce the published local counts. Stdlib Python; no network or writes to snapshots."""
from pathlib import Path
from collections import Counter
import hashlib,json,os,subprocess,sys
base=Path(__file__).resolve().parent
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def saved(name):return json.loads((base/'evidence'/name).read_text())
def run(args,extra=None):
 p=subprocess.run(args,cwd=base.parent,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'},capture_output=True,text=True,timeout=180)
 if p.returncode:raise RuntimeError(p.stderr[-1400:])
 return json.loads(p.stdout) if extra!='text' else p.stdout.strip()
def same(args,name):
 v=run(args)
 if v!=saved(name):raise ValueError('Result differs from recorded evidence: '+name)
 return v
receipts=json.loads((base/'data/sources.json').read_text())
for name,m in receipts.items():
 b=base/'data'/name
 if b.stat().st_size!=m['bytes'] or digest(b)!=m['sha256']:raise ValueError('Frozen source receipt mismatch: '+name)
for line in (base/'PREFREEZE.sha256').read_text().splitlines():
 d,s=line.split(None,1)
 if digest(base.parent/s)!=d:raise ValueError('Frozen implementation receipt mismatch: '+s)
a=run(['node','cell-proof/smoke.mjs'],'text')
trial=same(['node','cell-proof/jury.mjs','--all'],'frozen-trial.json')
faults=same([sys.executable,'cell-proof/check-faults.py','cell-proof/data'],'crossformat-faults.json')
proc=same([sys.executable,'cell-proof/protocol-test.py'],'process-matrix.json')
mixed=[same(['node','cell-proof/stage.mjs','--mixed-drafts','--all','--table',s],'mixed-'+n+'.json') for s,n in [('TPS00001','population'),('TOUR_OCC_ARNAT','tourism')]]
passed=Counter()
for tbl in trial['bySource'].values():
 for k,v in tbl.items():passed[k]+=v['pass']
rejected=sum(s['n']-s['acceptedComplete'] for t in faults.values() for s in t.values() if not s['expectedAccept'])
valid=sum(s['acceptedComplete'] for t in faults.values() for s in t.values() if s['expectedAccept'])
print(json.dumps({'smoke':a,'originalSourceFiles':len(receipts),'bytes':sum(m['bytes'] for m in receipts.values()),'rawTrialCases':trial['rows'],'passedByRole':dict(passed),'processRuns':len(proc),'syntheticDisagreementsRejected':rejected,'equivalentControlsAccepted':valid,'syntheticDraftsKept':sum(m['correctlyKept'] for m in mixed),'syntheticDraftsCorrected':sum(m['correctlyChanged'] for m in mixed),'actualLocalTraceSpans':sum(m['actualTraceSpans'] for m in mixed)},indent=2))
