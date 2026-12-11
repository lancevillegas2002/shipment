import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../src/data/seed.js';
import {availableRates,calculateFreight,validateTable,defaultBrackets,defaultRates,validateBrackets} from '../src/utils/calculateFreight.js';

const clients=[
  {id:'c1',name:'Test Client One',contact:'',phone:'',email:'',address:''},
  {id:'c3',name:'Test Client Three',contact:'',phone:'',email:'',address:''}
];

function make(id,name,type,clientId,method,rates){
  return {
    id,name,type,clientId,method,
    brackets:defaultBrackets(method),
    routes:[
      {id:id+'r1',origin:'1380600000',destination:'0305400000',rates},
      {id:id+'r2',origin:'1380600000',destination:'0500500000',rates:rates.map(v=>v+10)}
    ]
  };
}

const tables=[
  make('p1','Fixed Test Rate','publish',null,'fixed',defaultRates('fixed')),
  make('p2','Minimum Fixed Test Rate','publish',null,'minimum-fixed',defaultRates('minimum-fixed')),
  make('c1r','Client Test Rate','custom','c1','minimum-fixed',[4200,85,80,75])
];

const calc=(t,w,i=0,roundUp=false)=>calculateFreight(t,t.routes[i].origin,t.routes[i].destination,w,roundUp);

test('global and client rate scope',()=>{
  assert.equal(availableRates(tables,'c1','publish').length,2);
  assert.deepEqual(availableRates(tables,'c1','custom').map(t=>t.id),['c1r']);
  assert.deepEqual(availableRates(tables,'c3','custom'),[]);
  assert.deepEqual(availableRates(tables,'','publish'),[]);
});

test('seed starts empty',()=>assert.deepEqual(seed(),{clients:[],tables:[]}));

test('test table validation',()=>tables.forEach(t=>assert.equal(validateTable(t,clients),'')));

test('rounding and original weight',()=>{
  for(const [w,r,p] of [[50.1,50,5010],[50.4,50,5040],[50.5,51,4797.5],[100.1,100,9509.5],[100.5,101,9045],[155,155,13175]]){
    const actual=calc(tables[0],w);
    assert.equal(actual.bracketWeight,r);
    assert.equal(actual.price,p);
    assert.equal(actual.actualWeight,w);
  }
  assert.equal(calc(tables[0],100.1,0,true).bracketWeight,101);
  assert.equal(calc(tables[0],100.1,0,true).chargeWeight,101);
  assert.equal(calc(tables[0],100.1,0,true).price,9090);
});

test('fixed charges and client rates',()=>{
  assert.equal(calc(tables[1],50.4).price,4800);
  assert.equal(calc(tables[1],50.5).price,4797.5);
  assert.equal(calc(tables[2],45).price,4200);
  assert.equal(calc(tables[2],100.5).price,8040);
  assert.equal(calc(tables[0],50,1).price,5500);
});

test('invalid weights and routes',()=>{
  for(const w of ['',0,500.1,'bad'])assert.throws(()=>calc(tables[0],w));
  assert.throws(()=>calculateFreight(tables[0],'missing','missing',50));
  const t=structuredClone(tables[0]);
  t.routes.push({...t.routes[0]});
  assert.throws(()=>calc(t,50));
});

test('decimal weight brackets and shipping weights',()=>{
  const decimalTable=structuredClone(tables[0]);
  decimalTable.brackets=[{id:'d1',min:1,max:50.49,isFixed:false},{id:'d2',min:50.50,max:200,isFixed:false}];
  decimalTable.routes[0].brackets=decimalTable.brackets.map(b=>({...b,rate:100}));
  decimalTable.routes[1].brackets=decimalTable.brackets.map(b=>({...b,rate:100}));
  assert.equal(validateTable(decimalTable,clients),'');
  const at100=calculateFreight(decimalTable,decimalTable.routes[0].origin,decimalTable.routes[0].destination,100.10);
  assert.equal(at100.bracketWeight,100.10);
  assert.equal(at100.bracket.min,50.50);
  const at1005=calculateFreight(decimalTable,decimalTable.routes[0].origin,decimalTable.routes[0].destination,100.50);
  assert.equal(at1005.bracketWeight,100.50);
  assert.equal(at1005.bracket.min,50.50);
});

test('decimal range categories',()=>{
  const decimalRanges=[{id:'d1',min:1,max:50.49,isFixed:false},{id:'d2',min:50.50,max:100.50,isFixed:false},{id:'d3',min:100.51,max:200.50,isFixed:false}];
  assert.equal(validateBrackets(decimalRanges),'');
  const rangeTable=structuredClone(tables[0]);
  rangeTable.brackets=decimalRanges;
  rangeTable.routes.forEach(r=>r.brackets=decimalRanges.map(b=>({...b,rate:100})));
  assert.equal(calculateFreight(rangeTable,rangeTable.routes[0].origin,rangeTable.routes[0].destination,50.49).bracket.min,1);
  assert.equal(calculateFreight(rangeTable,rangeTable.routes[0].origin,rangeTable.routes[0].destination,100.51).bracket.min,100.51);
});

test('50.51 belongs to the next decimal bracket',()=>{
  const decimalRanges=[{id:'d1',min:1,max:50.50,isFixed:false},{id:'d2',min:50.51,max:100,isFixed:false}];
  assert.equal(validateBrackets(decimalRanges),'');
  const rangeTable=structuredClone(tables[0]);
  rangeTable.brackets=decimalRanges;
  rangeTable.routes.forEach(r=>r.brackets=decimalRanges.map(b=>({...b,rate:100})));
  const result=calculateFreight(rangeTable,rangeTable.routes[0].origin,rangeTable.routes[0].destination,50.51);
  assert.equal(result.bracket.min,50.51);
  assert.equal(result.bracket.max,100);
});

test('0.50 is a valid minimum weight',()=>{
  const smallTable=structuredClone(tables[0]);
  smallTable.brackets=[{id:'s1',min:0.50,max:50.50,isFixed:false},{id:'s2',min:50.51,max:100,isFixed:false}];
  smallTable.routes.forEach(r=>r.brackets=smallTable.brackets.map(b=>({...b,rate:100})));
  assert.equal(validateTable(smallTable,clients),'');
  assert.equal(calculateFreight(smallTable,smallTable.routes[0].origin,smallTable.routes[0].destination,0.50).actualWeight,0.50);
});
