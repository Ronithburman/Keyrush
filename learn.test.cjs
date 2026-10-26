const test=require('node:test');
const assert=require('node:assert/strict');
const {lessons,generate,Round,cleanProgress,complete}=require('./dist/learn-engine.js');
test('three rows have eight lessons and a review each, with finger guidance for all keys',()=>{
 const {fingers}=require('./dist/learn-engine.js');
 assert.equal(lessons.length,43);assert.equal(new Set(lessons.map(l=>l.id)).size,43);
 for(const section of ['Home Row','Upper Row','Lower Row']){
  const row=lessons.filter(l=>l.section===section);
  assert.equal(row.length,9);assert.equal(row[8].kind,'review');assert.equal(row[7].kind,'words');
 }
 for(const lesson of lessons)for(const key of lesson.keys)assert.ok(fingers[key],key);
 assert.equal(fingers[','],'Right middle finger');assert.equal(fingers['.'],'Right ring finger');
 assert.ok([... 'abcdefghijklmnopqrstuvwxyz,.'].every(key=>lessons.some(l=>l.keys.includes(key))));
});
test('existing mastery is preserved and new lessons resume with their weak keys',()=>{
 const old=cleanProgress({last:'words',hints:false,records:{anchors:{rounds:4,passes:2,best:100}},weak:{f:3}});
 assert.equal(old.last,'words');assert.equal(old.records.anchors.passes,2);assert.equal(old.hints,false);
 assert.equal(old.records['lower-words'],undefined);
 const lesson=lessons.find(l=>l.id==='lower-middle'),round=new Round('c,');
 round.type('x');round.type('c');round.type('x');round.type(',');complete(old,lesson,round);old.last=lesson.id;
 const restored=cleanProgress(JSON.parse(JSON.stringify(old)));
 assert.deepEqual(restored,old);assert.equal(restored.weak[','],1);assert.equal(restored.weak.c,1);
});
test('every course prompt uses only introduced keys and required spaces',()=>{
  for(const lesson of lessons){
    const prompt=generate(lesson,{},()=>.4);
    assert.ok(prompt.length>=40);
    assert.ok([...prompt].every(c=>lesson.keys.includes(c)||(lesson.kind!=='single'&&c===' ')),lesson.id);
    if(lesson.kind==='single')for(const key of lesson.focusKeys)assert.ok(prompt.includes(key));
    if(['pairs','triples'].includes(lesson.kind))assert.ok(prompt.split(' ').every(group=>group.length===(lesson.kind==='pairs'?2:3)));
  }
});
test('mistakes count against accuracy and keep the expected key in place',()=>{
  const round=new Round('fj');assert.equal(round.type('x'),false);assert.equal(round.next,'f');assert.equal(round.position,0);
  round.type('f');round.type('j');assert.equal(round.done,true);assert.equal(round.attempts,3);assert.equal(round.errors.f,1);assert.equal(Math.floor(round.accuracy),66);
  round.type('f');assert.equal(round.attempts,3);
});
test('mastery requires two completed rounds at a genuine 95 percent',()=>{
  const progress=cleanProgress(),lesson=lessons[0];
  function run(misses){const r=new Round('f'.repeat(40));for(let i=0;i<misses;i++)r.type('x');for(let i=0;i<40;i++)r.type('f');return complete(progress,lesson,r);}
  assert.equal(run(3).passes,0);assert.equal(run(2).passes,1);assert.equal(run(0).passes,2);assert.equal(run(0).passes,2);
  assert.equal(progress.records.anchors.rounds,4);assert.equal(progress.records.anchors.best,100);
  assert.throws(()=>complete(progress,lesson,new Round('f')),/Finish/);
});
test('progress round-trips safely and malformed browser data is sanitized',()=>{
  const original=cleanProgress();original.last='pairs';original.hints=false;original.records.anchors={rounds:3,passes:2,best:100};original.weak.f=4;
  assert.deepEqual(cleanProgress(JSON.parse(JSON.stringify(original))),original);
  const dirty=cleanProgress({last:'fake',records:{anchors:{passes:999,rounds:-3,best:'oops'}},weak:{f:Infinity,j:4}});
  assert.equal(dirty.last,'anchors');assert.deepEqual(dirty.records.anchors,{passes:2,rounds:0,best:0});assert.equal(dirty.weak.f,undefined);
});
test('review weighting gives difficult keys more exposure without dropping the other key',()=>{
  const base=generate(lessons[0],{},()=>.4),review=generate(lessons[0],{j:10},()=>.4);
  assert.ok(review.split('j').length>base.split('j').length);assert.ok(review.includes('f'));
});

