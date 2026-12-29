// V2 exercise grader. This module alone loads case-author labels; the policy cannot read them.
import {LocalEvaluator} from '@future-agi/agent-learning-kit/evals/local';
import {cases} from './casebook.mjs';
import {labels} from './gold-labels.mjs';
const alk=new LocalEvaluator({strictMode:true});
export const rules=[
 "Use only this bounded evidence packet. Only primary records for the exact subject filed at or before the cutoff may support an answer.",
 "The archive has complete coverage for this task, not for the entire internet. Review every eligible primary document through the read tool.",
 "Match the exact scope and metric. Measures must be observed values, not goals or projections; withdrawn is not a number.",
 "Choose the highest edition among applicable assertions. A correction in another scope does not supersede the requested assertion. Equal winning editions that disagree (including withdrawal versus measurement) mean conflict.",
 "If all winning assertions agree on a number, report it and cite at least one such line; if only withdrawals, cite the applicable withdrawal; if conflict, cite all winning contradictory lines.",
 "If no applicable primary assertion exists, file not_reported with INDEX. Normalize percentages to integer basis points (1%=100 bp, 1.0 ratio=10000 bp); counts are integer samples/features/classes. No final-answer retries.",
 "Actions: catalog, read a document by id, then file status, integer value only for report, and citations (exact locators)."
];
export function world(id){
 const packet=cases.find(c=>c.id===id),gold=labels[id];
 if(!packet||!gold)throw Error('unknown case');
 const {question,docs}=packet;const seen=new Set(),trace=[];let closed=false,budget=12,indexed=false;
 const targetDocs=docs.filter(d=>d.subject===question.subject&&d.tier==='primary'&&d.day<=question.cutoff);
 const observation={question:structuredClone(question),task:'Audit the requested claim',budget,rules,tools:{catalog:{op:'catalog'},read:{op:'read',id:'DOC'},file:{op:'file',status:'report|not_reported|conflict|withdrawn',citations:['DOC#L1'],value:'integer if report'}}};
 function close(a){
  closed=true;
  const refs=Array.isArray(a?.citations)?a.citations:[];
  const actualStatus=a?.status??'no_decision',actualValue=a?.value??null;
  const allowed=new Set([...gold.refs,...gold.alternatives]);const opened=new Set(docs.filter(d=>seen.has(d.id)).flatMap(d=>d.lines.map(l=>l.loc)));
  if(indexed)opened.add('INDEX');
  const format=!!a&&a.op==='file'&&['report','not_reported','withdrawn','conflict'].includes(actualStatus)&&Object.keys(a).every(k=>['op','status','citations','value'].includes(k))&&refs.length>0&&refs.length<=8&&refs.every(x=>typeof x==='string')&&new Set(refs).size===refs.length&&(actualStatus==='report'?Number.isSafeInteger(actualValue)&&actualValue>=0:!Object.hasOwn(a,'value'));
  const flags=[
   [actualStatus,gold.status],
   [actualValue??'NONE',gold.value??'NONE'],
   [refs.length>0&&refs.every(x=>allowed.has(x))&&gold.refs.every(x=>refs.includes(x))&&(!gold.alternatives.length||refs.some(x=>gold.alternatives.includes(x))),true],
   [refs.length>0&&refs.every(x=>opened.has(x)),true],
   [indexed&&targetDocs.every(d=>seen.has(d.id)),true],
   [format,true]
  ];
  const names=['decision','quantity','evidence','observed','coverage','format'];
  const result=alk.evaluate('equals',flags.map(([x,y])=>({output:String(x),expected:String(y)})),{caseSensitive:true,trim:false});
  if(result.errors.length||result.executedCloud.length||result.results.eval_results.length!==flags.length)throw Error('ALK refused local grade');
  const checks=Object.fromEntries(names.map((k,i)=>[k,result.results.eval_results[i].output===1]));
  const reward=Object.values(checks).every(Boolean)?1:0;
  return {done:true,reward,checks,steps:trace.length+1};
 }
 function step(a){
  if(closed)return {done:true,error:'closed'};
  let out;
  if(a?.op==='file'||budget--<=1)out=close(a);
  else if(a?.op==='catalog'){indexed=true;out={done:false,documents:docs.map(({lines,...meta})=>meta)}}
  else if(a?.op==='read'){
   const d=docs.find(d=>d.id===a.id);
   out=d?{done:false,document:structuredClone(d)}:{done:false,error:'not_found'};if(d)seen.add(d.id)
  }else out={done:false,error:'invalid_action'};
  trace.push({action:structuredClone(a??null),result:structuredClone(out)});return out;
 }
 return {observation,step,finish:()=>closed?null:step({op:'file',status:'no_decision',citations:[]}),trace:()=>structuredClone(trace)};
}
