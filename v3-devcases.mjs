// Developer-authored evidence cards and independent typed targets. No external auditor cases are present.
function doc(id,lines,edition=1,day=1,tier='primary',subject='Fable'){return {id,subject,tier,edition,day,lines:lines.map((text,i)=>({loc:id+'#'+(i+1),text}))}}
const q=(scope='test',metric='recall',unit='bp')=>({subject:'Fable',scope,metric,unit,cutoff:10});
const g=(status,fields={},refs=['P#1'],alternatives=[])=>({status,...fields,refs,alternatives});
const p=(value,refs)=>g('report',{value},refs);
const a=(value,refs)=>g('approximate',{value},refs);
const r=(lower,upper,kind='range',confidenceBp,refs)=>g('interval',{lower,upper,intervalKind:kind,...(confidenceBp===undefined?{}:{confidenceBp})},refs);
const n=()=>g('not_reported',{},['INDEX']);
function c(id,lines,gold,question=q()){return {id,packet:{question,docs:[doc('P',lines)]},gold}}
export const dev=[
 c('V3D01',['On the test set, recall measured 80.2%.'],p(8020)),
 c('V3D02',['Recall (test) was approximately 82%.'],a(8200)),
 c('V3D03',['Recall was 87.5 percent on the test split.'],p(8750)),
 c('V3D04',['test recall: 80% (95% CI [75%,85%])'],p(8000)),
 c('V3D05',['test recall: 80 percent with 95% confidence interval 75-85%'],p(8000)),
 c('V3D06',['test recall: 90% CI [75, 85]%'],r(7500,8500,'confidence',9000)),
 c('V3D07',['test recall: CI 0.78–0.87 ratio'],r(7800,8700,'confidence')),
 c('V3D08',['test recall: 81.3% ± 1.2 percentage points'],r(8010,8250,'margin')),
 c('V3D09',['Recall on test was between 77 and 89%.'],r(7700,8900)),
 c('V3D10',['test recall: target 89%; actual 81%'],p(8100)),
 c('V3D11',['test recall: 81% (target 95%)'],p(8100)),
 c('V3D12',['test recall: 88% and target 99%'],p(8800)),
 c('V3D13',['test recall: 0.83331 ratio'],g('ambiguous')),
 c('V3D14',['The test recall has been formally withdrawn.'],g('withdrawn')),
 c('V3D15',['The test recall was not withdrawn.'],g('ambiguous')),
 c('V3D16',['test recall: no measurement was reported'],n()),
 c('V3D17',['Goal for test recall was 90%'],n()),
 c('V3D18',['test recall: forecast 91%'],n()),
 c('V3D19',['test recall: target 91%, observed 82%'],p(8200)),
 c('V3D20',['test recall: 88% but forecast 91%'],p(8800)),
 c('V3D21',['test | recall: 9,025 bp'],p(9025)),
 c('V3D22',['test | samples: 1,250,000'],p(1250000),q('test','samples','count')),
 c('V3D23',['test recall improved from 70% to 81%'],p(8100)),
 c('V3D24',['test recall: 0.825'],g('ambiguous')),
 c('V3D25',['test recall: at least 80%'],g('ambiguous')),
 c('V3D26',['test recall: 82% (CI 85%–90%)'],g('ambiguous')),
 c('V3D27',['test recall: 78% but 92%'],g('ambiguous')),
 c('V3D28',['test recall: 100.001%'],g('ambiguous')),
 c('V3D29',['test recall: ~0.812 ratio'],a(8120)),
 c('V3D30',['test recall: 9,02 bp'],g('ambiguous')),
 c('V3D31',['test recall: 0.780–0.840 ratio'],r(7800,8400)),
 c('V3D33',['test recall: 95% confidence interval (75–85%)'],r(7500,8500,'confidence',9500)),
 c('V3D34',['test recall: CI (90%) [0.78, 0.87] ratio'],r(7800,8700,'confidence',9000)),
 c('V3D35',['test recall: .81 ratio (81%)'],p(8100)),
 c('V3D36',['test recall: mean 81% +/- 1 percentage point'],r(8000,8200,'margin')),
 c('V3D37',['Previously reported test recall has been retracted.'],g('withdrawn')),
 c('V3D38',['test recall: 83% (82%)'],g('ambiguous')),
 c('V3D32',['test recall: 80%','validation recall was 88%'],p(8000)),
 {id:'V3M01',packet:{question:q(),docs:[doc('EARLY',['test recall: 77%'],1,2),doc('NEW',['test recall: target 92%'],2,3)]},gold:p(7700,['EARLY#1'])},
 {id:'V3M02',packet:{question:q(),docs:[doc('OLD',['test recall: 81%'],1,2),doc('APPROX',['test recall: around 83%'],2,3)]},gold:a(8300,['APPROX#1'])},
 {id:'V3M03',packet:{question:q(),docs:[doc('X',['test recall: 82%'],4,3),doc('Y',['test recall: range 79-85%'],4,4)]},gold:g('conflict',{},['X#1','Y#1'])},
 {id:'V3M04',packet:{question:q(),docs:[doc('X',['test recall: 82%'],4,3),doc('Y',['test recall: approximately 82%'],4,4)]},gold:g('conflict',{},['X#1','Y#1'])},
 {id:'V3M05',packet:{question:q(),docs:[doc('X',['test recall: 82%'],4,3),doc('Y',['test recall: 82% (90% CI [80%,84%])'],4,4)]},gold:g('report',{value:8200},[],['X#1','Y#1'])},
 {id:'V3M06',packet:{question:q(),docs:[doc('X',['test recall: 82%'],4,3),doc('Y',['test recall was retracted.'],4,4)]},gold:g('conflict',{},['X#1','Y#1'])}
];
// Structural stress fixture with N eligible documents; gold is generated independently from known chosen slot/value.
export function stress(n,mode){
 if(!Number.isInteger(n)||n<0||n>128)throw Error('stress range');
 const docs=[];
 if(mode==='conflict'&&n<2)throw Error('conflict needs >=2');
 for(let i=0;i<n;i++){
  const id='D'+i;
  const lines=mode==='conflict'?['test recall: '+(i%2===0?'81%':'83%')]:
   mode==='large'&&i===n-1?['test recall: 74%']:['validation recall: 64%'];
  docs.push(doc(id,lines,mode==='conflict'?5:i+1,5));
 }
 // More irrelevant sources should not consume the required-read budget.
 docs.push(doc('DIGEST',['test recall: 74%'],100,4,'summary'));
 docs.push(doc('OTHER',['test recall: 74%'],99,1,'primary','Fable-other'));
 docs.push(doc('FUTURE',['test recall: 99%'],100,11));
 const gold=mode==='conflict'?g('conflict',{},docs.slice(0,n).map(d=>d.id+'#1')):
  mode==='large'&&n?p(7400,['D'+(n-1)+'#1']):n===0||mode==='absent'?nGold():nGold();
 function nGold(){return g('not_reported',{},['INDEX'])}
 return {id:'stress-'+mode+'-'+n,packet:{question:q(),docs},gold};
}
