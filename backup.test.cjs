const test=require('node:test'),assert=require('node:assert/strict');
const backup=require('./dist/progress-backup.js'),{create}=require('./dist/progress-store.js');
const LEARN='keyrush-learn-v1',SESSIONS='keyrush-progress-v1';
function memory(initial={}){const values=new Map(Object.entries(initial));return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key),values};}
const record=(id,at=1000)=>({id,at,mode:'sprint',label:'30s sprint',wpm:40,accuracy:98,seconds:30,score:null});
function state(records={},extra={}){return {last:'anchors',hints:true,records,weak:{},...extra};}
const mastered={rounds:3,passes:2,best:100};
function sample(){return backup.snapshot(memory({[LEARN]:JSON.stringify(state({anchors:mastered})), 'keyrush-orbit-v2-best-easy':'100'}),[record('one')],new Date('2026-10-26T00:00:00Z'));}

test('backup exports round-trip as JSON and exclude guest credentials and unknown session fields',()=>{
 const storage=memory({'keyrush-race-session':'secret-token','keyrush-race-name':'Name'});
 const data=backup.snapshot(storage,[{...record('one'),token:'secret',extra:{private:true}}]);
 const serialized=JSON.stringify(data);assert.ok(!serialized.includes('secret'));assert.ok(!serialized.includes('token'));
 assert.deepEqual(backup.parse(serialized),data);assert.equal(data.sessions.length,1);assert.deepEqual(data.learn.records,{});
});

test('backup retains Arcade bests from saved runs even when the separate best key is missing',()=>{
 const normal={...record('normal'),mode:'arcade',label:'easy',score:400};
 const practice={...record('practice'),mode:'arcade',label:'easy practice',score:900};
 assert.equal(backup.snapshot(memory(),[normal,practice]).arcadeBests.easy,400);
});

test('backup rejects malformed JSON, versions, invalid records, duplicates, oversized files and unknown lesson keys',()=>{
 assert.throws(()=>backup.parse('hello'),/JSON/);
 assert.throws(()=>backup.parse('x'.repeat(2*1024*1024+1)),/2 MB/);
 for(const change of [b=>b.version=2,b=>b.sessions[0].accuracy=101,b=>b.sessions.push({...b.sessions[0]}),b=>b.learn.records.fake=mastered,b=>b.learn.weak.unknown=2,b=>b.arcadeBests.easy=-1,b=>b.learn.records.anchors.passes=3]){
  const data=sample();change(data);assert.throws(()=>backup.validate(data));
 }
 const data=sample();data.learn.weak=JSON.parse('{"__proto__":2}');assert.throws(()=>backup.validate(data));
 assert.equal({}.polluted,undefined);
});

test('merge preserves better local mastery, bests and same-ID sessions and adds imported progress',()=>{
 const current=sample(),incoming=sample();current.sessions[0].wpm=70;
 incoming.sessions.push(record('two',2000));incoming.learn.records.middle={rounds:1,passes:1,best:96};
 incoming.learn.records.anchors={rounds:1,passes:1,best:95};incoming.arcadeBests.easy=50;incoming.arcadeBests.hard=300;
 incoming.learn.weak={k:5};const before=JSON.stringify(current),merged=backup.merge(current,incoming);
 assert.equal(merged.sessions.length,2);assert.equal(merged.sessions[0].wpm,70);
 assert.deepEqual(merged.learn.records.anchors,mastered);assert.equal(merged.learn.records.middle.passes,1);
 assert.equal(merged.arcadeBests.easy,100);assert.equal(merged.arcadeBests.hard,300);assert.equal(merged.learn.weak.k,5);
 assert.equal(JSON.stringify(current),before);
});

test('repeated imports are idempotent and respect the newest 500-session limit',()=>{
 const current=sample(),incoming=sample();incoming.learn.weak={f:8};
 incoming.sessions=Array.from({length:500},(_,i)=>record('import-'+i,2000+i));
 const merged=backup.merge(current,incoming),again=backup.merge(merged,incoming);
 assert.deepEqual(again,merged);assert.equal(merged.sessions.length,500);assert.equal(merged.sessions[0].id,'import-0');
});

test('restore merges at confirmation time and stores sessions, lessons and Arcade bests',()=>{
 const storage=memory({[LEARN]:JSON.stringify(state({middle:mastered})),[SESSIONS]:JSON.stringify([record('new-local',3000)])});
 const result=backup.restore(storage,sample(),JSON.parse(storage.getItem(SESSIONS)));
 assert.equal(result.sessions.length,2);assert.equal(JSON.parse(storage.getItem(LEARN)).records.middle.passes,2);
 assert.equal(JSON.parse(storage.getItem(LEARN)).records.anchors.passes,2);
 assert.equal(storage.getItem('keyrush-orbit-v2-best-easy'),'100');
 const repeated=backup.restore(storage,sample(),JSON.parse(storage.getItem(SESSIONS)));
 assert.deepEqual(repeated.sessions,result.sessions);assert.deepEqual(repeated.learn,result.learn);
});

test('failed import rolls back written keys and leaves original data intact',()=>{
 const storage=memory({[LEARN]:JSON.stringify(state({middle:mastered})),[SESSIONS]:JSON.stringify([record('local')])});
 const before=[...storage.values.entries()],write=storage.setItem;let failed=false;
 storage.setItem=(key,value)=>{if(key==='keyrush-orbit-v2-best-medium'&&!failed){failed=true;throw Error('quota');}write(key,value);};
 assert.throws(()=>backup.restore(storage,sample(),[record('local')]),/existing saved progress was restored/);
 assert.deepEqual([...storage.values.entries()],before);
});

test('invalid or blocked-storage imports do not mutate saved progress',()=>{
 const storage=memory({[LEARN]:JSON.stringify(state({middle:mastered}))}),before=[...storage.values.entries()];
 assert.throws(()=>backup.restore(storage,{version:99},[]));assert.deepEqual([...storage.values.entries()],before);
 storage.setItem=()=>{throw Error('blocked');};assert.throws(()=>backup.restore(storage,sample(),[]));
 assert.deepEqual([...storage.values.entries()],before);
});

test('restoring persisted sessions refreshes formerly unsaved progress without losing records',()=>{
 const storage=memory(),store=create(storage),write=storage.setItem;
 storage.setItem=()=>{throw Error('quota');};store.add(record('memory-only'));assert.equal(store.available,false);
 storage.setItem=write;backup.restore(storage,sample(),store.read());store.reload();
 assert.equal(store.available,true);assert.equal(store.read().length,2);
 assert.equal(create(storage).read().length,2);
});
