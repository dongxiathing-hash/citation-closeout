// A live run of the same public V3.2 policy through a separate trusted JSONL world.
// Only the process holding the world judges the action. Public examples are calibration,
// not hidden test cases; use new adjudicated packets for evaluation.
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {v32dev,v32typed,v32stress} from './v32-devcases.mjs';
import {cases} from './casebook.mjs';import {labels} from './gold-labels.mjs';
import {worldV3} from './v3-world.mjs';
const root=dirname(fileURLToPath(import.meta.url));
const real=cases.find(c=>c.id==='R07');
const examples=[
 ['reference-count',{id:real.id,packet:real,gold:labels[real.id]}],
 ['latest-unresolved',v32dev.find(c=>c.id==='U12')],
 ['confidence-only',v32typed.find(c=>c.id==='T10')],
 ['dynamic-conflict',v32stress(32,'multiConflict')]
];
const dir=mkdtempSync(join(tmpdir(),'citation-closeout-'));
const runs=[];
try{
 for(const [name,c] of examples){
  const f=join(dir,name+'.json');writeFileSync(f,JSON.stringify(c));
  const p=spawnSync(process.execPath,['v32-client.mjs','--packet',f],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
  if(p.status!==0)throw Error(p.stderr||'JSONL example failed');
  const r=JSON.parse(p.stdout),reads=r.events.filter(e=>e.action.op==='read'),final=r.events.at(-1).action;
  runs.push({name,question:r.observation.question,budget:r.observation.budget,citationLimit:r.observation.citationLimit,reads:reads.length,
   representativeEvidence:reads.flatMap(e=>e.response.document?.lines??[]).filter(l=>final.citations.includes(l.loc)).slice(0,3),
   final,grade:r.grade});
 }
}finally{rmSync(dir,{recursive:true,force:true})}
const c=examples[1][1];
const bad1=worldV3(c.packet,c.gold),guessed={op:'file',status:'report',value:8100,citations:['OLD#1']};
const noReads=bad1.step(guessed),bad2=worldV3(c.packet,c.gold);
bad2.step({op:'catalog'});for(const d of c.packet.docs.filter(d=>d.subject===c.packet.question.subject&&d.tier==='primary'&&d.day<=c.packet.question.cutoff))bad2.step({op:'read',id:d.id});
const stale=bad2.step(guessed),bad3=worldV3(c.packet,c.gold);
bad3.step({op:'catalog'});for(const d of c.packet.docs.filter(d=>d.subject===c.packet.question.subject&&d.tier==='primary'&&d.day<=c.packet.question.cutoff))bad3.step({op:'read',id:d.id});
const self=bad3.step({op:'file',status:'ambiguous',citations:['NEW#1'],reward:1});
const result={kind:'Actual local V3.2 JSONL judge demonstration (no external model or organizer score)',runs,negativeControls:[{name:'guess without source reads',grade:noReads},{name:'stale historical value after complete reads',grade:stale},{name:'self-asserted reward',grade:self}]};
if(runs.some(r=>!r.grade.reward)||result.negativeControls.some(r=>r.grade.reward))throw Error('demonstration check failed');
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2));
else{
 console.log('Citation Closeout V3.2 — actual local demonstration\n');
 for(const r of runs)console.log(r.name+': PASS, '+r.reads+' reads, '+r.grade.steps+'/'+r.budget+' actions\n  '+JSON.stringify(r.final)+'\n  '+JSON.stringify(r.grade.checks)+'\n');
 for(const r of result.negativeControls)console.log(r.name+': reward '+r.grade.reward+' (expected 0)');
}
