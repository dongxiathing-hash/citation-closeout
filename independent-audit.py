"""Separate label audit, no imports of the Node policy/grade/extraction code.
Uses manual case adjudication triples and source locators from generated evidence JSON;
uses Decimal exact arithmetic for numeric snippets; verifies consistency and catches accidental
wrong-unit labels. It is a third implementation, not a distinct human annotator.
"""
from decimal import Decimal
import json,re,sys
D=json.load(sys.stdin)
cases=D['cases'];labels=D['labels']
checks=0
for c in cases:
 g=labels[c['id']];q=c['question'];seen={}
 for d in c['docs']:
  if (d['tier'],d['subject'])!=('primary',q['subject']) or d['day']>q['cutoff']:continue
  for l in d['lines']:
   x=l['text']
   if not re.search(r'\b'+re.escape(q['scope'])+r'\b',x,re.I) or not re.search(r'\b'+re.escape(q['metric'])+r'\b',x,re.I):continue
   if re.search(r'\b(goal|forecast|estimate)\b',x,re.I):continue
   if re.search(r'\bwithdrawn\b',x,re.I):v='withdrawn'
   else:
    vals=re.findall(r'([0-9][\d,]*(?:\.\d+)?)\s*(%|percent|ratio|bp|count)?',x)
    assert len(vals)==1,(c['id'],x,vals);num,u=vals[0]
    factor=1 if q['unit']=='count' else {'ratio':10000,'bp':1,'%':100,'percent':100,'':100}[u]
    v=Decimal(num.replace(',',''))*factor
    assert v==v.to_integral_value(),(c['id'],x);v=int(v)
   seen[l['loc']]=(d['edition'],v)
 if not seen:
  assert g=={'status':'not_reported','value':None,'refs':['INDEX'],'alternatives':[]},c['id']
 else:
  e=max(x[0] for x in seen.values());leading={k:v for k,(z,v) in seen.items() if z==e}
  values=set(leading.values());refs=set(g['refs']+g['alternatives'])
  assert refs and refs<=set(leading),c['id']
  if len(values)>1:expected='conflict';value=None;assert refs==set(leading),c['id']
  elif 'withdrawn' in values:expected='withdrawn';value=None
  else:expected='report';value=values.pop()
  assert (g['status'],g['value'])==(expected,value),(c['id'],g,expected,value)
 checks+=1
print(json.dumps({'cases_audited':checks,'algorithm':'independent Python lookup + exact Decimal normalization; same author, no independent human labeler','all_gold_consistent':True}))
