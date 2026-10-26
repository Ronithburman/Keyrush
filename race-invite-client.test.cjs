const test=require('node:test'),assert=require('node:assert/strict');
const {parse,mode,url}=require('./dist/race-invite.js');
const code='12345678-1234-4123-8123-123456789abc';
test('friend invitations use the Race route and preserve a single valid code',()=>{
 assert.equal(mode('#race?room='+code),'race');assert.equal(mode('#progress'),'progress');
 assert.deepEqual(parse('#race?room='+code),{code,error:null});
 assert.equal(parse('#race?room='+code.toUpperCase()).code,code);
 assert.equal(parse('#learn?room='+code).code,null);assert.equal(parse('#race').error,null);
});
test('malformed or ambiguous invitations are rejected rather than treated as public joins',()=>{
 for(const hash of ['#race?room=','#race?room=bad','#race?room='+code+'&room='+code,'#race?room=%3Cscript%3E']){
  assert.equal(parse(hash).code,null);assert.ok(parse(hash).error);
 }
});
test('share links contain only the page and invitation, without guest credentials or query parameters',()=>{
 const shared=url('https://keyrush.test/?token=private#learn',code);
 assert.equal(shared,'https://keyrush.test/#race?room='+code);assert.equal(parse(new URL(shared).hash).code,code);
 assert.throws(()=>url('https://keyrush.test/','bad'));
});
