// No case ID, labels or intended answer is exposed to the policy client. Launch the CLI in a separate trusted runtime.
// Query metadata, evidence text and document registry are visible. Offline adjudication requires all primary reads.
import {createInterface} from 'node:readline';import {randomInt} from 'node:crypto';import {cases} from './casebook.mjs';import {world} from './casebook-world.mjs';
const held=cases.filter(c=>c.split==='holdout');
const w=world(process.argv[2]??held[randomInt(held.length)].id),out=x=>console.log(JSON.stringify(x));
out({ready:true,...w.observation});
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 let a=null;try{if(line.length<18000)a=JSON.parse(line)}catch{};
 const r=w.step(a);out(r);if(r.done)break;
}
const r=w.finish();if(r)out(r);
