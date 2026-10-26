(function(root){
 'use strict';
 const progress=typeof module!=='undefined'?require('./progress-store.js'):root.KeyRushProgress;
 const learn=typeof module!=='undefined'?require('./learn-engine.js'):root.KeyRushLearn;
 const SESSION_KEY='keyrush-progress-v1',LEARN_KEY='keyrush-learn-v1',modes=['easy','medium','hard'];
 const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
 const nonnegative=value=>Number.isFinite(value)&&value>=0;
 const sessionFields=['id','at','mode','label','wpm','accuracy','seconds','score'];
 const copySession=record=>Object.fromEntries(sessionFields.map(key=>[key,record[key]]));
 const fail=message=>{throw Error(message||'This file is not a valid KeyRush progress backup.');};
 function validate(data){
  if(!object(data)||data.format!=='keyrush-progress')fail();
  if(data.version!==1)fail('This backup version is not supported. Please use a version 1 KeyRush backup.');
  if(typeof data.exportedAt!=='string'||!Number.isFinite(Date.parse(data.exportedAt)))fail();
  if(!Array.isArray(data.sessions)||data.sessions.length>500)fail();
  const ids=new Set();
  for(const row of data.sessions){
   if(!object(row)||!progress.clean([row]).length||ids.has(row.id))fail('The backup contains invalid or duplicate sessions.');
   ids.add(row.id);
  }
  const state=data.learn,known=new Set(learn.lessons.map(item=>item.id));
  if(!object(state)||!known.has(state.last)||typeof state.hints!=='boolean'||!object(state.records)||!object(state.weak))fail('The backup contains invalid lesson progress.');
  for(const [id,record] of Object.entries(state.records)){
   if(!known.has(id))fail('This backup contains a lesson this version does not recognize.');
   if(!object(record)||!Number.isSafeInteger(record.rounds)||record.rounds<0||!Number.isInteger(record.passes)||record.passes<0||record.passes>2||!nonnegative(record.best)||record.best>100)fail('The backup contains invalid lesson progress.');
  }
  for(const [key,value] of Object.entries(state.weak))if(!Object.hasOwn(learn.fingers,key)||!nonnegative(value)||value>100)fail('The backup contains invalid key practice data.');
  if(!object(data.arcadeBests)||modes.some(mode=>!nonnegative(data.arcadeBests[mode])))fail('The backup contains invalid Arcade records.');
  return {format:'keyrush-progress',version:1,exportedAt:data.exportedAt,sessions:progress.clean(data.sessions).map(copySession),learn:learn.cleanProgress(state),arcadeBests:Object.fromEntries(modes.map(mode=>[mode,data.arcadeBests[mode]]))};
 }
 function snapshot(storage,sessions,now=new Date()){
  const raw=storage.getItem(LEARN_KEY),state=learn.cleanProgress(raw?JSON.parse(raw):null),rows=progress.clean(sessions);
  const arcadeBests=Object.fromEntries(modes.map(mode=>{const value=Number(storage.getItem('keyrush-orbit-v2-best-'+mode)),scores=rows.filter(row=>row.mode==='arcade'&&row.label===mode).map(row=>row.score);return [mode,Math.max(nonnegative(value)?value:0,...scores)];}));
  return validate({format:'keyrush-progress',version:1,exportedAt:now.toISOString(),sessions:rows.map(copySession),learn:state,arcadeBests});
 }
 function parse(text){
  if(typeof text!=='string'||text.length>2*1024*1024)fail('Choose a KeyRush JSON backup smaller than 2 MB.');
  let data;try{data=JSON.parse(text);}catch{fail('This file is not readable JSON. Choose a KeyRush progress backup.');}
  return validate(data);
 }
 function merge(current,incoming){
  current=validate(current);incoming=validate(incoming);
  const state=learn.cleanProgress(current.learn),hasLocal=Object.keys(state.records).length>0;
  if(!hasLocal){state.last=incoming.learn.last;state.hints=current.learn.hints;}
  for(const lesson of learn.lessons){
   const old=state.records[lesson.id],added=incoming.learn.records[lesson.id];if(!added)continue;
   state.records[lesson.id]={rounds:Math.max(old?.rounds||0,added.rounds),passes:Math.max(old?.passes||0,added.passes),best:Math.max(old?.best||0,added.best)};
  }
  for(const key of Object.keys(learn.fingers)){const value=Math.max(state.weak[key]||0,incoming.learn.weak[key]||0);if(value)state.weak[key]=value;}
  return {format:'keyrush-progress',version:1,exportedAt:current.exportedAt,
   sessions:progress.clean([...incoming.sessions,...current.sessions]).map(copySession),learn:state,
   arcadeBests:Object.fromEntries(modes.map(mode=>[mode,Math.max(current.arcadeBests[mode],incoming.arcadeBests[mode])]))};
 }
 function restore(storage,incoming,sessions){
  incoming=validate(incoming);
  // Read and merge at confirmation time, so practice completed since preview is retained.
  const merged=merge(snapshot(storage,sessions),incoming);
  const changes=[[LEARN_KEY,JSON.stringify(merged.learn)],...modes.map(mode=>['keyrush-orbit-v2-best-'+mode,JSON.stringify(merged.arcadeBests[mode])]),[SESSION_KEY,JSON.stringify(merged.sessions)]];
  const originals=new Map(changes.map(([key])=>[key,storage.getItem(key)])),written=[];
  try{for(const [key,value] of changes){storage.setItem(key,value);written.push(key);}}
  catch{
   let restored=true;
   for(const key of written.reverse())try{const value=originals.get(key);if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{restored=false;}
   fail(restored?'The backup could not be saved. Your existing saved progress was restored. Free some browser storage and try again.':'The import could not finish and some changes may have been saved. Keep your backup file and retry when browser storage is available.');
  }
  return merged;
 }
 const api={snapshot,parse,validate,merge,restore};
 if(typeof module!=='undefined')module.exports=api;else root.KeyRushBackup=api;
})(typeof window!=='undefined'?window:globalThis);
