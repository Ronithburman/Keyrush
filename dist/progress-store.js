(function(root){
  'use strict';
  const sprintContent=typeof module!=='undefined'?require('./sprint-content.js'):root.KeyRushSprintContent;
  const key='keyrush-progress-v1',limit=500;
  function valid(r){return r&&typeof r.id==='string'&&r.id.length<=150&&['learn','sprint','arcade','race'].includes(r.mode)&&Number.isFinite(r.at)&&r.at>0&&r.at<=8640000000000000&&Number.isFinite(r.accuracy)&&r.accuracy>=0&&r.accuracy<=100&&(r.mode==='learn'&&r.wpm===null||Number.isFinite(r.wpm)&&r.wpm>=0)&&Number.isFinite(r.seconds)&&r.seconds>=0&&typeof r.label==='string'&&r.label.length<=100&&(r.mode!=='arcade'&&r.score===null||Number.isFinite(r.score)&&r.score>=0);}
  function clean(raw){return Array.isArray(raw)?[...new Map(raw.filter(valid).map(r=>[r.id,r])).values()].sort((a,b)=>a.at-b.at).slice(-limit):[];}
  function create(storage){
    let rows=[],unsaved=[],available=true;
    function read(){try{rows=clean([...clean(JSON.parse(storage.getItem(key)||'[]')),...unsaved]);available=unsaved.length===0;}catch{available=false;}return rows.slice();}
    read();
    return {read,reload(){
      try{const saved=clean(JSON.parse(storage.getItem(key)||'[]')),ids=new Set(saved.map(row=>row.id));unsaved=unsaved.filter(row=>!ids.has(row.id));rows=clean([...saved,...unsaved]);available=unsaved.length===0;}catch{available=false;}
      return rows.slice();
    },get available(){return available;},add(input){
      const record={id:input.id||('session-'+Date.now()+'-'+Math.random().toString(36).slice(2)),at:Date.now(),wpm:null,score:null,seconds:0,label:'',...input};
      if(!valid(record))return false;
      read();if(rows.some(r=>r.id===record.id))return false;
      rows=clean([...rows,record]);try{storage.setItem(key,JSON.stringify(rows));unsaved=[];available=true;}catch{unsaved=clean([...unsaved,record]);available=false;}
      return true;
    }};
  }
  function trend(rows,seconds,category='words'){return rows.filter(r=>r.mode==='sprint'&&r.label===sprintContent.label(seconds,category)).slice(-20);}
  function insights(rows,seconds=30,now=Date.now(),category='words'){
    const saved=clean(rows).filter(r=>r.at<=now);
    const sprints=saved.filter(r=>r.mode==='sprint'&&r.label===sprintContent.label(seconds,category)&&Math.abs(r.seconds-seconds)<=.5);
    const recent=sprints.slice(-5),earlier=sprints.slice(-10,-5);
    const median=items=>{const values=items.map(r=>r.wpm).sort((a,b)=>a-b),middle=Math.floor(values.length/2);return values.length?(values.length%2?values[middle]:(values[middle-1]+values[middle])/2):null;};
    const week=saved.filter(r=>r.at>=now-7*86400000);
    return {count:sprints.length,recentCount:recent.length,medianWpm:median(recent),accuracy:recent.length?recent.reduce((sum,r)=>sum+r.accuracy,0)/recent.length:null,
      change:sprints.length>=10?median(recent)-median(earlier):null,needed:Math.max(0,10-sprints.length),
      practiceSeconds:week.reduce((sum,r)=>sum+r.seconds,0),untimedLearnRounds:week.filter(r=>r.mode==='learn'&&r.seconds===0).length};
  }
  function difficultKeys(weak={},allowed=[]){
    return allowed.filter(key=>Number.isFinite(weak[key])&&weak[key]>0).sort((a,b)=>weak[b]-weak[a]).slice(0,5);
  }
  function createPracticeTimer(now=()=>performance.now()){
    let started=false,since=null,elapsed=0;
    return {start(active=true){started=true;elapsed=0;since=active?now():null;},setActive(active){
      const time=now();if(since!==null)elapsed+=Math.max(0,time-since);
      since=started&&active?time:null;
    },finish(){this.setActive(false);started=false;return elapsed/1000;}};
  }
  const api={create,clean,trend,insights,difficultKeys,createPracticeTimer};
  if(typeof module!=='undefined')module.exports=api;
  else{let storage;try{storage=root.localStorage;}catch{}const store=create(storage);root.KeyRushProgress={...api,store,record(input){const added=store.add(input);if(added)document.dispatchEvent(new CustomEvent('keyrush:progress'));return added;}};}
})(typeof window!=='undefined'?window:globalThis);
