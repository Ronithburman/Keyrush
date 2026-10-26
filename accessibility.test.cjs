const test=require('node:test'),assert=require('node:assert/strict');
const {cue,generate}=require('./dist/sprint-content.js');
test('pre-indexed reading cues support jumps and corrections without mixing separate prompts',()=>{
 const {createCue}=require('./dist/sprint-content.js'),first=createCue('one two three four five six'),second=createCue('A B C D E F');
 assert.equal(first(14),'Next text: four five six');assert.equal(first(0),'Next text: one two three');
 assert.equal(second(6),'Next text: D E F');assert.equal(first(8),'Next text: one two three');
 assert.equal(first(100),'Practice text complete.');assert.equal(second(0),'Next text: A B C');
});
test('Sprint reading cues stay stable within a three-word group and advance at its boundary',()=>{
 const text='one two three four five six seven';
 assert.equal(cue(text,0),'Next text: one two three');assert.equal(cue(text,1),cue(text,0));assert.equal(cue(text,8),cue(text,0));
 assert.equal(cue(text,14),'Next text: four five six');assert.equal(cue(text,20),cue(text,14));
 assert.equal(cue(text,27),'Next text: seven');
});
test('backspacing returns the cue to the earlier group without dropping punctuation or case',()=>{
 const text='Hello, Maya! Ready? Type 42.50 now.';
 assert.equal(cue(text,20),'Next text: Type 42.50 now.');assert.equal(cue(text,1),'Next text: Hello, Maya! Ready?');
});
test('empty, finished, trailing-space and invalid positions yield safe reading cues',()=>{
 assert.equal(cue('',0),'Practice text complete.');assert.equal(cue('   ',0),'Practice text complete.');
 assert.equal(cue('hello',5),'Practice text complete.');assert.equal(cue('hello ',5),'Practice text complete.');
 assert.equal(cue('hello',100),'Practice text complete.');assert.equal(cue('hello',-5),'Next text: hello');assert.equal(cue('hello',NaN),'Next text: hello');
});
test('reading cues preserve exact text and symbols in every Sprint category',()=>{
 for(const id of ['words','sentences','numbers','code']){
  const text=generate(id,()=>.4);
  for(const pos of [0,10,100,text.length-1])assert.ok(text.includes(cue(text,pos).slice('Next text: '.length)),id);
 }
 const code='const name = "Maya"; score += 1;';assert.equal(cue(code,0),'Next text: const name =');assert.equal(cue(code,13),'Next text: "Maya"; score +=');
});
