// Authored evidence text, not generated from the gold labels or the parser.
const P='primary', S='summary';
function D(id,tier,edition,day,subject,lines,source=''){return {id,tier,edition,day,subject,source,lines:lines.map((text,i)=>({loc:id+'#L'+(i+1),text}))}}
function Q(subject,scope,metric,unit='bp',cutoff=10){return {subject,scope,metric,unit,cutoff}}
function C(id,split,family,q,docs){return {id,split,family,question:q,docs}}
export const cases=[
 C('D01','dev','authority',Q('Quartz','test','recall'),[
  D('QNOTES',S,8,9,'Quartz',['test | recall: 83%']),D('QMAIN',P,1,7,'Quartz',['test | recall: 83%'])]),
 C('D02','dev','scope',Q('Maple','test','precision'),[
  D('MAP',P,1,4,'Maple',['validation | precision: 93%','test | precision: 76%'])]),
 C('D03','dev','amendment',Q('Alto','evaluation','accuracy'),[
  D('AOLD',P,1,4,'Alto',['evaluation | accuracy: 71%']),D('ACORR',P,2,8,'Alto',['evaluation | accuracy: 84%'])]),
 C('D04','dev','time',Q('Tern','test','recall'),[
  D('TAFTER',P,5,11,'Tern',['test | recall: 89%']),D('TBEFORE',P,1,1,'Tern',['test | recall: 62%'])]),
 C('D05','dev','units',Q('Ibis','test','accuracy'),[
  D('IBIS',P,1,6,'Ibis',['For test, accuracy was 0.817 ratio.'])]),
 C('D06','dev','not-reported',Q('Brick','evaluation','recall'),[
  D('BDIGEST',S,3,7,'Brick',['evaluation | recall: 78%']),D('BRAW',P,3,5,'Brick',['validation | recall: 78%'])]),
 C('D07','dev','conflict',Q('Quill','test','recall'),[
  D('QX',P,4,5,'Quill',['test | recall: 74%']),D('QY',P,4,6,'Quill',['test | recall: 77%'])]),
 C('D08','dev','withdrawal',Q('River','evaluation','precision'),[
  D('ROL',P,1,4,'River',['evaluation | precision: 91%']),D('RNEW',P,2,7,'River',['The evaluation precision was withdrawn.'])]),
 C('D09','dev','modality',Q('Cloud','test','recall'),[
  D('CL',P,1,6,'Cloud',['test | recall: goal 95%','On test, recall reached 81 percent.'])]),
 C('D10','dev','subject',Q('Finch','test','accuracy'),[
  D('OTHER',P,7,6,'Finch-Lite',['test | accuracy: 94%']),D('OWN',P,1,5,'Finch',['test | accuracy: 82%'])]),
 C('D11','dev','count',Q('Nook','train','samples','count'),[
  D('NOOK',P,1,2,'Nook',['train | samples: 12,500','test | samples: 3,000'])]),
 C('D12','dev','agreement',Q('Elm','evaluation','accuracy'),[
  D('ELM1',P,2,6,'Elm',['evaluation | accuracy: 87.5%']),D('ELM2',P,2,7,'Elm',['For evaluation, accuracy was 8750 bp.'])]),

 C('H01','holdout','authority',Q('Aspen','test','recall'),[
  D('ASNOT',S,8,9,'Aspen',['test | recall: 88%']),D('ASP',P,1,5,'Aspen',['For test, recall was 88 percent.'])]),
 C('H02','holdout','scope',Q('Nova','quiet','recall'),[
  D('NOV',P,1,6,'Nova',['For noisy, recall was 92%.','For quiet, recall was 74%.']), D('NOV3',S,3,9,'Nova',['quiet | recall: 92%'])]),
 C('H03','holdout','metric',Q('Aster','evaluation','precision'),[
  D('AS',P,6,5,'Aster',['evaluation | recall: 94.1%','evaluation | precision: 81.2%'])]),
 C('H04','holdout','amendment',Q('Lark','test','EER'),[
  D('LA1',P,1,1,'Lark',['test | EER: 14.2%']),D('LA3',P,3,9,'Lark',['test | EER: 970 bp']),D('LA2',P,2,5,'Lark',['test | EER: 11.1%'])]),
 C('H05','holdout','time',Q('Vale','test','accuracy'),[
  D('VA1',P,1,2,'Vale',['test | accuracy: 0.81 ratio']),D('VA2',P,2,15,'Vale',['test | accuracy: 90%'])]),
 C('H06','holdout','amendment-other-scope',Q('Kelpie','test','recall'),[
  D('KE1',P,1,3,'Kelpie',['test | recall: 79%']),D('KE2',P,2,6,'Kelpie',['validation | recall: 85%'])]),
 C('H07','holdout','conflict',Q('Dune','evaluation','accuracy'),[
  D('DU1',P,5,6,'Dune',['evaluation | accuracy: 88.2%']), D('DU2',P,5,7,'Dune',['evaluation | accuracy: 0.886 ratio'])]),
 C('H08','holdout','agreement',Q('Lumen','test','recall'),[
  D('LM1',P,3,5,'Lumen',['For test, recall was 83.4 percent.']),D('LM2',P,3,7,'Lumen',['test | recall: 0.834 ratio'])]),
 C('H09','holdout','withdrawal',Q('Longship','test','precision'),[
  D('LG1',P,1,2,'Longship',['test | precision: 88%']),D('LG2',P,3,6,'Longship',['The test precision was withdrawn.']),D('LGS',S,4,9,'Longship',['test | precision: 88%'])]),
 C('H10','holdout','mixed-withdrawal',Q('Gale','validation','accuracy'),[
  D('GA1',P,9,5,'Gale',['validation | accuracy: 75%']),D('GA2',P,9,6,'Gale',['The validation accuracy was withdrawn.'])]),
 C('H11','holdout','modality',Q('Cedar','evaluation','recall'),[
  D('CE',P,1,8,'Cedar',['evaluation | recall: forecast 97%','validation | recall: 80%'])]),
 C('H12','holdout','modality',Q('Osprey','test','EER'),[
  D('OS',P,4,8,'Osprey',['test | EER: goal 5%','On test, EER measured 9.7%.'])]),
 C('H13','holdout','not-reported',Q('Swallow','test','precision'),[
  D('SW1',P,1,1,'Swallow',['validation | precision: 77%']),D('SW2',P,3,7,'Swallow',['test | recall: 86%']),D('SW3',S,8,9,'Swallow',['test | precision: 92%'])]),
 C('H14','holdout','subject',Q('Olive','test','recall'),[
  D('OL1',P,5,5,'Olive-XL',['test | recall: 97%']),D('OL2',P,1,3,'Olive',['test | recall: 81%'])]),
 C('H15','holdout','units',Q('Cobalt','test','EER'),[
  D('CO',P,1,3,'Cobalt',['For test, EER was 0.0425 ratio.'])]),
 C('H16','holdout','units',Q('Lily','evaluation','precision'),[
  D('LI',P,1,8,'Lily',['evaluation | precision: 9,025 bp'])]),
 C('H17','holdout','units',Q('Bay','test','accuracy'),[
  D('BA',P,1,8,'Bay',['On test, accuracy reached 83.21 percent.'])]),
 C('H18','holdout','count',Q('Rune','train','samples','count'),[
  D('RU',P,3,5,'Rune',['test | samples: 2,500','For train, samples were 17,200 count.'])]),
 C('H19','holdout','modality',Q('Kite','test','recall'),[
  D('KI1',P,1,2,'Kite',['test | recall: 65%']),D('KI2',P,3,8,'Kite',['test | recall: forecast 91%'])]),
 C('H20','holdout','supersede-withdrawal',Q('Fjord','validation','accuracy'),[
  D('FJ0',P,1,1,'Fjord',['validation | accuracy: 80%']),D('FJ1',P,2,4,'Fjord',['The validation accuracy was withdrawn.']),D('FJ2',P,3,6,'Fjord',['On validation, accuracy measured 78%.'])]),
 C('H21','holdout','not-reported',Q('Arc','quiet','recall'),[
  D('ARC',P,1,6,'Arc',['noisy | recall: 94%','quiet | precision: 85%'])]),
 C('H22','holdout','authority',Q('Aqua','test','precision'),[
  D('AQ1',P,1,2,'Aqua',['test | precision: 81%']),D('AQ2',S,8,8,'Aqua',['test | precision: 84%'])]),
 C('H23','holdout','count',Q('Forge','all','features','count'),[
  D('FO',P,4,8,'Forge',['all | samples: 940','all | features: 37'])]),
 C('H24','holdout','cutoff',Q('Aero','test','accuracy','bp',8),[
  D('AE1',P,3,8,'Aero',['test | accuracy: 77.7%']), D('AE2',P,4,9,'Aero',['test | accuracy: 91.2%'])])
];
const asv='https://github.com/asvspoof-challenge/asvspoof5/blob/fe23d3053a0889b305d98c9e4cadf418c213d972/Baseline-AASIST/README.md#L30';
const iris='https://scikit-learn.org/1.5/modules/generated/sklearn.datasets.load_iris.html';
const wine='https://scikit-learn.org/1.8/modules/generated/sklearn.datasets.load_wine.html';
const mnist='https://www.tensorflow.org/datasets/catalog/mnist';
const fashion='https://www.tensorflow.org/datasets/catalog/fashion_mnist';
const realDocs=[
 D('DOCASV',P,1,1,'ASVspoof5-AASIST',['For validation, EER was 15.2%.'],asv),
 D('DOCIRIS',P,1,1,'Iris',['all | classes: 3','all | samples: 150','all | features: 4'],iris),
 D('DOCWINE',P,1,1,'Wine',['all | samples: 178','all | features: 13','all | classes: 3'],wine),
 D('DOCMNIST',P,1,1,'MNIST',['train | samples: 60,000','test | samples: 10,000','all | classes: 10'],mnist),
 D('DOCFASHION',P,1,1,'Fashion-MNIST',['train | samples: 60,000','test | samples: 10,000'],fashion)
];
cases.push(
 C('R01','real','split',Q('ASVspoof5-AASIST','validation','EER'),realDocs),
 C('R02','real','not-reported',Q('ASVspoof5-AASIST','evaluation','EER'),realDocs),
 C('R03','real','count',Q('Iris','all','samples','count'),realDocs),
 C('R04','real','count',Q('Iris','all','features','count'),realDocs),
 C('R05','real','count',Q('Wine','all','features','count'),realDocs),
 C('R06','real','count',Q('Wine','all','samples','count'),realDocs),
 C('R07','real','count',Q('MNIST','test','samples','count'),realDocs),
 C('R08','real','count',Q('Fashion-MNIST','train','samples','count'),realDocs),
 C('R09','real','not-reported',Q('Iris','train','samples','count'),realDocs),
 C('R10','real','not-reported',Q('MNIST','validation','samples','count'),realDocs)
);
// Local edition/day for real docs order these fixed extracts only; no claim about original publication date.
// The real evidence packets are short normalized factual paraphrases, not full original page captures.
