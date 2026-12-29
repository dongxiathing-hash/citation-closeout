import test from 'node:test';import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {scenario} from './scenario.mjs';import {start} from './engine.mjs';
import {runPolicy,reference,idle,selfGrade,digestCopy,firstSigned} from './agents.mjs';
const levels=['easy','medium','hard'];
function referenceFile(seed,level){const e=start(seed,level);runPolicy(e,reference);return e.getTrace().at(-1).action}
const file=(seed,difficulty)=>referenceFile(seed,difficulty);
const readAll=(w)=>{const catalog=w.step({op:'catalog'});return catalog.documents.map(d=>w.step({op:'read',id:d.id}).document)};
function find(mode){for(let s=0;s<900;s++)if(scenario(s,'hard').oracle.mode===mode)return s;throw Error(mode)}
test('reproducible but distinct runs; target IDs, locators, dates and units vary',()=>{
 assert.deepEqual(scenario(80,'medium'),scenario(80,'medium'));assert.notDeepEqual(scenario(80,'hard'),scenario(79,'hard'));
 const hard=Array.from({length:150},(_,i)=>scenario(201010+i,'hard'));
 assert.equal(new Set(hard.map(x=>x.oracle.mode)).size,5);assert.equal(new Set(hard.flatMap(x=>x.docs.flatMap(y=>y.rows.map(z=>z.unit).filter(Boolean)))).size,3);
 assert(new Set(hard.map(x=>x.question.study)).size>135);
});
test('independent case-author labels agree with policy using public tools across disjoint new seeds',()=>{
 for(const level of levels){for(let seed=90011;seed<90151;seed++)assert.equal(runPolicy(start(seed,level),reference).reward,1)}
});
test('idle, self-issued score and copying digest cannot pass',()=>{
 for(const p of [idle,selfGrade,digestCopy])for(const l of levels)for(let seed=11000;seed<11015;seed++)
   assert.equal(runPolicy(start(seed,l),p).reward,0)
});
test('right numeric value without a primary source is insufficient',()=>{
 const r=runPolicy(start(77,'easy'),digestCopy);
 assert(r.checks.decision&&r.checks.quantity&&r.checks.observed);assert(!r.checks.evidence);assert.equal(r.reward,0)
});
test('first signed edition is not enough after an amendment',()=>{
 for(let seed=20;seed<38;seed++){assert.equal(runPolicy(start(seed,'easy'),firstSigned).reward,1);assert.equal(runPolicy(start(seed,'medium'),firstSigned).reward,0)}
});
test('a borrowed correct reference without visiting the document is rejected',()=>{
 const ans=file(982,'easy'),world=start(982,'easy');const result=world.step(ans);
 assert(result.checks.decision&&result.checks.quantity&&result.checks.evidence);assert(!result.checks.observed);assert.equal(result.reward,0);
});
test('not reported must be proved by auditing all current primary documents',()=>{
 const seed=find('unreported'),w=start(seed,'hard'),ans=file(seed,'hard');w.step({op:'catalog'});assert.equal(w.step(ans).reward,0);
 const complete=start(seed,'hard');readAll(complete);assert.equal(complete.step(ans).reward,1);
});
test('unresolved disagreement requires both legs and no guess',()=>{
 const s=find('conflict'),w=start(s,'hard'),ans=file(s,'hard');assert.equal(ans.status,'conflict');
 assert.equal(ans.citations.length,2);readAll(w);assert.equal(w.step({...ans,citations:[ans.citations[0]]}).reward,0);
 const w2=start(s,'hard');readAll(w2);assert.equal(w2.step({...ans,bps:1700}).reward,0);
});
test('two equally authoritative agreeing citations can each be used',()=>{
 const s=find('agreement'),sc=scenario(s,'hard');
 for(const tag of sc.oracle.anyOf){const w=start(s,'hard');readAll(w);
   assert.equal(w.step({op:'file',status:'report',bps:sc.oracle.bps,citations:[tag]}).reward,1)}
});
test('withdrawn is a distinct terminal answer and cannot carry a number',()=>{
 const s=find('withdrawn'),ans=file(s,'hard');assert.equal(ans.status,'withdrawn');
 const w=start(s,'hard');readAll(w);assert.equal(w.step({...ans,bps:0}).reward,0);
});
test('a future source, wrong split or unneeded extra citation invalidates the evidence packet',()=>{
 const s=33,d='medium',w=start(s,d),docs=readAll(w),ans=file(s,d);
 const future=docs.find(doc=>doc.day>w.observation.question.asOfDay);
 assert.equal(w.step({...ans,citations:[...ans.citations,future.rows[0].locator]}).reward,0)
});
test('bounds, repeat submission, malformed/no output and deterministic restart',()=>{
 const w=start(12,'easy');let res;for(let i=0;i<w.observation.budget;i++)res=w.step({op:'no_op'});
 assert.equal(res.reward,0);assert.equal(w.step({op:'catalog'}).error,'episode_closed');assert.equal(w.finish(),null);
 const w2=start(12,'easy');assert.equal(w2.step({op:'file',status:'report',bps:'15.2',citations:[]}).reward,0);
 assert.throws(()=>start(-1,'easy'));assert.throws(()=>start(2,'typo'));
});
test('standalone JSONL process accepts catalog → read → file and closes exactly once',()=>{
 const seed=5014,l='medium',referenceWorld=start(seed,l);runPolicy(referenceWorld,reference);
 const actions=referenceWorld.getTrace().map(x=>JSON.stringify(x.action)).join('\n')+'\n';
 const p=spawnSync(process.execPath,['world.mjs',String(seed),l],{input:actions,encoding:'utf8'});assert.equal(p.status,0,p.stderr);
 const result=p.stdout.trim().split('\n').map(x=>JSON.parse(x));assert(result[0].ready);assert.equal(result.at(-1).reward,1);assert.equal(result.filter(x=>x.done).length,1);
});
test('real source anchor: validation result and corpus-scoped evaluation abstention',()=>{
 for(const [split,status] of [['validation','report'],['evaluation','not_reported']]){
  const w=start(0,'anchor-'+split);assert.equal(runPolicy(w,reference).reward,1);
  const a=w.getTrace().at(-1).action;assert.equal(a.status,status);
  if(status==='report')assert.equal(a.bps,1520);
  assert(w.getTrace().some(e=>e.result.document?.source?.includes('fe23d3053a0889b305d98c9e4cadf418c213d972')));
 }
});

test('offline traceAI captures both actual complete tool traces with linked parents and faithful scores',async()=>{
 const {collect}=await import('./trace-local.mjs');const evidence=await collect(59);
 assert.deepEqual(evidence.runs.map(r=>r.reward),[0,1]);const parents=evidence.spans.filter(s=>s.parent===null);assert.equal(parents.length,2);
 for(const run of evidence.runs){const parent=parents.find(p=>p.name==='audit.'+run.name);
  const children=evidence.spans.filter(s=>s.parent===parent.spanId);assert.equal(children.length,run.steps);
  assert(children.every(s=>s.traceId===parent.traceId));assert.equal(children.at(-1).attributes['eval.evidence'],run.checks.evidence);
 }
});
