import {start} from './engine.mjs';
import {reference,runPolicy} from './agents.mjs';
const data=['validation','evaluation'].map(split=>{
 const w=start(0,'anchor-'+split);const verdict=runPolicy(w,reference),trace=w.getTrace();
 return {question:w.observation.question,source:trace.find(t=>t.action.op==='read').result.document.source,
   final:trace.at(-1).action,reward:verdict.reward,checks:verdict.checks};
});console.log(JSON.stringify(data,null,2));
