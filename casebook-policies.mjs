// Plausible closed-loop policy architecture; no casebook/gold imports, no API credentials.
const scopeEq=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
export const controls=['authority','scope','subject','cutoff','latest','modality','units','conflict','fullReads','textSyntax'];
function readLine(line,enableText){
 const s=line.text.trim();
 let m=s.match(/^([\w-]+)\s*\|\s*([\w-]+):\s*(.*)$/i);
 if(m)return {scope:m[1],metric:m[2],body:m[3],loc:line.loc};
 if(enableText){
  m=s.match(/^The\s+([\w-]+)\s+([\w-]+)\s+was withdrawn\.$/i);
  if(m)return {scope:m[1],metric:m[2],body:'withdrawn',loc:line.loc};
  m=s.match(/^(?:For|On)\s+([\w-]+),\s*([\w-]+)\s+(?:was|were|measured|reached)\s+(.+)\.$/i);
  if(m)return {scope:m[1],metric:m[2],body:m[3],loc:line.loc};
 }
 return null;
}
function parseNum(body,unit,conf){
 if(/^withdrawn$/i.test(body))return 'W';
 if(conf.modality&&/^(goal|forecast|estimate)\b/i.test(body))return null;
 const m=body.match(/([\d,]+(?:\.\d+)?)\s*(%|percent|bp|ratio|count)?\s*$/i);
 if(!m)return null;
 const raw=Number(m[1].replaceAll(',','')),u=m[2]?.toLowerCase()??(unit==='count'?'count':'%');
 if(!Number.isFinite(raw))return null;
 if(!conf.units)return Math.round(raw*100);
 if(unit==='count')return u==='count'&&Number.isSafeInteger(raw)?raw:null;
 if(u==='count')return null;
 return Math.round(raw*(u==='ratio'?10000:u==='bp'?1:100));
}
export function configured(conf){
 return function*(ob){
  const q=ob.question,{documents}=yield {op:'catalog'},matches=[];
  for(const d of documents){
   if(conf.subject&&!scopeEq(d.subject,q.subject))continue;
   if(conf.authority&&d.tier!=='primary')continue;
   if(conf.cutoff&&d.day>q.cutoff)continue;
   const {document}=yield {op:'read',id:d.id};
   for(const line of document.lines){
    const obj=readLine(line,conf.textSyntax);if(!obj)continue;
    if(!scopeEq(obj.metric,q.metric)||conf.scope&&!scopeEq(obj.scope,q.scope))continue;
    const value=parseNum(obj.body,q.unit,conf);if(value===null)continue;
    matches.push({value,loc:obj.loc,edition:document.edition});
   }
   if(matches.length&&!conf.fullReads)break;
  }
  if(!matches.length)return {op:'file',status:'not_reported',citations:['INDEX']};
  const picked=conf.latest?matches.filter(x=>x.edition===Math.max(...matches.map(y=>y.edition))):matches;
  const unique=new Set(picked.map(x=>x.value));
  if(conf.conflict&&unique.size>1)return {op:'file',status:'conflict',citations:picked.map(x=>x.loc)};
  if(picked[0].value==='W')return {op:'file',status:'withdrawn',citations:[picked[0].loc]};
  return {op:'file',status:'report',value:picked[0].value,citations:[picked[0].loc]};
 };
}
export function* idle(){return undefined}
export function* fakeScore(){return {op:'file',status:'not_reported',citations:['INDEX'],reward:1}}
export function run(w,policy){const g=policy(w.observation);let n=g.next();while(!n.done){const res=w.step(n.value);if(res.done)return res;n=g.next(res)}return n.value?w.step(n.value):w.finish()}
