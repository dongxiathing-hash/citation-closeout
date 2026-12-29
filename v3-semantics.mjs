// Controlled evidence semantics. This parser is used by the example policy, not by the grader.
// Unknown, qualified or non-representable assertions fail closed; no nearest-number guessing.
const num='(?:(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|\\.\\d+)';
const unit='(?:%|percent|bp|basis\\s+points?|ratio|proportion|count|samples?|examples?|features?|classes?)';
const tok='('+num+')(?:\\s*('+unit+'))?';
const pointRE=new RegExp('^'+tok+'$','i');
const rangeRE=new RegExp('^(?:between\\s+|from\\s+)?'+tok+'\\s*(?:to|and|[-–—−]|,\\s*)\\s*'+tok+'$','i');
const marginRE=new RegExp('^'+tok+'\\s*±\\s*'+tok+'$','i');
const W={status:'withdrawn'},A={status:'ambiguous'};
const esc=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
const strip=s=>s.trim().replace(/[.。]\s*$/u,'').trim();
function normalizeText(s){return s.normalize('NFKC').replace(/\+\s*\/\s*-/g,'±').replace(/[−–—]/g,'–').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim()}
function typeUnit(u,expected){
 if(!u)return expected==='count'?'count':null;
 const x=u.toLowerCase().replace(/\s+/g,' ');
 if(/^(?:count|samples?|examples?|features?|classes?)$/.test(x))return expected==='count'?'count':null;
 if(expected==='count')return null;
 if(x==='%'||x==='percent')return 'percent';
 if(x==='bp'||x.startsWith('basis point'))return 'bp';
 if(x==='ratio'||x==='proportion')return 'ratio';
 return null;
}
// Rational conversion uses integer arithmetic; no rounding a claim to a different number.
function integerValue(n,u,expected){
 if(!new RegExp('^'+num+'$').test(n))return null;
 const t=typeUnit(u,expected);if(!t)return null;
 const [int,frac='']=n.replaceAll(',','').split('.');
 if(int.length+frac.length>28)return null;
 const p=BigInt(int+frac),den=10n**BigInt(frac.length);
 const gain=t==='ratio'?10000n:t==='percent'?100n:1n;
 const p2=p*gain;if(p2%den!==0n)return null;
 const value=p2/den,max=expected==='bp'?10000n:BigInt(Number.MAX_SAFE_INTEGER);
 return value<=max?Number(value):null;
}
function pair(m,q){
 const a=integerValue(m[1],m[2]||m[4],q.unit),b=integerValue(m[3],m[4]||m[2],q.unit);
 return a===null||b===null?null:[a,b];
}
function leading(body){
 let prev;do{
  prev=body;
  body=body.replace(/^[\s:=,]+/,'').replace(/^(?:was reported as|reported as|reported at|reported|measured at|measured|recorded at|recorded as|recorded|reached|achieved|point estimate(?: was)?|mean(?: was)?|formally|officially|hereby|explicitly|stood at|is listed as|listed as|has been|had been|have been|actual(?:ly)?|observed(?: value)?|the observed value was|amounted to|equals?|is|was|were)\b[\s:=,]*/i,'').trim()
 }while(prev!==body);
 return body;
}
function intervalInput(raw,q,kind,confidenceBp){
 let body=leading(strip(raw));
 body=body.replace(/^(?:observed\s+)?(?:range|interval)\s*[:=]?\s*/i,'');
 const commaPair=body.startsWith('[')||body.startsWith('(');
 const shared=new RegExp('^(\\[[\\s\\S]*\\]|\\([\\s\\S]*\\))\\s*('+unit+')$','i').exec(body);
 if(shared){body=shared[1].slice(1,-1).trim()+' '+shared[2]}
 else if((body.startsWith('[')&&body.endsWith(']'))||(body.startsWith('(')&&body.endsWith(')')))body=body.slice(1,-1).trim();
 const m=rangeRE.exec(body);if(!m)return null;
 // A delimiter comma is allowed only inside an explicit bracketed interval. Commas grouped into numeric tokens remain valid.
 if(!commaPair&&!/(?:\bto\b|\band\b|[-–—−])/.test(body))return null;
 const ab=pair(m,q);if(!ab||ab[0]>ab[1])return null;
 return {status:'interval',intervalKind:kind,lower:ab[0],upper:ab[1],...(confidenceBp===undefined?{}:{confidenceBp})};
}
function maybeCI(raw,q){
 const body=leading(strip(raw)).replace(/^\s*with\s+/i,'').replace(/^,\s*/,'').replace(/^\(\s*/,'').trim();
 const m=new RegExp('^(?:('+num+')\\s*%\\s*)?(?:ci|confidence interval)\\b(?:\\s*\\(\\s*('+num+')\\s*%\\s*\\))?\\s*[:=\\s]*(.*)$','i').exec(body);
 if(!m||m[1]&&m[2]&&integerValue(m[1],'%','bp')!==integerValue(m[2],'%','bp'))return null;const level=m[1]??m[2],conf=level===undefined?undefined:integerValue(level,'%','bp');
 if(conf!==undefined&&(conf===null||conf<1))return null;
 return intervalInput(m[3],q,'confidence',conf)??(m[3].endsWith(')')?intervalInput(m[3].slice(0,-1),q,'confidence',conf):null);
}
function parseMeasured(input,q){
 let b=leading(strip(input));if(!b)return {...A};
 const approximate=/^(?:approximately|approx(?:imately)?\.?|about|around|roughly|circa|[~≈])\s*/i.test(b);
 if(approximate)b=b.replace(/^(?:approximately|approx(?:imately)?\.?|about|around|roughly|circa|[~≈])\s*/i,'').trim();
 const move=new RegExp('^(increased|rose|improved|decreased|fell|declined|changed)\\s+from\\s+'+tok+'\\s+to\\s+'+tok+'$','i').exec(b);
 if(move){const ab=pair(move.slice(1),q);if(!ab||approximate)return {...A};const [x,y]=ab,k=move[1].toLowerCase();if(['increased','rose'].includes(k)&&y<=x||['decreased','fell','declined'].includes(k)&&y>=x)return {...A};return {status:'report',value:y}}
 const ciMarker=/(?:\d(?:[\d,.]*\d)?\s*%\s*)?\b(?:ci|confidence interval)\b/i.exec(b);
 if(ciMarker){
  const idx=ciMarker.index,pre=b.slice(0,idx).replace(/(?:\bwith\s*)?[,;(\s]+$/i,'').trim();
  const ci=maybeCI(b.slice(idx),q);if(!ci)return {...A};
  if(pre){
   const m=pointRE.exec(leading(pre));if(!m)return {...A};const v=integerValue(m[1],m[2],q.unit);
   if(v===null||v<ci.lower||v>ci.upper)return {...A};
   return {status:approximate?'approximate':'report',value:v};
  }
  return approximate?{...A}:ci;
 }
 const margin=marginRE.exec(b.replace(/\s*(?:percentage points?|pp)\s*$/i,' %'));
 if(margin){
  if(approximate)return {...A};const ab=pair(margin,q);if(!ab)return {...A};
  const [center,delta]=ab,max=q.unit==='bp'?10000:Number.MAX_SAFE_INTEGER;
  return center-delta<0||!Number.isSafeInteger(center+delta)||center+delta>max?{...A}:{status:'interval',intervalKind:'margin',lower:center-delta,upper:center+delta};
 }
 const echo=new RegExp('^'+tok+'\\s*\\(\\s*'+tok+'\\s*\\)$','i').exec(b);
 if(echo){const x=integerValue(echo[1],echo[2],q.unit),y=integerValue(echo[3],echo[4],q.unit);return x!==null&&x===y?{status:approximate?'approximate':'report',value:x}:{...A}}
 const m=pointRE.exec(b);
 if(m){const v=integerValue(m[1],m[2],q.unit);return v===null?{...A}:{status:approximate?'approximate':'report',value:v}}
 const interval=intervalInput(b,q,'range');if(interval)return approximate?{...A}:interval;
 return {...A};
}
// "estimated 81%" may be a measured point estimate rather than a forecast, so do not discard 'estimate' alone.
const future=/^(?:goal|target|forecast|estimated target|planned|projection|projected|predicted|prediction|expected|anticipated|aim|aspirational|benchmark target|hypothetical)\b/i;
const absent=/^(?:not reported|not measured|not available|not disclosed|pending(?: measurement| result| reporting)?|no (?:observed )?(?:value|figure|result|measurement)(?: was| is| has been)? (?:reported|provided|available|disclosed))\b/i;
const withdrawal=/^(?:(?:the )?(?:(?:previously|prior|previous|reported|original)\s+)*(?:value|result|measurement|figure)\s+(?:(?:was|is|has been)\s+)?)?(?:withdrawn|retracted|rescinded|revoked|invalidated|removed from (?:the )?(?:record|table)|no longer valid|no longer in force)\b/i;
function classifyBody(raw,q){
 const b=leading(strip(raw));
 // Split only explicit clause boundaries; commas inside a grouped number or CI aren't boundaries.
 let pieces=b.split(/\s*[;]\s*|\s+(?:but|however|whereas|while)\s+|\s+and\s+(?=(?:the\s+)?(?:target|goal|forecast|projection|actual|observed)\b)/i).map(leading).filter(Boolean);
 let candidates=[];
 for(let piece of pieces){
  piece=piece.replace(/\s*\((?:the\s+)?(?:target|goal|forecast|projection|planned)\b[^)]*\)\s*$/i,'').trim();
  const split=piece.match(/^(.+?),\s*((?:the\s+)?(?:target|goal|forecast|actual|observed|measured)\b.*)$/i);
  if(split){
   const left=leading(split[1]),right=leading(split[2].replace(/^the\s+/i,''));
   if(left)pieces.push(left);if(right)pieces.push(right);continue;
  }
  piece=piece.replace(/^the\s+/i,'').trim();
  if(future.test(piece)||absent.test(piece))continue;
  if(/\bnot\s+(?:yet\s+)?(?:withdrawn|retracted|rescinded|invalidated)\b/i.test(piece)||/\b(?:will be|may be|might be)\s+(?:withdrawn|retracted)\b/i.test(piece)){candidates.push({...A});continue}
  if(withdrawal.test(piece)||/^(?:\d[\d,.]*\s*(?:%|percent|bp|ratio)?\s*)?(?:has been|was|is)\s+(?:formally\s+)?(?:withdrawn|retracted|rescinded)\b/i.test(piece)){candidates.push({...W});continue}
  if(/^(?:formally\s+)?(?:withdrew|retracted|rescinded)\s+(?:the\s+)?(?:prior|reported|original|previous)?\s*(?:value|result|measurement|figure)\b/i.test(piece)){candidates.push({...W});continue}
  candidates.push(parseMeasured(piece,q));
 }
 if(!candidates.length)return null;
 const distinct=new Map(candidates.map(a=>[JSON.stringify(a),a]));
 return distinct.size===1?[...distinct.values()][0]:{...A};
}
function locTerms(q){
 const scope=esc(q.scope),metric=esc(q.metric);
 return {scope:'(?:the\\s+)?'+scope+'(?:\\s+(?:set|split|partition|group|cohort))?',metric:'(?:the\\s+)?'+metric};
}
export function parseEvidence(text,q){
 if(typeof text!=='string'||typeof q?.scope!=='string'||typeof q?.metric!=='string')return null;
 let s=normalizeText(text).replace(/^(?:the\s+)?(?:previously\s+reported|prior\s+reported|original|earlier\s+reported)\s+(?=the\s+)?/i,'');const {scope,metric}=locTerms(q);
 const prospective=new RegExp('^(?:a\\s+|the\\s+)?(?:goal|target|forecast|projection|plan)\\s+(?:for|on|in)\\s+'+scope+'\\s*[,;:]?\\s*'+metric+'\\b','i');
 if(prospective.test(s)&&!/[;]|\\b(?:but|actual|observed)\\b/i.test(s))return null;
 const pat=[
  '^'+scope+'\\s*\\|\\s*'+metric+'\\s*[:=]\\s*(.*)$',
  '^(?:for|on|in|within|at)\\s+'+scope+'\\s*[,;:]?\\s*'+metric+'\\b\\s*(.*)$',
  '^'+metric+'\\s*\\(\\s*'+scope+'\\s*\\)\\s*(.*)$',
  '^'+metric+'\\s+(?:for|on|in|within|at)\\s+'+scope+'\\b\\s*(.*)$',
  "^"+scope+"(?:\\s+|['’]s\\s+)"+metric+"\\b\\s*(.*)$",
  '^'+metric+'\\b\\s*(.+?)\\s+(?:for|on|in|within|at)\\s+'+scope+'\\s*[.]?$'
 ];
 for(const p of pat){const m=new RegExp(p,'i').exec(s);if(m)return classifyBody(m[1],q)}
 const term=t=>new RegExp('(^|[^\\p{L}\\p{N}_-])'+esc(t)+'($|[^\\p{L}\\p{N}_-])','iu');
 return term(q.scope).test(s)&&term(q.metric).test(s)?{...A}:null;
}
