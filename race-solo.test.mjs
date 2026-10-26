import test from 'node:test';
import assert from 'node:assert/strict';
import {database} from './scripts/local-db.mjs';
import {raceApi} from './worker/race.mjs';
const call=async(db,action,body={},session=null)=>{const response=await raceApi(new Request('https://keyrush.test/api/race/'+action,{method:'POST',headers:{'content-type':'application/json',...(session?{authorization:'Bearer '+session.id+':'+session.token}:{})},body:JSON.stringify(body)}),{DB:db});return {status:response.status,...await response.json()};};
const guest=(db,name)=>call(db,'session',{name});

test('solo starts a three-second countdown without an opponent and stays out of matchmaking',async()=>{
 const db=database();try{
  const a=await guest(db,'Solo'),b=await guest(db,'Public');const before=Date.now(),solo=await call(db,'solo',{},a);
  assert.equal(solo.status,200);assert.equal(solo.solo,true);assert.equal(solo.state,'countdown');assert.equal(solo.racers.length,1);
  assert.ok(solo.start>=before+3000&&solo.start<=Date.now()+3000);assert.equal(solo.passage,null);assert.equal(solo.invite,null);assert.equal(solo.host,false);
  assert.equal((await call(db,'tick',{},a)).start,solo.start);
  const publicRoom=await call(db,'join',{},b);assert.notEqual(publicRoom.room,solo.room);assert.equal(publicRoom.solo,false);
  assert.equal((await call(db,'join',{invite:solo.room},b)).status,409); // Existing public room cannot be silently replaced.
  assert.equal((await call(db,'start',{},a)).status,409);
 }finally{db.close();}
});

test('duplicate solo starts reserve one room and cannot replace an active multiplayer room',async()=>{
 const db=database();try{
  const a=await guest(db,'Solo'),b=await guest(db,'Friend');
  const attempts=await Promise.all([call(db,'solo',{},a),call(db,'solo',{},a)]);
  assert.equal(attempts[0].room,attempts[1].room);assert.equal(attempts[0].start,attempts[1].start);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM race_rooms').first()).n,1);
  const friend=await call(db,'create',{},b);assert.equal((await call(db,'solo',{},b)).status,409);
  assert.equal((await call(db,'tick',{},b)).room,friend.room);
  assert.equal((await call(db,'join',{},a)).status,409);assert.equal((await call(db,'create',{},a)).status,409);
  assert.equal((await call(db,'tick',{},a)).room,attempts[0].room);
 }finally{db.close();}
});

test('solo typing is server checked and reconnects preserve acknowledged progress',async()=>{
 const db=database();try{
  const a=await guest(db,'Solo'),room=await call(db,'solo',{},a);
  const early=await call(db,'tick',{sequence:1,chars:'test'},a);assert.equal(early.position,0);assert.equal(early.sequence,0);
  await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-3000,room.room).run();
  const ready=await call(db,'tick',{},a);assert.equal(ready.state,'racing');assert.ok(ready.passage);
  const wrong=await call(db,'tick',{sequence:1,chars:'~'},a);assert.equal(wrong.position,0);assert.equal(wrong.mistake,1);
  const packet={sequence:2,chars:'\b'+ready.passage.slice(0,4)},typed=await call(db,'tick',packet,a);
  assert.equal(typed.position,4);assert.equal(typed.racers[0].rank,null);
  assert.equal((await call(db,'tick',packet,a)).attempts,typed.attempts);
  const reconnect=await call(db,'solo',{},a);assert.equal(reconnect.room,room.room);assert.equal(reconnect.position,4);assert.equal(reconnect.passage,ready.passage);
 }finally{db.close();}
});

test('solo completes on a verified finish with elapsed time and no competitive rank',async()=>{
 const db=database();try{
  const a=await guest(db,'Solo'),room=await call(db,'solo',{},a);
  await db.prepare('UPDATE race_rooms SET start=?,passage=? WHERE id=?').bind(Date.now()-10000,'road',room.room).run();
  const finished=await call(db,'tick',{sequence:1,chars:'road'},a);assert.equal(finished.state,'finished');assert.equal(finished.solo,true);
  assert.equal(finished.racers[0].finished,true);assert.equal(finished.racers[0].rank,null);assert.ok(finished.racers[0].time>=10000);
  assert.equal(finished.racers[0].accuracy,100);assert.equal(finished.racers.length,1);
  assert.equal((await call(db,'tick',{},a)).state,'finished');
 }finally{db.close();}
});

test('solo ends at the deadline and new attempts select a different paragraph',async()=>{
 const db=database();try{
  const a=await guest(db,'Solo'),first=await call(db,'solo',{},a);
  const original=await db.prepare('SELECT passage FROM race_rooms WHERE id=?').bind(first.room).first();
  await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-120001,first.room).run();
  const ended=await call(db,'tick',{sequence:1,chars:original.passage.slice(0,4)},a);
  assert.equal(ended.state,'finished');assert.equal(ended.position,0);assert.equal(ended.racers[0].finished,false);assert.equal(ended.racers[0].rank,null);
  const second=await call(db,'solo',{},a);assert.notEqual(second.room,first.room);assert.equal(second.solo,true);assert.equal(second.state,'countdown');
  assert.notEqual((await db.prepare('SELECT passage FROM race_rooms WHERE id=?').bind(second.room).first()).passage,original.passage);
 }finally{db.close();}
});

test('solo abandonment and disconnects follow the existing grace period',async()=>{
 const db=database();try{
  const a=await guest(db,'Solo'),room=await call(db,'solo',{},a);
  await db.prepare('UPDATE race_entries SET updated=? WHERE racer=?').bind(Date.now()-16000,a.id).run();
  const disconnected=await call(db,'tick',{},a);assert.equal(disconnected.left,true);assert.equal(disconnected.racers[0].left,true);
  assert.equal((await call(db,'leave',{},a)).state,'idle');
  const next=await call(db,'solo',{},a);assert.notEqual(next.room,room.room);assert.equal(next.solo,true);
 }finally{db.close();}
});
