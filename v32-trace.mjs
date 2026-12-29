// Captures actual V3 tool calls on a typed CI example and long conflict, locally, through official traceAI.
import {createRequire} from 'node:module';import {worldV3,runV3} from './v3-world.mjs';import {evidencePolicyV32} from './v32-policy.mjs';import {v32dev,v32stress} from './v32-devcases.mjs';
const require=createRequire(import.meta.url), {FITracer}=require('@traceai/fi-core'),{BasicTracerProvider,SimpleSpanProcessor,InMemorySpanExporter,AlwaysOnSampler}=require('@opentelemetry/sdk-trace-base'), {trace,ROOT_CONTEXT}=require('@opentelemetry/api');
const exp=new InMemorySpanExporter(), provider=new BasicTracerProvider({sampler:new AlwaysOnSampler(),spanProcessors:[new SimpleSpanProcessor(exp)]}),tracer=new FITracer({tracer:provider.getTracer('citation-closeout-v32')});
const samples=[v32dev.find(c=>c.id==='U12'),v32stress(16,'multiConflict')],runs=[];
for(const c of samples){
 const w=worldV3(c.packet,c.gold),parent=tracer.startSpan('audit.run',{attributes:{'audit.case':c.id,'audit.budget':w.observation.budget,'audit.citationLimit':w.observation.citationLimit}}),ctx=trace.setSpan(ROOT_CONTEXT,parent);
 const traced={observation:w.observation,finish:w.finish,step(a){
  const s=tracer.startSpan('tool.'+a.op,{attributes:{'audit.action':a.op}},ctx);
  try{const r=w.step(a);if(a.id)s.setAttribute('audit.read_id',a.id);
   if(r.done){s.setAttribute('audit.status',a.status??'none');s.setAttribute('audit.refs',a.citations?.length??0);for(const[k,v]of Object.entries(r.checks))s.setAttribute('eval.'+k,v);s.setAttribute('eval.reward',r.reward)}return r;
  }finally{s.end()}
 }};
 let g;try{g=runV3(traced,evidencePolicyV32);parent.setAttribute('eval.reward',g.reward)}finally{parent.end()}
 runs.push({id:c.id,steps:g.steps,grade:g,final:w.trace().at(-1).action,caseCertificate:w.feasibility()});
}
await provider.forceFlush();
const spans=exp.getFinishedSpans().map(s=>({name:s.name,traceId:s.spanContext().traceId,spanId:s.spanContext().spanId,parent:s.parentSpanContext?.spanId??null,attributes:s.attributes}));
if(spans.length!==runs.reduce((n,r)=>n+r.steps+1,0))throw Error('incomplete trace');
await provider.shutdown();console.log(JSON.stringify({label:'Actual in-memory traceAI + ALK checks, no hosted integration or screenshot claim',runs,spans},null,2))
