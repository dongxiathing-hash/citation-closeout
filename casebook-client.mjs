// Live demo: the client receives only observations from a distinct JSONL world process.
// The published local suite is not a secret against an arbitrary process with repository/filesystem access.
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {readFileSync} from 'node:fs';
import {configured} from './casebook-policies.mjs';
const study=JSON.parse(readFileSync(new URL('./evaluation-summary.json',import.meta.url),'utf8'));
const policy=configured(Object.freeze(study.frozen));
const args=process.argv[2]?['casebook-cli.mjs',process.argv[2]]:['casebook-cli.mjs'];
const child=spawn(process.execPath,args,{stdio:['pipe','pipe','inherit']});
const exit=new Promise((res,rej)=>{child.on('error',rej);child.on('exit',code=>code===0?res():rej(Error('world exit '+code)))});
const lines=createInterface({input:child.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]();
const next=async()=>{const {done,value}=await lines.next();if(done)throw Error('world ended before final feedback');return JSON.parse(value)};
const obs=await next();if(obs.ready!==true)throw Error('missing observation');
const gen=policy(obs),transcript=[];let action=gen.next(),grade;
while(!grade){
 const a=action.value;if(!a)throw Error('policy ended without filing');
 child.stdin.write(JSON.stringify(a)+'\n');
 const result=await next();transcript.push({action:a,response:result});
 if(result.done){grade=result;break}
 if(action.done)throw Error('terminal action did not close world');
 action=gen.next(result);
}
child.stdin.end();await exit;
console.log(JSON.stringify({label:'Actual two-process live local run; no model API',observation:obs,transcript,grade},null,2));
