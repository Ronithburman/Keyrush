const test=require('node:test');
const assert=require('node:assert/strict');
const {lessons,generate,Round,cleanProgress,complete}=require('./dist/learn-engine.js');
test('three rows have eight lessons each and every introduced key has finger guidance',()=>{
 const {fingers}=require('./dist/learn-engine.js');
 assert.equal(lessons.length,24);assert.equal(new Set(lessons.map(l=>l.id)).size,24);
 for(const section of ['Home Row','Upper Row','Lower Row'])assert.equal(lessons.filter(l=>l.section===section).length,8);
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
    if(lesson.kind==='single')for(const key of lesson.keys)assert.ok(prompt.includes(key));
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
