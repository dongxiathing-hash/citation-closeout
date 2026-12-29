import test from 'node:test';import assert from 'node:assert/strict';
import {families,witness,opened,hash} from './v32-study.mjs';
import {worldV3,runV3} from './v3-world.mjs';import {evidencePolicyV32} from './v32-policy.mjs';
for(const [family,cs] of Object.entries(families))test(family+': safety, actual reward, all eligible reads, independent constructive witness',()=>{
 for(const c of cs){const w=worldV3(c.packet,c.gold),r=runV3(w,evidencePolicyV32),a=w.trace().at(-1).action;
  assert.equal(r.reward,1,c.id+' '+JSON.stringify(a));
  assert.equal(r.steps,w.feasibility().minActions,c.id);
  assert.equal(opened(c).step(witness(c.gold)).reward,1,c.id+' witness');
 }
});
test('Unchanged V3 grader and frozen prior policies',()=>{
 const frozen={'v3-world.mjs':'eaf4ea70f0cc5676ec24594a4dfb59c9b8849f427b2078cb64cbc147d3e2d960','v3-semantics.mjs':'c0645fee6c8f37c25bd85e166ea8eb7708db03bc81565948cfeb5104330e3cc4','v3-policy.mjs':'902320b11eabbab4d825df73fbd69491b37c7814ed07f01a58f4fa629a1e7ec5','v31-semantics.mjs':'33c79c10fd2facb34994ceb2aa2dd057c30d57f7144a25f9bd07d83e908665c4','v31-policy.mjs':'bb41a09a914eb20e027703f5b2ce6c699e8a927fd5dbd04c0b6983e3f0edb6a9'};
 for(const [f,s] of Object.entries(frozen))assert.equal(hash(f),s);
});
