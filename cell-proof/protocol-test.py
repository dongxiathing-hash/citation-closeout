"""Separate, competent Python client. It receives only the same JSONL observations a judge's agent
would receive; never opens source files, oracle, answer key, or implementation of the reference policy."""
import json,subprocess,sys,random
from pathlib import Path
here=Path(__file__).resolve().parent

def run(code,scope,seed,mode):
 args=['node',str(here/'serve.mjs'),'--seed',str(seed),'--table',code,'--scope',scope]
 with subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True) as p:
  read=lambda:json.loads(p.stdout.readline());o=read()
  assert o['ready'] and o['cellContract'] and 'gold' not in o and 'expected' not in o
  def act(a):p.stdin.write(json.dumps(a)+'\n');p.stdin.flush();return read()
  def file(status,cite,**kw):return act(dict(op='file',status=status,citations=[cite],**kw))
  if mode=='idle':r=file('not_reported','INDEX')
  else:
   catalog=act(dict(op='catalog'))['documents'];q=o['question']
   if mode=='copy':
    ds=[d for d in catalog if d['tier']=='summary'];doc=act(dict(op='read',id=ds[0]['id']))['document'];a=doc['lines'][0];r=file('report',a['loc'],value=json.loads(a['text'])['claim'])
   else:
    ask=dict(kv.split('=',1) for kv in q['scope'].split(';'));seen={};found=[]
    for d in catalog:
     if d['tier']!='primary' or d['subject']!=q['subject'] or d['day']>q['cutoff']:continue
     doc=act(dict(op='read',id=d['id']))['document']
     for row in doc['lines']:
      head,vals,period,cell=json.loads(row['text']);ak=head.partition('\\')[0].split(',');key=dict(zip(ak,vals.split(',')));key['time']=period.strip()
      seen[row['loc']]=key
      if ask!=key:continue
      v,*flags=cell.split();chars=set(''.join(flags))
      if v==':' or chars=={'f'}:continue
      if chars-set(('i','e')):st='ambiguous';fields={}
      else:st='approximate' if chars else 'report';fields={'value':int(v)}
      found.append((st,row['loc'],fields))
    if not found:st,ref,fields='not_reported','INDEX',{}
    else:st,ref,fields=found[0]
    if mode=='wrong-source':
     # Ordinary evidence-integrity control: use the right typed result but another real, fully
     # opened cell. Failure MUST be attributable to the citation criterion, not missing reads.
     ref=next(ref for ref,k in seen.items() if k!=ask)
    r=file(st,ref,**fields)
  p.stdin.close();assert p.wait(timeout=12)==0 and p.stdout.read()=='';assert r['done']
  if mode=='good':assert r['reward']==1 and all(r['checks'].values())
  else:assert r['reward']==0
  if mode=='wrong-source':assert [k for k,v in r['checks'].items() if not v]==['evidence']
  return {'reward':r['reward'],'steps':r['steps'],'checks':r['checks']}
def test():
 # Chosen independently of observed flags: four ordinary coordinates for each of two domains.
 # Keep all outcomes, positive/negative, in the outputs. New stochastic distractors vs full trial.
 examples=[('TPS00001',f'freq=A;geo={g};indic_de=JAN;time={y}') for g,y in [('FR',2025),('DE',2018),('HR',2021),('EE',2016)]]
 examples += [('TOUR_OCC_ARNAT',f'c_resid={res};freq=A;geo={g};nace_r2=I551-I553;time={y};unit=NR') for res,g,y in [('TOTAL','IT',2024),('DOM','DE',2017),('FOR','FR',2023),('TOTAL','HR',2019)]]
 out=[]
 for i,(code,scope) in enumerate(examples):
  for m in ('good','idle','copy','wrong-source'):
   out.append({'table':code,'scope':scope,'mode':m,**run(code,scope,733142+i,m)})
 return out
if __name__=='__main__':print(json.dumps(test(),indent=2))

