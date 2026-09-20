const test=require('node:test');
const assert=require('node:assert/strict');
const Engine=require('./dist/arcade-engine.js');
test('difficulty modes increase pressure and set the right shields',()=>{
  const games=['easy','medium','hard'].map(difficulty=>{const g=new Engine({difficulty,random:()=>0});g.start();g.spawn();return g;});
  assert.deepEqual(games.map(g=>g.shields),[5,3,2]);
  assert.ok(games[0].enemies[0].speed<games[1].enemies[0].speed);
  assert.ok(games[1].enemies[0].speed<games[2].enemies[0].speed);
  assert.ok(games[2].enemies[0].word.length>=5);
  for(const g of games){const initial=g.enemies[0].speed;g.enemies=[];g.wave=7;g.spawn();assert.ok(g.enemies[0].speed>initial);assert.ok(g.enemies[0].word.length>=5);}
});
test('all modes can clear thirty waves without exhausting the word pool',()=>{
  for(const difficulty of ['easy','medium','hard']){
    const g=new Engine({difficulty,random:()=>0});g.start();
    for(let i=0;i<30000&&g.wave<31;i++){g.update(.1);for(const e of [...g.enemies])for(const c of e.word.slice(e.typed))g.type(c);}
    assert.equal(g.wave,31,difficulty);assert.equal(g.shields,g.maxShields);
  }
});
function advance(g,seconds){for(let i=0;i<seconds*20;i++)g.update(.05);}
test('correct letters lock targets and score only completed words',()=>{const g=new Engine({random:()=>0});g.start();advance(g,1);const word=g.enemies[0].word;g.type(word[0]);assert.equal(g.target,g.enemies[0].id);g.type('z');assert.equal(g.correct,1);assert.ok(g.missed.has(word));for(const c of word.slice(1))g.type(c);assert.equal(g.destroyed,1);assert.equal(g.score,word.length*10);assert.equal(g.target,null);assert.equal(g.accuracy,75);});
test('pause freezes enemies, elapsed time and input',()=>{const g=new Engine();g.start();advance(g,2);g.pause();const before=JSON.stringify(g);advance(g,50);g.type('a');assert.equal(JSON.stringify(g),before);g.resume();advance(g,1);assert.ok(g.elapsed>2);});
test('escaped ships exhaust shields and finish a run',()=>{const g=new Engine();g.start();advance(g,100);assert.equal(g.status,'over');assert.equal(g.shields,0);assert.ok(g.missed.size>0);const elapsed=g.elapsed;advance(g,5);assert.equal(g.elapsed,elapsed);});
test('beginner grants five shields and slower ships',()=>{const a=new Engine({difficulty:'beginner'}),b=new Engine();a.start();b.start();advance(a,1);advance(b,1);assert.equal(a.shields,5);assert.ok(a.enemies[0].speed<b.enemies[0].speed);});
test('clearing all ships advances to next wave',()=>{const g=new Engine({random:()=>0});g.start();for(let i=0;i<300&&g.wave===1;i++){g.update(.1);for(const e of [...g.enemies])for(const c of e.word.slice(e.typed))g.type(c);}assert.equal(g.wave,2);assert.equal(g.shields,3);assert.equal(g.accuracy,100);});
test('practice handles a one-word pool without duplicate targeting',()=>{const g=new Engine({practice:['orbit']});g.start();advance(g,10);assert.equal(g.enemies.length,1);assert.equal(g.enemies[0].word,'orbit');for(const c of 'orbit')g.type(c);advance(g,3);assert.equal(g.enemies.length,1);assert.equal(g.enemies[0].word,'orbit');});
