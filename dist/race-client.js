(function(root){
 function apply(entry,chars,text){let {position=0,attempts=0,mistake=0}=entry;for(const c of chars){if(position===text.length)break;if(c==='\b'){if(mistake)mistake=0;else position=Math.max(0,position-1);continue;}attempts++;if(!mistake&&c===text[position])position++;else mistake=1;}return {position,attempts,mistake};}
 function resultRecord(state){
  const result=state?.racers?.find(r=>r.id===state.self);
  if(!state?.room||state.left||!result||result.left||(!result.finished&&state.state!=='finished'))return null;
  const label=state.solo?(result.finished?'Solo time trial':'Solo time trial · time limit'):(result.finished?'Finished race':'Time limit');
  return {id:'race-'+state.room+'-'+state.self,mode:'race',label,wpm:result.wpm,accuracy:result.accuracy,seconds:Number.isFinite(result.time)?result.time/1000:120};
 }
 const api={apply,resultRecord};
 if(typeof module!=='undefined')module.exports=api;else root.KeyRushRaceTyping=api;
})(typeof window!=='undefined'?window:globalThis);
