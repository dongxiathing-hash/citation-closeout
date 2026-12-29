// A separate lexical retrieval + normalized-value policy; no reuse of the configurable extraction code.
// It filters trusted documents, scope & metric, reads ALL eligible documents, parses common numeric spellings,
// picks the latest observed (edition then filing day), but does not reason about conflicting parallel sources.
function word(s){return s.toLowerCase().replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')}
function pattern(w){return new RegExp('(^|\\W)'+word(w)+'($|\\W)','i')}
export function* retrievalBaseline(obs){
 const q=obs.question,{documents}=yield {op:'catalog'},candidates=[];
 for(const d of documents.filter(d=>d.subject===q.subject&&d.tier==='primary'&&d.day<=q.cutoff)){
  const {document}=yield {op:'read',id:d.id};
  for(const {text,loc} of document.lines){
   if(!pattern(q.scope).test(text)||!pattern(q.metric).test(text))continue;
   // This baseline treats numerical assertions as values; no modality/contradiction adjudication.
   if(/withdrawn/i.test(text)){candidates.push({edition:d.edition,day:d.day,loc,value:'W'});continue}
   const re=/([0-9][\d,]*(?:\.\d+)?)\s*(percent|%|ratio|bp|count)?\s*\.?$/i,match=re.exec(text);
   if(!match)continue;
   const v=Number(match[1].replaceAll(',','')),u=match[2]?.toLowerCase();
   const value=q.unit==='count'?Math.round(v):Math.round(v*(u==='ratio'?10000:u==='bp'?1:100));
   candidates.push({edition:d.edition,day:d.day,loc,value})
  }
 }
 candidates.sort((a,b)=>b.edition-a.edition||b.day-a.day);
 if(!candidates.length)return {op:'file',status:'not_reported',citations:['INDEX']};
 const guess=candidates[0];
 return guess.value==='W'?{op:'file',status:'withdrawn',citations:[guess.loc]}:
 {op:'file',status:'report',value:guess.value,citations:[guess.loc]}
}
