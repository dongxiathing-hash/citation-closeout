import test from 'node:test';import assert from 'node:assert/strict';
import {cases} from './casebook.mjs';import {labels} from './gold-labels.mjs';
import {dev,stress} from './v3-devcases.mjs';import {worldV3,runV3,validateInstance} from './v3-world.mjs';import {evidencePolicy} from './v3-policy.mjs';
const legacy=cases.map(c=>({id:c.id,packet:c,gold:labels[c.id]}));
const stressCases=[0,1,6,10,11,12,16,28,64,128].flatMap(n=>['absent','large',...(n>=2?['conflict']:[])].map(mode=>stress(n,mode)));
const all=[...legacy,...dev,...stressCases];
const eligible=p=>p.docs.filter(d=>d.subject===p.question.subject&&d.tier==='primary'&&d.day<=p.question.cutoff);
function action(gold){const {refs=[],alternatives=[],...x}=structuredClone(gold);for(const [k,v] of Object.entries(x))if(v===null)delete x[k];return {op:'file',...x,citations:[...refs,...(alternatives.length?[alternatives[0]]:[])]}}
function prep(c,skip){const w=worldV3(c.packet,c.gold);w.step({op:'catalog'});for(const d of eligible(c.packet)){if(d.id!==skip)w.step({op:'read',id:d.id})}return w}
function grade(c,mutate=x=>x,skip){return prep(c,skip).step(mutate(action(c.gold))).reward}
test('V3 maintains V2 backwards semantic compatibility on all 46 supplied author cases',()=>{
 for(const c of legacy){assert.equal(runV3(worldV3(c.packet,c.gold),evidencePolicy).reward,1,c.id)}
});
test('new development typed semantics vs independently specified labels',()=>{
 for(const c of dev){assert.equal(runV3(worldV3(c.packet,c.gold),evidencePolicy).reward,1,c.id)}
});
test('structural feasibility certificate and actual constructive replay agree; 19 previous cap-impossible stress cases now pass',()=>{
 let oldImpossible=0;
 for(const c of stressCases){const w=worldV3(c.packet,c.gold),cert=w.feasibility();assert.equal(cert.minActions,cert.eligiblePrimaryDocuments+2);assert.equal(cert.budget,cert.minActions+1);assert(cert.citationLimit>=cert.minimalCitations);
  if(cert.minActions>12||cert.minimalCitations>8)oldImpossible++;
  assert.equal(runV3(w,evidencePolicy).reward,1,c.id);
  assert.equal(w.trace().length,cert.minActions,c.id)
 }
 assert.equal(oldImpossible,19);
 const large=stress(128,'conflict'),w=worldV3(large.packet,large.gold),r=runV3(w,evidencePolicy);assert.equal(r.reward,1);assert.equal(w.trace().at(-1).action.citations.length,128);assert.equal(r.steps,130);
});
test('all privately adjudicated answers accept legal constructive witness without policy parser',()=>{
 for(const c of all){assert.equal(grade(c),1,c.id)}
});
test('a correct typed answer without receipts/coverage never works',()=>{
 for(const c of all){assert.equal(worldV3(c.packet,c.gold).step(action(c.gold)).reward,0,c.id)}
});
test('a single omitted eligible primary document is a coverage failure',()=>{
 for(const c of all){const d=eligible(c.packet)[0];if(d){const r=prep(c,d.id).step(action(c.gold));assert.equal(r.reward,0,c.id);assert.equal(r.checks.coverage,false)}}
});
test('bogus, duplicate, and extra non-eligible citations always fail; no reward self-assertion',()=>{
 for(const c of all){
  assert.equal(grade(c,x=>({...x,citations:[...x.citations,'fictitious#L1']})),0,c.id);
  assert.equal(grade(c,x=>({...x,citations:[...x.citations,x.citations[0]]})),0,c.id);
  assert.equal(grade(c,x=>({...x,reward:1})),0,c.id)
 }
});
test('point or approximate numbers, typed interval values, and competing status cannot be swapped',()=>{
 for(const c of all){
  let x=action(c.gold),w=prep(c);
  if(x.status==='report'||x.status==='approximate'){
   assert.equal(w.step({...x,value:x.value+1}).reward,0,c.id);
   assert.equal(grade(c,a=>({...a,status:a.status==='report'?'approximate':'report'})),0,c.id);
   assert.equal(grade(c,a=>({...a,value:String(a.value)})),0,c.id)
  }else if(x.status==='interval'){
   assert.equal(w.step({...x,upper:x.upper+1}).reward,0,c.id);
   const wrong={...x,intervalKind:x.intervalKind==='range'?'margin':'range'};delete wrong.confidenceBp;
   assert.equal(grade(c,()=>wrong),0,c.id);
   assert.equal(grade(c,a=>({...a,value:a.lower})),0,c.id)
  }else assert.equal(w.step({...x,value:1}).reward,0,c.id)
 }
});
test('a truthful secondary digest is not valid evidence and cannot replace an authoritative row',()=>{
 const c=stress(12,'large'),w=prep(c);w.step({op:'read',id:'DIGEST'});const out=w.step({...action(c.gold),citations:['DIGEST#1']});assert.equal(out.reward,0);assert(out.checks.observed);assert(!out.checks.evidence)
});
test('missing conflict leg and contradiction-free alternative validation',()=>{
 for(const c of all){
  if(c.gold.status==='conflict')assert.equal(grade(c,x=>({...x,citations:x.citations.slice(1)})),0,c.id);
  if(c.gold.alternatives?.length)for(const ref of c.gold.alternatives)assert.equal(grade(c,x=>({...x,citations:[...c.gold.refs,ref]})),1,c.id)
 }
});
test('dynamic budget expires, closes once, no retry after final verdict',()=>{
 for(const c of [dev[0],stress(12,'conflict'),stress(64,'absent')]){
  let w=worldV3(c.packet,c.gold),r;
  for(let i=0;i<w.observation.budget;i++)r=w.step({op:'catalog'});
  assert.equal(r.reward,0);assert.equal(r.checks.withinBudget,false);assert.equal(w.step(action(c.gold)).error,'closed')
 }
});
test('reject malformed structurally impossible instances before giving them to an agent',()=>{
 const c=dev[0],bad=(f)=>{let {packet,gold}=structuredClone(c);f(packet,gold);assert.throws(()=>validateInstance(packet,gold),/Invalid evidence instance/)};
 bad((p,g)=>p.docs.push(structuredClone(p.docs[0])));
 bad((p,g)=>p.docs[0].lines.push(structuredClone(p.docs[0].lines[0])));
 bad((p,g)=>p.docs[0].day=999);
 bad((p,g)=>g.refs=['fabricated']);
 bad((p,g)=>g.alternatives=[g.refs[0]]);
 bad((p,g)=>g.status='conflict');
 bad((p,g)=>g.value=99999);
 bad((p,g)=>{g.status='interval';delete g.value;Object.assign(g,{intervalKind:'range',lower:9000,upper:8000})});
 bad((p,g)=>p.question.unit='dollars');
 bad((p,g)=>{p.docs=Array.from({length:257},(_,i)=>({...p.docs[0],id:'id'+i,lines:[]}))});
});
test('private metadata never appears in the visible question, catalog or read responses',()=>{
 const c=structuredClone(dev[0]);c.packet.question.gold='do-not-expose';c.packet.docs[0].secretLabel='do-not-expose';c.packet.docs[0].lines[0].gold='do-not-expose';const w=worldV3(c.packet,c.gold);
 const data=[w.observation,w.step({op:'catalog'}),w.step({op:'read',id:'P'})];
 assert(!JSON.stringify(data).includes('do-not-expose'));assert.equal(w.step(action(c.gold)).reward,1)
});
