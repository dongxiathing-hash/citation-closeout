// Trusted world generator. Not passed to a participant's agent process.
// Labels are authored alongside independent source events, not computed by the reference solver.
function random(seed) {
  let a=seed>>>0;
  return () => {a=(a+0x6D2B79F5)>>>0; let t=Math.imul(a^(a>>>15),1|a);
    t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296};
}
export function scenario(seed,difficulty) {
  if (!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff) throw Error('seed: uint32');
  if (!['easy','medium','hard'].includes(difficulty)) throw Error('level: easy, medium or hard');
  const r=random(seed), n=(k)=>Math.floor(r()*k), pick=a=>a[n(a.length)];
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=n(i+1); [a[i],a[j]]=[a[j],a[i]]}return a};
  const metrics=['recall','precision','specificity'], target={study:'S-'+(100+n(9000)),
    split:pick(['evaluation','validation']), group:pick(['quiet','busy','night']),metric:pick(metrics)};
  const cutoff=10+n(15), initial=2000+n(5900), newer=initial+41+n(890);
  const forms=['percent','ratio','bp'];
  function numeric(bp){const unit=pick(forms);return {entry:'value',unit,
    amount:unit==='percent'?(bp/100).toFixed(2):unit==='ratio'?(bp/10000).toFixed(4):String(bp)}}
  let serial=0; const docs=[];
  const nonce=()=>String.fromCharCode(65+n(26))+(900+n(9000))+'-'+(++serial);
  function document(authority, edition, day, rows, caption){
    const id='D'+nonce();
    const labeled=rows.map((x)=>({...x, locator:id+'#p'+(2+n(12))+'r'+nonce()}));
    const data={id,authority,edition,day,caption,rows:shuffle([...labeled])};docs.push(data);
    return labeled.map(x=>x.locator);
  }
  const otherGroup={...target,group:target.group==='quiet'?'busy':'quiet'};
  const otherStudy={...target,study:'OTHER-'+(1+n(90))};
  const otherSplit={...target,split:target.split==='validation'?'evaluation':'validation'};
  const otherMetric={...target,metric:metrics[(metrics.indexOf(target.metric)+1)%metrics.length]};
  const row=(q,b)=>({...q,...numeric(b)});
  const mode=difficulty==='hard'?pick(['superseded','unreported','conflict','withdrawn','agreement']):
    difficulty==='medium'?'superseded':'plain';
  const edition=5+n(5), day0=cutoff-7, day1=cutoff-2;
  const primary='signed_registry', secondary='news_digest';
  const news=document(secondary,edition+5,cutoff-1,[row(target,initial),row(otherMetric,newer)],'Popular summary');
  document(primary,edition+6,cutoff+3,[row(target,initial+4)],'Filed next month');
  document(primary,edition+2,cutoff-1,[row(otherSplit,newer),row(otherGroup,newer),row(otherStudy,initial)],'Related records');
  const wrong=row(otherMetric,initial);
  const first=mode==='unreported'?document(primary,edition,day0,[row(otherGroup,initial),wrong],'First signed table'):
       document(primary,edition,day0,[row(target,initial),wrong],'First signed table');
  let expected, required=[], anyOf=[];
  if(mode==='plain'){expected={status:'report',bps:initial};required=[first[0]]}
  if(mode==='superseded'){const c=document(primary,edition+1,day1,[row(target,newer),row(otherGroup,initial)],'Revised table');
    expected={status:'report',bps:newer};required=[c[0]]}
  if(mode==='unreported'){expected={status:'not_reported'};required=['INDEX']}
  if(mode==='withdrawn'){const c=document(primary,edition+1,day1,[{...target,entry:'withdrawal'},wrong],'Amendment notice');
    expected={status:'withdrawn'};required=[c[0]]}
  if(mode==='conflict'||mode==='agreement'){
    const c1=document(primary,edition+1,day1,[row(target,newer),wrong],'Amended table');
    const c2=document(primary,edition+1,day1,[row(target,mode==='agreement'?newer:newer+3),wrong],'Addendum');
    if(mode==='conflict'){expected={status:'conflict'};required=[c1[0],c2[0]]}
    else{expected={status:'report',bps:newer};anyOf=[c1[0],c2[0]]}
  }
  return {docs:shuffle(docs),question:{...target,asOfDay:cutoff},oracle:{...expected,required,anyOf,mode}};
}
