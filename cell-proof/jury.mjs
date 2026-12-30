// Private-use trial and optional candidate for judges. Uses the original ALK world; the reference
// program has no grader/answer import. In --serve mode only JSONL observations leave the world.
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {worldV3,runV3} from '../v3-world.mjs';
import {evidencePolicyV32} from '../v32-policy.mjs';
import {cellAgent} from './agent.mjs';
import {specialist} from './specialist.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),args=process.argv.slice(2),get=(k,v)=>args.includes(k)?args[args.indexOf(k)+1]:v;
const data=resolve(get('--data',here+'data')),tables=(get('--table','TPS00001,TOUR_OCC_ARNAT')).toUpperCase().split(',');
if(tables.some(x=>!['TPS00001','TOUR_OCC_ARNAT'].includes(x)))throw Error('use documented frozen table names');
const seed=Number(get('--seed','461930'));if(!Number.isSafeInteger(seed))throw Error('use an integer seed');
const cases=tables.flatMap(code=>{
 const p=spawnSync('python3',[here+'source.py',data,code,'--seed',String(seed)],{encoding:'utf8',maxBuffer:32<<20});
 if(p.status!==0)throw Error('Dual-format source verification failed; not scoring: '+(p.stderr||p.error));
 return p.stdout.trim().split('\n').filter(Boolean).map(JSON.parse);
});
if(!cases.length)throw Error('no cases');
const policies={verified:o=>cellAgent(o,'verified'),specialist,publicV32:evidencePolicyV32,numeric:o=>cellAgent(o,'numeric'),idle:o=>cellAgent(o,'idle'),summaryCopy:o=>cellAgent(o,'copy')};
function test(c,pol){const w=worldV3(c.packet,c.gold);const g=runV3(w,pol),last=w.trace().at(-1);return {reward:g.reward,falseExact:last.action.status==='report'&&!g.reward,final:last.action,steps:g.steps,checks:g.checks}}
function summ(rows){
 const out={};for(const [name,pol] of Object.entries(policies)){let n=0,correct=0,wrongExact=0;const group={};
  for(const c of rows){const r=test(c,pol),key=c.gold.status;const b=group[key]??={n:0,pass:0,falseExact:0};++b.n;b.pass+=r.reward;b.falseExact+=Number(r.falseExact);++n;correct+=r.reward;wrongExact+=Number(r.falseExact)}
  out[name]={n,pass:correct,falseExact:wrongExact,byGold:group};
 }return out;
}
function rand(s){return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/2**32}}
const pick=rand(seed),choose=xs=>xs[Math.floor(pick()*xs.length)];
if(args.includes('--serve')){
 const selected=cSelect();const w=worldV3(selected.packet,selected.gold),out=x=>process.stdout.write(JSON.stringify(x)+'\n');
 out({ready:true,...w.observation,cellContract:'Read exact coordinate from raw TSV field array [axisHeader, seriesKey, periodHeader, rawCell]. Return only an unqualified comparable published count; all flag rules are documented in cell-proof/README.md.'});
 for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){let a;try{a=JSON.parse(line)}catch{a={}}const r=w.step(a);out(r);if(r.done)break}
 const left=w.finish();if(left)out(left);
}else if(args.includes('--all')){
 const result={kind:'Frozen public aggregate statistical cell trial; locally graded by real ALK, not organizer evaluation',seed,rows:cases.length,bySource:{},flags:{}};
 for(const code of tables)result.bySource[code]=summ(cases.filter(c=>c.receipt.table===code));
 for(const c of cases){const f=c.receipt.sourceFlag||'(plain)';result.flags[f]=(result.flags[f]||0)+1}
 console.log(JSON.stringify(result,null,2));
}else{
 const chosen=cSelect();const trace=await traced(chosen);
 const output={kind:'REAL LOCAL compatibility witness: two encodings from Eurostat; not independent measurement or hosted evaluation',seed,selected:chosen.id,receipt:chosen.receipt,sampleDigest:JSON.parse(chosen.packet.docs.find(x=>x.tier==='summary').lines[0].text),agents:Object.fromEntries(Object.entries(policies).map(([n,p])=>[n,test(chosen,p)])),trace};
 console.log(JSON.stringify(output,null,2));
}
function cSelect(){
 const key=get('--scope',null),type=get('--status',null);
 let xs=cases.filter(c=>(key===null||c.packet.question.scope===key)&&(type===null||c.gold.status===type));
 if(!xs.length)throw Error('no matching case; try --all and inspect coverage');return choose(xs)
}
async function traced(c){
 const req=createRequire(import.meta.url),{FITracer}=req('@traceai/fi-core'),{BasicTracerProvider,AlwaysOnSampler,SimpleSpanProcessor,InMemorySpanExporter}=req('@opentelemetry/sdk-trace-base'),{trace,ROOT_CONTEXT}=req('@opentelemetry/api');
 const exporter=new InMemorySpanExporter(),provider=new BasicTracerProvider({sampler:new AlwaysOnSampler(),spanProcessors:[new SimpleSpanProcessor(exporter)]});
 const tr=new FITracer({tracer:provider.getTracer('cell-proof')}),w=worldV3(c.packet,c.gold),par=tr.startSpan('audit.coordinate',{attributes:{'case.id':c.id}}),ctx=trace.setSpan(ROOT_CONTEXT,par);
 const wrap={observation:w.observation,finish:w.finish,step(a){let s=tr.startSpan('tool.'+a.op,{attributes:{'audit.op':a.op}},ctx);try{let r=w.step(a);
  if(a.id)s.setAttribute('source.read_id',a.id);if(r.done){for(const [k,b] of Object.entries(r.checks))s.setAttribute('alk.'+k,b);s.setAttribute('alk.reward',r.reward);s.setAttribute('agent.decision',a.status)}return r}finally{s.end()}}};
 let gr;try{gr=runV3(wrap,policies.verified);par.setAttribute('alk.reward',gr.reward)}finally{par.end()}
 await provider.forceFlush();let spans=exporter.getFinishedSpans().map(s=>({name:s.name,trace:s.spanContext().traceId,span:s.spanContext().spanId,parent:s.parentSpanContext?.spanId??null,attributes:s.attributes}));
 await provider.shutdown();if(spans.length!==gr.steps+1||spans.some(s=>s.trace!==spans[0].trace))throw Error('trace incomplete');return spans;
}

