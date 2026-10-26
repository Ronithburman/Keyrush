const test=require('node:test'),assert=require('node:assert/strict');
const {lessons,fingers,baseKey,shiftKey,keyName,generate,Round,cleanProgress,complete,recommend}=require('./dist/learn-engine.js');
const backup=require('./dist/progress-backup.js');
const extended=lessons.slice(27);
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const mastered={rounds:2,passes:2,best:100};
test('the original 27 activity IDs and section order are preserved before sixteen new activities',()=>{
 const original=['anchors','middle','ring','pinky','reach','pairs','triples','words','home-review','upper-index','upper-middle','upper-ring','upper-pinky','upper-center','upper-pairs','upper-triples','upper-words','upper-review','lower-index','lower-middle','lower-ring','lower-pinky','lower-center','lower-pairs','lower-triples','lower-words','lower-review'];
 assert.deepEqual(lessons.slice(0,27).map(l=>l.id),original);assert.equal(extended.length,16);
 assert.deepEqual([...new Set(extended.map(l=>l.section))],['Capitals','Numbers','Punctuation','Everyday Typing']);
 assert.equal(extended.at(-1).id,'everyday-review');
});
test('every extended sample and generated prompt uses only its introduced keys',()=>{
 for(const lesson of extended){
  for(const sample of lesson.samples||[])assert.ok([...sample].every(key=>key===' '||lesson.keys.includes(key)),lesson.id+' '+sample);
  for(let seed=1;seed<=40;seed++){
   const text=generate(lesson,{},seeded(seed));assert.ok(text.length>=40&&text.length<500,lesson.id);
   assert.ok([...text].every(key=>key===' '||lesson.keys.includes(key)),lesson.id);
   assert.ok([...text].every(key=>fingers[key]),lesson.id);assert.ok(!text.startsWith(' ')&&!text.endsWith(' ')&&!text.includes('  '));
  }
 }
});
test('new-key activities cover every target twice and reserve most practice for it',()=>{
 for(const lesson of extended.filter(l=>l.format==='keys'))for(let seed=1;seed<=40;seed++){
  const weak=Object.fromEntries([...lesson.keys].map(key=>[key,lesson.focusKeys.includes(key)?0:100]));
  const text=generate(lesson,weak,seeded(seed));assert.equal(text.length,40);
  for(const key of lesson.focusKeys)assert.ok([...text].filter(char=>char===key).length>=2,lesson.id+' '+key);
  assert.ok([...text].filter(key=>lesson.focusKeys.includes(key)).length>=32,lesson.id);
 }
});
test('number rhythm and final reviews cover every key they promise to revisit',()=>{
 for(const id of ['numbers-rhythm','punctuation-review','everyday-review']){
  const lesson=lessons.find(l=>l.id===id),keys=lesson.focusKeys||lesson.coverageKeys||lesson.keys;
  for(let seed=1;seed<=30;seed++){const text=generate(lesson,{},seeded(seed));for(const key of keys)assert.ok(text.includes(key),id+' '+key);}
 }
});
test('capital and symbol guidance uses the correct physical key and opposite Shift',()=>{
 assert.equal(baseKey('A'),'a');assert.equal(shiftKey('A'),'ShiftRight');assert.equal(shiftKey('J'),'ShiftLeft');
 assert.equal(baseKey('?'),'/');assert.equal(shiftKey('?'),'ShiftLeft');assert.equal(baseKey('!'),'1');assert.equal(shiftKey('!'),'ShiftRight');
 assert.equal(baseKey(':'),';');assert.equal(baseKey('"'),"'");assert.equal(shiftKey('"'),'ShiftLeft');
 assert.equal(shiftKey('a'),null);assert.equal(shiftKey('0'),null);assert.equal(shiftKey('-'),null);
 assert.equal(fingers['6'],'Right index finger');assert.match(fingers['0'],/Right little/);assert.match(fingers['?'],/Right little finger \+ Left Shift/);
 assert.equal(keyName('A'),'Capital A');assert.equal(keyName("'"),'Apostrophe');assert.equal(keyName('-'),'Hyphen');
});
test('uppercase accuracy remains case-sensitive and uses the existing two-round mastery goal',()=>{
 const progress=cleanProgress(),lesson=extended[0],round=new Round('J'.repeat(40));round.type('j');
 assert.equal(round.position,0);for(const key of round.text)round.type(key);
 assert.equal(complete(progress,lesson,round).passes,1);assert.equal(progress.weak.J,1);
 const second=new Round('J'.repeat(40));for(const key of second.text)second.type(key);assert.equal(complete(progress,lesson,second).passes,2);
 assert.equal(progress.records[lesson.id].rounds,2);
});
test('old mastery survives and recommendations continue into the new course',()=>{
 const records=Object.fromEntries(lessons.slice(0,27).map(l=>[l.id,{...mastered}]));
 const progress=cleanProgress({last:'lower-review',hints:false,records,weak:{',':2}});
 assert.equal(Object.keys(progress.records).length,27);assert.equal(progress.hints,false);assert.equal(progress.last,'lower-review');
 assert.equal(recommend(progress).lessonId,'caps-left-shift');progress.records['caps-left-shift']={rounds:1,passes:1,best:99};assert.equal(recommend(progress).lessonId,'caps-left-shift');
 progress.records['caps-left-shift']={...mastered};assert.equal(recommend(progress).lessonId,'caps-right-shift');
 progress.weak.J=5;assert.equal(recommend(progress).lessonId,'caps-left-shift');assert.match(recommend(progress).reason,/Capital J/);
 assert.deepEqual(cleanProgress(JSON.parse(JSON.stringify(progress))),progress);
});
test('new activity mastery and shifted mistake signals round-trip through progress backups',()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
 const progress=cleanProgress();progress.last='punctuation-question';progress.records[progress.last]={...mastered};progress.weak['?']=3;progress.weak.A=2;
 storage.setItem('keyrush-learn-v1',JSON.stringify(progress));const exported=backup.snapshot(storage,[]),parsed=backup.parse(JSON.stringify(exported));
 assert.deepEqual(parsed.learn,progress);const target=new Map(),targetStorage={getItem:key=>target.get(key)||null,setItem:(key,value)=>target.set(key,value),removeItem:key=>target.delete(key)};
 backup.restore(targetStorage,parsed,[]);assert.deepEqual(cleanProgress(JSON.parse(target.get('keyrush-learn-v1'))),progress);
});
