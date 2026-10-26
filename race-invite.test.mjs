import test from 'node:test';
import assert from 'node:assert/strict';
import {database} from './scripts/local-db.mjs';
import {raceApi,INVITE_MS} from './worker/race.mjs';
const call=async(db,action,body={},session=null)=>{const response=await raceApi(new Request('https://keyrush.test/api/race/'+action,{method:'POST',headers:{'content-type':'application/json',...(session?{authorization:'Bearer '+session.id+':'+session.token}:{})},body:JSON.stringify(body)}),{DB:db});return {status:response.status,...await response.json()};};
const guest=(db,name)=>call(db,'session',{name});

test('friend rooms stay separate from public matchmaking and wait for their host',async()=>{
 const db=database();try{
  const a=await guest(db,'Host'),b=await guest(db,'Friend'),c=await guest(db,'Public'),d=await guest(db,'Public 2');
  const room=await call(db,'create',{},a);assert.equal(room.status,200);assert.equal(room.state,'waiting');assert.equal(room.host,true);assert.equal(room.passage,null);
  assert.match(room.invite,/^[a-f0-9-]{36}$/);assert.ok(!JSON.stringify(room).includes(a.token));
  const friend=await call(db,'join',{invite:room.invite},b);assert.equal(friend.room,room.room);assert.equal(friend.host,false);assert.equal(friend.state,'waiting');assert.equal(friend.start,null);
  const publicRoom=await call(db,'join',{},c);assert.notEqual(publicRoom.room,room.room);assert.equal(publicRoom.invite,null);
  assert.equal((await call(db,'join',{},d)).room,publicRoom.room);
  assert.equal((await call(db,'tick',{},a)).racers.length,2);
  assert.equal((await call(db,'join',{},b)).status,409);
  assert.equal((await call(db,'join',{invite:room.invite},c)).status,409);
  assert.equal((await call(db,'tick',{},c)).room,publicRoom.room);
 }finally{db.close();}
});

test('only the host starts, with two connected guests, and invited racers share verified text',async()=>{
 const db=database();try{
  const a=await guest(db,'Host'),b=await guest(db,'Friend');const room=await call(db,'create',{},a);
  assert.equal((await call(db,'start',{},a)).status,409);
  await call(db,'join',{invite:room.invite},b);assert.equal((await call(db,'start',{},b)).status,403);
  const start=await call(db,'start',{},a);assert.equal(start.state,'countdown');assert.equal(start.passage,null);
  assert.equal((await call(db,'start',{},a)).start,start.start);
  await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-3000,room.room).run();
  const first=await call(db,'tick',{},a),second=await call(db,'tick',{},b);assert.equal(first.passage,second.passage);
  await call(db,'tick',{sequence:1,chars:first.passage.slice(0,4)},b);
  const reconnect=await call(db,'join',{invite:room.invite},b);assert.equal(reconnect.position,4);assert.equal(reconnect.room,room.room);
 }finally{db.close();}
});

test('concurrent invite joins cannot exceed four racers and rejected guests keep their original state',async()=>{
 const db=database();try{
  const players=[];for(let i=0;i<6;i++)players.push(await guest(db,'Guest '+i));
  const room=await call(db,'create',{},players[0]);await call(db,'join',{invite:room.invite},players[1]);
  const results=await Promise.all(players.slice(2).map(p=>call(db,'join',{invite:room.invite},p)));
  assert.equal(results.filter(r=>r.status===200).length,2);assert.equal(results.filter(r=>r.status===409).length,2);
  assert.equal((await call(db,'tick',{},players[0])).racers.length,4);
  for(let i=0;i<results.length;i++)if(results[i].status!==200)assert.equal((await call(db,'tick',{},players[i+2])).state,'idle');
 }finally{db.close();}
});

test('waiting-room departures free slots, but a left guest cannot bypass a full-room check',async()=>{
 const db=database();try{
  const players=[];for(let i=0;i<5;i++)players.push(await guest(db,'Guest '+i));
  const room=await call(db,'create',{},players[0]);for(const p of players.slice(1,4))await call(db,'join',{invite:room.invite},p);
  await call(db,'leave',{},players[1]);await call(db,'join',{invite:room.invite},players[4]);
  assert.equal((await call(db,'join',{invite:room.invite},players[1])).status,409);
  assert.equal((await call(db,'tick',{},players[0])).racers.length,4);
  await call(db,'leave',{},players[4]);assert.equal((await call(db,'join',{invite:room.invite},players[1])).status,200);
  assert.equal((await call(db,'tick',{},players[0])).racers.length,4);
  assert.equal((await call(db,'start',{},players[0])).racers.length,4);
 }finally{db.close();}
});

