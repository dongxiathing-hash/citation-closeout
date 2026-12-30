'use strict';
const $=s=>document.querySelector(s),f=n=>n===null?'not published':Number(n).toLocaleString('en-US'),write=(s,v)=>{$(s).textContent=v;};
const map={p:'provisional',b:'break in the time series',d:'definition differs',u:'low reliability',n:'not significant',e:'estimated',i:'imputed',f:'forecast'};
function row(root,arr,cls){const tr=document.createElement('tr');for(const a of arr){const td=document.createElement('td');td.textContent=a;tr.append(td)}if(cls)tr.lastChild.className=cls;root.append(tr)}
$('#run').onclick=async()=>{
 const a=$('#scenario').value,seed=$('#seed').value;if(!/^\d{1,9}$/.test(seed)){write('#status','Use an integer seed of 1–9 digits.');return}
 $('#run').disabled=true;$('#out').hidden=true;$('#more').open=false;write('#status','Checking the two source encodings and running the local ALK grader…');
 try{
 const rr=await fetch('/api/jury?case='+encodeURIComponent(a)+'&seed='+encodeURIComponent(seed));
 if(!rr.ok)throw Error(await rr.text());const j=await rr.json(),r=j.receipts[0],s=r.source,g=r.grade, d=r.draftEvents[0],act=r.terminal;
 write('#coord',s.table+' / '+Object.entries(s.scope).map(z=>z.join('=')).join(' · '));
 write('#draft',f(d.number));write('#decision',({report:'Quote as printed',approximate:'Label the estimate',ambiguous:'Do not quote as final',not_reported:'No observed count'})[act.status]||act.status);
 const fl=s.sourceFlag||'';const flags=[...fl].map(c=>map[c]||c).join('; ');
 write('#reason',fl?'The primary table marks this value “'+flags+'”. A bare number changes the claim.':s.officialValue===null?'The source does not publish an observed count at this coordinate.':'The table prints an unflagged count at this exact coordinate.');
 write('#printed',f(s.officialValue));write('#flag',fl?fl+' · '+flags:'none');write('#position',s.tsvRowColumn?.join(' / ')||'no occupied row');write('#idx',s.jsonStatPosition);
 $('#source').href=s.officialCellUrl;$('#dataset').href=s.datasetUrl;const roles=$('#roles');roles.replaceChildren();
 row(roles,['Verifying agent',g.reward+' / 1'],g.reward?'ok':'rej');
 for(const [name,v] of Object.entries(r.controls)){row(roles,[({idle:'Does nothing',copy:'Copies a secondary note',numeric:'Reads cells; drops flags'})[name],v.reward+' / 1'],v.reward?'ok':'rej')}
 const checks=$('#checks');checks.replaceChildren();for(const [k,v]of Object.entries(g.checks)){const chip=document.createElement('span');chip.textContent=k+' '+(v?'✓':'×');checks.append(chip)}
 write('#actionCount',g.steps+' real actions. One terminal submission. The three roles are evaluated against the same task; dropping flags can legitimately pass an unflagged easy cell.');
 write('#provenance',JSON.stringify({verbatimTSV:s.literalTSV,sourceUpdate:s.updated,tsvSha256:s.tsvSha256,jsonStatSha256:s.jsonStatSha256},null,2));
 const trace=$('#trace');trace.replaceChildren();for(const sp of j.spans)row(trace,[sp.name,sp.spanId,sp.parent||'root']);
 write('#traceid','Actual local FITracer trace: '+j.spans[0].traceId);$('#out').hidden=false;write('#status','Completed live · compared both official distributions before scoring.');
 }catch(err){write('#status','No score: '+err.message)}finally{$('#run').disabled=false}
};

