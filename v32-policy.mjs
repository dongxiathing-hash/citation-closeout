// Read-only V3.2 example strategy; unchanged independent V3 evaluator.
// Fail closed on latest relevant unresolved claims before considering older editions.
import {parseEvidenceV32} from './v32-semantics.mjs';
const payload=({loc,edition,uncertainty,...v})=>v;
export function* evidencePolicyV32(obs){
 const {question:q}=obs,{documents}=yield {op:'catalog'},records=[];
 for(const d of documents){
  if(d.subject!==q.subject||d.tier!=='primary'||d.day>q.cutoff)continue;
  const {document}=yield {op:'read',id:d.id};
  if(!document)throw Error('eligible read unexpectedly unavailable');
  for(const line of document.lines){
   const assertion=parseEvidenceV32(line.text,q);
   if(assertion)records.push({...assertion,loc:line.loc,edition:d.edition});
  }
 }
 if(!records.length)return {op:'file',status:'not_reported',citations:['INDEX']};
 const latest=records.filter(r=>r.edition===Math.max(...records.map(x=>x.edition)));
 const known=latest.filter(r=>r.status!=='ambiguous'),uncertain=latest.filter(r=>r.status==='ambiguous');
 // A positively demonstrated conflict cannot be downgraded to ambiguity by a third source.
 const signatures=new Set(known.map(r=>JSON.stringify(payload(r))));
 if(signatures.size>1)return {op:'file',status:'conflict',citations:known.map(r=>r.loc)};
 const strong=uncertain.filter(r=>r.uncertainty!=='weak');
 if(!known.length||strong.length)return {op:'file',status:'ambiguous',citations:uncertain.map(r=>r.loc)};
 // Bare epistemic placeholders do not contradict a separate definitive same-edition claim;
 // unlike "ignore", they nevertheless prevent fallback to any older edition if alone.
 const first=known[0],assertion=payload(first);
 return {op:'file',...assertion,citations:assertion.status==='withdrawn'?known.map(r=>r.loc):[first.loc]};
}
