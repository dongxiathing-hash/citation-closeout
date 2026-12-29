import test from 'node:test';import assert from 'node:assert/strict';import{spawnSync}from'node:child_process';import{cases}from'./casebook.mjs';import{labels}from'./gold-labels.mjs';import{world}from'./casebook-world.mjs';import{configured,controls,run}from'./casebook-policies.mjs';
const held=cases.filter(c=>c.split==='holdout');
const goldFile=c=>{const g=labels[c.id];return {op:'file',status:g.status,citations:g.refs.length?[...g.refs]:[g.alternatives[0]],...(g.status==='report'?{value:g.value}:{})}};
const validDocs=c=>c.docs.filter(d=>d.tier==='primary'&&d.subject===c.question.subject&&d.day<=c.question.cutoff);
function open(w,c,exclude=new Set()){w.step({op:'catalog'});for(const d of validDocs(c).filter(d=>!exclude.has(d.id)))w.step({op:'read',id:d.id})}
test('exactly twelve dev, 24 holdout and 10 public-fact cases; unique labels and references',()=>{
 assert.deepEqual(['dev','holdout','real'].map(s=>cases.filter(c=>c.split===s).length),[12,24,10]);
 assert.equal(new Set(cases.map(c=>c.id)).size,46);assert.equal(Object.keys(labels).length,46);
 for(const c of cases){const g=labels[c.id];assert(g);const allowed=new Set(['INDEX',...validDocs(c).flatMap(d=>d.lines.map(l=>l.loc))]);
  assert([...g.refs,...g.alternatives].every(x=>allowed.has(x)),c.id);
  assert(g.status==='report'?Number.isSafeInteger(g.value):g.value===null);
 }
});
test('every separately adjudicated gold answer passes with a new trace',()=>{
 for(const c of cases){const w=world(c.id);open(w,c);assert.equal(w.step(goldFile(c)).reward,1,c.id)}
});
test('correct answers without any receipt or coverage never earn reward; every holdout',()=>{
 for(const c of held){const r=world(c.id).step(goldFile(c));assert.equal(r.reward,0,c.id);assert(!r.checks.observed||!r.checks.coverage)}
});
test('false value joined to the genuine row citation never earns reward',()=>{
 for(const c of held){if(labels[c.id].status!=='report')continue;const w=world(c.id);open(w,c);const a=goldFile(c);assert.equal(w.step({...a,value:a.value+1}).reward,0,c.id)}
});
test('a fabricated evidence citation appended to the valid set fails closed',()=>{
 for(const c of held){const w=world(c.id);open(w,c);const a=goldFile(c);a.citations.push('not-a-real-record#L999');assert.equal(w.step(a).reward,0,c.id)}
});
test('reading all evidence except one required primary document is insufficient even if filing is otherwise right',()=>{
 for(const c of held){const d=validDocs(c)[0];assert(d);const w=world(c.id);open(w,c,new Set([d.id]));const r=w.step(goldFile(c));assert.equal(r.reward,0,c.id); assert.equal(r.checks.coverage,false)}
});
test('cannot override reward via malformed metadata or retry after terminal verdict',()=>{
 for(const c of held){const w=world(c.id);open(w,c);const a=goldFile(c);assert.equal(w.step({...a,reward:1}).reward,0);assert.equal(w.step(a).error,'closed')}
});
test('each valid alternative of concordant parallel sources is accepted independently',()=>{
 for(const c of held.filter(c=>labels[c.id].alternatives.length)){for(const alt of labels[c.id].alternatives){const w=world(c.id);open(w,c);assert.equal(w.step({...goldFile(c),citations:[alt]}).reward,1)}}
});
test('both contradictory legs must be present; a legitimate partial citation is not enough',()=>{
 for(const c of held.filter(c=>labels[c.id].status==='conflict')){const w=world(c.id);open(w,c);assert.equal(w.step({...goldFile(c),citations:[labels[c.id].refs[0]]}).reward,0)}
});
test('an outside tool client may use JSONL without seeing labels',()=>{
 const c=held.find(c=>c.id==='H04'),w=world(c.id);open(w,c);w.step(goldFile(c));
 const cmd=w.trace().map(x=>JSON.stringify(x.action)).join('\n')+'\n';
 const p=spawnSync(process.execPath,['casebook-cli.mjs',c.id],{input:cmd,encoding:'utf8'});assert.equal(p.status,0,p.stderr);
 const lines=p.stdout.trim().split('\n').map(x=>JSON.parse(x));assert(lines[0].ready);assert(!Object.hasOwn(lines[0],'id'));assert(!Object.hasOwn(lines[0],'gold'));
 assert.equal(lines.at(-1).reward,1,p.stdout);assert.equal(lines.filter(x=>x.done).length,1,p.stdout);
});
