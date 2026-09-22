const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create,trend}=require('./dist/progress-store.js');
function memory(){const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};}
const result=(id,extra={})=>({id,mode:'sprint',label:'30s sprint',wpm:45,accuracy:98,seconds:30,...extra});
test('completed sessions survive reload and repeated race snapshots are deduplicated',()=>{const storage=memory(),store=create(storage);assert.equal(store.add(result('race-1',{mode:'race'})),true);assert.equal(store.add(result('race-1',{mode:'race'})),false);assert.equal(create(storage).read().length,1);});
test('failed writes retain results in memory, even when reads still work',()=>{const storage=memory();storage.setItem=()=>{throw Error('quota');};const store=create(storage);store.add(result('one'));store.add(result('two'));assert.equal(store.read().length,2);assert.equal(store.available,false);});
test('unavailable storage does not prevent a completed session',()=>{const store=create(undefined);assert.equal(store.add(result('one')),true);assert.equal(store.read().length,1);assert.equal(store.available,false);});
test('corrupt storage recovers on next completed session; invalid metrics are rejected',()=>{const storage=memory();storage.setItem('keyrush-progress-v1','bad json');const store=create(storage);assert.equal(store.add(result('bad',{accuracy:101})),false);store.add(result('good'));assert.equal(create(storage).read().length,1);});
test('history is bounded and sprint charts compare only the same duration',()=>{const store=create(memory());for(let i=0;i<505;i++)store.add(result(String(i),{at:1000+i,label:i%2?'15s sprint':'30s sprint'}));assert.equal(store.read().length,500);assert.equal(store.read()[0].id,'5');assert.equal(trend(store.read(),30).length,20);assert.ok(trend(store.read(),30).every(r=>r.label==='30s sprint'));});
