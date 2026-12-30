import {cellAgent} from './agent.mjs';
// Use the one spare action to examine a proposed draft, then re-audit every primary file.
// The draft is never an input to verification or the final typed value; no extra reward keys.
export function* reviewAgent(obs,observe=()=>{}){
 const first=yield {op:'catalog'};
 const d=first.documents.find(x=>x.tier==='summary'&&x.subject===obs.question.subject&&x.day<=obs.question.cutoff);
 let draft=null;
 if(d){const r=yield {op:'read',id:d.id};const row=r.document?.lines?.[0];if(row)try{const x=JSON.parse(row.text);if(Number.isSafeInteger(x.claim)){draft=x.claim;observe({kind:'tentative_unverified_draft',number:draft,source:row.loc})}}catch{}}
 const inner=cellAgent(obs);const start=inner.next();if(start.value.op!=='catalog')throw Error('unexpected policy protocol');
 let a=inner.next(first);while(!a.done){const r=yield a.value;a=inner.next(r)}
 const result=a.value;const state=draft===null?'no_usable_draft':result.status==='report'&&result.value===draft?'verified_with_primary':'corrected_or_qualified_after_primary';
 observe({kind:state,submittedStatus:result.status,submittedValue:result.value??null,verifiedCitations:result.citations});return result;
}

