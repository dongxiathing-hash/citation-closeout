import test from 'node:test';import assert from 'node:assert/strict';
import {families,witness,opened,hash} from './v31-study.mjs';
import {worldV3,runV3} from './v3-world.mjs';import {evidencePolicyV31} from './v31-policy.mjs';
for(const [family,cases] of Object.entries(families)) test(family+': complete evidence policy and legal constructive witness',()=>{
 for(const c of cases){
  const w=worldV3(c.packet,c.gold),r=runV3(w,evidencePolicyV31);
  assert.equal(r.reward,1,c.id+' '+JSON.stringify(w.trace().at(-1).action));
  assert.equal(r.steps,w.feasibility().minActions,c.id);
  assert.equal(opened(c).step(witness(c.gold)).reward,1,c.id+' witness');
 }
});
test('V3 grader and prior typed parser are bit-for-bit frozen',()=>{
 assert.equal(hash('v3-world.mjs'),'eaf4ea70f0cc5676ec24594a4dfb59c9b8849f427b2078cb64cbc147d3e2d960');
 assert.equal(hash('v3-semantics.mjs'),'c0645fee6c8f37c25bd85e166ea8eb7708db03bc81565948cfeb5104330e3cc4');
 assert.equal(hash('v3-policy.mjs'),'902320b11eabbab4d825df73fbd69491b37c7814ed07f01a58f4fa629a1e7ec5');
});
