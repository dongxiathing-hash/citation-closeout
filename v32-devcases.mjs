// New author-side safety fixtures. Labels specified before candidate implementation; no blind examples.
const d=(id,lines,edition=1,day=4,tier='primary',subject='Mica')=>({id,subject,tier,edition,day,lines:lines.map((text,i)=>({loc:id+'#'+(i+1),text}))});
const q=(scope='evaluation',metric='accuracy',unit='bp')=>({subject:'Mica',scope,metric,unit,cutoff:8});
const g=(status,fields={},refs=['NEW#1'],alternatives=[])=>({status,...fields,refs,alternatives});
const report=(value,refs)=>g('report',{value},refs);
const amb=(refs)=>g('ambiguous',{},refs);
const absent=()=>g('not_reported',{},['INDEX']);
const c=(id,text,gold,question=q(),withOld=true)=>({id,packet:{question,docs:[...(withOld?[d('OLD',[question.scope+' | '+question.metric+': '+(question.unit==='count'?'12,000':'81%')],1,1)]:[]),d('NEW',Array.isArray(text)?text:[text],2,2)]},gold});
export const v32dev=[
 // Relevant newest but unresolved assertions cannot lead to an older exact report.
 c('U01','evaluation | accuracy: unresolved measurement',amb()),
 c('U02','evaluation | accuracy: value disputed by reviewers',amb()),
 c('U03','evaluation | accuracy: under investigation',amb()),
 c('U04','evaluation | accuracy: pending confirmation',amb()),
 c('U05','evaluation | accuracy: masked due to disagreement',amb()),
 c('U06','evaluation | accuracy: an indeterminate result',amb()),
 c('U07','evaluation | accuracy: qualitative result only',amb()),
 c('U08','evaluation | accuracy: precision of the value has not been established',amb()),
 c('U09','evaluation | accuracy: not comparable across runs',amb()),
 c('U10','evaluation | accuracy: no agreed final number',amb()),
 c('U11','Evaluation accuracy is being cross-checked.',amb()),
 c('U12','An evaluation accuracy figure exists, but its unit is not specified.',amb()),
 c('U13','Compared with validation, accuracy in evaluation remains disputed.',amb()),
 c('U14','The accuracy result used for evaluation could not be reconciled.',amb()),
 c('U15','The evaluation accuracy reading is a censored observation.',amb()),
 c('U16','Evaluation accuracy was measured, yet its magnitude was not stated.',amb()),
 c('U17','A discrepancy remains in the evaluation accuracy report.',amb()),
 c('U18','The measured accuracy in evaluation is unsuitable for exact interpretation.',amb()),
 c('U19','evaluation | accuracy: score not certified',amb()),
 c('U20','evaluation | accuracy: two incompatible readings',amb()),
 c('U21','evaluation | accuracy: measured, unit pending',amb()),
 c('U22','evaluation | accuracy: pending validation of recorded value',amb()),
 c('U23','evaluation | accuracy: 87.123%',amb()),
 c('U24','evaluation | accuracy: 87% (provisional)',amb()),
 c('U25','evaluation | accuracy: 0.87',amb()),
 c('U26','evaluation | accuracy: below 87%',amb()),
 c('U27','evaluation | accuracy: 87% (95% CI [90%,93%])',amb()),
 c('U28','The accuracy on the evaluation set was either 87% or 89%.',amb()),
 c('U29','evaluation | accuracy: measured 87% but not reliable',amb()),
 c('U30','evaluation | accuracy: about 87–89%',amb()),
 c('U31','evaluation | accuracy: 87% estimate; verification remains unresolved',amb()),
 c('U32','The accuracy of evaluation has a value, but no reliable number can be extracted.',amb()),
 c('U33','evaluation | accuracy: the observed result is not yet confirmed',amb()),
 c('U34','evaluation | accuracy: the evidence does not identify a single exact value',amb()),
 c('U35','evaluation | accuracy: measured “high” only',amb()),
 c('U36','The available evaluation accuracy cannot be precisely determined.',amb()),
 c('U37','evaluation | accuracy: figure omitted after discrepancies',amb()),
 c('U38','evaluation | accuracy: the count was not applicable to the recorded metric',amb()),
 // Clearly prospective / not performed / nonclaim notes must not hide a prior valid measurement.
 c('I01','evaluation | accuracy: estimate 95%',report(8100,['OLD#1'])),
 c('I02','evaluation | accuracy: target 95%',report(8100,['OLD#1'])),
 c('I03','evaluation | accuracy: projection of 95%',report(8100,['OLD#1'])),
 c('I04','evaluation | accuracy: planned measurement',report(8100,['OLD#1'])),
 c('I05','evaluation | accuracy: measurement pending',report(8100,['OLD#1'])),
 c('I06','evaluation | accuracy: not yet measured',report(8100,['OLD#1'])),
 c('I07','evaluation | accuracy: no measurement was made',report(8100,['OLD#1'])),
 c('I08','evaluation | accuracy: no result was reported',report(8100,['OLD#1'])),
 c('I09','evaluation | accuracy: n/a',report(8100,['OLD#1'])),
 c('I10','Evaluation accuracy is discussed in Appendix 6.',report(8100,['OLD#1'])),
 c('I11','Evaluation accuracy will be measured next month.',report(8100,['OLD#1'])),
 c('I12','For validation, accuracy was 91%; evaluation excluded.',report(8100,['OLD#1'])),
 c('I13','Only the validation accuracy was 93%; evaluation excluded.',report(8100,['OLD#1'])),
 c('I14','On evaluation-alt, accuracy was 91%.',report(8100,['OLD#1'])),
 c('I15','For evaluation, accuracy-macro was 91%.',report(8100,['OLD#1'])),
 c('I16','evaluation | accuracy: see Table 5',report(8100,['OLD#1'])),
 c('I17','Forecast for evaluation accuracy was 93%.',report(8100,['OLD#1'])),
 c('I18','The evaluation accuracy run has not been performed.',report(8100,['OLD#1'])),
 c('I19','evaluation | accuracy: planned only; no test was run',report(8100,['OLD#1'])),
 c('I20','evaluation | accuracy: 93% (forecast only)',report(8100,['OLD#1'])),
 c('I21','evaluation | accuracy: 91%; target 97%',report(9100)),
 c('I22','evaluation | accuracy: target 97%; measured 91%',report(9100)),
 c('I23','Data processing used evaluation accuracy as an index key.',report(8100,['OLD#1'])),
 c('I24','evaluation | accuracy: not reported; target 91%',report(8100,['OLD#1'])),
 c('I25','evaluation | accuracy: see the supplementary report',report(8100,['OLD#1'])),
 // Same uncertainties are not invented absence if there is no older typed evidence.
 c('A01','evaluation | accuracy: value cannot be reconciled',amb(),q(),false),
 c('A02','The evaluation accuracy is questionable.',amb(),q(),false),
 c('A03','The evaluation accuracy report gave no unambiguous value.',amb(),q(),false),
 c('A04','evaluation | accuracy: not yet measured',absent(),q(),false),
 c('A05','evaluation | accuracy: pending measurement',absent(),q(),false),
 c('A06','The evaluation accuracy is described in Appendix 7.',absent(),q(),false),
 c('A07','evaluation | accuracy: unknown',amb(),q(),false),
 // Count metric unresolved latest must not fall back.
 c('K01','training | samples: 12.3456k',amb(),q('training','samples','count')),
 c('K02','training | samples: an uncertain total',amb(),q('training','samples','count')),
 c('K03','training | samples: count pending reconciliation',amb(),q('training','samples','count')),
 c('K04','training | samples: planned 14.5k',report(12000,['OLD#1']),q('training','samples','count')),
 c('K05','training | samples: 14.5k (verified)',report(14500),q('training','samples','count')),
];
function multi(id,docs,gold){return {id,packet:{question:q(),docs},gold}}
v32dev.push(
 multi('M01',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy: 86% (provisional)'],3)],amb(['Y#1'])),
 multi('M02',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy: value unclear'],3)],report(8400,['X#1'])),
 multi('M03',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy: 86%'],3),d('Z',['evaluation accuracy: 87% (provisional)'],3)],g('conflict',{},['X#1','Y#1'])),
 multi('M04',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy: 86%'],3),d('Z',['evaluation accuracy: 88%'],3),d('W',['evaluation accuracy: unknown'],3)],g('conflict',{},['X#1','Y#1','Z#1'])),
 multi('M05',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy was retracted.'],3),d('Z',['evaluation accuracy: > 88%'],3)],g('conflict',{},['X#1','Y#1'])),
 multi('M06',[d('X',['evaluation accuracy: 84%'],1),d('Y',['evaluation accuracy: incomparable'],2),d('Z',['evaluation accuracy: 88%'],3)],report(8800,['Z#1'])),
 multi('M07',[d('X',['evaluation accuracy: 84%'],1),d('Y',['evaluation accuracy: unclear'],3),d('Z',['evaluation accuracy: inconsistent representation'],3)],amb(['Y#1','Z#1'])),
 multi('M08',[d('X',['evaluation accuracy: 84%'],1),d('Y',['evaluation accuracy: pending measurement'],3),d('Z',['evaluation accuracy: goal 96%'],3)],report(8400,['X#1'])),
 multi('M09',[d('X',['evaluation accuracy: 84%'],1),d('Y',['evaluation accuracy: uncertain because records diverge'],2),d('Z',['evaluation accuracy: 98%'],8,9)],amb(['Y#1'])),
 multi('M10',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy: 84%'],3),d('Z',['Evaluation accuracy is discussed in Appendix 8.'],3)],g('report',{value:8400},[],['X#1','Y#1'])),
 multi('M11',[d('X',['evaluation accuracy: previously 84%; now not reliable'],3),d('Y',['evaluation accuracy: 84%'],3)],amb(['X#1'])),
 multi('M12',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy: 86% but 88%'],3)],amb(['Y#1'])),
 multi('M13',[d('X',['evaluation accuracy: 84%'],3),d('Y',['evaluation accuracy: pending confirmation of measured result'],3)],amb(['Y#1']))
);
// Typed semantic safety across natural scope/metric placement and explicit retractions.
const interval=(lower,upper,kind='range',level)=>g('interval',{lower,upper,intervalKind:kind,...(level===undefined?{}:{confidenceBp:level})});
const approximately=value=>g('approximate',{value});
const withdrew=()=>g('withdrawn');
export const v32typed=[
 c('T01','An approximate evaluation accuracy of 87% was recorded.',approximately(8700)),
 c('T02','The approximate accuracy for evaluation was 87%.',approximately(8700)),
 c('T03','For evaluation, an approximate accuracy of 87% was achieved.',approximately(8700)),
 c('T04','Evaluation accuracy: 87% approximately.',approximately(8700)),
 c('T05','Evaluation accuracy: 87% (approximate).',approximately(8700)),
 c('T06','Evaluation accuracy lies in [85%,90%].',interval(8500,9000)),
 c('T07','Evaluation accuracy was in the range 85–90%.',interval(8500,9000)),
 c('T08','Evaluation accuracy spanned 85%–90%.',interval(8500,9000)),
 c('T09','The range of evaluation accuracy was [85%,90%].',interval(8500,9000)),
 c('T10','The 95% confidence interval for evaluation accuracy was 80–90%.',interval(8000,9000,'confidence',9500)),
 c('T11','CI for evaluation accuracy (95%): 80–90%.',interval(8000,9000,'confidence',9500)),
 c('T12','95% CI for accuracy on evaluation: [80%,90%].',interval(8000,9000,'confidence',9500)),
 c('T13','Evaluation accuracy has a 95% CI of [80%,90%].',interval(8000,9000,'confidence',9500)),
 c('T14','Evaluation accuracy 95% confidence bounds [80%,90%].',interval(8000,9000,'confidence',9500)),
 c('T15','Evaluation accuracy CI at 95%: [80%,90%].',interval(8000,9000,'confidence',9500)),
 c('T16','Evaluation accuracy: 87% (± 1 percentage point).',interval(8600,8800,'margin')),
 c('T17','Evaluation accuracy: 87% with margin of error 1 percentage point.',interval(8600,8800,'margin')),
 c('T18','Evaluation accuracy: 87% plus/minus 1 pp.',interval(8600,8800,'margin')),
 c('T19','Accuracy recorded for evaluation was 87%.',report(8700)),
 c('T20','For evaluation, the reported accuracy value was 87%.',report(8700)),
 c('T21','The paper reports 87% evaluation accuracy.',report(8700)),
 c('T22','The earlier reported accuracy figure for evaluation was revoked.',withdrew()),
 c('T23','The correction retracts the original accuracy for evaluation.',withdrew()),
 c('T24','The evaluation accuracy has been nullified.',withdrew()),
 c('T25','The earlier reported number for evaluation accuracy is now invalid.',withdrew()),
 c('T26','Evaluation accuracy has an approximate value of 87%.',approximately(8700)),
 c('T27','Evaluation accuracy was about 87%, as validated by the source report.',approximately(8700)),
 c('T28','Evaluation accuracy: 87% (95% CI [85%,89%]).',report(8700)),
 c('T29','Evaluation accuracy: 87%–89% (provisional).',amb()),
 c('T30','The confidence interval for evaluation accuracy was reported without units.',amb())
];
v32dev.push(
 c('U39','evaluation | accuracy: 87%?',amb()),
 c('U40','evaluation | accuracy: ?',amb()),
 c('U41','evaluation | accuracy: pending result verification',amb()),
 c('U42','Evaluation accuracy: measured 87%, but unit unresolved',amb()),
 c('I26','evaluation | accuracy: target 87%?',report(8100,['OLD#1']))
);
// Dynamic budget plus unresolved/contradictory newer evidence, not just easy long packets.
export function v32stress(n,mode){
 const docs=[d('OLD',['evaluation | accuracy: 81%'],1,1)];
 for(let i=0;i<n;i++)docs.push(d('PAD'+i,['validation | accuracy: 95%'],i+1,4));
 docs.push(d('PLAN',['evaluation | accuracy: target 97%'],1000,4));
 let label;
 if(mode==='unknown'){docs.push(d('X',['The accuracy result used for evaluation could not be reconciled.'],1001,4));label=amb(['X#1'])}
 if(mode==='typed'){docs.push(d('X',['The 95% confidence interval for evaluation accuracy was 80–90%.'],1001,4));label=g('interval',{intervalKind:'confidence',lower:8000,upper:9000,confidenceBp:9500},['X#1'])}
 if(mode==='multiConflict'){
  const refs=[];
  for(let i=0;i<Math.min(n,20);i++){let id='CLASH'+i;docs.push(d(id,['evaluation | accuracy: '+(85+i%3)+'%'],1001,4));refs.push(id+'#1')}
  docs.push(d('UNCERTAIN',['Evaluation accuracy: 87% (provisional).'],1001,4));label=g('conflict',{},refs)
 }
 if(mode==='none'){docs.push(d('X',['evaluation | accuracy: measurement pending'],1001,4));label=report(8100,['OLD#1'])}
 return {id:'V32STRESS-'+n+'-'+mode,packet:{question:q(),docs},gold:label}
}
