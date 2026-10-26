(function(root){
 'use strict';
 const categories=[
  {id:'words',title:'Common words',description:'english · words'},
  {id:'sentences',title:'Sentences',description:'english · capitals & punctuation'},
  {id:'numbers',title:'Numbers & symbols',description:'digits · everyday symbols'},
  {id:'code',title:'Code',description:'JavaScript · case & symbols'}
 ];
 const words='the quick brown fox jumps over a quiet river find your own rhythm and let each small moment become something great take time to make new things with bright ideas keep moving through the world one step at a time when you feel the light on your face remember how far you have come we can build a better place from simple words and open minds every day brings another chance to begin again sky ocean forest dream focus play wonder create learn think move happy story sound clear green warm home water night star music heart'.split(' ');
 const sentences=[
  'The morning train arrived just as the sun rose over the hills.',
  'Take a slow breath, relax your hands, and find a steady rhythm.',
  'Where will the little path beside the river lead us today?',
  'A warm cup of tea waited beside the open book on the table.',
  'Small steps add up. Keep practicing, and give yourself time to improve.',
  'The garden was quiet, except for a bird singing near the gate.',
  'We packed lunch, checked the map, and set off before the rain.',
  'Please leave the blue notebook on the shelf beside the window.',
  'Every evening, Maya writes down one new thing she has learned.',
  'Can you hear the wind moving through the trees outside?',
  'The last bus turned the corner, its windows glowing in the dark.',
  'A good idea often begins with a simple question and a little curiosity.',
  'Our team worked together to turn an empty room into a reading space.',
  'The first loaf of bread came out of the oven with a golden crust.',
  'After the storm, the air smelled fresh and the streets shone in the light.',
  'There is no need to rush. Accuracy helps you build lasting confidence.',
  'I found an old photograph inside a book I had almost forgotten.',
  'What would you build if you had a free afternoon and a box of tools?',
  'Bring your jacket! The weather can change quickly near the coast.',
  'Before we left, everyone checked that the doors and windows were closed.',
  'The shop owner smiled and handed us a bag of freshly picked apples.',
  'A short walk can clear your mind and make a difficult problem feel smaller.',
  'We watched the boats return to the harbor as the sky turned orange.',
  'Learning a new skill takes patience, attention, and plenty of small attempts.'
 ];
 const numbers=['12345','67890','24680','13579','2026','08:30','17:45','3.14','42.50','100%','25%','$19.99','$250.00','12/24','2026-10-26','555-0123','7+8=15','9-4=5','6*7=42','81/9=9','(123)','[456]','#204','50&50','5<10','20>15','4:3','0.125','1,024','9,876','75%','03:15','$8.75','10+20=30','2*8=16','360','1/2','+91','99.9%','00:59'];
 const code=[
  'const score = 0;', 'let speed = 35;', 'const name = "Racer";',
  'function add(a, b) { return a + b; }', 'const total = prices.reduce((sum, price) => sum + price, 0);',
  'if (ready) { start(); }', 'for (let i = 0; i < 10; i++) { count += i; }',
  'const user = { name: "Maya", active: true };', 'const values = [1, 2, 3];',
  'const doubled = values.map(value => value * 2);', 'return items.filter(item => item.done);',
  'console.log("Hello, world!");', 'const message = `Score: ${score}`;',
  'button.addEventListener("click", reset);', 'const result = Math.max(0, score - 1);',
  'if (speed >= 60 && accuracy > 95) { celebrate(); }', 'const label = ready ? "Go" : "Wait";',
  'async function load() { return await fetch("/data"); }', 'const key = event.key.toLowerCase();',
  'while (remaining > 0) { remaining--; }'
 ];
 function category(id){return categories.find(item=>item.id===id)||categories[0];}
 function label(seconds,id='words'){const item=category(id);return seconds+'s sprint'+(item.id==='words'?'':' · '+item.title);}
 function generate(id='words',random=Math.random){
  const item=category(id),bank=item.id==='sentences'?sentences:item.id==='numbers'?numbers:item.id==='code'?code:words;
  const output=[];let previous='',length=0;
  while(item.id==='words'||item.id==='numbers'?output.length<300:length<2500){
   const value=random(),index=Number.isFinite(value)?Math.max(0,Math.min(bank.length-1,Math.floor(value*bank.length))):0;
   let next=index;while(bank[next]===previous)next=(next+1)%bank.length;
   const token=bank[next];output.push(token);length+=token.length+1;previous=token;
  }
  return output.join(' ');
 }
 function createCue(text){
  const words=[...text.matchAll(/\S+/g)];
  return function(position=0){
  position=Number.isFinite(position)?Math.max(0,position):0;
  if(!words.length||position>=text.length)return 'Practice text complete.';
  let low=0,high=words.length;while(low<high){const mid=(low+high)>>1;if(words[mid].index+words[mid][0].length<=position)low=mid+1;else high=mid;}
  const current=low;if(current===words.length)return 'Practice text complete.';
  const start=Math.floor(current/3)*3,end=Math.min(words.length-1,start+2);
  return 'Next text: '+text.slice(words[start].index,words[end].index+words[end][0].length);
  };
 }
 function cue(text,position=0){return createCue(text)(position);}
 const api={categories,category,label,generate,cue,createCue};if(typeof module!=='undefined')module.exports=api;else root.KeyRushSprintContent=api;
})(typeof window!=='undefined'?window:globalThis);
