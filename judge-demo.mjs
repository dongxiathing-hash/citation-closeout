// A self-contained local contest-style demonstration. No policy sees the seed or gold state.
import {spawn} from 'node:child_process';import {createInterface} from 'node:readline';import {randomInt} from 'node:crypto';
import {reference,idle,digestCopy,selfGrade} from './agents.mjs';
const fixed=process.argv[2]===undefined?null:Number(process.argv[2]);if(fixed!==null&&(!Number.isInteger(fixed)||fixed<0||fixed>0xfffffffd))throw Error('seed base outside range');
async function play(seed,level,policy){
 const p=spawn(process.execPath,['world.mjs',String(seed),level],{stdio:['pipe','pipe','inherit']});
 const exit=new Promise((res,rej)=>{p.on('error',rej);p.on('exit',code=>code===0?res():rej(Error('child exit '+code)))});
 const i=createInterface({input:p.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]();
 const next=async()=>{const res=await i.next();if(res.done)throw Error('no grade');return JSON.parse(res.value)};
 const obs=await next();if(!obs.ready)throw Error('world not ready');
 const g=policy(obs);let n=g.next(),r=null;
 while(!r||!r.done){
  if(n.value===undefined){p.stdin.end();r=await next();break}
  p.stdin.write(JSON.stringify(n.value)+'\n');r=await next();if(!r.done){if(n.done)throw Error('file did not close');n=g.next(r)}
 }
 p.stdin.end();await exit;
 return {reward:r.reward,checks:r.checks,steps:r.steps};
}
const levels=['easy','medium','hard'],agents={good:reference,idle,wrongSource:digestCopy,forgedReward:selfGrade},results=[];
for(let j=0;j<levels.length;j++){
 const level=levels[j],seed=fixed===null?randomInt(0,2**32):fixed+j;
 const grades={};
 for(const [key,policy] of Object.entries(agents))grades[key]=await play(seed,level,policy);
 results.push({level,seed,grades});
}
console.log(JSON.stringify({kind:'contest-style local demo only',note:'fresh generated cases, user can supply seed base; policies see only tools',results},null,2));
