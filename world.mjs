// Trusted process; connect the agent over stdin/stdout, not by importing the grader.
// Do not hand the evaluation seed or same-process privileges to a contestant.
import {createInterface} from 'node:readline';
import {randomInt} from 'node:crypto';
import {start} from './engine.mjs';
const seed=process.argv[2]===undefined?randomInt(0,2**32):Number(process.argv[2]);
const level=process.argv[3]??'hard'; const world=start(seed,level);
const out=x=>process.stdout.write(JSON.stringify(x)+'\n');
out({ready:true,...world.observation});
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
  let action=null;try{if(line.length<15000)action=JSON.parse(line)}catch{}
  const result=world.step(action);out(result);if(result.done)break;
}
const final=world.finish();if(final)out(final);
