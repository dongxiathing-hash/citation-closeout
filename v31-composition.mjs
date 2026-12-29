// Deterministic factor-combination regression. Descriptions are built from known independently
// chosen scope, metric, integer quantity, edition, and modality; no candidate parser used in labels.
const shuffle=(a,seed)=>{let n=seed>>>0;for(let i=a.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const d=(id,subject,edition,day,tier,text)=>({id,subject,edition,day,tier,lines:text.map((text,i)=>({loc:id+'#'+i,text}))});
const phrases=[
 (s,m,x)=>s+' | '+m+': '+x,
 (s,m,x)=>'For the '+s+' partition, the '+m+' was found to be '+x+'.',
 (s,m,x)=>'The '+m+' for '+s+' has been confirmed at '+x+'.',
 (s,m,x)=>'We recorded '+x+' '+m+' for '+s+'.',
 (s,m,x)=>'On '+s+', we measured '+m+' at '+x+'.',
 (s,m,x)=>'The '+s+' '+m+' was '+x+' (independently validated).',
 (s,m,x)=>'The report lists '+m+' at '+x+' for '+s+'.',
 (s,m,x)=>m+' of '+x+' was observed on '+s+'.',
 (s,m,x)=>s+' '+m+': '+x+'; audited by the official team.',
 (s,m,x)=>m+' ('+s+') amounted to '+x+'.',
 (s,m,x)=>'On the '+s+' split, the observed '+m+' stood at '+x+'.',
 (s,m,x)=>'For '+s+', '+m+' was '+x+', as confirmed by the source report.'
];
export function composition(n=240){
 const out=[];
 for(let seed=1;seed<=n;seed++){
  const subject='MODEL-'+seed,scope=['holdout','blind-A','out of domain','test_2024'][seed%4],metric=['F-1','accuracy','recall rate','precision'][Math.floor(seed/4)%4],
   value=6000+(seed*71%3500),unit='bp',p1=phrases[(seed-1)%phrases.length],p2=phrases[(seed*7+2)%phrases.length],
   q={subject,scope,metric,unit,cutoff:9},mode=seed%6;
  const point=(value,style)=>style%3===0?String(value)+' bp':style%3===1?(value/100).toFixed(2)+'%':(value/10000).toFixed(4)+' ratio';
  const measured=p1(scope,metric,point(value,seed)),other=p2(scope,metric,point(value-103,seed+1));
  const docs=[
   d('wrong-scope',subject,20,2,'primary',[p2(scope+'-new',metric,'99%')]),
   d('wrong-metric',subject,21,3,'primary',[p1(scope,metric+'-macro','99%')]),
   d('late',subject,22,10,'primary',[p2(scope,metric,'98%')]),
   d('summary',subject,23,4,'summary',[p2(scope,metric,'98%')]),
   d('foreign',subject+'-lite',24,4,'primary',[p2(scope,metric,'98%')]),
   d('old',subject,1,1,'primary',[other]),
   d('future',subject,7,8,'primary',[scope+' | '+metric+': estimate 98%'])
  ];
  let gold;
  if(mode===0){docs.push(d('answer',subject,2,2,'primary',[measured]));gold={status:'report',value,refs:['answer#0']}}
  if(mode===1){docs.push(d('answer',subject,2,2,'primary',[measured]),d('unclear',subject,2,3,'primary',[scope+' | '+metric+': unspecified']));gold={status:'report',value,refs:['answer#0']}}
  if(mode===2){docs.push(d('answer',subject,2,2,'primary',[measured]),d('other',subject,2,3,'primary',[other]));gold={status:'conflict',refs:['answer#0','other#0']}}
  if(mode===3){docs.push(d('answer',subject,2,2,'primary',[measured]),d('withdrawal',subject,3,4,'primary',['The prior '+scope+' '+metric+' was declared invalid.']));gold={status:'withdrawn',refs:['withdrawal#0']}}
  if(mode===4){docs.push(d('answer',subject,2,2,'primary',[scope+' | '+metric+': around '+(value/100).toFixed(2)+'% (verified)']));gold={status:'approximate',value,refs:['answer#0']}}
  if(mode===5){docs.splice(5,1);docs.push(d('not-run',subject,3,2,'primary',[scope+' | '+metric+': measurement pending; target 99%']));gold={status:'not_reported',refs:['INDEX']}}
  // Some cases need the dynamic budget because irrelevant but eligible reports must all be opened.
  for(let i=0;i<(seed%5)*3;i++)docs.push(d('padding-'+i,subject,i+1,5,'primary',[p2(scope+'-wrong',metric,'95%')]));
  out.push({id:'COMPOSITION-'+seed,packet:{question:q,docs:shuffle(docs,seed)},gold});
 }
 return out;
}
