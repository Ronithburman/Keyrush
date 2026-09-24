import test from 'node:test';
import assert from 'node:assert/strict';
import {database} from './scripts/local-db.mjs';
import {raceApi,applyKeys,raceState} from './worker/race.mjs';
import {passages,selectPassage} from './worker/race-passages.mjs';
const call=async(db,action,body={},session=null)=>{const response=await raceApi(new Request('https://keyrush.test/api/race/'+action,{method:'POST',headers:{'content-type':'application/json',...(session?{authorization:'Bearer '+session.id+':'+session.token}:{})},body:JSON.stringify(body)}),{DB:db});return {status:response.status,...await response.json()};};
const guest=(db,name)=>call(db,'session',{name});

test('40 distinct keyboard-safe passages with comparable length and repeat-free selection',()=>{
 assert.equal(passages.length,40);assert.equal(new Set(passages).size,40);
 for(const passage of passages){
  assert.match(passage,/^[\x20-\x7E]+$/);
  assert.ok(passage.split(' ').length>=40&&passage.split(' ').length<=65);
  const selected=new Set();
  for(let i=0;i<39;i++)selected.add(selectPassage(passage,()=> (i+0.5)/39));
  assert.equal(selected.size,39);assert.equal(selected.has(passage),false);
 }
});

test('rematches change paragraphs for both racers and reconnects preserve progress',async()=>{
 const db=database();try{
  const a=await guest(db,'A'),b=await guest(db,'B');let previous=null;
  for(let round=0;round<6;round++){
   const joined=await call(db,'join',{},a),other=await call(db,'join',{},b);
   assert.equal(joined.status,200);assert.equal(other.room,joined.room);
   await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-3000,joined.room).run();
   const initial=await call(db,'tick',{},a);
   assert.notEqual(initial.passage,previous);
   assert.equal((await call(db,'tick',{},b)).passage,initial.passage);
   await call(db,'tick',{sequence:1,chars:initial.passage.slice(0,4)},a);
   const reconnect=await call(db,'join',{},a);
   assert.equal(reconnect.room,joined.room);assert.equal(reconnect.passage,initial.passage);assert.equal(reconnect.position,4);
   previous=initial.passage;
   await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-120001,joined.room).run();
  }
 }finally{db.close();}
});

