import {retrievalBaseline} from './retrieval-baseline.mjs';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';import {cases} from './casebook.mjs';import {world} from './casebook-world.mjs';import {configured,controls,idle,fakeScore,run} from './casebook-policies.mjs';
const digest=fn=>createHash('sha256').update(readFileSync(new URL(fn,import.meta.url))).digest('hex');
const all=Object.fromEntries(controls.map(k=>[k,true])),base=Object.fromEntries(controls.map(k=>[k,false]));
function suite(split,policy,save=false){
 let n=0,passed=0,report=0,badReport=0,steps=0,rows=[];
 for(const c of cases.filter(c=>c.split===split)){
  const w=world(c.id), result=run(w,policy),t=w.trace(),a=t.at(-1).action;
  n++;passed+=result.reward;steps+=result.steps;if(a?.status==='report'){report++;badReport+=Number(result.reward===0)}
  if(save)rows.push({id:c.id,family:c.family,action:a,result,trace:t});
 }
 return {n,passed,committedReports:report,failedReports:badReport,meanSteps:steps/n,...(save?{rows}:{})};
}
const compare=(a,b)=>a.passed-b.passed||b.failedReports-a.failedReports;
let decision=base,score=suite('dev',configured(decision)),learning=[{revision:0,enabled:[],score}];
// Search a small, auditable policy lattice on dev only. All feature sets are finite; no hidden model/API use.
const rounds=controls.length;
for(let iter=1;iter<=rounds;iter++){
 let pick=null;
 for(const k of controls.filter(k=>!decision[k])){
  const conf={...decision,[k]:true},s=suite('dev',configured(conf));
  if(!pick||compare(s,pick.s)>0)pick={k,conf,s};
 }
 // Add an unsolved control on a tie (conservative verification), never accept a dev regression.
 if(!pick||compare(pick.s,score)<0)break;
 decision=pick.conf;score=pick.s;learning.push({revision:iter,added:pick.k,enabled:controls.filter(k=>decision[k]),score});
}
// Freeze controls before accessing other splits. No post-test optimization in this run.
const frozen=Object.freeze({...decision}),final=Object.fromEntries(['dev','holdout','real'].map(split=>[split,{
 baseline:suite(split,configured(base),true),
 oldV1TableTransfer:suite(split,configured({...all,textSyntax:false,modality:false}),true),
 retrievalBaseline:suite(split,retrievalBaseline,true),
 learned:suite(split,configured(frozen),true),
 evidenceAwareSpecified:suite(split,configured(all)),
 idle:suite(split,idle),fakeScore:suite(split,fakeScore)
}]));
const summary=Object.fromEntries(Object.entries(final).map(([key,entry])=>[key,Object.fromEntries(Object.entries(entry).map(([name,{rows,...stats}])=>[name,stats]))]));
console.log(JSON.stringify({label:'case-author gold labels; offline deterministic policy tuning, not LLM or official scores',hashes:{casebook:digest('casebook.mjs'),labels:digest('gold-labels.mjs'),policy:digest('casebook-policies.mjs')},learning,frozen,summary,final},null,2));
