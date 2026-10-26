(function(root){
 'use strict';
 function createText(host,{done='correct',error='wrong',cursor='cursor',space=' '}={}){
  let target=null,nodes=[],previous='',correct=0,wrong=0;
  function reset(text){
   target=text;previous='';correct=wrong=0;nodes=[];const fragment=host.ownerDocument.createDocumentFragment();
   for(let i=0;i<text.length;i++){const node=host.ownerDocument.createElement('span');node.textContent=text[i]===' '?space:text[i];node.className=i===0?cursor:'';nodes.push(node);fragment.append(node);}
   host.replaceChildren(fragment);
  }
  return {reset,get correct(){return correct;},get wrong(){return wrong;},paint(text,value=''){
   if(text!==target)reset(text);
   let prefix=0;while(prefix<previous.length&&prefix<value.length&&previous[prefix]===value[prefix])prefix++;
   const end=Math.max(previous.length,value.length);
   for(let i=prefix;i<end;i++){
    if(i<previous.length){if(previous[i]===text[i])correct--;else wrong--;}
    if(i<value.length){if(value[i]===text[i])correct++;else wrong++;}
   }
   // Only the edited suffix and old/new cursor can need a different class.
   for(let i=prefix;i<Math.min(text.length,end+1);i++){
    const next=i<value.length?(value[i]===text[i]?done:error):i===value.length?cursor:'';
    if(nodes[i].className!==next)nodes[i].className=next;
   }
   previous=value;return {correct,wrong,cursor:nodes[value.length]||null};
  }};
 }
 function createFrameLoop({onFrame,request=callback=>root.requestAnimationFrame(callback),cancel=id=>root.cancelAnimationFrame(id)}){
  let active=false,pending=null;
  function frame(now){pending=null;if(!active)return;const again=onFrame(now);if(active&&again!==false)pending=request(frame);else active=false;}
  return {get running(){return active;},start(){if(active)return;active=true;pending=request(frame);},stop(){active=false;if(pending!==null)cancel(pending);pending=null;}};
 }
 const api={createText,createFrameLoop};if(typeof module!=='undefined')module.exports=api;else root.KeyRushRendering=api;
})(typeof window!=='undefined'?window:globalThis);