test('new-key lessons reserve most practice for their targets across random seeds and weak old keys',()=>{
  const targets={anchors:'fj',middle:'dk',ring:'sl',pinky:'a;',reach:'gh','upper-index':'ru','upper-middle':'ei','upper-ring':'wo','upper-pinky':'qp','upper-center':'ty','lower-index':'vm','lower-middle':'c,','lower-ring':'x.','lower-pinky':'z','lower-center':'bn'};
  for(const lesson of lessons.filter(l=>l.kind==='single')){
    assert.equal(lesson.focusKeys,targets[lesson.id]);
    for(let seed=1;seed<=100;seed++){
      let state=seed;const random=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
      const weak=Object.fromEntries([...lesson.keys].map(key=>[key,lesson.focusKeys.includes(key)?0:100]));
      const prompt=generate(lesson,weak,random);
      assert.equal(prompt.length,40,lesson.id);
      assert.ok([...prompt].every(key=>lesson.keys.includes(key)),lesson.id);
      assert.ok([...prompt].filter(key=>lesson.focusKeys.includes(key)).length>=24,lesson.id);
      for(const key of lesson.focusKeys)assert.ok([...prompt].filter(c=>c===key).length>=8,lesson.id+' '+key);
    }
  }
});

test('reach practice returns each new key to the correct same-finger home key',()=>{
  const homes={g:'f',h:'j',q:'a',w:'s',e:'d',r:'f',t:'f',y:'j',u:'j',i:'k',o:'l',p:';',z:'a',x:'s',c:'d',v:'f',b:'f',n:'j',m:'j',',':'k','.':'l'};
  const {fingers}=require('./dist/learn-engine.js');
  for(const lesson of lessons.filter(l=>l.kind==='single')){
    const prompt=generate(lesson,{},()=>.4);
    for(let i=16;i<32;i+=2){
      assert.ok(lesson.focusKeys.includes(prompt[i]),lesson.id);
      assert.equal(prompt[i+1],homes[prompt[i]]||prompt[i],lesson.id);
      if(homes[prompt[i]])assert.equal(fingers[prompt[i]],fingers[prompt[i+1]],lesson.id);
    }
  }
});

test('mixed reviews cover all learned keys and varied groups across random seeds',()=>{
 for(const lesson of lessons.filter(l=>l.kind==='review'))for(let seed=1;seed<=100;seed++){
  let state=seed;const random=()=>((state=(state*1664525+1013904223)>>>0)/4294967296);
  const prompt=generate(lesson,{},random),groups=prompt.split(' ');
  assert.equal(groups.length,20,lesson.id);
  assert.ok([...prompt].every(key=>key===' '||lesson.keys.includes(key)),lesson.id);
  for(const key of lesson.keys)assert.ok(prompt.includes(key),lesson.id+' '+key);
  assert.ok(groups.some(group=>group.length>=4),lesson.id);
  assert.ok(!prompt.startsWith(' ')&&!prompt.endsWith(' ')&&!prompt.includes('  '));
 }
 // The final checkpoint must revisit keys from all three rows and punctuation.
 const full=lessons.find(l=>l.id==='lower-review');
 for(const key of 'azq;,.')assert.ok(generate(full).includes(key));
});

test('mixed review reserves additional repetitions for difficult keys',()=>{
 for(const lesson of lessons.filter(l=>l.kind==='review')){
  const key=lesson.keys.at(-1),prompt=generate(lesson,{[key]:100},()=>.4);
  assert.ok(prompt.split(' ').some(group=>group.length===3&&group[0]===key&&group[2]===key),lesson.id);
  assert.ok([...prompt].filter(c=>c===key).length>=3,lesson.id);
  assert.equal(prompt.split(' ').length,20);
 }
});

