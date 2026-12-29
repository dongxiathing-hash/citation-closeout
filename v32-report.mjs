import {study,hash} from './v32-study.mjs';
const families=study();
console.log(JSON.stringify({kind:'Private V3.2 author-side tests, not independent blind or official scores. False exact is any incorrect terminal report.',
 hashes:Object.fromEntries(['v3-world.mjs','v3-semantics.mjs','v3-policy.mjs','v31-semantics.mjs','v31-policy.mjs','v32-semantics.mjs','v32-policy.mjs','v32-devcases.mjs'].map(f=>[f,hash(f)])),families,
 totals:Object.fromEntries(['n','v31','v32','v31FalseExact','v32FalseExact','validWitness','improved','regressed'].map(k=>[k,Object.values(families).reduce((s,f)=>s+f[k],0)]))},null,2));
