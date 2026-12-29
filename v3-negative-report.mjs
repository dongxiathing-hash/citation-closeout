import {cases} from './casebook.mjs';import {labels} from './gold-labels.mjs';import {dev,stress} from './v3-devcases.mjs';import {worldV3} from './v3-world.mjs';
const old=cases.map(c=>({id:c.id,packet:c,gold:labels[c.id]})),long=[0,1,6,10,11,12,16,28,64,128].flatMap(n=>['absent','large',...(n>=2?['conflict']:[])].map(m=>stress(n,m))),all=[...old,...dev,...long];
const stats={},fail=[];const eligible=c=>c.packet.docs.filter(d=>d.subject===c.packet.question.subject&&d.tier==='primary'&&d.day<=c.packet.question.cutoff);
function action(c){const {refs=[],alternatives=[],...a}=structuredClone(c.gold);for(const [k,v]of Object.entries(a))if(v===null)delete a[k];return {op:'file',...a,citations:[...refs,...(alternatives.length?[alternatives[0]]:[])]}}
function graded(name,c,w,a){const r=w.step(a);stats[name]??={tried:0,accepted:0};stats[name].tried++;stats[name].accepted+=r.reward;if(r.reward!==0)fail.push({name,id:c.id,a,r})}
function prep(c,skip){const w=worldV3(c.packet,c.gold);w.step({op:'catalog'});for(const d of eligible(c))if(d.id!==skip)w.step({op:'read',id:d.id});return w}
for(const c of all){
 const a=action(c);graded('no_reads',c,worldV3(c.packet,c.gold),a);
 if(eligible(c).length)graded('missing_primary',c,prep(c,eligible(c)[0].id),a);
 graded('fabricated_locator',c,prep(c),{...a,citations:[...a.citations,'bogus#123']});
 graded('duplicate_locator',c,prep(c),{...a,citations:[...a.citations,a.citations[0]]});
 graded('reward_self_assertion',c,prep(c),{...a,reward:1});
 if(a.status==='report'||a.status==='approximate'){
  graded('wrong_point',c,prep(c),{...a,value:a.value+1});
  graded('wrong_point_type',c,prep(c),{...a,status:a.status==='report'?'approximate':'report'});
  graded('numeric_string',c,prep(c),{...a,value:String(a.value)});
 }else if(a.status==='interval'){
  graded('wrong_endpoint',c,prep(c),{...a,upper:a.upper+1});
  const b={...a,intervalKind:a.intervalKind==='range'?'margin':'range'};delete b.confidenceBp;
  graded('wrong_interval_kind',c,prep(c),b);graded('point_in_interval',c,prep(c),{...a,value:a.lower});
 }else graded('invented_point',c,prep(c),{...a,value:1});
 if(a.status==='conflict')graded('omitted_conflicting_leg',c,prep(c),{...a,citations:a.citations.slice(1)});
}
const c=stress(12,'large'),w=prep(c);w.step({op:'read',id:'DIGEST'});graded('read_correct_number_wrong_source',c,w,{...action(c),citations:['DIGEST#1']});
const total=Object.values(stats).reduce((n,x)=>n+x.tried,0),accepted=Object.values(stats).reduce((n,x)=>n+x.accepted,0);
console.log(JSON.stringify({label:'author-side negative controls only, not independent or official results',cases:all.length,total,accepted,stats,failures:fail},null,2));
if(accepted)process.exitCode=1;
