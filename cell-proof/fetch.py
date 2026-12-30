"""Optional refresh. Defaults are intentionally restricted: at most two small Eurostat tables,
EU-only country keys, 11 years. Do not treat a changed live response as the frozen trial."""
import argparse,hashlib,json,os,sys,urllib.parse,urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone
EU='AT BE BG HR CY CZ DK EE FI FR DE EL HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split()
PATHS={'TPS00001':('A.JAN.',{'freq':'A','indic_de':'JAN'}),'TOUR_OCC_ARNAT':('A..NR.I551-I553.',{'freq':'A','unit':'NR','nace_r2':'I551-I553'})}
def urls(code):
 prefix,filters=PATHS[code]
 t='https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/'+code+'/'+prefix+'+'.join(EU)+'?format=TSV&startPeriod=2015&endPeriod=2025'
 params=list(filters.items())+[('lang','en'),('sinceTimePeriod','2015'),('untilTimePeriod','2025')]+[('geo',x) for x in EU]
 j='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'+code+'?'+urllib.parse.urlencode(params)
 return {code+'.tsv':t,code+'.stat.json':j}
def grab(it):
 name,url=it
 req=urllib.request.Request(url,headers={'User-Agent':'Citation-Closeout provenance study (public noncommercial data test)'})
 with urllib.request.urlopen(req,timeout=40) as r: data=r.read(2000001); endpoint=r.geturl()
 if len(data)>2000000 or data.lstrip().startswith(b'<'):raise ValueError('unexpected or oversized response')
 return name,data,{'origin':url,'resolved':endpoint,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'accessedUtc':datetime.now(timezone.utc).isoformat()}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out');a=p.parse_args();d=Path(a.out)
 if d.exists() and any(d.iterdir()):raise SystemExit('use a new empty output directory')
 d.mkdir(parents=True,exist_ok=True);requests={k:v for c in PATHS for k,v in urls(c).items()}
 # At most two concurrent official requests.
 with ThreadPoolExecutor(max_workers=2) as pool:result=list(pool.map(grab,requests.items()))
 log={}
 for name,data,meta in result:
  (d/name).write_bytes(data);log[name]=meta
 (d/'sources.json').write_text(json.dumps(log,indent=2,ensure_ascii=False)+'\n')
 print('saved',len(log),'bounded files;',sum(x['bytes'] for x in log.values()),'bytes')

