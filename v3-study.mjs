import {cases} from './casebook.mjs';import {labels} from './gold-labels.mjs';import {world as oldWorld} from './casebook-world.mjs';import {configured,controls,run as runOld} from './casebook-policies.mjs';import {worldV3,validateInstance,runV3} from './v3-world.mjs';import {evidencePolicy} from './v3-policy.mjs';import {dev,stress} from './v3-devcases.mjs';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
const cfg=Object.fromEntries(controls.map(k=>[k,true])),baseline=configured(cfg);
const legacy=cases.map(c=>({id:c.id,packet:c,gold:labels[c.id]}));
const long=[0,1,6,10,11,12,16,28,64,128].flatMap(n=>['absent','large',...(n>=2?['conflict']:[])].map(mode=>stress(n,mode)));
const families=[['legacy',legacy],['authoredV3Development',dev],['dynamicStress',long]];
const outputs={};
function directGold(g){const {refs=[],alternatives=[],...body}=g;for(const k of Object.keys(body))if(body[k]===null)delete body[k];return {op:'file',...body,citations:[...refs,...(alternatives.length?[alternatives[0]]:[])]}}
function opened(w,p){w.step({op:'catalog'});for(const d of p.docs.filter(d=>d.subject===p.question.subject&&d.tier==='primary'&&d.day<=p.question.cutoff))w.step({op:'read',id:d.id})}
for(const [name,list] of families){
 let results=[];
 for(const c of list){
  const before=worldV3(c.packet,c.gold), b=runV3(before,baseline), after=worldV3(c.packet,c.gold), r=runV3(after,evidencePolicy);
  const w=worldV3(c.packet,c.gold);opened(w,c.packet);const witness=w.step(directGold(c.gold));
  results.push({id:c.id,status:c.gold.status,baseline:b.reward,v3:r.reward,constructive:witness.reward,cap:after.feasibility(),beforeAction:before.trace().at(-1).action,afterAction:after.trace().at(-1).action,checks:r.checks});
 }
 outputs[name]={n:results.length,baselinePassed:results.reduce((a,x)=>a+x.baseline,0),v3Passed:results.reduce((a,x)=>a+x.v3,0),constructivePassed:results.reduce((a,x)=>a+x.constructive,0),results};
}
function hash(f){return createHash('sha256').update(readFileSync(new URL(f,import.meta.url))).digest('hex')}
console.log(JSON.stringify({label:'private V3 author-development and regression, not independent heldout or official score',hashes:Object.fromEntries(['v3-world.mjs','v3-semantics.mjs','v3-policy.mjs','v3-devcases.mjs'].map(f=>[f,hash(f)])),outputs},null,2));
