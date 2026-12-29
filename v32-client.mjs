import {spawn} from 'node:child_process';import {createInterface} from 'node:readline';import {evidencePolicyV32} from './v32-policy.mjs';
const child=spawn(process.execPath,['v3-cli.mjs',...process.argv.slice(2)],{stdio:['pipe','pipe','inherit']});
const exit=new Promise((r,j)=>{child.on('error',j);child.on('exit',c=>c===0?r():j(Error('world exit '+c)))});
const it=createInterface({input:child.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]();
const next=async()=>{const n=await it.next();if(n.done)throw Error('missing world feedback');return JSON.parse(n.value)};
const obs=await next();if(!obs.ready)throw Error('missing ready');
const policy=evidencePolicyV32(obs),events=[];let a=policy.next(),result;
do{if(a.value===undefined)throw Error('missing action');child.stdin.write(JSON.stringify(a.value)+'\n');result=await next();events.push({action:a.value,response:result});if(!result.done){if(a.done)throw Error('terminal action did not close');a=policy.next(result)}}while(!result.done);
child.stdin.end();await exit;
console.log(JSON.stringify({label:'real local V3.2 separate-process tool run; deterministic rule policy, no inference API',observation:obs,events,grade:result},null,2))
