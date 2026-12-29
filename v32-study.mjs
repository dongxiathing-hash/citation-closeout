import {families as oldFamilies,witness,opened,hash} from './v31-study.mjs';
import {v32dev,v32typed,v32stress} from './v32-devcases.mjs';
import {worldV3,runV3} from './v3-world.mjs';
import {evidencePolicyV31} from './v31-policy.mjs';import {evidencePolicyV32} from './v32-policy.mjs';
export {witness,opened,hash};
export const families={...oldFamilies,newSafety:v32dev,newTypedNatural:v32typed,newDynamicSafety:[12,32,64,128].flatMap(n=>['none','unknown','typed','multiConflict'].map(m=>v32stress(n,m)))};
export function study(){
 const results={};
 for(const [name,cases] of Object.entries(families)){
  const rows=cases.map(c=>{
   const before=worldV3(c.packet,c.gold),after=worldV3(c.packet,c.gold);
   const b=runV3(before,evidencePolicyV31),a=runV3(after,evidencePolicyV32);
   const ba=before.trace().at(-1).action,aa=after.trace().at(-1).action;
   const witnessResult=opened(c).step(witness(c.gold));
   return {id:c.id,v31:b.reward,v32:a.reward,v31FalseExact:!b.reward&&ba.status==='report'?1:0,v32FalseExact:!a.reward&&aa.status==='report'?1:0,witness:witnessResult.reward,checks:a.checks,action:aa};
  });
  results[name]={n:rows.length,v31:rows.reduce((a,b)=>a+b.v31,0),v32:rows.reduce((a,b)=>a+b.v32,0),v31FalseExact:rows.reduce((a,b)=>a+b.v31FalseExact,0),v32FalseExact:rows.reduce((a,b)=>a+b.v32FalseExact,0),validWitness:rows.reduce((a,b)=>a+b.witness,0),improved:rows.filter(r=>r.v31===0&&r.v32===1).length,regressed:rows.filter(r=>r.v31===1&&r.v32===0).length,failures:rows.filter(r=>!r.v32)};
 }
 return results;
}