test('new review progress survives reload alongside existing lesson mastery',()=>{
 const before=cleanProgress({last:'upper-words',records:{anchors:{rounds:4,passes:2,best:100},'upper-words':{rounds:3,passes:2,best:99}},weak:{r:3}});
 const original=JSON.parse(JSON.stringify(before.records));
 const lesson=lessons.find(l=>l.id==='upper-review');
 for(let i=0;i<2;i++){
  const round=new Round(generate(lesson,{},()=>.4));
  for(const key of round.text)round.type(key);
  complete(before,lesson,round);
 }
 before.last=lesson.id;
 const restored=cleanProgress(JSON.parse(JSON.stringify(before)));
 // Reload deliberately removes zero-valued mistake counters.
 assert.deepEqual(restored.records,before.records);assert.equal(restored.last,lesson.id);
 assert.equal(restored.weak.r,1);assert.equal(restored.records[lesson.id].passes,2);
 for(const id of Object.keys(original))assert.deepEqual(restored.records[id],original[id]);
});

test('recommendation starts beginners at F/J and browsing ahead does not skip the course',()=>{
 const {recommend}=require('./dist/learn-engine.js');
 assert.equal(recommend().lessonId,'anchors');
 assert.equal(recommend({last:'lower-review',weak:{z:100}}).lessonId,'anchors');
 assert.equal(recommend({records:{anchors:{rounds:1,passes:0,best:80}},last:'lower-review'}).lessonId,'anchors');
 assert.doesNotThrow(()=>recommend({records:{fake:{passes:2}},weak:{x:Infinity}}));
});

test('recommendation prioritizes a second qualifying round then moves forward',()=>{
 const {recommend}=require('./dist/learn-engine.js');
 const progress=cleanProgress({records:{anchors:{rounds:2,passes:2,best:100},middle:{rounds:1,passes:1,best:96}},weak:{f:8}});
 assert.equal(recommend(progress).lessonId,'middle');
 progress.records.middle.passes=2;progress.weak={};
 assert.equal(recommend(progress).lessonId,'ring');
});

test('recommendation revisits the strongest practiced difficult key and ignores future keys',()=>{
 const {recommend}=require('./dist/learn-engine.js');
 const progress=cleanProgress({records:{anchors:{rounds:2,passes:2,best:100},middle:{rounds:2,passes:2,best:100}},weak:{f:4,k:8,z:99}});
 assert.equal(recommend(progress).lessonId,'middle');
 progress.weak={f:2};assert.equal(recommend(progress).lessonId,'ring');
 progress.weak={f:3};assert.equal(recommend(progress).lessonId,'anchors');
});

test('recommendation includes punctuation names and cannot select a locked future prerequisite',()=>{
 const {recommend}=require('./dist/learn-engine.js');
 const progress=cleanProgress();
 for(const lesson of lessons.slice(0,lessons.findIndex(l=>l.id==='lower-middle')+1))progress.records[lesson.id]={rounds:2,passes:2,best:100};
 progress.weak={',':5};const suggestion=recommend(progress);
 assert.equal(suggestion.lessonId,'lower-middle');assert.match(suggestion.reason,/Comma/);
 // A saved later activity cannot override an earlier unmastered checkpoint.
 delete progress.records['home-review'];assert.equal(recommend(progress).lessonId,'home-review');
});

test('recommendation schedules row reviews and suggests maintenance after full mastery',()=>{
 const {recommend}=require('./dist/learn-engine.js');
 const progress=cleanProgress();
 for(const lesson of lessons.slice(0,8))progress.records[lesson.id]={rounds:2,passes:2,best:100};
 assert.equal(recommend(progress).lessonId,'home-review');
 for(const lesson of lessons)progress.records[lesson.id]={rounds:2,passes:2,best:100};
 assert.equal(recommend(progress).lessonId,'everyday-review');assert.match(recommend(progress).reason,/mastered all 43/);
 progress.weak={q:5};assert.equal(recommend(progress).lessonId,'upper-pinky');
});

test('recommendation updates from completed practice without changing progress itself',()=>{
 const {recommend}=require('./dist/learn-engine.js');
 const progress=cleanProgress();
 const before=JSON.stringify(progress);recommend(progress);assert.equal(JSON.stringify(progress),before);
 for(let i=0;i<2;i++){
  const round=new Round(generate(lessons[0],{},()=>.4));for(const key of round.text)round.type(key);
  complete(progress,lessons[0],round);
 }
 assert.equal(recommend(progress).lessonId,'middle');
 assert.deepEqual(recommend(JSON.parse(JSON.stringify(progress))),recommend(progress));
});
