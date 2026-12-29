// General controlled-evidence policy. It receives only public observation & tool responses.
import {parseEvidence} from './v3-semantics.mjs';
export function* evidencePolicy(obs){
 const {question:q}=obs,{documents}=yield {op:'catalog'},records=[];
 for(const d of documents){
  if(d.subject!==q.subject||d.tier!=='primary'||d.day>q.cutoff)continue;
  const {document}=yield {op:'read',id:d.id};
  if(!document)throw Error('eligible read unexpectedly unavailable');
  for(const line of document.lines){
   const assertion=parseEvidence(line.text,q);
   if(assertion)records.push({...assertion,loc:line.loc,edition:d.edition});
  }
 }
 if(!records.length)return {op:'file',status:'not_reported',citations:['INDEX']};
 const latest=records.filter(r=>r.edition===Math.max(...records.map(x=>x.edition)));
 const uncertain=latest.filter(r=>r.status==='ambiguous');
 if(uncertain.length)return {op:'file',status:'ambiguous',citations:uncertain.map(r=>r.loc)};
 const signatures=new Set(latest.map(({loc,edition,...x})=>JSON.stringify(x)));
 if(signatures.size>1)return {op:'file',status:'conflict',citations:latest.map(r=>r.loc)};
 const {loc,edition,...assertion}=latest[0];
 return {op:'file',...assertion,citations:assertion.status==='withdrawn'?latest.map(r=>r.loc):[loc]};
}
