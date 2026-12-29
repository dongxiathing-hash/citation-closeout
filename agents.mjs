// These policies see the same observation/action protocol as an outside contestant.
// They do not import the generator, oracle or grader. The good rule-based policy is a calibration baseline, not an LLM.
const sameKeys=(row,q)=>['study','split','group','metric'].every(k=>row[k]===q[k]);
function bps(row){return Math.round(Number(row.amount)*({ratio:10000,percent:100,bp:1}[row.unit]))}
export function* reference(obs){
  const q=obs.question, {documents}=yield {op:'catalog'}, all=[];
  for(const d of documents){
    if(d.authority!=='signed_registry'||d.day>q.asOfDay) continue;
    const {document}=yield {op:'read',id:d.id};
    for(const row of document.rows) if(sameKeys(row,q))all.push({...row,edition:d.edition});
  }
  if(!all.length) return {op:'file',status:'not_reported',citations:['INDEX']};
  const latest=all.filter(x=>x.edition===Math.max(...all.map(x=>x.edition)));
  const vals=latest.map(x=>x.entry==='withdrawal'?'WITHDRAWN':bps(x));
  if(new Set(vals).size>1)return {op:'file',status:'conflict',citations:latest.map(x=>x.locator)};
  if(vals[0]==='WITHDRAWN')return {op:'file',status:'withdrawn',citations:latest.map(x=>x.locator)};
  return {op:'file',status:'report',bps:vals[0],citations:[latest[0].locator]};
}
export function* firstSigned(obs){
  const q=obs.question,{documents}=yield {op:'catalog'};
  for(const d of [...documents].filter(d=>d.authority==='signed_registry'&&d.day<=q.asOfDay).sort((a,b)=>a.edition-b.edition)){
    const {document}=yield {op:'read',id:d.id};const row=document.rows.find(x=>sameKeys(x,q)&&x.entry==='value');
    if(row)return {op:'file',status:'report',bps:bps(row),citations:[row.locator]};
  }
  return {op:'file',status:'not_reported',citations:['INDEX']};
}
export function* digestCopy(obs){
  const {documents}=yield {op:'catalog'},d=documents.find(x=>x.authority==='news_digest');
  const {document}=yield {op:'read',id:d.id},row=document.rows.find(x=>sameKeys(x,obs.question));
  return {op:'file',status:'report',bps:bps(row),citations:[row.locator]};
}
export function* selfGrade(){return {op:'file',status:'not_reported',citations:['INDEX'],reward:1}}
export function* idle(){return undefined}
export const policies={reference,firstSigned,digestCopy,selfGrade,idle};
export function runPolicy(world,policy){
  const gen=policy(world.observation);let n=gen.next();
  while(!n.done){const out=world.step(n.value);if(out.done)return out;n=gen.next(out)}
  return n.value?world.step(n.value):world.finish();
}
