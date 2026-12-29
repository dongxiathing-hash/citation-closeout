// V3.1 policy-only extension. v3-world.mjs and frozen V3 semantics remain unchanged.
// A deterministic scoped claim parser: locate the claim first, then distinguish modality,
// known evidence payload, and unresolved explicit assertion. No casebook/gold imports.
import {parseEvidence as typedV3} from './v3-semantics.mjs';
const A={status:'ambiguous'},W={status:'withdrawn'};
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const boundary='(?=$|[^\\p{L}\\p{N}_-])';
const rx=(s,flags='iu')=>new RegExp(s,flags);
const clean=s=>s.normalize('NFKC').replace(/\+\s*\/\s*-/g,'±').replace(/[−–—]/g,'–').replace(/\s+/g,' ').trim();
const strip=s=>s.trim().replace(/[.。!?]+\s*$/u,'').trim();
const roles='(?:the\\s+)?(?:(?:measured|observed|actual|reported|recorded|verified|audited|final|confirmed)\\s+){0,3}';
function identify(raw,q){
 const s=strip(clean(raw)).replace(/^(?:note|correction|erratum|update|result|finding)\s*:\s*/i,'');
 const scope='(?:the\\s+)?'+esc(q.scope)+boundary+'(?:\\s+(?:set|split|partition|group|cohort|subset|dataset))?';
 const metric='(?:the\\s+)?'+esc(q.metric)+boundary;
 const old='(?:(?:the\\s+)?(?:(?:previously\\s+reported|prior\\s+reported|earlier\\s+reported|previous|prior|original|earlier|formerly\\s+reported)\\s+)*)';
 // A legacy pipe is unambiguously a structured field, even if not a measured field.
 let m=rx('^'+esc(q.scope)+'\\s*\\|\\s*'+esc(q.metric)+'\\s*[:=]\\s*(.*)$').exec(s);
 if(m)return {body:m[1],controlled:true};
 if(/\|/.test(s))return null; // different structured scope/metric, never fall back
 const actor='(?:(?:we|the\\s+(?:report|table|evaluation|experiment|study|dataset|audit|analysis|authors?))\\s+)?';
 const event='(?:measur(?:ed|es)|record(?:ed|s)|observ(?:ed|es)|report(?:ed|s)|obtain(?:ed|s)|found|confirm(?:ed|s)|calculat(?:ed|es)|register(?:ed|s)|log(?:ged|s)|achiev(?:ed|es)|yield(?:ed|s)|reach(?:ed|es)|show(?:ed|s)|list(?:ed|s))\\b\\s*';
 const context=[
  '^'+old+'(?:(?:result|measurement|figure|value|score)\\s+(?:for|of)\\s+)?(?:for|on|in|within|at)\\s+'+scope+'\\s*[,;:]?\\s*'+roles+metric+'\\s*(.*)$',
  '^'+old+roles+metric+'\\s*[\\(\\[]\\s*'+scope+'\\s*[\\)\\]]\\s*(.*)$',
  '^'+old+roles+metric+'\\s+(?:for|on|in|within|at|of)\\s+'+scope+'\\s*[,;:]?\\s*(.*)$',
  '^'+old+'(?:(?:result|measurement|figure|value|score)\\s+(?:for|of)\\s+)?'+scope+'(?:\\s+|[\'’]s\\s+)'+roles+metric+'\\s*(.*)$',
  '^'+actor+event+scope+'\\s+'+roles+metric+'\\s*(.*)$',
  '^(?:for|on|in|within|at)\\s+'+scope+'\\s*[,;:]?\\s*'+actor+event+roles+metric+'\\s*(.*)$',
  '^'+scope+'\\s+(?:set\\s+|split\\s+)?(?:yielded|recorded|showed|had|produced)\\s+'+roles+metric+'\\s*(.*)$',
  '^'+actor+event+roles+metric+'\\s+(.+?)\\s+(?:for|on|in|within|at)\\s+'+scope+'(?:\\s*[,;]\\s*(.*))?\\s*$',
  '^'+old+roles+metric+'\\s+(.+?)\\s+(?:for|on|in|within|at)\\s+'+scope+'(?:\\s*[,;]\\s*(.*))?\\s*$'
 ];
 for(let i=0;i<context.length;i++){
  m=rx(context[i]).exec(s);if(m)return {body:m[1]+(m[2]?'; '+m[2]:''),controlled:false};
 }
 const observationFirst=[
  '^'+actor+event+'(.+?)\\s+'+metric+'\\s+(?:for|on|in|within|at)\\s+'+scope+'\\s*$',
  '^(?:for|on|in|within|at)\\s+'+scope+'\\s*[,;:]?\\s*'+actor+event+'(.+?)\\s+'+metric+'\\s*$',
  '^'+scope+'\\s+(?:yielded|recorded|showed|had|produced)\\s+(.+?)\\s+'+metric+'\\s*$'
 ];
 for(const p of observationFirst){m=rx(p).exec(s);if(m)return {body:m[1],controlled:false}}
 // An explicit prospective claim whose subject is the requested field.
 const prospective=rx('^(?:a\\s+|the\\s+)?(?:goal|target|forecast|projection|prediction|plan|expectation)\\s+(?:for|on|in|of)\\s+'+scope+'\\s*[,;:]?\\s*'+metric+'\\s*(.*)$').exec(s);
 if(prospective)return {body:'target '+prospective[1],controlled:false};
 // Sentences of absence or withdrawal with a leading verb, not generic word co-occurrence.
 const negative=rx('^no\\s+'+metric+'\\s+(.*?)(?:\\s+(?:for|on|in|within|at)\\s+'+scope+')$').exec(s);
 if(negative)return {body:'no value '+negative[1],controlled:false};
 const active=rx('^(?:we\\s+)?(?:have\\s+)?(withdrew|retracted|rescinded|revoked|invalidated)\\s+(?:the\\s+)?'+scope+'\\s+'+metric+'\\s*(.*)$').exec(s);
 if(active)return {body:'withdrawn '+active[2],controlled:false};
 return null;
}
const stopPrefix=/^(?:[:=,\s]+|(?:(?:the|a|an)\s+)?(?:figure|reading|measurement|value|score|result|metric|total|number)\b\s*(?:of\b\s*)?|(?:is|was|were|has been|have been|had been|been|had|has|have)\b\s*|(?:actually|officially|official|formally|explicitly|independently|subsequently|previously|finally|final|exactly|exact|successfully|directly|now)\b\s*|(?:as measured|as observed|observed to be|observed at|measured as|measured at|recorded as|recorded at|reported as|reported at|found to be|calculated to be|determined to be|quantified as|computed as|computed to be|established as|established at|evaluated as|evaluated at|settled at|confirmed at|confirmed as|verified at|verified as|came out to be|came out to|came to|turned out to be|worked out to be|worked out to|stood at|equalled|equals?|amounted to|totalled|totaled|numbered|registered|yielded|returned|achieved|reached|scored|logged|obtained|listed as|listed at|shown as|estimated point|reported|measured|observed|recorded|determined|calculated|confirmed|verified|indicated|point estimate(?: was)?|mean(?: value)?(?: was)?|actual(?: value)?)\b\s*)/i;
function unlead(s){
 let prev;do{prev=s;s=s.replace(/^(?:a|an|the)\s+(?=(?:actual|measured|observed|reported|verified|confirmed|official|final|recorded)\b)/i,'').replace(stopPrefix,'').trim()}while(prev!==s);return s;
}
const future=/^(?:a\s+|the\s+)?(?:goal|target|forecast|estimate(?:d)?(?:\s+target)?|estimation target|planned|plan|projection|projected|predicted|prediction|expected|expectation|anticipated|aim(?:ed)?|aspirational|benchmark target|hypothetical|desired|intended|will(?:\s+be)?|would(?:\s+be)?|scheduled|pending|awaiting|yet to|to be measured|to be reported|to be estimated)\b/i;
const noObservation=/^(?:(?:no\s+(?:actual\s+|observed\s+)?(?:value|figure|result|measurement|count|data|report|number|observation|evaluation|assessment|test)(?:s)?(?:\s+(?:was|were|is|are|has been|have been|had been))?\s+(?:(?:yet|ever)\s+)?(?:reported|provided|available|disclosed|measured|collected|recorded|obtained|published|performed|made|conducted|given|run|exists?))|(?:not\s+(?:yet\s+|ever\s+)?(?:reported|measured|available|disclosed|observed|recorded|assessed|evaluated|tested|collected|computed|calculated|run|published|provided|obtained|determined|performed|conducted))|(?:unmeasured|unreported|undisclosed|unavailable|not applicable|n\/a|no measurements? yet|no data yet|not run|measurement pending|data pending|no (?:result|data|measurement|value)))(?:\b|$)/i;
const modalTail=/\s*[,;]?\s*(?:\((?:a\s+|the\s+)?(?:planned\s+)?(?:target|goal|forecast|prediction|estimate|projection|expected|projected|predicted|estimated|planned|hypothetical)(?:\s+(?:only|value|figure|number))?\)|\[(?:target|goal|forecast|projection|estimate)(?:\s+only)?\]|(?:a\s+|the\s+)?(?:planned\s+)?(?:target|goal|forecast|prediction|projection|estimate)(?:\s+only|\s+rather than (?:a\s+)?(?:measurement|observation|result))|(?:as|for)\s+(?:a\s+|the\s+)?(?:forecast|goal|target|projection|estimate)(?:\s+only)?|(?:was|is)\s+(?:only\s+)?(?:a\s+)?(?:forecast|target|goal|projection|estimate)|not\s+(?:an?\s+)?(?:observed|measured|actual)(?:\s+(?:value|result|measurement))?|(?:projected|predicted|planned|forecast|hypothetical)(?:\s+only)?)\s*$/i;
const withdrawn=/^(?:(?:the\s+)?(?:(?:earlier|previous|prior|old|reported|original|published|initial)\s+)*(?:figure|value|result|measurement|record|estimate|number)\b\s*(?:(?:has been|had been|was|is)\s+)?)?(?:withdrawn|retracted|rescinded|revoked|invalidated|voided|annulled|cancelled|canceled|struck from (?:the )?(?:record|table|report)|removed from (?:the )?(?:record|table|report|publication)|declared (?:invalid|void|erroneous)|deemed invalid|found invalid|ruled invalid|rendered invalid|taken out of (?:the )?(?:record|table|report)|retired as erroneous|no longer valid|no longer in force|no longer considered valid|marked (?:invalid|withdrawn|retracted)|deleted from (?:the )?(?:official )?(?:record|table|report))\b/i;
// Benign annotation is an identified provenance/context claim, not unbounded suffix deletion.
// Uncertainty, negation, qualifiers, extra numbers, different scope and unknown units are not stripped.
const verification='(?:(?:independently|subsequently|successfully|fully|officially|externally|manually|internally)\\s+)?(?:verified|validated|confirmed|audited|checked|double-checked|cross-checked|certified)(?:\\s+(?:against|by|in|with)\\s+(?:the\\s+)?(?:official|final|raw|source|audit|published|primary|reference)?\\s*(?:report|record|data|dataset|log|logs|table|results|source|records|documentation|audit|review|team|analysis))?';
const context='(?:in|during|from|for|according to|as listed in|as reported in)\\s+(?:the\\s+)?(?:final|official|audited|verified|confirmed|completed|published|reported|observed|current|actual|run|source|primary|reference|independent|raw)\\s+(?:run|experiment|test|evaluation|dataset|report|record|table|results|logs?|analysis|study|trial|measurement|publication)(?:\\s+only)?';
const benign=new RegExp('(?<![A-Za-z])(?:\\s*[;,]?\\s*(?:\\(\\s*(?:'+verification+'|'+context+'|inclusive|exact)\\s*\\)|\\[\\s*(?:'+verification+'|inclusive|exact)\\s*\\]|(?:as\\s+)?'+verification+'|'+context+'|(?:was|were|is|are)\\s+(?:observed|measured|recorded|reported)|(?:observed|measured|recorded|reported)|inclusive|(?:according to|per)\\s+(?:the\\s+)?(?:final|official|source|primary)\\s+(?:report|table|record|data)))$','i');
function trimBenign(s){
 let prev;do{prev=s;const m=s.replace(benign,'');s=m===s?s:m.replace(/[,;]\s*$/,'').trim()}while(prev!==s);
 return s;
}
const countWords='(?:counts?|samples?|examples?|features?|classes?|records?|observations?|instances?|items?|entries|entry|images?|utterances?|files?|documents?|rows?|participants?|subjects?|cases?|points?|clips?|videos?|tokens?|sentences?|events?|trials?|data points?)';
const number='(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?|\\.\\d+';
const shorthand='(?:thousand|million|billion|mn|bn|[kmb])';
const countExpand=rx('(?<![\\p{L}\\p{N}.,])('+number+')\\s*('+shorthand+')(?=$|[^\\p{L}\\p{N}_])','giu');
function expandCount(s){
 let invalid=false;
 // A scale outside bracketed endpoints is explicit shared context, unlike an unqualified rate.
 const shared=rx('^(\\[|\\()\\s*('+number+')\\s*[,;]\\s*('+number+')\\s*(\\]|\\))\\s*('+shorthand+')$').exec(s);
 if(shared)s=shared[1]+shared[2]+shared[5]+', '+shared[3]+shared[5]+shared[4];
 const factor={k:1000n,thousand:1000n,m:1000000n,mn:1000000n,million:1000000n,b:1000000000n,bn:1000000000n,billion:1000000000n};
 const expanded=s.replace(countExpand,(_,num,f)=>{
  const [i,frac='']=num.replaceAll(',','').split('.');
  if((i+frac).length>20){invalid=true;return 'INVALID'}
  const n=BigInt((i||'0')+frac)*factor[f.toLowerCase()],den=10n**BigInt(frac.length);
  if(n%den||n/den>BigInt(Number.MAX_SAFE_INTEGER)){invalid=true;return 'INVALID'}return String(n/den);
 });
 const cleaned=expanded.replace(/^(?:n|N|total)\s*[:=]\s*/,'')
 .replace(rx('(?<=\\d)\\s+'+countWords+'(?=$|[^\\p{L}\\p{N}_])','giu'),' count');
 return invalid?null:cleaned;
}
function parseKnown(body,q){
 let b=trimBenign(unlead(strip(body)));
 if(!b)return null;
 // A qualified confidence-only range can put its level at the end.
 const ciEnd=/^(.+?)\s+(?:at|with)\s+(\d+(?:\.\d+)?)\s*%\s+confidence(?:\s+level)?$/i.exec(b);
 if(ciEnd)b=ciEnd[2]+'% CI '+ciEnd[1].replace(/^confidence interval\s*[:=]?\s*/i,'');
 b=b.replace(/^(?:ranged?|ranges?|lies|lay)\s+(?=from\b|between\b)/i,'')
 .replace(/^(?:confidence interval|ci)\s+(\d+(?:\.\d+)?)\s*%\s*[:=,]?\s*/i,'$1% CI ')
 .replace(/((?:confidence interval|\bci))\s+of\s+(?=[[(\d.])/i,'$1 ')
 .replace(/^near\s+(?=[\d.])/i,'approximately ')
 .replace(/\bplus\s+or\s+minus\b/gi,'±').replace(/\s+per\s+cent\b/gi,' percent');
 if(q.unit==='count'){
  b=expandCount(b);if(b===null)return {...A};
 }
 b=b.replace(/^(?:of|at|as)\s+(?=\d|[.~≈])/i,'');
 const v=typedV3(q.scope+' | '+q.metric+': '+b,q);
 if(v&&v.status!=='ambiguous')return v;
 // An explicit unrepresentable/uncertain numeric claim earns ambiguity, not a guessed nearest number.
 if(/[0-9]/.test(b)||/\b(?:unclear|unknown|unspecified|undetermined|ambiguous|uncertain|unverified|unreliable|provisional|inconclusive|disputed|under review|not confirmed|not withdrawn|unresolved|conflicting|unavailable value|unquantified)\b/i.test(b))return {...A};
 // Non-numeric ancillary notes, generic prose and readout headers do not create claims.
 return null;
}
function interpretClause(raw,q){
 let b=strip(raw).trim().replace(/^the\s+/i,'');
 // Trailing explanatory modalities describe the *preceding* value, unlike an independent target.
 if(modalTail.test(b))return null;
 b=unlead(b);
 if(!b||future.test(b)||noObservation.test(b)||/^(?:(?:not\s+yet|never)\s+(?:run|performed|collected|given|released|supplied|documented)|(?:discussed|described|defined|compared|referenced|mentioned|summarized|explained)\s+(?:in|by|with|against|as|using|via|elsewhere)|(?:appears|listed|documented)\s+in\s+(?:appendix|section|table|figure|the\s+appendix|the\s+report)\b)/i.test(b)||/^(?:run|measurement|evaluation|test)\s+(?:is\s+)?(?:scheduled|planned|pending|awaiting|not yet)/i.test(b))return null;
 if(/^not\s+(?:yet\s+)?(?:withdrawn|retracted|rescinded|invalidated|revoked|verified|confirmed)|^(?:possibly|may\s+be|might\s+be|could\s+be)\s+(?:withdrawn|retracted|rescinded|invalidated)/i.test(b))return {...A};
 if(withdrawn.test(b)||/^(?:(?:\d[\d,.]*\s*(?:%|percent|bp|ratio|count)?\s*)?(?:has been|was|is)\s+(?:formally\s+)?(?:withdrawn|retracted|rescinded|invalidated|voided))\b/i.test(b))return {...W};
 return parseKnown(b,q);
}
function classify(raw,q){
 // Decompose coordinated *claims*, not numeric commas, interval brackets or a qualifying tail.
 let body=strip(raw);
 // A parenthetical target with its own number is contextual rather than a qualification of the point.
 body=body.replace(/\s*\((?:the\s+)?(?:target|goal|forecast|projection|planned)\s*[:=]?\s*\d[^)]*\)\s*$/i,'');
 if(!/[;]|\b(?:but|however|whereas|while)\b/i.test(body)&&modalTail.test(body))return null;
 body=body.replace(/\s*,\s*compared (?:with|to)\s+(?:the\s+)?(?=(?:target|goal|forecast|projection)\b)/ig,'; ');
 body=body.replace(/,\s*(?=(?:the\s+)?(?:target|goal|forecast|projection|actual|observed|measured)\b)/ig,'; ');
 const parts=body.split(/\s*;\s*|\s+(?:but|however|whereas|while)\s+|\s+and\s+(?=(?:the\s+)?(?:target|goal|forecast|projection|actual|observed|measured|verified|confirmed|audited|validated|checked)\b)/i);
 const claims=[];
 for(const part of parts){
  let b=strip(part);
  // A standalone confirmation is contextual, not a second assertion.
  if(!b||rx('^(?:as\\s+)?'+verification+'$').test(b)||/^(?:see|refer to|consult)\s+(?:the\s+)?(?:table|figure|appendix|section|supplement|report)\b/i.test(b))continue;
  const c=interpretClause(b,q);if(c)claims.push(c);
 }
 const vals=new Map(claims.map(x=>[JSON.stringify(x),x]));
 if(vals.size===0)return null;
 if(vals.size===1)return [...vals.values()][0];
 // Multiple genuinely distinct payloads within the same row have no distinct locators.
 // They are an unresolved claim, not a cross-source fabricated conflict.
 return {...A};
}
export function parseEvidenceV31(raw,q){
 if(typeof raw!=='string'||typeof q?.scope!=='string'||typeof q?.metric!=='string')return null;
 const field=identify(raw,q);
 if(!field)return null;
 return classify(field.body,q);
}
