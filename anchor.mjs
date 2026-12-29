// Real factual anchor, transcribed as structured metadata only. No speech, weights or full documents.
const url='https://github.com/asvspoof-challenge/asvspoof5/blob/fe23d3053a0889b305d98c9e4cadf418c213d972/Baseline-AASIST/README.md#L30';
export function anchor(split){
 if(!['validation','evaluation'].includes(split))throw Error('unknown anchor split');
 const common={study:'ASVspoof5-AASIST-saved-checkpoint',group:'as-reported',metric:'EER'};
 return {question:{...common,split,asOfDay:1,sourceScope:'Only this version of the organizer’s AASIST README, not the entire challenge literature. Day/edition are local ordering keys.'},
 docs:[{id:'ASV5',authority:'signed_registry',edition:1,day:1,caption:'Organizer baseline README, Usage (pinned source)',source:url,
   rows:[{...common,split:'validation',entry:'value',unit:'percent',amount:'15.2',locator:'ASV5#README-L30',url}]}],
 oracle:split==='validation'?{status:'report',bps:1520,required:['ASV5#README-L30'],anyOf:[],mode:'anchor_report'}:
 {status:'not_reported',required:['INDEX'],anyOf:[],mode:'anchor_abstain'}};
}
