"""Seeded functional correctness tests on local, explicitly synthetic copies of original TSV.
No original/release file is ever altered. Compare validators, not language agents."""
from source import decode_tsv,decode_stat,check
from pathlib import Path
import argparse,csv,io,itertools,json,random

def readraw(b):return list(csv.reader(io.StringIO(b,newline=''),delimiter='\t',quoting=csv.QUOTE_NONE))
def write(rows,eol='\r\n'):return eol.join('\t'.join(r) for r in rows)+eol
def trial(fmt,j,seed,reps=24):
 rng=random.Random(seed);orig=readraw(fmt);oracle,_=decode_stat(j);nr,nc=len(orig),len(orig[0])
 results={}
 for mode in ('change-number','change-flag-only','duplicate-key','swap-period-labels','transpose-two-values','drop-occupied-row','row-permutation','time-column-permutation','eol-only','axis-order-preserving'):
  out={v:0 for v in ['acceptedStructural','acceptedNumeric','acceptedComplete']};out['n']=0;out['expectedAccept']=mode in ('row-permutation','time-column-permutation','eol-only','axis-order-preserving')
  for rep in range(reps):
   a=[r.copy() for r in orig];nonnull=[(i,k) for i in range(1,nr) for k in range(1,nc) if a[i][k].strip() and a[i][k].split()[0]!=':']
   (i,k)=rng.choice(nonnull);v,*fl=a[i][k].split()
   if mode=='change-number':a[i][k]=str(int(v)+1)+' '+''.join(fl)
   elif mode=='change-flag-only':a[i][k]=v+' '+('' if fl else 'p')
   elif mode=='duplicate-key':a.insert(rng.randint(1,nr-1),a[i].copy())
   elif mode=='drop-occupied-row':a.pop(i)
   elif mode=='swap-period-labels':
    kk,ll=rng.sample(range(1,nc),2);a[0][kk],a[0][ll]=a[0][ll],a[0][kk]
   elif mode=='transpose-two-values':
    ii,jj=rng.choice([(row,col) for row,col in nonnull if a[row][col].split()[0]!=v])
    a[i][k],a[ii][jj]=a[ii][jj],a[i][k]
   elif mode=='row-permutation':a[1:]=rng.sample(a[1:],nr-1)
   elif mode=='time-column-permutation':
    order=[0]+rng.sample(range(1,nc),nc-1);a=[[row[c] for c in order] for row in a]
   elif mode=='axis-order-preserving':
    head,tm=a[0][0].rsplit('\\',1); dims=head.split(',');order=list(reversed(range(len(dims))))
    a[0][0]=','.join(dims[i] for i in order)+'\\'+tm
    for rr in a[1:]:
     codes=rr[0].split(',');rr[0]=','.join(codes[i] for i in order)
   blob=write(a,'\n' if mode=='eol-only' else '\r\n')
   try:t,_,_=decode_tsv(blob);struct=True
   except ValueError:t={};struct=False
   out['n']+=1;out['acceptedStructural']+=int(struct);out['acceptedNumeric']+=int(struct and check(t,oracle,'numeric'));out['acceptedComplete']+=int(struct and check(t,oracle,'full'))
  results[mode]=out
 return results
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('data');p.add_argument('--seed',type=int,default=593130);a=p.parse_args();root=Path(a.data)
 print(json.dumps({k:trial((root/(k+'.tsv')).read_text(),json.loads((root/(k+'.stat.json')).read_text()),a.seed+i) for i,k in enumerate(['TPS00001','TOUR_OCC_ARNAT'])},indent=2))