test('duplicate friend-room creates and invite joins are idempotent',async()=>{
 const db=database();try{
  const a=await guest(db,'Host'),b=await guest(db,'Friend');
  const created=await Promise.all([call(db,'create',{},a),call(db,'create',{},a)]);
  assert.equal(created[0].room,created[1].room);assert.equal(created[0].invite,created[1].invite);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM race_rooms').first()).n,1);
  const joined=await Promise.all([call(db,'join',{invite:created[0].invite},b),call(db,'join',{invite:created[0].invite},b)]);
  assert.ok(joined.every(r=>r.status===200));assert.equal((await call(db,'tick',{},a)).racers.length,2);
 }finally{db.close();}
});

test('invalid, missing, expired and abandoned invitations never fall back to public matching',async()=>{
 const db=database();try{
  const a=await guest(db,'Host'),b=await guest(db,'Friend');const room=await call(db,'create',{},a);
  for(const invite of ['bad','',null,123])assert.equal((await call(db,'join',{invite},b)).status,400);
  assert.equal((await call(db,'join',{invite:crypto.randomUUID()},b)).status,404);
  assert.equal((await call(db,'join',null,b)).status,400);
  await db.prepare('UPDATE race_rooms SET created=? WHERE id=?').bind(Date.now()-INVITE_MS-1,room.room).run();
  assert.equal((await call(db,'join',{invite:room.invite},b)).status,410);assert.equal((await call(db,'start',{},a)).status,410);
  assert.equal((await call(db,'tick',{},b)).state,'idle');
  await call(db,'leave',{},a);const other=await call(db,'create',{},a);await call(db,'leave',{},a);
  assert.equal((await call(db,'join',{invite:other.invite},b)).status,410);
 }finally{db.close();}
});

test('late invitations are rejected while existing racers can reconnect during the race',async()=>{
 const db=database();try{
  const a=await guest(db,'Host'),b=await guest(db,'Friend'),c=await guest(db,'Late');const room=await call(db,'create',{},a);
  await call(db,'join',{invite:room.invite},b);await call(db,'start',{},a);
  await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()+3000,room.room).run();
  assert.equal((await call(db,'join',{invite:room.invite},c)).status,409);
  await db.prepare('UPDATE race_rooms SET start=? WHERE id=?').bind(Date.now()-3000,room.room).run();
  assert.equal((await call(db,'join',{invite:room.invite},b)).status,200);
  assert.equal((await call(db,'join',{invite:room.invite},c)).status,409);
 }finally{db.close();}
});

test('the host transfers after leaving and a canceled countdown needs a fresh start',async()=>{
 const db=database();try{
  const a=await guest(db,'Host'),b=await guest(db,'Friend'),c=await guest(db,'Friend 2');const room=await call(db,'create',{},a);
  await call(db,'join',{invite:room.invite},b);await call(db,'start',{},a);await call(db,'leave',{},a);
  const next=await call(db,'tick',{},b);assert.equal(next.host,true);assert.equal(next.state,'waiting');assert.equal(next.start,null);
  assert.equal((await call(db,'start',{},b)).status,409);await call(db,'join',{invite:room.invite},c);
  assert.equal((await call(db,'tick',{},b)).state,'waiting');assert.equal((await call(db,'start',{},b)).state,'countdown');
 }finally{db.close();}
});

test('disconnected hosts transfer after the reconnect grace and new friend rooms get fresh text',async()=>{
 const db=database();try{
  const a=await guest(db,'Host'),b=await guest(db,'Friend');const room=await call(db,'create',{},a);
  const old=await db.prepare('SELECT passage FROM race_rooms WHERE id=?').bind(room.room).first();
  await call(db,'join',{invite:room.invite},b);
  await db.prepare('UPDATE race_entries SET updated=? WHERE racer=?').bind(Date.now()-16000,a.id).run();
  assert.equal((await call(db,'tick',{},b)).host,true);
  const again=await call(db,'create',{},a);assert.equal(again.host,true);assert.notEqual(again.invite,room.invite);
  assert.notEqual((await db.prepare('SELECT passage FROM race_rooms WHERE id=?').bind(again.room).first()).passage,old.passage);
 }finally{db.close();}
});
