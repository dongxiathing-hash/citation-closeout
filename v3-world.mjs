import {LocalEvaluator} from '@future-agi/agent-learning-kit/evals/local';
// The grader is independent of the example-policy parser. Case authors supply trusted semantic labels.
const alk=new LocalEvaluator({strictMode:true}),statuses=['report','approximate','interval','withdrawn','conflict','ambiguous','not_reported'];
const intervalKinds=['range','confidence','margin'];
const keys=['value','intervalKind','lower','upper','confidenceBp'];
const MAX_DOCS=256,MAX_LINES=8192,MAX_LOCATOR=128,MAX_TEXT=8000;
function integer(x,max){return Number.isSafeInteger(x)&&x>=0&&x<=max}
function maxUnit(q){return q.unit==='bp'?10000:Number.MAX_SAFE_INTEGER}
function typed(x,q,{gold=false}={}){
 if(!x||!statuses.includes(x.status))return null;
 const allowed=new Set(x.status==='report'||x.status==='approximate'?['value']:x.status==='interval'?['intervalKind','lower','upper',...(x.intervalKind==='confidence'?['confidenceBp']:[])]:[]);
 for(const k of keys)if(Object.hasOwn(x,k)&&!allowed.has(k)&&!(gold&&x[k]===null))return null;
 const m=maxUnit(q);
 if(x.status==='report'||x.status==='approximate')return integer(x.value,m)?{value:x.value}:null;
 if(x.status==='interval'){
  if(!intervalKinds.includes(x.intervalKind)||!integer(x.lower,m)||!integer(x.upper,m)||x.lower>x.upper)return null;
  if(Object.hasOwn(x,'confidenceBp')&&(!integer(x.confidenceBp,10000)||x.confidenceBp<1||x.intervalKind!=='confidence'))return null;
  return {intervalKind:x.intervalKind,lower:x.lower,upper:x.upper,...(Object.hasOwn(x,'confidenceBp')?{confidenceBp:x.confidenceBp}:{})};
 }
 return {};
}
export const rulebook=[
 "This is a bounded packet, not the entire web. Consult the catalog and read EVERY eligible primary source: exact subject, tier primary, filed at/before cutoff.",
 "Evidence is one claim per line with an exact scope and metric. Match exact entity, scope and metric; use only observed assertions, never goals, forecasts, plans or unreported placeholders.",
 "A newer relevant observed assertion supersedes an older one. Ignore forecasts before edition resolution. Use the highest applicable edition.",
 "Normalized numeric units are integer basis points (1%=100 bp, 1.0 ratio=10000 bp) or integer counts. Bare rate values without units, unknown qualifications, or non-representable values are ambiguous. Never round.",
 "Use report+value for exact points; approximate+value for expressly approximate centers; interval+intervalKind+lower+upper for observed ranges or confidence-only intervals or ± margins. For an explicit confidence level, include confidenceBp. Exact point with valid CI annotation remains report with the point (the requested measured value, not CI bounds).",
 "If latest relevant evidence is explicitly withdrawn, file withdrawn; if otherwise unclear/unparseable, file ambiguous with the ambiguous lines. If no observed/asserted primary claim exists, file not_reported with INDEX. Known contradictory latest assertions (e.g. withdrawn versus measured) imply conflict with all the latest contradictory lines.",
 "Concordant numeric assertions allow at least one exact source; withdrawal/ambiguity and conflict must carry the required supporting locators. All citations must have been opened via tools.",
 "One terminal submission; unknown keys, false receipts, fabricated citations, wrong typed payload, missing coverage or exceeded budget earn zero. Dynamic budget and citation limit are shown."
];
function nonempty(s,max=MAX_LOCATOR){return typeof s==='string'&&s.trim().length>0&&s.length<=max}
function fail(msg){throw new RangeError('Invalid evidence instance: '+msg)}
export function validateInstance(rawPacket,rawGold){
 const packet=structuredClone(rawPacket),gold=structuredClone(rawGold);
 let q=packet?.question,docs=packet?.docs;
 if(!q||!nonempty(q.subject)||!nonempty(q.scope)||!nonempty(q.metric)||!['bp','count'].includes(q.unit)||!Number.isSafeInteger(q.cutoff))fail('question fields');
 if(!Array.isArray(docs)||docs.length>MAX_DOCS)fail('document count');
 // Whitelist the visible protocol. Extra label-bearing evaluator metadata cannot leak to a client.
 q={subject:q.subject,scope:q.scope,metric:q.metric,unit:q.unit,cutoff:q.cutoff};
 docs=docs.map(d=>({id:d?.id,subject:d?.subject,tier:d?.tier,edition:d?.edition,day:d?.day,...(typeof d?.source==='string'?{source:d.source}:{}),...(typeof d?.title==='string'?{title:d.title}:{}),lines:Array.isArray(d?.lines)?d.lines.map(l=>({loc:l?.loc,text:l?.text})):d?.lines}));
 packet.question=q;packet.docs=docs;
 const ids=new Set(),allLocs=new Set(),target=[];
 for(const d of docs){
  if(!d||!nonempty(d.id)||d.id==='INDEX'||ids.has(d.id)||!nonempty(d.subject)||!['primary','summary'].includes(d.tier)||!Number.isSafeInteger(d.edition)||!Number.isSafeInteger(d.day)||!Array.isArray(d.lines))fail('document metadata/id');
  ids.add(d.id);const isTarget=d.tier==='primary'&&d.subject===q.subject&&d.day<=q.cutoff;
  if(isTarget)target.push(d);
  for(const l of d.lines){
   if(!l||!nonempty(l.loc)||l.loc==='INDEX'||allLocs.has(l.loc)||!nonempty(l.text,MAX_TEXT))fail('line/locator not unique');
   allLocs.add(l.loc);if(allLocs.size>MAX_LINES)fail('too many lines');
  }
 }
 if(!gold||typeof gold!=='object'||!statuses.includes(gold.status))fail('gold status');
 const payload=typed(gold,q,{gold:true});if(payload===null)fail('typed gold payload');
 const refs=gold.refs??[],alternatives=gold.alternatives??[];
 if(!Array.isArray(refs)||!Array.isArray(alternatives)||[...refs,...alternatives].some(x=>!nonempty(x)))fail('gold citation collections');
 const refsAll=[...refs,...alternatives];if(!refsAll.length||new Set(refsAll).size!==refsAll.length)fail('missing/duplicated gold citations');
 const eligible=new Set(target.flatMap(d=>d.lines.map(l=>l.loc)));
 if(gold.status==='not_reported'){
  if(refs.length!==1||refs[0]!=='INDEX'||alternatives.length)fail('INDEX abstention');
 }else{
  if(refsAll.some(x=>!eligible.has(x)))fail('gold cites unavailable line');
  if(gold.status==='conflict'&&(refs.length<2||alternatives.length))fail('conflict must cite every adjudicated leg');
 }
 const minActions=target.length+2,budget=minActions+1,citationLimit=Math.max(1,eligible.size);
 const minimalCitations=refs.length+(alternatives.length?1:0);
 if(minimalCitations>citationLimit)fail('citation cap would make gold impossible');
 const certificate={eligiblePrimaryDocuments:target.length,eligibleLines:eligible.size,minActions,budget,minimalCitations,citationLimit,constructive:true};
 return {packet,gold:{status:gold.status,payload,refs:[...refs],alternatives:[...alternatives]},target,certificate};
}
export function worldV3(packet,gold){
 const v=validateInstance(packet,gold),{question:q,docs}=v.packet,seen=new Set(),events=[],target=v.target,expected=v.gold,{budget,citationLimit}=v.certificate;
 let closed=false,indexed=false,steps=0;
 const observation={question:structuredClone(q),task:'File a typed evidence decision',budget,citationLimit,rules:structuredClone(rulebook),tools:{
  catalog:{op:'catalog'},read:{op:'read',id:'document id'},
  file:{op:'file',status:statuses.join('|'),value:'integer for report or approximate only',intervalKind:'range|confidence|margin (interval only)',lower:'integer (interval only)',upper:'integer (interval only)',confidenceBp:'integer if explicitly declared confidence level',citations:['exact opened locator(s) or INDEX']}
 }};
 function close(a){
  closed=true;
  const obj=a&&typeof a==='object'&&!Array.isArray(a),validStatus=statuses.includes(a?.status);
  const typedPayload=typed(a,q);
  const refs=Array.isArray(a?.citations)?a.citations:[];
  const shape=Boolean(obj&&a.op==='file'&&validStatus&&typedPayload!==null&&Object.keys(a).every(k=>['op','status','citations',...keys].includes(k))&&refs.length>0&&refs.length<=citationLimit&&refs.every(x=>nonempty(x))&&new Set(refs).size===refs.length);
  const allowed=new Set([...expected.refs,...expected.alternatives]);
  const opened=new Set(docs.filter(d=>seen.has(d.id)).flatMap(d=>d.lines.map(l=>l.loc)));if(indexed)opened.add('INDEX');
  const samePayload=typedPayload!==null&&JSON.stringify(typedPayload)===JSON.stringify(expected.payload);
  const evidence=refs.length>0&&refs.every(x=>allowed.has(x))&&expected.refs.every(x=>refs.includes(x))&&(!expected.alternatives.length||refs.some(x=>expected.alternatives.includes(x)));
  const readReceipt=refs.length>0&&refs.every(x=>opened.has(x));
  const checksInput=[
   [a?.status??'NO_DECISION',expected.status],[samePayload,true],[evidence,true],[readReceipt,true],[indexed&&target.every(d=>seen.has(d.id)),true],[shape,true],[a?.op==='file'&&steps<=budget,true]
  ];
  const out=alk.evaluate('equals',checksInput.map(([x,y])=>({output:String(x),expected:String(y)})),{caseSensitive:true,trim:false});
  if(out.errors.length||out.executedCloud.length||out.results.eval_results.length!==checksInput.length)throw Error('Future AGI ALK did not return expected local verdict');
  const checks=Object.fromEntries(['decision','quantity','evidence','observed','coverage','format','withinBudget'].map((k,i)=>[k,out.results.eval_results[i].output===1]));
  return {done:true,reward:Object.values(checks).every(Boolean)?1:0,checks,steps};
 }
 function step(a){
  if(closed)return {done:true,error:'closed'};
  steps++;
  let out;
  if(a?.op==='file')out=close(a);
  else if(steps>=budget)out=close({op:'expired',status:'no_decision',citations:[]});
  else if(a?.op==='catalog'){indexed=true;out={done:false,documents:docs.map(({lines,...meta})=>structuredClone(meta))}}
  else if(a?.op==='read'){
   const d=docs.find(x=>x.id===a.id);out=d?{done:false,document:structuredClone(d)}:{done:false,error:'not_found'};if(d)seen.add(d.id);
  }else out={done:false,error:'invalid_action'};
  events.push({action:structuredClone(a??null),result:structuredClone(out)});return out;
 }
 return {observation,step,finish:()=>closed?null:step({op:'file',status:'no_decision',citations:[]}),trace:()=>structuredClone(events),feasibility:()=>structuredClone(v.certificate)};
}
export function runV3(world,policy){
 const gen=policy(world.observation);let n=gen.next();
 while(!n.done){const result=world.step(n.value);if(result.done)return result;n=gen.next(result)}
 return n.value?world.step(n.value):world.finish();
}
