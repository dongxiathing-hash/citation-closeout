import {cases} from './casebook.mjs';import {labels} from './gold-labels.mjs';
import {dev,stress} from './v3-devcases.mjs';import {v31dev,v31stress} from './v31-devcases.mjs';import {composition} from './v31-composition.mjs';
import {worldV3,runV3} from './v3-world.mjs';import {evidencePolicy} from './v3-policy.mjs';import {evidencePolicyV31} from './v31-policy.mjs';
import {configured,controls} from './casebook-policies.mjs';import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
export const families={
 legacy:cases.map(c=>({id:c.id,packet:c,gold:labels[c.id]})),
 originalV3Typed:dev,
 originalV3Stress:[0,1,6,10,11,12,16,28,64,128].flatMap(n=>['absent','large',...(n>=2?['conflict']:[])].map(mode=>stress(n,mode))),
 newAuthoredSemantics:v31dev,
 newDynamicNaturalStress:[2,4,8,12,16,32,128].flatMap(n=>['absent','late','conflict'].map(mode=>v31stress(n,mode))),
 newFactorCombination:composition()
};
export function witness(gold){const {refs=[],alternatives=[],...body}=gold;for(const k of Object.keys(body))if(body[k]===null)delete body[k];return {op:'file',...body,citations:[...refs,...(alternatives.length?[alternatives[0]]:[])]}}
export function opened(c,skip){let w=worldV3(c.packet,c.gold);w.step({op:'catalog'});for(const d of c.packet.docs.filter(d=>d.subject===c.packet.question.subject&&d.tier==='primary'&&d.day<=c.packet.question.cutoff))if(d.id!==skip)w.step({op:'read',id:d.id});return w}
const baseline=configured(Object.fromEntries(controls.map(k=>[k,true])));
export function study(){
 let results={};
 for(const [family,cs] of Object.entries(families)){
  const rows=cs.map(c=>{
   const b=runV3(worldV3(c.packet,c.gold),baseline),v3=runV3(worldV3(c.packet,c.gold),evidencePolicy),w=worldV3(c.packet,c.gold),v31=runV3(w,evidencePolicyV31);
   const direct=opened(c).step(witness(c.gold));
   return {id:c.id,v2:b.reward,v3:v3.reward,v31:v31.reward,validWitness:direct.reward,action:w.trace().at(-1).action,checks:v31.checks,certificate:w.feasibility()};
  });
  results[family]={n:rows.length,v2:rows.reduce((a,b)=>a+b.v2,0),v3:rows.reduce((a,b)=>a+b.v3,0),v31:rows.reduce((a,b)=>a+b.v31,0),validWitness:rows.reduce((a,b)=>a+b.validWitness,0),rows};
 }
 return results;
}
export function hash(f){return createHash('sha256').update(readFileSync(new URL(f,import.meta.url))).digest('hex')}
