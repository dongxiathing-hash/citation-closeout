// Trusted worker reads optional private raw files. The client receives only JSONL tool messages.
// For blind trials, keep the worker's filesystem/answer generation inaccessible to the client.
import {spawnSync} from 'node:child_process';import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';import {resolve} from 'node:path';import {worldV3} from '../v3-world.mjs';
const args=process.argv.slice(2),arg=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d,here=fileURLToPath(new URL('.',import.meta.url)),data=resolve(arg('--data',here+'data')),table=arg('--table','TPS00001'),scope=arg('--scope',null),seed=Number(arg('--seed',String(Math.floor(Math.random()*2147483647))));
if(!['TPS00001','TOUR_OCC_ARNAT'].includes(table)||!Number.isSafeInteger(seed))throw Error('invalid options');
const p=spawnSync('python3',[here+'source.py',data,table,'--seed',String(seed),...(scope?['--scope',scope]:[])],{encoding:'utf8',maxBuffer:32<<20});
if(p.status!==0)throw Error('Official snapshots did not pass concordance: '+(p.stderr||p.error));const rows=p.stdout.trim().split('\n').filter(Boolean).map(JSON.parse);
if(!rows.length)throw Error('No matching public cell');let x=(Math.imul(seed>>>0,1664525)+1013904223)>>>0;
const c=rows[Math.floor(x/2**32*rows.length)],w=worldV3(c.packet,c.gold);const out=o=>process.stdout.write(JSON.stringify(o)+'\n');
out({ready:true,...w.observation,cellContract:{metric:'An unqualified comparable published count, not the true count in the world. This lane uses its public quotation contract, not an organizer or publisher judgement.',source:'Real aggregate Eurostat TSV fields. A line JSON-decodes to [seriesAxisHeader, seriesKey, periodHeader, verbatimCellToken]; join the axis names to key codes and labeled period. Match all requested dimensions, not positions. All eligible primary documents must be opened.',qualifiers:'Use report for an unflagged exact count; approximate for e (estimated) or i (imputed) without any other flag. For p (provisional), b (break in series), d (definition change), n (not significant), u (low reliability), other or mixed caveats, do not quote an unqualified point: file ambiguous with that source. A colon/missing cell or isolated f forecast does not supply a reported observation: after complete primary reads file not_reported citing INDEX. The unchecked research digest is synthetic and not evidence.',reward:'The same seven local ALK checks as the submitted V3.2 world; no reference decision is supplied to this client.'}});
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){let a=null;try{if(Buffer.byteLength(line)<2000000)a=JSON.parse(line)}catch{};const r=w.step(a);out(r);if(r.done)break}
const end=w.finish();if(end)out(end);

