import {selectPassage} from './race-passages.mjs';

export const RACE_MS=120000,GRACE_MS=15000;
export const INVITE_MS=3600000;
const invitePattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});
const statement=(db,sql,...args)=>db.prepare(sql).bind(...args);
const one=(db,sql,...args)=>statement(db,sql,...args).first();
const all=async(db,sql,...args)=>(await statement(db,sql,...args).all()).results;
const run=(db,sql,...args)=>statement(db,sql,...args).run();
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
const failure=(message,status=400)=>Object.assign(new Error(message),{status});
function nickname(name){return String(name||'').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,18)||'Racer '+Math.floor(Math.random()*9000+1000);}
export function applyKeys(entry,chars,passage){
 let position=entry.position,attempts=entry.attempts,mistake=entry.mistake;
 for(const key of chars){if(position===passage.length)break;if(key==='\b'){if(mistake)mistake=0;else position=Math.max(0,position-1);continue;}attempts++;if(!mistake&&key===passage[position])position++;else mistake=1;}
 return {position,attempts,mistake};
}
export function raceState(room,entries,now){
 if(room.start===null)return 'waiting';
 if(now<room.start)return 'countdown';
 if(now>=room.start+RACE_MS||entries.every(e=>e.finished||e.left_at))return 'finished';
 return 'racing';
}
async function rate(db,id,now,max,windowMs){
 const result=await one(db,`INSERT INTO race_limits(id,count,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET count=CASE WHEN expires<=? THEN 1 ELSE count+1 END,expires=CASE WHEN expires<=? THEN ? ELSE expires END RETURNING count`,id,now+windowMs,now,now,now+windowMs);
 if(result.count>max)throw failure('Too many requests. Please wait a moment.',429);
}
async function refreshRoom(db,id,now){
 await run(db,'UPDATE race_entries SET left_at=? WHERE room=? AND finished IS NULL AND left_at IS NULL AND updated<?',now,id,now-GRACE_MS);
 await run(db,`UPDATE race_rooms SET start=NULL WHERE id=? AND solo=0 AND start>? AND (SELECT COUNT(*) FROM race_entries WHERE room=? AND left_at IS NULL)<2`,id,now,id);
 await run(db,`UPDATE race_rooms SET host=(SELECT e.racer FROM race_entries e WHERE e.room=race_rooms.id AND e.left_at IS NULL AND e.updated>=? ORDER BY e.id LIMIT 1) WHERE id=? AND invite_code IS NOT NULL AND NOT EXISTS(SELECT 1 FROM race_entries e WHERE e.room=race_rooms.id AND e.racer=race_rooms.host AND e.left_at IS NULL AND e.updated>=?)`,now-GRACE_MS,id,now-GRACE_MS);
}
async function snapshot(db,player,now){
 if(!player.room)return {state:'idle',serverNow:now,self:player.id,name:player.name};
 await refreshRoom(db,player.room,now);
 const room=await one(db,'SELECT * FROM race_rooms WHERE id=?',player.room);
 if(!room){await run(db,'UPDATE racers SET room=NULL WHERE id=?',player.id);return {state:'idle',serverNow:now,self:player.id,name:player.name};}
 const members=await all(db,'SELECT * FROM race_entries WHERE room=? ORDER BY finished IS NULL,finished,id',room.id);
 const me=members.find(e=>e.racer===player.id);
 const state=raceState(room,members,now);
 let rank=0,previousTime=null;
 const visible=room.invite_code?members.filter(e=>!e.left_at||e.racer===player.id||(room.start!==null&&e.left_at>=room.start)):members;
 const racers=visible.map((e,index)=>{
   if(e.finished){if(previousTime===null||e.finished-previousTime>250){rank=index+1;previousTime=e.finished;}}
   const elapsed=room.start?Math.max(1,Math.min(e.finished||now,room.start+RACE_MS)-room.start):1;
   return {id:e.racer,name:e.name,position:e.position,rank:e.finished&&!room.solo?rank:null,wpm:room.start&&now>=room.start?Math.round(e.position/5/(elapsed/60000)):0,accuracy:e.attempts?Math.round(e.position/e.attempts*100):100,finished:!!e.finished,left:!!e.left_at,reconnecting:!e.left_at&&!e.finished&&now-e.updated>4000,time:e.finished?e.finished-room.start:null};
 });
 return {state,serverNow:now,self:player.id,room:room.id,solo:!!room.solo,invite:room.invite_code||null,host:room.host===player.id&&!me?.left_at,inviteExpired:!!room.invite_code&&now>=room.created+INVITE_MS,start:room.start,deadline:room.start?room.start+RACE_MS:null,passage:room.start&&now>=room.start?room.passage:null,length:room.passage.length,racers,sequence:me?.sequence||0,position:me?.position||0,attempts:me?.attempts||0,mistake:me?.mistake||0,left:!!me?.left_at,joined:player.joined};
}
export async function raceApi(request,env){
 const db=env.DB;if(!db)return json({error:'Racing is temporarily unavailable. Please try again shortly.'},503);
 const now=Date.now(),url=new URL(request.url),action=url.pathname.slice('/api/race/'.length);
 try{
  if(request.method!=='POST')return json({error:'Method not allowed'},405);
  const origin=request.headers.get('origin');if(origin&&origin!==url.origin)throw failure('Please open the race on KeyRush.',403);
  if(Number(request.headers.get('content-length')||0)>4096)throw failure('Request too large',413);
  const raw=await request.text();if(raw.length>4096)throw failure('Request too large',413);
  let body;try{body=JSON.parse(raw||'{}');}catch{throw failure('Invalid request',400);}
  if(!body||typeof body!=='object'||Array.isArray(body))throw failure('Invalid request',400);
  if(action==='session'){
   const ip=await hash(request.headers.get('cf-connecting-ip')||'local');await rate(db,'session:'+ip,now,30,3600000);
   const id=crypto.randomUUID(),token=crypto.randomUUID()+crypto.randomUUID(),name=nickname(body.name);
   await run(db,'INSERT INTO racers(id,secret,name,seen,joined) VALUES(?,?,?,?,?)',id,await hash(token),name,now,now);
   await db.batch([statement(db,'DELETE FROM race_limits WHERE expires<?',now-3600000),statement(db,'DELETE FROM race_entries WHERE updated<?',now-86400000),statement(db,'DELETE FROM race_rooms WHERE created<?',now-86400000),statement(db,'DELETE FROM racers WHERE seen<?',now-604800000)]);
   return json({id,token,name});
  }
  const auth=request.headers.get('authorization')||'',match=auth.match(/^Bearer ([\w-]+):([\w-]+)$/);
  if(!match)throw failure('Please rejoin the race.',401);
  let player=await one(db,'SELECT * FROM racers WHERE id=? AND secret=?',match[1],await hash(match[2]));
  if(!player)throw failure('Your guest session expired. Please rejoin.',401);
  await rate(db,'player:'+player.id,now,150,60000);
  if(action==='create'||action==='solo'){
   const solo=action==='solo';
   if(player.room){
    const current=await snapshot(db,player,now);
    if(current.state!=='finished'&&current.state!=='idle'&&!current.left){
     if((solo&&current.solo)||(!solo&&current.invite&&current.host))return json(current);
     throw failure('Leave your current race before starting another one.',409);
    }
   }
   await rate(db,(solo?'solo:':'rooms:')+player.id,now,solo?60:12,3600000);
   const id=crypto.randomUUID(),invite=solo?null:crypto.randomUUID(),name=nickname(body.name),passage=selectPassage(player.last_passage);
   await db.batch([
    statement(db,'UPDATE racers SET name=?,joined=?,seen=?,room=? WHERE id=? AND room IS ?',name,now,now,id,player.id,player.room),
    statement(db,'INSERT OR IGNORE INTO race_rooms(id,created,passage,invite_code,host,solo,start) SELECT room,?,?,?,?,?,? FROM racers WHERE id=?',now,passage,invite,solo?null:player.id,solo?1:0,solo?now+3000:null,player.id),
    statement(db,`INSERT OR IGNORE INTO race_entries(id,room,racer,name,updated) SELECT room||':'||id,room,id,name,? FROM racers WHERE id=?`,now,player.id),
    statement(db,'UPDATE racers SET last_passage=(SELECT passage FROM race_rooms WHERE id=racers.room) WHERE id=?',player.id)
   ]);
   player=await one(db,'SELECT * FROM racers WHERE id=?',player.id);
   const result=await snapshot(db,player,now);
   if(solo?!result.solo:!result.invite||!result.host)throw failure('Leave your current race before starting another one.',409);
   return json(result);
  }
  if(action==='start'){
   const current=await snapshot(db,player,now);
   if(!current.invite||current.left)throw failure('Join a friend room first.',409);
   if(!current.host)throw failure('Only the room host can start this race.',403);
   if(current.state==='finished')throw failure('This race has finished. Create a new friend room.',409);
   if(current.state!=='waiting')return json(current);
   if(current.inviteExpired)throw failure('This invitation expired. Leave this room and create a new one.',410);
   await run(db,`UPDATE race_rooms SET start=? WHERE id=? AND host=? AND start IS NULL AND (SELECT COUNT(*) FROM race_entries e WHERE e.room=race_rooms.id AND e.left_at IS NULL AND e.updated>=?) BETWEEN 2 AND 4`,now+8000,player.room,player.id,now-GRACE_MS);
   const result=await snapshot(db,player,now);
   if(result.state==='waiting')throw failure('At least two connected racers are needed to start.',409);
   return json(result);
  }
  if(action==='join'){
   const invited=Object.hasOwn(body,'invite');
   if(invited&&(typeof body.invite!=='string'||!invitePattern.test(body.invite)))throw failure('This invitation link is invalid. Ask your friend for a new link.',400);
   if(player.room){const current=await snapshot(db,player,now);if(current.state!=='finished'&&current.state!=='idle'&&!current.left){
    if(current.solo||(invited&&current.invite!==body.invite)||(!invited&&current.invite))throw failure('Leave your current race before joining a different room.',409);
    return json(current);
   }}
   if(invited){
    let room=await one(db,'SELECT * FROM race_rooms WHERE invite_code=?',body.invite);
    if(!room)throw failure('This invitation was not found. Ask your friend for a new link.',404);
    await refreshRoom(db,room.id,now);room=await one(db,'SELECT * FROM race_rooms WHERE id=?',room.id);
    if(now>=room.created+INVITE_MS)throw failure('This invitation expired. Ask your friend to create a new room.',410);
    if(room.start!==null&&room.start<=now+3500)throw failure('This race is starting or has already started. Ask your friend for the next race.',409);
    const live=await one(db,'SELECT COUNT(*) AS n FROM race_entries WHERE room=? AND left_at IS NULL AND updated>=?',room.id,now-GRACE_MS);
    if(!live.n)throw failure('Everyone has left this room. Ask your friend for a new invitation.',410);
    if(live.n>=4)throw failure('This room is full. Up to four racers can join.',409);
    const name=nickname(body.name);
    // Reserve the slot before updating the guest pointer. Both checks run in one D1 transaction.
    await db.batch([
     statement(db,`INSERT INTO race_entries(id,room,racer,name,updated) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM racers WHERE id=? AND room IS ?) AND EXISTS(SELECT 1 FROM race_rooms r WHERE r.id=? AND r.invite_code=? AND r.created>? AND (r.start IS NULL OR r.start>?) AND EXISTS(SELECT 1 FROM race_entries e WHERE e.room=r.id AND e.left_at IS NULL AND e.updated>=?) AND (SELECT COUNT(*) FROM race_entries e WHERE e.room=r.id AND e.left_at IS NULL)<4) ON CONFLICT(id) DO UPDATE SET name=excluded.name,updated=excluded.updated,left_at=NULL WHERE race_entries.finished IS NULL`,room.id+':'+player.id,room.id,player.id,name,now,player.id,player.room,room.id,body.invite,now-INVITE_MS,now+3500,now-GRACE_MS),
     statement(db,`UPDATE racers SET room=?,name=?,joined=?,seen=?,last_passage=(SELECT passage FROM race_rooms WHERE id=?) WHERE id=? AND room IS ? AND EXISTS(SELECT 1 FROM race_entries WHERE room=? AND racer=? AND left_at IS NULL)`,room.id,name,now,now,room.id,player.id,player.room,room.id,player.id)
    ]);
    player=await one(db,'SELECT * FROM racers WHERE id=?',player.id);
    const entry=await one(db,'SELECT * FROM race_entries WHERE room=? AND racer=? AND left_at IS NULL',room.id,player.id);
    if(player.room!==room.id||!entry)throw failure('The room filled up or started while you were joining. Ask your friend for the next race.',409);
    return json(await snapshot(db,player,now));
   }
   const roomId=crypto.randomUUID(),name=nickname(body.name),passage=selectPassage(player.last_passage);
   // D1 batches are transactional: selection and slot insertion cannot overfill a room.
   await db.batch([
    statement(db,`UPDATE racers SET name=?,joined=?,seen=?,room=COALESCE((SELECT r.id FROM race_rooms r WHERE r.invite_code IS NULL AND r.solo=0 AND (r.start IS NULL OR r.start>?) AND (? IS NULL OR r.passage<>?) AND EXISTS(SELECT 1 FROM race_entries live WHERE live.room=r.id AND live.left_at IS NULL AND live.updated>?) AND (SELECT COUNT(*) FROM race_entries e WHERE e.room=r.id  ) BETWEEN 1 AND 3 AND NOT EXISTS(SELECT 1 FROM race_entries mine WHERE mine.room=r.id AND mine.racer=?) ORDER BY ABS(COALESCE((SELECT AVG(p.speed) FROM racers p WHERE p.room=r.id),?)-?),r.created LIMIT 1),?) WHERE id=? AND room IS ?`,name,now,now,now+3500,player.last_passage,player.last_passage,now-GRACE_MS,player.id,player.speed||40,player.speed||40,roomId,player.id,player.room),
    statement(db,'INSERT OR IGNORE INTO race_rooms(id,created,passage) SELECT room,?,? FROM racers WHERE id=?',now,passage,player.id),
    statement(db,'UPDATE racers SET last_passage=(SELECT passage FROM race_rooms WHERE id=racers.room) WHERE id=?',player.id),
    statement(db,`INSERT OR IGNORE INTO race_entries(id,room,racer,name,updated) SELECT room||':'||id,room,id,name,? FROM racers WHERE id=?`,now,player.id),
    statement(db,`UPDATE race_rooms SET start=? WHERE id=(SELECT room FROM racers WHERE id=?) AND start IS NULL AND (SELECT COUNT(*) FROM race_entries WHERE room=race_rooms.id AND left_at IS NULL AND updated>?)>=2`,now+8000,player.id,now-GRACE_MS)
   ]);
   player=await one(db,'SELECT * FROM racers WHERE id=?',player.id);return json(await snapshot(db,player,now));
  }
  if(action==='leave'){
   await db.batch([statement(db,'UPDATE race_entries SET left_at=? WHERE room=? AND racer=? AND finished IS NULL',now,player.room,player.id),statement(db,'UPDATE racers SET room=NULL,seen=? WHERE id=?',now,player.id)]);
   return json({state:'idle',serverNow:now,self:player.id});
  }
  if(action!=='tick')throw failure('Unknown race action',404);
  if(player.room){
   const room=await one(db,'SELECT * FROM race_rooms WHERE id=?',player.room),entry=await one(db,'SELECT * FROM race_entries WHERE room=? AND racer=?',player.room,player.id);
   if(room&&entry&&!entry.left_at){
    if(now-entry.updated>GRACE_MS){await run(db,'UPDATE race_entries SET left_at=? WHERE id=? AND finished IS NULL',now,entry.id);}
    else if(body.chars&&room.start&&now>=room.start&&now<room.start+RACE_MS&&!entry.finished){
     const chars=body.chars;
     if(typeof chars!=='string'||chars.length>80||/[^\x08\x20-\x7E]/.test(chars))throw failure('Invalid typing update. Reconnecting.',400);
     if(body.sequence===entry.sequence+1){
      const limit=Math.ceil((now-Math.max(room.start,entry.updated))/1000*25)+12;
      if(chars.length>limit)throw failure('Typing update arrived too quickly. Reconnecting.',409);
      const next=applyKeys(entry,chars,room.passage),finished=next.position===room.passage.length?now:null;
      const operations=[statement(db,`UPDATE race_entries SET position=?,attempts=?,mistake=?,sequence=?,updated=?,finished=? WHERE id=? AND sequence=? AND left_at IS NULL`,next.position,next.attempts,next.mistake,body.sequence,now,finished,entry.id,entry.sequence)];
      if(finished)operations.push(statement(db,'UPDATE racers SET speed=? WHERE id=?',Math.min(300,Math.round(next.position/5/((now-room.start)/60000))),player.id));
      await db.batch(operations);
     }else if(body.sequence>entry.sequence+1)throw failure('Typing updates out of order. Reconnecting.',409);
    }
    await run(db,'UPDATE race_entries SET updated=? WHERE id=? AND left_at IS NULL',now,entry.id);
   }
  }
  await run(db,'UPDATE racers SET seen=? WHERE id=?',now,player.id);
  return json(await snapshot(db,player,now));
 }catch(error){if(!error.status)console.error('Race API:',error.message);return json({error:error.status?error.message:'Race connection interrupted. Please retry.'},error.status||503);}
}
