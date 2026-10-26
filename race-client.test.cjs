const test=require('node:test'),assert=require('node:assert/strict');
const {resultRecord}=require('./dist/race-client.js'),{create}=require('./dist/progress-store.js');
const result=(extra={})=>({id:'a',finished:true,left:false,rank:null,time:45000,wpm:42,accuracy:98,...extra});
const state=(extra={})=>({room:'solo-1',self:'a',solo:true,left:false,state:'finished',racers:[result()],...extra});
test('completed solo results are clearly labelled and duplicate updates save only once',()=>{
 const record=resultRecord(state());assert.equal(record.mode,'race');assert.equal(record.label,'Solo time trial');assert.equal(record.seconds,45);
 const values=new Map(),store=create({getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)});
 assert.equal(store.add(record),true);assert.equal(store.add(resultRecord(state())),false);assert.equal(store.read().length,1);
});
test('solo timeout records preserve partial metrics while abandoned trials are excluded',()=>{
 const timeout=resultRecord(state({racers:[result({finished:false,time:null,wpm:20})]}));
 assert.equal(timeout.label,'Solo time trial · time limit');assert.equal(timeout.seconds,120);assert.equal(timeout.wpm,20);
 assert.equal(resultRecord(state({left:true})),null);assert.equal(resultRecord(state({racers:[result({left:true})]})),null);
 assert.equal(resultRecord(state({state:'racing',racers:[result({finished:false})]})),null);
});
test('multiplayer result labels remain unchanged',()=>{
 assert.equal(resultRecord(state({solo:false})).label,'Finished race');
 assert.equal(resultRecord(state({solo:false,racers:[result({finished:false,time:null})]})).label,'Time limit');
});