test('leaving retains paragraph history and matching skips incompatible waiting rooms',async()=>{
 const db=database();try{
  const a=await guest(db,'A'),b=await guest(db,'B'),c=await guest(db,'C');
  const first=await call(db,'join',{},a);
  const {passage}=await db.prepare('SELECT passage FROM race_rooms WHERE id=?').bind(first.room).first();
  await call(db,'leave',{},a);
  assert.equal((await db.prepare('SELECT last_passage FROM racers WHERE id=?').bind(a.id).first()).last_passage,passage);
  const waiting=await call(db,'join',{},b);
  await db.prepare('UPDATE race_rooms SET passage=? WHERE id=?').bind(passage,waiting.room).run();
  const next=await call(db,'join',{},a);
  assert.notEqual(next.room,waiting.room);
  assert.notEqual((await db.prepare('SELECT passage FROM race_rooms WHERE id=?').bind(next.room).first()).passage,passage);
  // A guest with no history can still join the older waiting room.
  assert.equal((await call(db,'join',{},c)).room,waiting.room);
 }finally{db.close();}
});
test('real shared rooms, duplicate join, four-player capacity and passage release',async()=>{
 const db=database();try{const players=[];for(let i=0;i<5;i++)players.push(await guest(db,'Guest '+i));
 const first=await call(db,'join',{},players[0]);assert.equal(first.state,'waiting');assert.equal(first.passage,null);
 const second=await call(db,'join',{},players[1]);assert.equal(second.room,first.room);assert.equal(second.racers.length,2);assert.equal(second.state,'countdown');
 assert.equal((await call(db,'join',{},players[1])).racers.length,2);
 await call(db,'join',{},players[2]);const fourth=await call(db,'join',{},players[3]);assert.equal(fourth.racers.length,4);
 assert.notEqual((await call(db,'join',{},players[4])).room,first.room);
 await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-2000,first.room).run();
 const a=await call(db,'tick',{},players[0]),b=await call(db,'tick',{},players[1]);assert.equal(a.passage,b.passage);assert.ok(a.passage.length>150);
 }finally{db.close();}
});
test('server checks typing, correction, duplicate packets, rate jumps and authentication',async()=>{
 const db=database();try{const a=await guest(db,'A'),b=await guest(db,'B');const joined=await call(db,'join',{},a);await call(db,'join',{},b);
 await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-3000,joined.room).run();
 const initial=await call(db,'tick',{},a),word=initial.passage.slice(0,4);
 const wrong=await call(db,'tick',{sequence:1,chars:'~'+word},a);assert.equal(wrong.position,0);assert.equal(wrong.mistake,1);
 const packet={sequence:2,chars:'\b'+word};const correct=await call(db,'tick',packet,a);assert.equal(correct.position,4);
 const duplicate=await call(db,'tick',packet,a);assert.equal(duplicate.position,4);assert.equal(duplicate.attempts,correct.attempts);
 assert.equal((await call(db,'tick',{sequence:3,chars:initial.passage.slice(4,70)},a)).status,409);
 assert.equal((await call(db,'tick',{}, {id:a.id,token:b.token})).status,401);
 }finally{db.close();}
});
test('disconnect grace, cancelling a countdown, leaving and rejoining',async()=>{
 const db=database();try{const a=await guest(db,'A'),b=await guest(db,'B');await call(db,'join',{},a);await call(db,'join',{},b);
 await call(db,'leave',{},b);assert.equal((await call(db,'tick',{},a)).state,'waiting');
 const again=await call(db,'join',{},b);assert.equal(again.left,false);
 await db.prepare('UPDATE race_entries SET updated=? WHERE racer=?').bind(Date.now()-16000,b.id).run();
 assert.equal((await call(db,'tick',{},b)).left,true);
 }finally{db.close();}
});
test('a verified finish and server deadline determine the result',async()=>{
 const db=database();try{const a=await guest(db,'A'),b=await guest(db,'B');const room=await call(db,'join',{},a);await call(db,'join',{},b);
 await db.prepare('UPDATE race_rooms SET start=?,passage=? WHERE id=?').bind(Date.now()-10000,'test',room.room).run();
 const finish=await call(db,'tick',{sequence:1,chars:'test'},a);assert.equal(finish.racers.find(p=>p.id===a.id).rank,1);
 await call(db,'leave',{},b);assert.equal((await call(db,'tick',{},a)).state,'finished');
 assert.equal(raceState({start:1},[{finished:null,left_at:null}],120001),'finished');
 }finally{db.close();}
});
test('typing model does not advance until an error is corrected',()=>{
 let state=applyKeys({position:0,attempts:0,mistake:0},'xt','test');assert.equal(state.position,0);
 state=applyKeys(state,'\btest','test');assert.equal(state.position,4);assert.equal(state.attempts,6);
});
test('concurrent duplicate joins reserve exactly one room and slot',async()=>{
 const db=database();try{const a=await guest(db,'A');const results=await Promise.all([call(db,'join',{},a),call(db,'join',{},a)]);
 assert.equal(results[0].room,results[1].room);assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM race_entries WHERE racer=?').bind(a.id).first()).n,1);
 }finally{db.close();}
});
test('abandoned waiting rooms do not capture new racers',async()=>{
 const db=database();try{const a=await guest(db,'A'),b=await guest(db,'B'),c=await guest(db,'C');const first=await call(db,'join',{},a);await call(db,'leave',{},a);
 const second=await call(db,'join',{},b);assert.notEqual(second.room,first.room);assert.equal((await call(db,'join',{},c)).room,second.room);
 }finally{db.close();}
});
test('near-simultaneous finishes share a place',async()=>{
 const db=database();try{const a=await guest(db,'A'),b=await guest(db,'B');const room=await call(db,'join',{},a);await call(db,'join',{},b);const start=Date.now()-10000;
 await db.prepare('UPDATE race_rooms SET start=?,passage=? WHERE id=?').bind(start,'test',room.room).run();
 for(const [player,offset] of [[a,5000],[b,5150]])await db.prepare('UPDATE race_entries SET position=4,attempts=4,finished=? WHERE racer=?').bind(start+offset,player.id).run();
 const result=await call(db,'tick',{},a);assert.equal(result.state,'finished');assert.deepEqual(result.racers.map(r=>r.rank),[1,1]);
 }finally{db.close();}
});
