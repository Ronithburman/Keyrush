(function(root){
 'use strict';
 const pattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 function mode(hash){return String(hash||'').replace(/^#/,'').split('?')[0];}
 function parse(hash){
  if(mode(hash)!=='race')return {code:null,error:null};
  const query=new URLSearchParams(String(hash).split('?').slice(1).join('?'));
  if(!query.has('room'))return {code:null,error:null};
  const code=(query.get('room')||'').toLowerCase();
  return query.getAll('room').length===1&&pattern.test(code)?{code,error:null}:{code:null,error:'This invitation link is invalid. Ask your friend for a new link, or find a public race.'};
 }
 function url(base,code){
  if(!pattern.test(code))throw Error('Invalid invitation code');
  const link=new URL(base);link.search='';link.hash='race?room='+code;return link.href;
 }
 const api={mode,parse,url};
 if(typeof module!=='undefined')module.exports=api;else root.KeyRushRaceInvite=api;
})(typeof window!=='undefined'?window:globalThis);
