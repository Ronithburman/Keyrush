(function(root){
 function apply(entry,chars,text){let {position=0,attempts=0,mistake=0}=entry;for(const c of chars){if(position===text.length)break;if(c==='\b'){if(mistake)mistake=0;else position=Math.max(0,position-1);continue;}attempts++;if(!mistake&&c===text[position])position++;else mistake=1;}return {position,attempts,mistake};}
 root.KeyRushRaceTyping={apply};
})(typeof window!=='undefined'?window:globalThis);
