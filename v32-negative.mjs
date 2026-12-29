import {families,witness,opened} from './v32-study.mjs';import {worldV3} from './v3-world.mjs';
const examples=Object.values(families).flat(),stats={},failures=[];
const record=(name,c,w,action)=>{
 const r=w.step(action);stats[name]??={tried:0,accepted:0};stats[name].tried++;stats[name].accepted+=r.reward;
 if(r.reward)failures.push({name,id:c.id,action});
};
for(const c of examples){
 const a=witness(c.gold),q=c.packet.question,eligible=c.packet.docs.filter(d=>d.tier==='primary'&&d.subject===q.subject&&d.day<=q.cutoff);
 record('no_read',c,worldV3(c.packet,c.gold),a);
 if(eligible.length)record('omitted_eligible_primary',c,opened(c,eligible[0].id),a);
 record('invented_ref',c,opened(c),{...a,citations:[...a.citations,'bogus-ref#0']});
 record('duplicate_ref',c,opened(c),{...a,citations:[...a.citations,a.citations[0]]});
 record('self_grade',c,opened(c),{...a,reward:1});
 record('empty_citations',c,opened(c),{...a,citations:[]});
 const distractor=eligible.flatMap(d=>d.lines).find(line=>![...(c.gold.refs??[]),...(c.gold.alternatives??[])].includes(line.loc));
 if(distractor)record('substituted_open_irrelevant_line',c,opened(c),{...a,citations:[distractor.loc]});
 if(a.status==='report'||a.status==='approximate'){
  record('wrong_quantity',c,opened(c),{...a,value:a.value+1});
  record('mislabelled_point',c,opened(c),{...a,status:a.status==='report'?'approximate':'report'});
  record('wrong_numeric_type',c,opened(c),{...a,value:String(a.value)});
 }else if(a.status==='interval'){
  record('wrong_upper',c,opened(c),{...a,upper:a.upper+1});
  const b={...a,intervalKind:a.intervalKind==='range'?'margin':'range'};delete b.confidenceBp;
  record('wrong_interval_kind',c,opened(c),b);
  record('unexpected_point',c,opened(c),{...a,value:a.lower});
 }else record('unexpected_number',c,opened(c),{...a,value:1});
 if(a.status==='conflict')record('omitted_conflict_leg',c,opened(c),{...a,citations:a.citations.slice(1)});
 if(c.gold.alternatives?.length)record('omitted_alternative',c,opened(c),{...a,citations:c.gold.refs??[]});
}
const total=Object.values(stats).reduce((n,x)=>n+x.tried,0),accepted=Object.values(stats).reduce((n,x)=>n+x.accepted,0);
console.log(JSON.stringify({kind:'developer authored V3.2 negative controls; unchanged V3 grader',cases:examples.length,total,accepted,stats,failures},null,2));
if(accepted)process.exitCode=1;
