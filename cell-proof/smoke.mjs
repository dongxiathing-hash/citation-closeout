import assert from 'node:assert/strict';import {meaning,splitCell} from './agent.mjs';
const valid={report:1,ambiguous:1,approximate:1};
for(const [s,x] of [['0',['report',0]],['18',['report',18]],['18 e',['approximate',18]],['18 i',['approximate',18]],['30 ei',['approximate',30]],['18 p',['ambiguous']],['18 ep',['ambiguous']],['18 b',['ambiguous']],['0 n',['ambiguous']],['18 d',['ambiguous']],['18 u',['ambiguous']],['90123456789123456789',['ambiguous']],['18 f',null],[':',null],[': C',null]]){
 const a=meaning(s);assert.deepEqual(a===null?null:[a.status,...(a.value===undefined?[]:[a.value])],x);
}
const s=splitCell(JSON.stringify(['freq,geo\\TIME_PERIOD','A,BE','2019 ','101 p']));assert.equal(s.scope,'freq=A;geo=BE;time=2019');assert.equal(s.lexeme,'101 p');
console.log('15 numeric/qualifier controls and coordinate smoke passed.');

