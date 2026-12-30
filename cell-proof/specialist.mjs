// Strong independent direct table lookup policy. A conventional specialist given the full
// published quality contract and enough reads should match. Never reads JSON-stat or gold.
export function* specialist(obs){
 const {question:{scope,subject,cutoff}}=obs,coord=Object.fromEntries(scope.split(';').map(pair=>pair.split('=')));
 const {documents}=yield {op:'catalog'};const hits=[];
 for(const d of documents.filter(d=>d.tier==='primary'&&d.subject===subject&&d.day<=cutoff)){
  const {document}=yield {op:'read',id:d.id};
  for(const l of document.lines){
   const [header,row,yr,raw]=JSON.parse(l.text),names=header.slice(0,header.lastIndexOf('\\')).split(','),values=row.split(',');
   if(Object.keys(coord).length!==names.length+1 || yr.trim()!==coord.time||names.some((n,i)=>coord[n]!==values[i]))continue;
   let [z,...rest]=raw.trim().split(/\s+/);const flags=new Set(rest.join(''));
   if(z===':'||(flags.size===1&&flags.has('f')))continue;
   let status=!flags.size?'report':[...flags].every(c=>['i','e'].includes(c))?'approximate':'ambiguous';
   hits.push({status,...(status==='ambiguous'?{}:{value:Number(z)}),loc:l.loc,edition:d.edition});
  }
 }
 if(!hits.length)return {op:'file',status:'not_reported',citations:['INDEX']};
 const max=Math.max(...hits.map(h=>h.edition)),top=hits.filter(x=>x.edition===max),{status,value}=top[0];
 if(top.some(h=>h.status!==status||h.value!==value))return {op:'file',status:'conflict',citations:top.map(x=>x.loc)};
 return {op:'file',status,...(value===undefined?{}:{value}),citations:(status==='ambiguous'?top:top.slice(0,1)).map(x=>x.loc)};
}

