import {readFileSync} from 'node:fs';import {createInterface} from 'node:readline';import {worldV3} from './v3-world.mjs';import {dev,stress} from './v3-devcases.mjs';
// The grader can be run in a trusted runtime with a private external packet+gold JSON.
// Example: node v3-cli.mjs --packet judge_case.json. Only the exposed JSONL tool responses reach the policy.
let c;
if(process.argv[2]==='--packet')c=JSON.parse(readFileSync(process.argv[3],'utf8'));
else if(process.argv[2]==='--stress')c=stress(Number(process.argv[3]),process.argv[4]??'conflict');
else c=dev.find(x=>x.id===(process.argv[2]??'V3D06'));
if(!c)throw Error('unknown case');
const w=worldV3(c.packet,c.gold),out=x=>process.stdout.write(JSON.stringify(x)+'\n');
out({ready:true,...w.observation});
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
 let a=null;try{if(Buffer.byteLength(line,'utf8')<2_000_000)a=JSON.parse(line)}catch{}
 const r=w.step(a);out(r);if(r.done)break
}
const r=w.finish();if(r)out(r);
