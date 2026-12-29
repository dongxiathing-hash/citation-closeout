// Fully open eligible sources before closing. The policy never imports labels/world/grader.
import {parseEvidenceV31} from './v31-semantics.mjs';
export function* evidencePolicyV31(obs){
 const {question:q}=obs,{documents}=yield {op:'catalog'},records=[];
 for(const d of documents){
  if(d.subject!==q.subject||d.tier!=='primary'||d.day>q.cutoff)continue;
  const {document}=yield {op:'read',id:d.id};
  if(!document)throw Error('eligible read unexpectedly unavailable');
  for(const line of document.lines){
   const assertion=parseEvidenceV31(line.text,q);
   if(assertion)records.push({...assertion,loc:line.loc,edition:d.edition});
  }
 }
 if(!records.length)return {op:'file',status:'not_reported',citations:['INDEX']};
 const latest=records.filter(r=>r.edition===Math.max(...records.map(x=>x.edition)));
 // A same-edition note with an imprecise local value cannot erase separate clear records.
 // If the newest edition has no clear assertion, acknowledge ambiguity instead of reverting
 // to a superseded older measurement. Explicit mutually contradictory values still conflict.
 const known=latest.filter(r=>r.status!=='ambiguous');
 if(!known.length)return {op:'file',status:'ambiguous',citations:latest.map(r=>r.loc)};
 const signatures=new Set(known.map(({loc,edition,...x})=>JSON.stringify(x)));
 if(signatures.size>1)return {op:'file',status:'conflict',citations:known.map(r=>r.loc)};
 const {loc,edition,...assertion}=known[0];
 return {op:'file',...assertion,citations:assertion.status==='withdrawn'?known.map(r=>r.loc):[loc]};
}
