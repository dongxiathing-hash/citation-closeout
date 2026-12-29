import {study,hash} from './v31-study.mjs';
const result=study();
console.log(JSON.stringify({kind:'V3.1 private developer-side regression, NOT independent or official benchmark',
 hashes:Object.fromEntries(['v3-world.mjs','v3-semantics.mjs','v3-policy.mjs','v31-semantics.mjs','v31-policy.mjs','v31-devcases.mjs','v31-composition.mjs'].map(f=>[f,hash(f)])),
 families:Object.fromEntries(Object.entries(result).map(([k,v])=>[k,{n:v.n,v2:v.v2,v3:v.v3,v31:v.v31,validWitness:v.validWitness,improvedFromV3:v.rows.filter(x=>x.v3===0&&x.v31===1).length,regressedFromV3:v.rows.filter(x=>x.v3===1&&x.v31===0).length,failures:v.rows.filter(x=>x.v31===0)}]))
},null,2));
