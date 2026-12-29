// V3.2 policy-only conservative evidence lattice. v3-world.mjs and frozen V3 semantics remain unchanged.
// A deterministic scoped claim parser: locate the claim first, then distinguish modality,
// known evidence payload, and unresolved explicit assertion. No casebook/gold imports.
import {parseEvidence as typedV3} from './v3-semantics.mjs';
const A={status:'ambiguous',uncertainty:'strong'},L={status:'ambiguous',uncertainty:'weak'},W={status:'withdrawn'};
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const boundary='(?=$|[^\\p{L}\\p{N}_-])';
const rx=(s,flags='iu')=>new RegExp(s,flags);
const clean=s=>s.normalize('NFKC').replace(/\+\s*\/\s*-/g,'±').replace(/[−–—]/g,'–').replace(/\s+/g,' ').trim();
const strip=s=>s.trim().replace(/[.。!?]+\s*$/u,'').trim();
const roles='(?:the\\s+)?(?:(?:measured|observed|actual|reported|recorded|verified|audited|final|confirmed)\\s+){0,3}';
function identify(raw,q){
 const s=strip(clean(raw)).replace(/^(?:note|correction|erratum|update|result|finding)\s*:\s*/i,'');
 const scope='(?:the\\s+)?'+esc(q.scope)+boundary+'(?:\\s+(?:set|split|partition|group|cohort|subset|dataset))?';
 const metric='(?:(?:the|a|an)\\s+)?'+esc(q.metric)+boundary+'(?:\\s+(?:figure|reading|value|score|result|measurement))?';
 const old='(?:(?:(?:the|a|an)\\s+)?(?:(?:previously\\s+reported|prior\\s+reported|earlier\\s+reported|previous|prior|original|earlier|formerly\\s+reported)\\s+)*)';
 // A legacy pipe is unambiguously a structured field, even if not a measured field.
 let m=rx('^'+esc(q.scope)+'\\s*\\|\\s*'+esc(q.metric)+'\\s*[:=]\\s*(.*)$').exec(s);
 if(m)return {body:m[1],controlled:true};
 if(/\|/.test(s))return null; // different structured scope/metric, never fall back
 const actor='(?:(?:we|the\\s+(?:report|table|evaluation|experiment|study|dataset|audit|analysis|model|system|classifier|algorithm|paper|authors?))\\s+)?';
 const event='(?:measur(?:ed|es)|record(?:ed|s)|observ(?:ed|es)|report(?:ed|s)|obtain(?:ed|s)|found|confirm(?:ed|s)|calculat(?:ed|es)|register(?:ed|s)|log(?:ged|s)|achiev(?:ed|es)|yield(?:ed|s)|reach(?:ed|es)|show(?:ed|s)|list(?:ed|s)|attain(?:ed|s)|indicat(?:ed|es))\\b\\s*';
 const context=[
  '^'+old+'(?:(?:result|measurement|figure|value|score|number)\\s+(?:for|of)\\s+)?(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*[,;:]?\\s*'+roles+metric+'\\s*(.*)$',
  '^'+old+roles+metric+'\\s*[\\(\\[]\\s*'+scope+'\\s*[\\)\\]]\\s*(.*)$',
  '^'+old+roles+metric+'\\s+(?:measured|recorded|reported|observed|returned|calculated|determined)\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*[,;:]?\\s*(.*)$',
  '^'+old+roles+metric+'\\s+(?:for|on|in|within|at|of|over|across)\\s+'+scope+'\\s*[,;:]?\\s*(.*)$',
  '^'+old+roles+'(?:(?:result|measurement|figure|value|score|number)\\s+(?:for|of)\\s+)?'+scope+'(?:\\s+|[\'’]s\\s+)'+roles+metric+'\\s*(.*)$',
  '^'+actor+event+scope+'\\s+'+roles+metric+'\\s*(.*)$',
  '^(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*[,;:]?\\s*'+actor+event+roles+metric+'\\s*(.*)$',
  '^'+scope+'\\s+(?:set\\s+|split\\s+)?(?:yielded|recorded|showed|had|produced|attained|achieved)\\s+'+roles+metric+'\\s*(.*)$',
  '^'+actor+event+roles+metric+'\\s+(.+?)\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+'(?:\\s*[,;]\\s*(.*))?\\s*$',
  '^'+old+roles+metric+'\\s+(.+?)\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+'(?:\\s*[,;]\\s*(.*))?\\s*$'
 ];
 for(let i=0;i<context.length;i++){
  m=rx(context[i]).exec(s);if(m)return {body:m[1]+(m[2]?'; '+m[2]:''),controlled:false};
 }
 const observationFirst=[
  '^'+actor+event+'(.+?)\\s+'+metric+'\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*$',
  '^'+actor+event+'(.+?)\\s+'+scope+'\\s+'+metric+'\\s*$',
  '^(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*[,;:]?\\s*'+actor+event+'(.+?)\\s+'+metric+'\\s*$',
  '^'+scope+'\\s+(?:yielded|recorded|showed|had|produced|attained|achieved)\\s+(.+?)\\s+'+metric+'\\s*$'
 ];
 for(const p of observationFirst){m=rx(p).exec(s);if(m)return {body:m[1],controlled:false}}
 const approximation=[
  '^(?:(?:the|a|an)\\s+)?(?:approximate|approximated)\\s+'+scope+'\\s+'+metric+'\\s*(.*)$',
  '^(?:(?:the|a|an)\\s+)?(?:approximate|approximated)\\s+'+metric+'\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*(.*)$',
  '^(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*[,;:]?\\s*(?:(?:the|a|an)\\s+)?(?:approximate|approximated)\\s+'+metric+'\\s*(.*)$'
 ];
 for(const p of approximation){m=rx(p).exec(s);if(m)return {body:'approximately '+unlead(m[1]).replace(/^of\s+/i,''),controlled:false}}
 // Scoped, explicitly named typed interval or approximate claim; retain the type cue.
 const typeCue='((?:\\d+(?:\\.\\d+)?\\s*%\\s*)?(?:confidence interval|confidence bounds|ci)|(?:observed\\s+)?(?:range|interval)|approximate(?: value)?)';
 const typedForms=[
  '^(?:the\\s+)?'+typeCue+'\\s+(?:for|of|on|in|over|across)\\s+'+scope+'\\s+'+metric+'\\s*(.*)$',
  '^(?:the\\s+)?'+typeCue+'\\s+(?:for|of|on|in|over|across)\\s+'+metric+'\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*(.*)$',
  '^(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*[,;:]?\\s*(?:the\\s+)?'+typeCue+'\\s+(?:for|of|on|in|over|across)\\s+'+metric+'\\s*(.*)$'
 ];
 for(const p of typedForms){m=rx(p).exec(s);if(m){const cue=m[1].replace(/^approximate(?: value)?$/i,'approximately');return {body:cue+' '+unlead(m[2]),controlled:false}}}
 // An explicit prospective claim whose subject is the requested field.
 const prospective=rx('^(?:a\\s+|the\\s+)?(?:goal|target|forecast|projection|prediction|plan|expectation)\\s+(?:for|on|in|of)\\s+'+scope+'\\s*[,;:]?\\s*'+metric+'\\s*(.*)$').exec(s);
 if(prospective)return {body:'target '+prospective[1],controlled:false};
 // Sentences of absence or withdrawal with a leading verb, not generic word co-occurrence.
 const negative=rx('^no\\s+'+metric+'\\s+(.*?)(?:\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+')$').exec(s);
 if(negative)return {body:'no value '+negative[1],controlled:false};
 const activeMetric=rx('^(?:(?:we|the\\s+(?:authors?|team|report|correction|erratum|paper))\\s+)?(?:have\\s+|has\\s+)?(withdrew|withdraws?|retracted|retracts?|rescinded|rescinds?|revoked|invalidated|invalidates?)\\s+(?:(?:the\\s+)?(?:previously reported|prior|earlier|previous|original)\\s+)?'+metric+'\\s+(?:for|on|in|within|at|over|across)\\s+'+scope+'\\s*(.*)$').exec(s);
 if(activeMetric)return {body:'withdrawn '+activeMetric[2],controlled:false};
 const active=rx('^(?:(?:we|the\\s+(?:authors?|team|report|correction|erratum|paper))\\s+)?(?:have\\s+|has\\s+)?(withdrew|withdraws?|retracted|retracts?|rescinded|rescinds?|revoked|invalidated|invalidates?)\\s+(?:the\\s+)?'+scope+'\\s+'+metric+'\\s*(.*)$').exec(s);
 if(active)return {body:'withdrawn '+active[2],controlled:false};
 return null;
}
const stopPrefix=/^(?:[:=,\s]+|(?:(?:the|a|an)\s+)?(?:figure|reading|measurement|value|score|result|metric|total|number)\b\s*(?:of\b\s*)?|(?:is|was|were|has been|have been|had been|been|had|has|have)\b\s*|(?:actually|officially|official|formally|explicitly|independently|subsequently|previously|finally|final|exactly|exact|successfully|directly|now)\b\s*|(?:as measured|as observed|observed to be|observed at|measured as|measured at|recorded as|recorded at|reported as|reported at|found to be|calculated to be|determined to be|quantified as|computed as|computed to be|established as|established at|evaluated as|evaluated at|settled at|confirmed at|confirmed as|verified at|verified as|came out to be|came out to|came to|turned out to be|worked out to be|worked out to|stood at|equalled|equals?|amounted to|totalled|totaled|numbered|registered|yielded|returned|achieved|reached|scored|logged|obtained|listed as|listed at|shown as|estimated point|reported|measured|observed|recorded|determined|calculated|confirmed|verified|indicated|point estimate(?: was)?|mean(?: value)?(?: was)?|actual(?: value)?)\b\s*)/i;
function unlead(s){
 let prev;do{prev=s;s=s.replace(/^(?:a|an|the)\s+(?=(?:actual|measured|observed|reported|verified|confirmed|official|final|recorded)\b)/i,'').replace(stopPrefix,'').trim()}while(prev!==s);return s;
}
const future=/^(?:a\s+|the\s+)?(?:goal|target|forecast|estimated target|estimation target|planned|plan|projection|projected|predicted|prediction|expected|expectation|anticipated|aim(?:ed)?|aspirational|benchmark target|hypothetical|desired|intended|will(?:\s+be)?|would(?:\s+be)?|scheduled(?:\s+(?:measurement|run|test|evaluation|reporting))?|pending\s+(?:measurement|result|reporting|evaluation|test|run)(?!\s+(?:verification|confirmation|reconciliation|validation|review|audit|certification))|awaiting\s+(?:measurement|result|reporting|evaluation|test|run)(?!\s+(?:verification|confirmation|reconciliation|validation|review|audit|certification))|yet to be (?:measured|reported|evaluated|tested|recorded)|to be measured|to be reported|to be estimated)\b/i;
const noObservation=/^(?:(?:no\s+(?:actual\s+|observed\s+)?(?:value|figure|result|measurement|count|data|report|number|observation|evaluation|assessment|test)(?:s)?(?:\s+(?:was|were|is|are|has been|have been|had been))?\s+(?:(?:yet|ever)\s+)?(?:reported|provided|available|disclosed|measured|collected|recorded|obtained|published|performed|made|conducted|given|run|exists?))|(?:not\s+(?:(?:yet|ever)\s+)?(?:been\s+)?(?:reported|measured|available|disclosed|observed|recorded|assessed|evaluated|tested|collected|computed|calculated|run|published|provided|obtained|determined|performed|conducted))|(?:unmeasured|unreported|undisclosed|unavailable|not applicable(?:\s*$|\s+(?:because|as)\s+(?:no measurement|not measured))|n\/a|no measurements? yet|no data yet|not run|measurement pending|data pending|tbd))(?:\b|$)/i;
const modalTail=/\s*[,;]?\s*(?:\((?:a\s+|the\s+)?(?:planned\s+)?(?:target|goal|forecast|prediction|estimate|projection|expected|projected|predicted|estimated|planned|hypothetical)(?:\s+(?:only|value|figure|number))?\)|\[(?:target|goal|forecast|projection|estimate)(?:\s+only)?\]|(?:a\s+|the\s+)?(?:planned\s+)?(?:target|goal|forecast|prediction|projection|estimate)(?:\s+only|\s+rather than (?:a\s+)?(?:measurement|observation|result))|(?:as|for)\s+(?:a\s+|the\s+)?(?:forecast|goal|target|projection|estimate)(?:\s+only)?|(?:was|is)\s+(?:only\s+)?(?:a\s+)?(?:forecast|target|goal|projection|estimate)|not\s+(?:an?\s+)?(?:observed|measured|actual)(?:\s+(?:value|result|measurement))?|(?:projected|predicted|planned|forecast|hypothetical)(?:\s+only)?)\s*$/i;
const withdrawn=/^(?:(?:the\s+)?(?:(?:earlier|previous|prior|old|reported|original|published|initial)\s+)*(?:figure|value|result|measurement|record|estimate|number)\b\s*(?:(?:has been|had been|was|is)\s+)?)?(?:withdrawn|retracted|rescinded|revoked|invalidated|invalid|voided|nullified|annulled|cancelled|canceled|struck from (?:the )?(?:record|table|report)|removed from (?:the )?(?:record|table|report|publication)|declared (?:invalid|void|erroneous)|deemed invalid|found invalid|ruled invalid|rendered invalid|taken out of (?:the )?(?:record|table|report)|retired as erroneous|no longer valid|no longer in force|no longer considered valid|marked (?:invalid|withdrawn|retracted)|deleted from (?:the )?(?:official )?(?:record|table|report))\b/i;
// Benign annotation is an identified provenance/context claim, not unbounded suffix deletion.
// Uncertainty, negation, qualifiers, extra numbers, different scope and unknown units are not stripped.
const verification='(?:(?:independently|subsequently|successfully|fully|officially|externally|manually|internally)\\s+)?(?:verified|validated|confirmed|audited|checked|double-checked|cross-checked|certified)(?:\\s+(?:against|by|in|with)\\s+(?:the\\s+)?(?:official|final|raw|source|audit|published|primary|reference)?\\s*(?:report|record|data|dataset|log|logs|table|results|source|records|documentation|audit|review|team|analysis))?';
const context='(?:in|during|from|for|according to|as listed in|as reported in)\\s+(?:the\\s+)?(?:final|official|audited|verified|confirmed|completed|published|reported|observed|current|actual|run|source|primary|reference|independent|raw)\\s+(?:run|experiment|test|evaluation|dataset|report|record|table|results|logs?|analysis|study|trial|measurement|publication)(?:\\s+only)?';
const benign=new RegExp('(?<![A-Za-z])(?:\\s*[;,]?\\s*(?:\\(\\s*(?:'+verification+'|'+context+'|inclusive|exact)\\s*\\)|\\[\\s*(?:'+verification+'|inclusive|exact)\\s*\\]|(?:as\\s+)?'+verification+'|'+context+'|(?:was|were|is|are)\\s+(?:observed|measured|recorded|reported|achieved|reached|obtained|computed|attained)|(?:observed|measured|recorded|reported|achieved|reached|obtained|computed|attained)|inclusive|(?:according to|per)\\s+(?:the\\s+)?(?:final|official|source|primary)\\s+(?:report|table|record|data)))$','i');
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
 b=b.replace(/^(?:a|an|the)\s+(?=\d+(?:\.\d+)?%\s*(?:ci|confidence interval)|(?:ci|confidence interval|range|interval)\b)/i,'')
 .replace(/^(?:ranged?|ranges?|varied|varying|spanned|spans?|lies|lay)\s+(?=from\b|between\b)/i,'')
 .replace(/^(?:confidence interval|ci)\s+(\d+(?:\.\d+)?)\s*%\s*[:=,]?\s*/i,'$1% CI ')
 .replace(/((?:confidence interval|\bci))\s+of\s+(?=[[(\d.])/i,'$1 ')
 .replace(/^near\s+(?=[\d.])/i,'approximately ')
 .replace(/^(?:a|an|the)\s+(?:approximate|approximately|approx\.?)\s+(?:value\s+)?(?:of\s+)?/i,'approximately ')
 .replace(/^(.+?)\s+(?:approximately|approximate|approx\.?)$/i,'approximately $1')
 .replace(/^(.+?)\s*\((?:approximate|approximately|approx\.?|rounded estimate)\)\s*$/i,'approximately $1')
 .replace(/^(?:range|interval)\s+(?:of|was|is)\s+/i,'range ')
 .replace(/^(?:lies|lay|is|was)\s+in\s+(?:the\s+)?(?:range\s*)?(?=[[(\d.])/i,'')
 .replace(/^in\s+(?:the\s+)?range\s*(?=[[(\d.])/i,'')
 .replace(/^(?:spanned|spans?)\s+(?=[[(\d.])/i,'')
 .replace(/\bconfidence bounds\b/gi,'confidence interval')
 .replace(/^ci\s+at\s+(\d+(?:\.\d+)?)\s*%\s*[:=,]?\s*/i,'$1% CI ')
 .replace(/^(.+?)\s*\(\s*(?:(?:uncertainty|margin(?: of error)?)\s*[:=]?\s*)?±\s*(.+?)\)\s*$/i,'$1 ± $2')
 .replace(/\s+with\s+(?:a\s+)?margin of error\s*(?:of\s+)?(?:±\s*)?/i,' ± ')
 .replace(/\bplus\s*\/\s*minus\b/gi,'±')
 .replace(/\bplus\s+or\s+minus\b/gi,'±').replace(/\s+per\s+cent\b/gi,' percent');
 if(q.unit==='count'){
  b=expandCount(b);if(b===null)return {...A};
 }
 b=b.replace(/^(?:of|at|as)\s+(?=\d|[.~≈])/i,'').replace(/^approximately\s+of\s+/i,'approximately ');
 const v=typedV3(q.scope+' | '+q.metric+': '+b,q);
 if(v&&v.status!=='ambiguous')return v;
 // Unknown substance is an explicit uncertainty, not evidence of absence.
 // Bare epistemic placeholders do not contradict a separate measured assertion in the same
 // edition, but they do prevent an older report from being promoted if they are the only
 // latest relevant claims. A numeric/qualified/incompatible claim is strong uncertainty.
 if(/^(?:the\s+)?(?:value\s+(?:is\s+)?)?(?:unknown|unclear|unspecified|undetermined|unquantified|unresolved|uncertain|ambiguous|inconclusive)\s*$/i.test(b))return {...L};
 return {...A};
}
function explicitNoClaim(b){
 return noObservation.test(b)||
 /^(?:run|measurement|evaluation|test)\s+(?:(?:is|was|has been|has|had)\s+)?(?:scheduled|planned|pending|awaiting|not\s+(?:(?:yet|ever)\s+)?(?:been\s+)?(?:run|performed|conducted|measured|reported))\b/i.test(b)||
 /^(?:not\s+yet|never)\s+(?:run|performed|collected|given|released|supplied|documented)\b/i.test(b)||
 /^(?:discussed|described|defined|compared|referenced|mentioned|summarized|explained)\s+(?:in|by|with|against|as|using|via|elsewhere)\b/i.test(b)||
 /^(?:appears|listed|documented)\s+in\s+(?:appendix|section|table|figure|the\s+appendix|the\s+report)\b/i.test(b)||
 /^(?:see|refer to|consult)\s+(?:(?:the|a)\s+)?(?:(?:supplementary|official|source|reference)\s+)?(?:table|figure|appendix|section|supplement|report)\b/i.test(b);
}
function interpretClause(raw,q,controlled){
 let b=strip(raw).trim().replace(/^the\s+/i,'');
 if(modalTail.test(b)&&!/\b(?:not|never)\s+(?:a\s+)?(?:forecast|target|projected|predicted|planned|hypothetical)\s*$/i.test(b))return null;
 if(explicitNoClaim(b))return null;
 b=unlead(b);
 if(!b)return {...L};
 if(/^not\s+(?:yet\s+)?(?:withdrawn|retracted|rescinded|invalidated|revoked|verified|confirmed)|^(?:possibly|may\s+be|might\s+be|could\s+be)\s+(?:withdrawn|retracted|rescinded|invalidated)/i.test(b))return {...A};
 if(withdrawn.test(b)||/^(?:(?:\d[\d,.]*\s*(?:%|percent|bp|ratio|count)?\s*)?(?:has been|was|is)\s+(?:formally\s+)?(?:withdrawn|retracted|rescinded|invalidated|voided))\b/i.test(b))return {...W};
 if(explicitNoClaim(b)||future.test(b)||/^estimate\s*[:=]?\s*(?:\d|\.)/i.test(b))return null;
 return parseKnown(b,q);
}
function classify(raw,q,controlled){
 // Decompose coordinated *claims*, not numeric commas, interval brackets or a qualifying tail.
 let body=strip(raw);
 // A parenthetical target with its own number is contextual rather than a qualification of the point.
 body=body.replace(/\s*\((?:the\s+)?(?:target|goal|forecast|projection|planned)\s*[:=]?\s*\d[^)]*\)\s*$/i,'');
 if(!/[;]|\b(?:but|however|whereas|while)\b/i.test(body)&&modalTail.test(body)&&!/\b(?:not|never)\s+(?:a\s+)?(?:forecast|target|projected|predicted|planned|hypothetical)\s*$/i.test(body))return null;
 body=body.replace(/\s*,\s*compared (?:with|to)\s+(?:the\s+)?(?=(?:target|goal|forecast|projection)\b)/ig,'; ');
 body=body.replace(/,\s*(?=(?:the\s+)?(?:target|goal|forecast|projection|actual|observed|measured)\b)/ig,'; ');
 const parts=body.split(/\s*;\s*|\s+(?:but|however|whereas|while)\s+|\s+and\s+(?=(?:the\s+)?(?:target|goal|forecast|projection|actual|observed|measured|verified|confirmed|audited|validated|checked)\b)/i);
 const claims=[];
 for(const part of parts){
  let b=strip(part);
  // A standalone confirmation is contextual, not a second assertion.
  if(!b||rx('^(?:as\\s+)?'+verification+'$').test(b)||/^(?:see|refer to|consult)\s+(?:the\s+)?(?:table|figure|appendix|section|supplement|report)\b/i.test(b))continue;
  const c=interpretClause(b,q,controlled);if(c)claims.push(c);
 }
 const vals=new Map(claims.map(x=>[JSON.stringify(x),x]));
 if(vals.size===0)return null;
 if(vals.size===1)return [...vals.values()][0];
 if([...vals.values()].every(v=>v.status==='ambiguous'&&v.uncertainty==='weak'))return {...L};
 // Multiple genuinely distinct payloads within the same row have no distinct locators.
 // They are an unresolved claim, not a cross-source fabricated conflict.
 return {...A};
}
// An unrecognized natural sentence that actually names both requested terms is unsafe to
// ignore unless a separate role/scope/exclusion or nonclaim is explicit. Word co-occurrence
// never fabricates a number; it can only preserve uncertainty.
function relevantFallback(raw,q){
 const s=clean(raw),term=x=>rx('(^|[^\\p{L}\\p{N}_-])'+esc(x)+boundary);
 if(!term(q.scope).test(s)||!term(q.metric).test(s))return null;
 const scope=esc(q.scope),metric=esc(q.metric);
 // A different structured field cannot be repurposed; direct exclusion of the requested
 // scope or an index/definition description is not evidence of a measured claim.
 if(/\|/.test(s))return null;
 if(rx('(?:^|[;,])\\s*(?:the\\s+)?'+scope+'\\s+(?:was\\s+|is\\s+)?(?:excluded|omitted from (?:the )?(?:test|evaluation)|not covered|not evaluated)'+boundary).test(s))return null;
 if(/\b(?:used|uses|using|treats?|treated)\b.+\b(?:index|comparison|grouping|sorting|filter|column|search|lookup)\s+key\b/i.test(s))return null;
 if(rx('^(?:a\\s+|the\\s+)?(?:target|goal|forecast|prediction|projection|plan|expectation)\\s+(?:for|of|on|in)\\s+').test(s)&&!/[;]|\b(?:but|actual|observed|measured)\b/i.test(s))return null;
 // Frozen V3's natural grammar is a second *typed* witness only; its unknown fallback
 // is never interpreted as an actual point. It may recover a missed interval/withdrawal.
 const prior=typedV3(s,q);
 if(prior&&prior.status!=='ambiguous')return prior;
 return {...A};
}
export function parseEvidenceV32(raw,q){
 if(typeof raw!=='string'||typeof q?.scope!=='string'||typeof q?.metric!=='string')return null;
 const field=identify(raw,q);
 if(!field)return relevantFallback(raw,q);
 const v=classify(field.body,q,field.controlled);
 // Interrogative punctuation qualifies the point instead of silently turning it into
 // a measured assertion. A clearly prospective field remains non-observation.
 if(/\?\s*$/.test(raw)){
  if(v&&v.status!=='ambiguous')return {...A};
  if(!v&&(!field.body.trim()||/^[?\s]+$/.test(field.body)))return {...L};
 }
 return v;
}
