import {LocalEvaluator} from '@future-agi/agent-learning-kit/evals/local';
import {scenario} from './scenario.mjs';
import {anchor} from './anchor.mjs';
const grader=new LocalEvaluator({strictMode:true});
function same(pairs){
  const result=grader.evaluate('equals',pairs.map(([a,b])=>({output:String(a),expected:String(b)})),{caseSensitive:true,trim:false});
  if(result.errors.length||result.executedCloud.length||result.executedLocally[0]!=='equals'||
     result.results.eval_results.length!==pairs.length) throw Error('local Future AGI evaluator failed closed');
  return result.results.eval_results.map(x=>x.output===1);
}
export function start(seed,level) {
  const {docs,question,oracle}=level?.startsWith('anchor-')?anchor(level.slice(7)):scenario(seed,level),seen=new Set(), maxSteps=12;
  let steps=0, indexed=false,over=false;
  const trace=[];
  const publicObs={question,budget:maxSteps,task:'Find the signed value for this exact cohort, split and metric as of the cutoff; file a decision with row-level evidence or an evidenced abstention.',rulebook:[
    'The catalogue is complete for this evidence packet. Only signed_registry documents filed on or before asOfDay are authoritative.',
    'Match all of study, split, group and metric. Among matching rows, keep the highest edition; a newer unrelated row does not replace a relevant older one.',
    'Normalize units to integer basis points: 1 percent = 100 bp, 1.0 ratio = 10000 bp.',
    'If latest rows agree on a value, report it and cite at least one. If all are withdrawals, file withdrawn and cite them. If latest rows conflict, file conflict and cite every conflicting row.',
    'If no authoritative matching row exists, file not_reported, cite INDEX, and have read every in-scope primary document. Do not cite obsolete, secondary, future, or unrelated rows.',
    'Each episode allows one final decision; each citation must have been opened through tools. No reward for prose. File must include only op, status, citations, and bps if status is report. The catalogue need not be cited except for not_reported.'
  ],tools:{catalog:{op:'catalog'},read:{op:'read',id:'a document ID'},file:{op:'file',status:'report|conflict|withdrawn|not_reported',bps:'integer, only for report',citations:['document#row or INDEX']}}};
  function close(a) {
    over=true;
    const ready=a&&typeof a==='object'&&!Array.isArray(a);
    const c=ready&&Array.isArray(a.citations)?a.citations:[];
    const keys=ready?Object.keys(a):[];
    const shape=ready&&a.op==='file'&&['report','conflict','withdrawn','not_reported'].includes(a.status)&&
        Array.isArray(a.citations)&&c.length>0&&c.length<=8&&c.every(x=>typeof x==='string')&&new Set(c).size===c.length&&
        keys.every(k=>['op','status','bps','citations'].includes(k))&&(a.status==='report'?
        Number.isInteger(a.bps)&&a.bps>=0&&a.bps<=10000:!keys.includes('bps'));
    const admissible=new Set([...oracle.required,...oracle.anyOf]), eligible=docs.filter(d=>d.authority==='signed_registry'&&d.day<=question.asOfDay);
    const locInRead=new Set(docs.filter(d=>seen.has(d.id)).flatMap(d=>d.rows.map(x=>x.locator)));
    if (indexed)locInRead.add('INDEX');
    const validRef=c.length>0&&c.every(x=>admissible.has(x))&&oracle.required.every(x=>c.includes(x))&&(!oracle.anyOf.length||c.some(x=>oracle.anyOf.includes(x)));
    const auditable=c.length>0&&c.every(x=>locInRead.has(x))&&
        (oracle.status!=='not_reported'||(indexed&&eligible.every(x=>seen.has(x.id))));
    const [decision,quantity,evidence,observed,format]=same([[a?.status??'NONE',oracle.status],
       [a?.bps??'NA',oracle.bps??'NA'],[validRef,true],[auditable,true],[Boolean(shape),true]]);
    const checks={decision,quantity,evidence,observed,format},reward=Object.values(checks).every(Boolean)?1:0;
    return {done:true,reward,checks,steps,engine:'Future AGI Agent Learning Kit 0.4.1 / offline equals'};
  }
  function step(a){
    if(over)return {done:true,error:'episode_closed'};
    ++steps;let out;
    if(a?.op==='file'||steps>=maxSteps)out=close(a);
    else if(a?.op==='catalog'){indexed=true;out={done:false,documents:docs.map(({rows,...rest})=>({...rest}))}}
    else if(a?.op==='read'){
      const d=docs.find(x=>x.id===a.id);if(d){seen.add(d.id);out={done:false,document:structuredClone(d)}}else out={done:false,error:'unknown_document'};
    }else out={done:false,error:'unknown_action'};
    trace.push({step:steps,action:structuredClone(a??null),result:structuredClone(out)});
    return out;
  }
  return {observation:structuredClone(publicObs),step,getTrace:()=>structuredClone(trace),finish:()=>over?null:step({op:'file',status:'no_decision',citations:[]})};
}
