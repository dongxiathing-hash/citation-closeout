// Offline traceAI through a private in-memory exporter; no network exporter or separate model is configured.
import {createRequire} from 'node:module';
import {start} from './engine.mjs';
import {reference,firstSigned,runPolicy} from './agents.mjs';
const require=createRequire(import.meta.url);
const {FITracer}=require('@traceai/fi-core');
const {BasicTracerProvider,SimpleSpanProcessor,InMemorySpanExporter,AlwaysOnSampler}=require('@opentelemetry/sdk-trace-base');
const {trace,ROOT_CONTEXT}=require('@opentelemetry/api');
export async function collect(seed=73001){
 const exporter=new InMemorySpanExporter();
 const provider=new BasicTracerProvider({sampler:new AlwaysOnSampler(),spanProcessors:[new SimpleSpanProcessor(exporter)]});
 const tracer=new FITracer({tracer:provider.getTracer('citation-closeout')});
 const runs=[];
 for(const [name,policy] of Object.entries({firstSigned,reference})){
  const world=start(seed,'medium'),parent=tracer.startSpan('audit.'+name,{attributes:{'audit.policy':name,'audit.level':'medium'}}),ctx=trace.setSpan(ROOT_CONTEXT,parent);
  // Instrument each actual step as it executes; do not turn historical text into trace spans.
  const wrapped={observation:world.observation,step(a){
    const span=tracer.startSpan('tool.'+a.op,{attributes:{'audit.action':a.op}},ctx);
    try{
      const res=world.step(a);
      if(a.id)span.setAttribute('audit.document',a.id);
      if(a.op==='read'&&res.document){span.setAttribute('audit.edition',res.document.edition);span.setAttribute('audit.kind',res.document.authority)}
      if(a.op==='file'){
        span.setAttribute('audit.status',a.status);span.setAttribute('audit.citations',JSON.stringify(a.citations));
        if(a.bps!==undefined)span.setAttribute('audit.basis_points',a.bps);
        for(const [k,v] of Object.entries(res.checks))span.setAttribute('eval.'+k,v);
      }
      return res;
    }finally{span.end()}
  },finish:world.finish};
  let out;try{out=runPolicy(wrapped,policy);parent.setAttribute('eval.reward',out.reward)}finally{parent.end()}
  runs.push({name,reward:out.reward,checks:out.checks,steps:world.getTrace().length});
 }
 await provider.forceFlush();
 const spans=exporter.getFinishedSpans().map(s=>({name:s.name,traceId:s.spanContext().traceId,spanId:s.spanContext().spanId,
   parent:s.parentSpanContext?.spanId??null,attributes:s.attributes}));
 const expected=runs.reduce((a,r)=>a+1+r.steps,0);
 if(spans.length!==expected)throw Error('trace incomplete: got '+spans.length+' / '+expected);
 await provider.shutdown();
 return {note:'Actual local Future AGI traceAI FITracer spans and ALK evaluation, in-memory export; no hosted telemetry. IDs vary by run.',seed,level:'medium',runs,spans};
}
if(process.argv[1]?.endsWith('trace-local.mjs'))console.log(JSON.stringify(await collect(),null,2));
