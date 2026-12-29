import {start} from './engine.mjs';
import {policies,runPolicy} from './agents.mjs';
const N=Number(process.env.CASES??80), base=Number(process.env.SEED_BASE??73001);
if(!Number.isInteger(N)||N<1||N>5000||!Number.isSafeInteger(base)||base<0||base+N>2**32) throw Error('bad range');
if(process.argv.includes('--demo')){
  const w=start(base,'hard'), result=runPolicy(w,policies.reference);
  console.log(JSON.stringify({synthetic:true,seed:base,question:w.observation.question,trace:w.getTrace(),result},null,2));
}else{
  let table=[];
  for(const [name,policy] of Object.entries(policies)){
    for(const level of ['easy','medium','hard']){
      let passes=0,decisions=0,exactQuantity=0,validProvenance=0,steps=0;
      for(let i=0;i<N;i++){
        const e=runPolicy(start(base+i,level),policy);
        passes+=e.reward;decisions+=Number(e.checks.decision);exactQuantity+=Number(e.checks.quantity);
        validProvenance+=Number(e.checks.evidence&&e.checks.observed);steps+=e.steps;
      }
      table.push({policy:name,level,episodes:N,passes,decisionOK:decisions,quantityOK:exactQuantity,provenanceOK:validProvenance,meanSteps:+(steps/N).toFixed(2)});
    }
  }
  console.log(JSON.stringify({label:'internal synthetic calibration, not an organizer or model score',startSeed:base,seedsPerLevel:N,table},null,2));
}
