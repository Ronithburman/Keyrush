(function(root){
  'use strict';
  const key='keyrush-progress-v1',limit=500;
  function valid(r){return r&&typeof r.id==='string'&&r.id.length<=150&&['learn','sprint','arcade','race'].includes(r.mode)&&Number.isFinite(r.at)&&r.at>0&&r.at<=8640000000000000&&Number.isFinite(r.accuracy)&&r.accuracy>=0&&r.accuracy<=100&&(r.mode==='learn'&&r.wpm===null||Number.isFinite(r.wpm)&&r.wpm>=0)&&Number.isFinite(r.seconds)&&r.seconds>=0&&typeof r.label==='string'&&r.label.length<=100&&(r.mode!=='arcade'&&r.score===null||Number.isFinite(r.score)&&r.score>=0);}
  function clean(raw){return Array.isArray(raw)?[...new Map(raw.filter(valid).map(r=>[r.id,r])).values()].sort((a,b)=>a.at-b.at).slice(-limit):[];}
  function create(storage){
    let rows=[],unsaved=[],available=true;
    function read(){try{rows=clean([...clean(JSON.parse(storage.getItem(key)||'[]')),...unsaved]);available=unsaved.length===0;}catch{available=false;}return rows.slice();}
    read();
    return {read,get available(){return available;},add(input){
      const record={id:input.id||('session-'+Date.now()+'-'+Math.random().toString(36).slice(2)),at:Date.now(),wpm:null,score:null,seconds:0,label:'',...input};
      if(!valid(record))return false;
      read();if(rows.some(r=>r.id===record.id))return false;
      rows=clean([...rows,record]);try{storage.setItem(key,JSON.stringify(rows));unsaved=[];available=true;}catch{unsaved=clean([...unsaved,record]);available=false;}
      return true;
    }};
  }
  function trend(rows,seconds){return rows.filter(r=>r.mode==='sprint'&&r.label===seconds+'s sprint').slice(-20);}
  const api={create,clean,trend};
  if(typeof module!=='undefined')module.exports=api;
  else{let storage;try{storage=root.localStorage;}catch{}const store=create(storage);root.KeyRushProgress={...api,store,record(input){const added=store.add(input);if(added)document.dispatchEvent(new CustomEvent('keyrush:progress'));return added;}};}
})(typeof window!=='undefined'?window:globalThis);
