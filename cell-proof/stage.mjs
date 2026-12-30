// Build an honestly labeled single-run trace receipt for a live demo.
import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';import {resolve} from 'node:path';
import {worldV3,runV3} from '../v3-world.mjs';import {reviewAgent} from './review.mjs';import {cellAgent} from './agent.mjs';
const args=process.argv.slice(2),get=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d,here=fileURLToPath(new URL('.',import.meta.url)),data=resolve(get('--data',here+'data'));
const code=get('--table','TPS00001'),seed=Number(get('--seed','461930'));if(!['TPS00001','TOUR_OCC_ARNAT'].includes(code)||!Number.isSafeInteger(seed))throw Error('invalid options');
const proc=spawnSync('python3',[here+'source.py',data,code,'--seed',String(seed)],{encoding:'utf8',maxBuffer:32<<20});
if(proc.status!==0)throw Error(proc.stderr||'source validator failed');let cases=proc.stdout.trim().split('\n').map(JSON.parse);
const chosen=get('--scope',null);if(chosen)cases=cases.filter(c=>c.packet.question.scope===chosen);
else if(!args.includes('--all')){const t=get('--status','ambiguous');if(t!=='any')cases=cases.filter(c=>c.gold.status===t);cases=cases.length?[cases[(seed>>>0)%cases.length]]:[]}
if(!cases.length)throw Error('no matching case');
const req=createRequire(import.meta.url),{FITracer}=req('@traceai/fi-core'),{BasicTracerProvider,AlwaysOnSampler,SimpleSpanProcessor,InMemorySpanExporter}=req('@opentelemetry/sdk-trace-base'),{trace,ROOT_CONTEXT}=req('@opentelemetry/api');
const e=new InMemorySpanExporter(),provider=new BasicTracerProvider({sampler:new AlwaysOnSampler(),spanProcessors:[new SimpleSpanProcessor(e)]}),ft=new FITracer({tracer:provider.getTracer('citation-closeout-cell-review')});
let pass=0,falseExact=0,repairs=0,receipts=[];
let balancedIndex=0,cleanDrafts=0,correctlyKept=0,badDrafts=0,correctlyChanged=0;
for(const c of cases){
 const row=c.packet.docs.find(d=>d.tier==='summary').lines[0];
 let draft=JSON.parse(row.text);
 const flag=c.receipt.sourceFlag;
 if(args.includes('--printed-draft') || (args.includes('--mixed-drafts') && ((balancedIndex++%2===0)||flag||c.receipt.officialValue===null))){
  draft={claim:c.receipt.officialValue??0,type:'synthetic unchecked draft: printed number with its quality flag removed; zero filled for a missing count'};row.text=JSON.stringify(draft);
 }
 const clean=c.gold.status==='report'&&c.gold.value===draft.claim;if(clean)++cleanDrafts;else ++badDrafts;
 const w=worldV3(c.packet,c.gold),events=[],parent=ft.startSpan('research.review_draft',{attributes:{'table.code':code,'case.id':c.id}}),ctx=trace.setSpan(ROOT_CONTEXT,parent);
 const wrap={observation:w.observation,finish:w.finish,step(a){let s=ft.startSpan('tool.'+a.op,{attributes:{'tool.name':a.op}},ctx);try{const r=w.step(a);if(a.id)s.setAttribute('source.id',a.id);if(r.done){s.setAttribute('alk.reward',r.reward);for(const[k,b]of Object.entries(r.checks))s.setAttribute('alk.'+k,b)}return r}finally{s.end()}}};
 let grade;try{grade=runV3(wrap,obs=>reviewAgent(obs,z=>{events.push(z);parent.addEvent(z.kind)}));parent.setAttribute('alk.reward',grade.reward)}finally{parent.end()}
 const terminal=w.trace().at(-1).action;pass+=grade.reward;falseExact+=Number(!grade.reward&&terminal.status==='report');repairs+=Number(events.some(x=>x.kind==='corrected_or_qualified_after_primary'));
 correctlyKept+=Number(clean&&events.some(x=>x.kind==='verified_with_primary'));correctlyChanged+=Number(!clean&&events.some(x=>x.kind==='corrected_or_qualified_after_primary'));
 if(!args.includes('--all'))receipts.push({case:c.id,source:c.receipt,draftEvents:events,terminal,grade,controls:Object.fromEntries(['idle','copy','numeric'].map(mode=>[mode,runV3(worldV3(c.packet,c.gold),o=>cellAgent(o,mode))])),actions:w.trace().map(t=>({action:t.action,...(t.action.op==='read'?{sourceTitle:t.result.document?.title}:{} )}))});
}
await provider.forceFlush();const spans=e.getFinishedSpans().map(s=>({name:s.name,traceId:s.spanContext().traceId,spanId:s.spanContext().spanId,parent:s.parentSpanContext?.spanId??null,attributes:s.attributes}));await provider.shutdown();
console.log(JSON.stringify(args.includes('--all')?{sample:cases.length,pass,falseExact,correctedDrafts:repairs,cleanDrafts,correctlyKept,badDrafts,correctlyChanged,actualTraceSpans:spans.length}:{label:'Human-led, AI-assisted. Real local Future AGI FITracer / ALK output. The draft is synthetic, the primary sources are real. Not a hosted or official leaderboard result.',seed,receipts,spans},null,2));

