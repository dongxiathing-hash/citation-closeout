// Policy-side interpretation only. No answer key, verifier, filesystem or data imports.
const canon=obj=>Object.keys(obj).sort().map(k=>k+'='+obj[k]).join(';');
const ok=s=>typeof s==='string'&&/^[A-Za-z0-9_.-]+$/.test(s);
export function splitCell(t){
 let a; try{a=JSON.parse(t)}catch{return null}
 if(!Array.isArray(a)||a.length!==4||!a.every(x=>typeof x==='string'))return null;
 const [head,series,period,lexeme]=a, axes=head.split('\\');
 if(axes.length!==2||axes[1]!=='TIME_PERIOD')return null;
 const names=axes[0].split(','), codes=series.split(','), time=period.trim();
 if(names.length!==codes.length||names.includes('time')||new Set(names).size!==names.length||![...names,...codes,time].every(ok))return null;
 const key=Object.fromEntries(names.map((n,i)=>[n,codes[i]]));key.time=time;
 return {scope:canon(key),lexeme,coordinates:key};
}
function bounded(raw){const m=/^\s*(\d+|:)(?:\s+([a-zA-Z]+))?\s*$/u.exec(raw);if(!m)return null;const flags=[...new Set((m[2]||'').split(''))].sort().join('');return {num:m[1]===':'?null:Number(m[1]),flags}}
export function meaning(raw){
 const b=bounded(raw);if(!b)return {status:'ambiguous'};
 if(b.num===null||/^[f]+$/.test(b.flags))return null;
 if(!Number.isSafeInteger(b.num)||b.num<0)return {status:'ambiguous'};
 if(!b.flags)return {status:'report',value:b.num};
 if(/^[ei]+$/.test(b.flags))return {status:'approximate',value:b.num};
 return {status:'ambiguous'};
}
// This narrow lane deliberately leaves earlier English/controlled-text policies unchanged.
export function* cellAgent(obs,mode='verified'){
 if(mode==='idle')return {op:'file',status:'not_reported',citations:['INDEX']};
 const q=obs.question,{documents}=yield {op:'catalog'},all=[];
 if(mode==='copy'){
  const d=documents.find(x=>x.tier==='summary');
  const {document}=yield{op:'read',id:d.id};
  const r=document.lines[0]; const a=JSON.parse(r.text); return {op:'file',status:'report',value:a.claim,citations:[r.loc]};
 }
 for(const d of documents){
  if(d.subject!==q.subject||d.tier!=='primary'||d.day>q.cutoff)continue;
  const {document}=yield{op:'read',id:d.id};
  for(const line of document.lines){const x=splitCell(line.text);if(!x||x.scope!==q.scope)continue;
   let dec=meaning(x.lexeme);
   if(mode==='numeric'){const b=bounded(x.lexeme);dec=b&&Number.isSafeInteger(b.num)?{status:'report',value:b.num}:null}
   if(dec)all.push({edition:d.edition,dec,loc:line.loc});
  }
 }
 if(!all.length)return {op:'file',status:'not_reported',citations:['INDEX']};
 const latest=all.filter(a=>a.edition===Math.max(...all.map(x=>x.edition)));
 if(new Set(latest.map(x=>JSON.stringify(x.dec))).size!==1)return {op:'file',status:'conflict',citations:latest.map(x=>x.loc)};
 return {op:'file',...latest[0].dec,citations:latest[0].dec.status==='ambiguous'?latest.map(x=>x.loc):[latest[0].loc]};
}

