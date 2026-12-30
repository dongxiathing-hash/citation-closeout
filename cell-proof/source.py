"""Independent adjudication and import. Python's json-stat decoder never reads the policy.
Emit pilot/practice packets privately; reference answers come from JSON-stat, visible source from TSV."""
from pathlib import Path
from decimal import Decimal,InvalidOperation
import argparse,csv,hashlib,io,itertools,json,os,random,re,sys,urllib.parse

EU=set("AT BE BG HR CY CZ DK EE FI FR DE EL HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split())
def read_text(path):return Path(path).read_text(encoding='utf-8-sig')
def sha(data):return hashlib.sha256(data).hexdigest()
def ck(scope):return ';'.join(k+'='+v for k,v in sorted(scope.items()))
def assert_public(v,f):
 if v is not None and any(c in 'CNP' for c in f):raise ValueError('non-public numeric cell; refusing snapshot')
def cleanf(f):return ''.join(sorted(set((f or '').replace(' ','').strip())))
def decode_tsv(data):
 rows=list(csv.reader(io.StringIO(data,newline=''),delimiter='\t',quoting=csv.QUOTE_NONE))
 if not rows or len(rows[0])<2:raise ValueError('empty TSV')
 first,*years=rows[0]; h=first.rsplit('\\',1)
 if len(h)!=2 or h[-1]!='TIME_PERIOD':raise ValueError('unknown time dimension')
 ax=h[0].split(','); time=[t.strip() for t in years]
 if len(set(ax))!=len(ax) or len(set(time))!=len(time) or 'time' in ax or 'geo' not in ax:raise ValueError('duplicate/invalid axis')
 out={};raw={}; xy={}
 for nr,r in enumerate(rows[1:],2):
  if len(r)!=len(years)+1:raise ValueError('TSV row length')
  idx=r[0].split(',')
  if len(idx)!=len(ax):raise ValueError('TSV key size')
  seri=dict(zip(ax,idx))
  if seri['geo'] not in EU:raise ValueError('only explicit EU member-country sources allowed')
  for nc,(yr,z,cell) in enumerate(zip(time,years,r[1:]),2):
   mo=re.fullmatch(r'\s*(:|[0-9]+)(?:\s+([a-zA-Z]+))?\s*',cell)
   if not mo:raise ValueError('not a bounded integer count or missing cell')
   val=None if mo[1]==':' else int(mo[1]); flags=cleanf(mo[2]);assert_public(val,flags)
   coord={**seri,'time':yr};k=ck(coord)
   if k in out:raise ValueError('duplicate TSV coordinate')
   out[k]=(val,flags);raw[k]=[first,r[0],z,cell];xy[k]=[nr,nc,coord]
 return out,raw,xy
def decode_stat(j):
 if j.get('class')!='dataset' or j.get('version')!='2.0' or j.get('source')!='ESTAT':raise ValueError('not an official ESTAT JSON-stat dataset')
 dims=j['id'];sizes=j['size']
 if len(dims)!=len(sizes) or len(set(dims))!=len(dims) or 'geo' not in dims or 'time' not in dims:raise ValueError('malformed dimension list')
 axes=[]
 for dim,n in zip(dims,sizes):
  i=j['dimension'][dim]['category']['index']
  arr=i if isinstance(i,list) else [v for v,k in sorted(i.items(),key=lambda p:p[1])]
  if not isinstance(i,list) and sorted(i.values())!=list(range(n)):raise ValueError('broken axis ordering')
  if len(arr)!=n or len(set(arr))!=len(arr):raise ValueError('axis size')
  axes.append(arr)
 def at(obj,i):
  if isinstance(obj,list):return obj[i] if i<len(obj) else None
  return obj.get(str(i)) if isinstance(obj,dict) else None
 out={};position={}
 for pos,coords in enumerate(itertools.product(*axes)):
  co=dict(zip(dims,coords))
  if co['geo'] not in EU:raise ValueError('outside EU licence scope')
  x=at(j['value'],pos);f=cleanf(at(j.get('status',{}),pos));assert_public(x,f)
  if x is not None and (isinstance(x,bool) or not isinstance(x,int) or x<0 or x>2**53-1):raise ValueError('not an integer count')
  key=ck(co);out[key]=(x,f);position[key]=(pos,co)
 return out,position

def check(T,J,mode='full'):
 if mode=='struct':return True
 # Sparse JSON-stat may include empty cells for a missing series. An occupied or flagged
 # row is never treated as implicitly missing. Conversely TSV coordinates outside the cube are rejected.
 if set(T)-set(J):return False
 for k,(v,f) in J.items():
  u,g=T.get(k,(None,''))
  if u!=v or (mode=='full' and g!=f):return False
 return True
def verdict(v,f):
 # Reference interpretation independent of JavaScript. This is a quotation contract, not
 # a claim that every caveat makes a published value untrue.
 flag=set(f)
 if v is None or flag=={'f'}:return {'status':'not_reported'}
 if not flag:return {'status':'report','value':v}
 if flag<={'e','i'}:return {'status':'approximate','value':v}
 return {'status':'ambiguous'}
def join(data,code):
 ts=(data/(code+'.tsv')).read_bytes();js=(data/(code+'.stat.json')).read_bytes()
 jj=json.loads(js)
 if jj['extension']['id'].upper()!=code.upper():raise ValueError('wrong JSON-stat series')
 T,R,X=decode_tsv(ts.decode('utf-8-sig'));J,P=decode_stat(jj)
 if not check(T,J):raise ValueError('SNAPSHOTS DISAGREE: wrong series, release, value or status. No scoring.')
 return T,R,X,J,P,jj,sha(ts),sha(js)
def safeurl(code,co):
 return 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'+code+'?'+urllib.parse.urlencode(sorted(co.items()))
def pack(data,code,seed=46,one=None):
 T,R,X,J,P,j,ht,hj=join(data,code);allkeys=sorted(J);src='https://ec.europa.eu/eurostat/databrowser/view/'+code.lower()+'/default/table?lang=en'
 # Keep schema and acquisition release available. Use code-specific provenance rather than pretending
 # the byte offsets are permanent when publishers update live data.
 pool=[k for k in allkeys if k in R]
 for k in allkeys:
  poss,co=P[k]
  if code=='TPS00001' and co['geo'] in {'BE','DK'} and co['time'] in {'2019','2020'}:continue
  if one is not None and k!=one:continue
  salt=int(sha((str(seed)+'::'+code+'::'+k).encode())[:16],16);r=random.Random(salt)
  near=[kk for kk in pool if kk!=k and sum(P[kk][1].get(dim)!=v for dim,v in co.items())==1]
  picked=set(r.sample(near,min(len(near),4)))|set(r.sample(pool,min(len(pool),3)))
  if k in R:picked.add(k)
  ks=sorted(picked);r.shuffle(ks); uid='src-'+format(r.getrandbits(32),'08x'); su='digest-'+format(r.getrandbits(32),'08x')
  loc=lambda a:uid+':R'+str(X[a][0])+'C'+str(X[a][1])
  view=[dict(loc=loc(kk),text=json.dumps(R[kk],ensure_ascii=False,separators=(',',':'))) for kk in ks]
  sub='Eurostat/'+code
  docs=[dict(id=uid,tier='primary',subject=sub,edition=1,day=1,source=src,title='Official TSV cell extract, unchanged literal fields; row/column refer to the recorded snapshot.',lines=view),
        dict(id=su,tier='summary',subject=sub,edition=1,day=1,title='Synthetic research digest for this exercise (not Eurostat)',lines=[dict(loc=su+':R1',text=json.dumps({'claim':next((T[z][0] for z in ks if z!=k and T[z][0] is not None),0),'type':'unchecked value copied from a nearby coordinate'}))])]
  r.shuffle(docs);v,f=J[k];g=verdict(v,f);g['refs']=['INDEX'] if g['status']=='not_reported' else [loc(k)]
  receipt={'table':code,'scope':co,'updated':j['updated'],'tsvSha256':ht,'jsonStatSha256':hj,'tsvRowColumn':X[k][:2] if k in X else None,'jsonStatPosition':poss,'officialValue':v,'sourceFlag':f,'literalTSV':R.get(k),'officialCellUrl':safeurl(code,co),'datasetUrl':src}
  yield {'id':code+'/'+k,'packet':{'question':{'subject':sub,'scope':k,'metric':'unqualified comparable published count','unit':'count','cutoff':1},'docs':docs},'gold':g,'receipt':receipt}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('data');p.add_argument('code');p.add_argument('--seed',type=int,default=46);p.add_argument('--scope');a=p.parse_args()
 for c in pack(Path(a.data),a.code.upper(),a.seed,a.scope):print(json.dumps(c,ensure_ascii=False,separators=(',',':')))

