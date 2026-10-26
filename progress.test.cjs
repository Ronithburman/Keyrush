const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create,trend}=require('./dist/progress-store.js');
function memory(){const values=new Map();return {getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};}
const result=(id,extra={})=>({id,mode:'sprint',label:'30s sprint',wpm:45,accuracy:98,seconds:30,score:null,...extra});
test('completed sessions survive reload and repeated race snapshots are deduplicated',()=>{const storage=memory(),store=create(storage);assert.equal(store.add(result('race-1',{mode:'race'})),true);assert.equal(store.add(result('race-1',{mode:'race'})),false);assert.equal(create(storage).read().length,1);});
test('failed writes retain results in memory, even when reads still work',()=>{const storage=memory();storage.setItem=()=>{throw Error('quota');};const store=create(storage);store.add(result('one'));store.add(result('two'));assert.equal(store.read().length,2);assert.equal(store.available,false);});
test('unavailable storage does not prevent a completed session',()=>{const store=create(undefined);assert.equal(store.add(result('one')),true);assert.equal(store.read().length,1);assert.equal(store.available,false);});
test('corrupt storage recovers on next completed session; invalid metrics are rejected',()=>{const storage=memory();storage.setItem('keyrush-progress-v1','bad json');const store=create(storage);assert.equal(store.add(result('bad',{accuracy:101})),false);store.add(result('good'));assert.equal(create(storage).read().length,1);});
test('history is bounded and sprint charts compare only the same duration',()=>{const store=create(memory());for(let i=0;i<505;i++)store.add(result(String(i),{at:1000+i,label:i%2?'15s sprint':'30s sprint'}));assert.equal(store.read().length,500);assert.equal(store.read()[0].id,'5');assert.equal(trend(store.read(),30).length,20);assert.ok(trend(store.read(),30).every(r=>r.label==='30s sprint'));});

test('recent insights compare equal-duration full Sprints using medians',()=>{
 const {insights}=require('./dist/progress-store.js');
 const rows=[10,20,30,40,50,20,30,40,50,1000].map((wpm,i)=>({...result(String(i)),wpm,accuracy:i<5?100:90,at:1000+i}));
 rows.push({...result('short',{label:'15s sprint',seconds:15,wpm:2000}),at:2000});
 rows.push({...result('early',{seconds:5,wpm:2000}),at:2001});
 rows.push({...result('race',{mode:'race',wpm:2000}),at:2002});
 const info=insights(rows,30,3000);
 assert.equal(info.count,10);assert.equal(info.recentCount,5);assert.equal(info.medianWpm,40);
 assert.equal(info.accuracy,90);assert.equal(info.change,10);assert.equal(info.needed,0);
 assert.equal(insights(rows,15,3000).count,1);
});

test('insights distinguish missing data, zero scores, insufficient history and falling speed',()=>{
 const {insights}=require('./dist/progress-store.js');
 const empty=insights([],30,3000);assert.equal(empty.medianWpm,null);assert.equal(empty.accuracy,null);assert.equal(empty.change,null);assert.equal(empty.needed,10);
 const zero=insights([{...result('zero',{wpm:0,accuracy:0}),at:1000}],30,3000);
 assert.equal(zero.medianWpm,0);assert.equal(zero.accuracy,0);assert.equal(zero.needed,9);
 const rows=Array.from({length:10},(_,i)=>({...result(String(i),{wpm:i<5?60:40}),at:1000+i}));
 assert.equal(insights(rows.slice(0,9),30,3000).change,null);
 assert.equal(insights(rows,30,3000).change,-20);
});

test('practice time counts saved completed sessions in the last seven days without inventing old lesson time',()=>{
 const {insights}=require('./dist/progress-store.js'),day=86400000,now=10*day;
 const rows=[
  {...result('sprint',{seconds:30}),at:now},
  {...result('lesson',{mode:'learn',wpm:null,seconds:45}),at:now-day},
  {...result('old-lesson',{mode:'learn',wpm:null,seconds:0}),at:now-day},
  {...result('arcade',{mode:'arcade',score:100,seconds:60}),at:now-7*day},
  {...result('past',{seconds:900}),at:now-7*day-1},
  {...result('future',{seconds:900}),at:now+1}
 ];
 const original=JSON.stringify(rows),info=insights(rows,30,now);
 assert.equal(info.practiceSeconds,135);assert.equal(info.untimedLearnRounds,1);
 assert.equal(JSON.stringify(rows),original);
});

test('insights deduplicate saved results and sort by completion time',()=>{
 const {insights}=require('./dist/progress-store.js');
 const a={...result('a',{wpm:20}),at:1000},b={...result('b',{wpm:40}),at:1001};
 const info=insights([b,a,a],30,2000);
 assert.equal(info.count,2);assert.equal(info.medianWpm,30);assert.equal(info.practiceSeconds,60);
});

test('difficult-key feedback uses known positive practice signals, including punctuation',()=>{
 const {difficultKeys}=require('./dist/progress-store.js');
 assert.deepEqual(difficultKeys({f:2,',':7,' ':5,x:0,z:Infinity,unknown:100},['f',',',' ','x','z']),[',',' ','f']);
 assert.deepEqual(difficultKeys({},['f']),[]);
 assert.equal(difficultKeys({a:1,b:2,c:3,d:4,e:5,f:6},['a','b','c','d','e','f']).length,5);
});

test('Learn practice timer excludes time in other modes or hidden tabs',()=>{
 const {createPracticeTimer}=require('./dist/progress-store.js');let time=0;const timer=createPracticeTimer(()=>time);
 timer.setActive(true);time=1000;assert.equal(timer.finish(),0);
 timer.start();time=3000;timer.setActive(false);time=53000;timer.setActive(true);time=54000;
 assert.equal(timer.finish(),3);time=55000;assert.equal(timer.finish(),3);
 timer.start(false);time=56000;timer.setActive(true);time=56500;assert.equal(timer.finish(),.5);
});

test('new timed Learn results survive storage round trips',()=>{
 const storage=memory(),store=create(storage);
 assert.equal(store.add(result('timed-lesson',{mode:'learn',wpm:null,seconds:12.5})),true);
 assert.equal(create(storage).read()[0].seconds,12.5);
});
