(function(root){
  'use strict';
  const lessons=[
    {id:'anchors',title:'Find F & J',keys:'fj',kind:'single',description:'Feel the raised bumps on F and J. Rest your left index finger on F and your right index finger on J.'},
    {id:'middle',title:'Add D & K',keys:'dfjk',kind:'single',description:'Your middle fingers rest on D and K. Keep your index fingers close to F and J.'},
    {id:'ring',title:'Add S & L',keys:'sdfjkl',kind:'single',description:'Use your left ring finger for S and your right ring finger for L. Move only the finger you need.'},
    {id:'pinky',title:'Add A & ;',keys:'asdfjkl;',kind:'single',description:'Your little fingers rest on A and semicolon (;). Keep your touch light and return to the home row.'},
    {id:'reach',title:'Reach for G & H',keys:'asdfghjkl;',kind:'single',description:'Reach from F to G with your left index finger, and from J to H with your right. Return to F and J after each reach.'},
    {id:'pairs',title:'Two-key rhythm',keys:'asdfghjkl;',kind:'pairs',description:'Connect two letters, then press Space with either thumb. Take your time between groups.'},
    {id:'triples',title:'Three-key flow',keys:'asdfghjkl;',kind:'triples',description:'Type each three-letter group smoothly. Use either thumb for Space and keep your eyes on the screen.'},
    {id:'words',title:'Your first words',keys:'asdfghjkl',kind:'words',description:'Put the home row to work in real words. Accuracy comes first; there is no timer to race.'}
  ];
  lessons.forEach(lesson=>lesson.section="Home Row");
  lessons.push(...[
  {
    "id": "upper-index",
    "title": "Reach for R & U",
    "keys": "asdfghjkl;ru",
    "kind": "single",
    "description": "Use your index fingers to reach from F to R and J to U, then return to the home row.",
    "section": "Upper Row"
  },
  {
    "id": "upper-middle",
    "title": "Add E & I",
    "keys": "asdfghjkl;ruei",
    "kind": "single",
    "description": "Reach up to E with your left middle finger and I with your right middle finger. Return to D and K.",
    "section": "Upper Row"
  },
  {
    "id": "upper-ring",
    "title": "Add W & O",
    "keys": "asdfghjkl;rueiwo",
    "kind": "single",
    "description": "Use your left ring finger for W and your right ring finger for O. Return to S and L after each reach.",
    "section": "Upper Row"
  },
  {
    "id": "upper-pinky",
    "title": "Add Q & P",
    "keys": "asdfghjkl;rueiwoqp",
    "kind": "single",
    "description": "Reach to Q with your left little finger and P with your right little finger. Keep your hands relaxed.",
    "section": "Upper Row"
  },
  {
    "id": "upper-center",
    "title": "Add T & Y",
    "keys": "asdfghjkl;qwertyuiop",
    "kind": "single",
    "description": "Reach to T with your left index finger and Y with your right index finger. Return to F and J.",
    "section": "Upper Row"
  },
  {
    "id": "upper-pairs",
    "title": "Upper-row rhythm",
    "keys": "asdfghjkl;qwertyuiop",
    "kind": "pairs",
    "description": "Connect the upper and home rows in two-key groups. Use a thumb for Space.",
    "section": "Upper Row"
  },
  {
    "id": "upper-triples",
    "title": "Upper-row flow",
    "keys": "asdfghjkl;qwertyuiop",
    "kind": "triples",
    "description": "Practice three-key groups across the upper and home rows. Keep your wrists relaxed.",
    "section": "Upper Row"
  },
  {
    "id": "upper-words",
    "title": "Words across two rows",
    "keys": "asdfghjklqwertyuiop",
    "kind": "words",
    "description": "Use the upper and home rows to type real words. Return your fingers to their home positions.",
    "section": "Upper Row"
  },
  {
    "id": "lower-index",
    "title": "Reach for V & M",
    "keys": "asdfghjkl;qwertyuiopvm",
    "kind": "single",
    "description": "Reach down to V with your left index finger and M with your right index finger. Return to F and J.",
    "section": "Lower Row"
  },
  {
    "id": "lower-middle",
    "title": "Add C & comma",
    "keys": "asdfghjkl;qwertyuiopvmc,",
    "kind": "single",
    "description": "Use your left middle finger for C and your right middle finger for comma (,). Return to D and K.",
    "section": "Lower Row"
  },
  {
    "id": "lower-ring",
    "title": "Add X & period",
    "keys": "asdfghjkl;qwertyuiopvmc,x.",
    "kind": "single",
    "description": "Reach to X with your left ring finger and period (.) with your right ring finger. Return to S and L.",
    "section": "Lower Row"
  },
  {
    "id": "lower-pinky",
    "title": "Add Z",
    "keys": "asdfghjkl;qwertyuiopvmc,x.z",
    "kind": "single",
    "description": "Reach down to Z with your left little finger, then return to A. Keep the other fingers near their home keys.",
    "section": "Lower Row"
  },
  {
    "id": "lower-center",
    "title": "Add B & N",
    "keys": "asdfghjkl;qwertyuiopzxcvbnm,.",
    "kind": "single",
    "description": "Use your left index finger for B and your right index finger for N. Return to F and J after each reach.",
    "section": "Lower Row"
  },
  {
    "id": "lower-pairs",
    "title": "Full-keyboard rhythm",
    "keys": "asdfghjkl;qwertyuiopzxcvbnm,.",
    "kind": "pairs",
    "description": "Link all three rows in two-key groups, including comma and period. Press Space between groups.",
    "section": "Lower Row"
  },
  {
    "id": "lower-triples",
    "title": "Full-keyboard flow",
    "keys": "asdfghjkl;qwertyuiopzxcvbnm,.",
    "kind": "triples",
    "description": "Build a steady rhythm across all three rows. Type punctuation as shown and use a thumb for Space.",
    "section": "Lower Row"
  },
  {
    "id": "lower-words",
    "title": "Words across three rows",
    "keys": "asdfghjklqwertyuiopzxcvbnm",
    "kind": "words",
    "description": "Bring all the letter keys together in real words. Focus on accuracy and a comfortable rhythm.",
    "section": "Lower Row"
  }
]);
  const checkpoints=[
    {after:'words',id:'home-review',title:'Home-row review',keys:'asdfghjkl;',section:'Home Row',description:'Revisit the home row with familiar words and mixed key groups. Repeat this checkpoint after a break to see what you remember.'},
    {after:'upper-words',id:'upper-review',title:'Two-row review',keys:'asdfghjkl;qwertyuiop',section:'Upper Row',description:'Mix the home and upper rows in familiar words and key groups. Return after a break for another accuracy check.'},
    {after:'lower-words',id:'lower-review',title:'Full-keyboard review',keys:'asdfghjkl;qwertyuiopzxcvbnm,.',section:'Lower Row',description:'Review all three rows, including comma, period, and semicolon. Take your time with familiar words and mixed groups.'}
  ];
  for(const {after,...checkpoint} of checkpoints){
    const index=lessons.findIndex(lesson=>lesson.id===after);
    lessons.splice(index+1,0,{...checkpoint,kind:'review'});
  }
  const letters='abcdefghijklmnopqrstuvwxyz',basic=letters+';,.',rightCaps='YUIOPHJKLNM',leftCaps='QWERTASDFGZXCVB';
  const caps=basic+letters.toUpperCase(),digits='1234567890',punctuation="'/?!:\"-",full=caps+digits+punctuation;
  const extra=(id,title,section,keys,format,description,options={})=>({id,title,section,keys,kind:'extended',format,description,...options});
  lessons.push(
    extra('caps-left-shift','Left Shift + right-hand letters','Capitals',basic+rightCaps,'keys','Hold Left Shift with your left little finger while your right hand types a capital. Release Shift for lowercase letters. Keep Caps Lock off.',{focusKeys:rightCaps}),
    extra('caps-right-shift','Right Shift + left-hand letters','Capitals',caps,'keys','Hold Right Shift with your right little finger while your left hand types a capital. Use the Shift key opposite the letter hand.',{focusKeys:leftCaps}),
    extra('caps-words','Names and capitalized words','Capitals',caps,'words','Use the opposite Shift key for the first letter, then release it for the remaining lowercase letters.',{samples:['Maya','Arun','Friday','June','India','Hello','Thank','You','Practice','KeyRush','London','April','Music','River','Monday','Typing']}),
    extra('caps-sentences','Start a sentence','Capitals',caps,'sentences','Begin each sentence with a capital. Type the periods, commas, and spaces exactly as shown.',{samples:['Maya reads by the window.','The river is calm today.','Practice slowly, then rest.','June brings warm days.','We learn a little every day.','Keep your hands relaxed.','Arun brings a blue notebook.','Friday is a good day to practice.']}),
    extra('numbers-left','Left-hand numbers','Numbers',caps+'12345','keys','Reach to 1 with your left little finger, 2 with your ring finger, 3 with your middle finger, and 4 or 5 with your index finger. Return to the home row.',{focusKeys:'12345'}),
    extra('numbers-right','Right-hand numbers','Numbers',caps+digits,'keys','Reach to 6 or 7 with your right index finger, 8 with your middle finger, 9 with your ring finger, and 0 with your little finger. Use the top number row.',{focusKeys:'67890'}),
    extra('numbers-rhythm','Number rhythm','Numbers',caps+digits,'groups','Connect the number keys in short groups. Use a thumb for Space between groups and return to the home row.',{focusKeys:digits}),
    extra('numbers-everyday','Numbers in everyday text','Numbers',caps+digits,'sentences','Mix numbers with familiar words. Type decimal points and spaces carefully; these examples use the top number row.',{samples:['Read page 24.','Room 305 is ready.','We have 12 apples and 8 pears.','The total is 42.50.','Meet at 8.30 in room 10.','Practice for 15 minutes.','The year is 2026.','There are 7 days in a week.']}),
    extra('punctuation-apostrophe','Add the apostrophe','Punctuation',caps+digits+"'",'keys','On a US QWERTY keyboard, reach to the apostrophe with your right little finger, then return to semicolon. No Shift is needed.',{focusKeys:"'"}),
    extra('punctuation-question','Slash and question mark','Punctuation',caps+digits+"'/?",'keys','Use your right little finger for slash. Hold Left Shift with that same slash key for a question mark, then release Shift.',{focusKeys:'/?'}),
    extra('punctuation-emphasis','Exclamation and colon','Punctuation',caps+digits+"'/?!:",'keys','For !, hold Right Shift and press 1 with your left little finger. For colon, hold Left Shift and press semicolon with your right little finger.',{focusKeys:'!:'}),
    extra('punctuation-quotes','Quotes and hyphens','Punctuation',full,'keys','For a double quote, hold Left Shift and press apostrophe with your right little finger. For a hyphen, reach to the key beside 0 without Shift.',{focusKeys:'"-'}),
    extra('punctuation-review','Punctuation in context','Punctuation',full,'review','Bring punctuation into everyday text. Use the opposite Shift key for shifted symbols. Follow the US QWERTY finger guide.',{coverageKeys:punctuation,samples:["Don't rush; take your time.",'Are you ready? Yes!','Note: practice for 10 minutes.','Type "Hello" with care.','Read pages 12-15.','The date is 10/26/2026.','It is Maya\'s blue notebook.']}),
    extra('everyday-sentences','Short sentences','Everyday Typing',full,'sentences','Combine capitals, punctuation, and comfortable spacing. There is no timer; aim for a steady, accurate rhythm.',{samples:['Good morning! How are you?','Maya said, "See you on Friday."',"Don't forget your blue notebook.",'The shop opens at 9.30.','Read the note, then close the book.','Small steps make a difference.','Is this your first visit? Welcome!','We packed lunch; the walk was long.']}),
    extra('everyday-numbers','Words, dates and numbers','Everyday Typing',full,'sentences','Practice numbers inside complete sentences. Use the exact date format and punctuation displayed.',{samples:['The meeting is at 10:30 in room 204.','Read pages 15-20 before Friday.','The total is 125.75 for 3 items.','Write the date: 10/26/2026.','We need 4 pens, 2 books, and 1 bag.','Please call before 17:00.','The 7-day course starts on Monday.','Practice 5 times, then take a break.']}),
    extra('everyday-review','Complete typing review','Everyday Typing',full,'review','Review letters, capitals, digits, and all the punctuation introduced here. Finish the short sentences and mixed key groups at your own pace.',{samples:['Good morning, Maya! Are you ready?','The meeting is on 10/26/2026 at 9:30.','Read pages 12-15, then write "Done".',"Don't rush; accuracy comes first.",'We bought 3 books for 42.50.']})
  );
  const newKeys={anchors:'fj',middle:'dk',ring:'sl',pinky:'a;',reach:'gh',
    'upper-index':'ru','upper-middle':'ei','upper-ring':'wo','upper-pinky':'qp','upper-center':'ty',
    'lower-index':'vm','lower-middle':'c,','lower-ring':'x.','lower-pinky':'z','lower-center':'bn'};
  const homeKeys={g:'f',h:'j',q:'a',w:'s',e:'d',r:'f',t:'f',y:'j',u:'j',i:'k',o:'l',p:';',
    z:'a',x:'s',c:'d',v:'f',b:'f',n:'j',m:'j',',':'k','.':'l'};
  for(const lesson of lessons)if(lesson.kind==='single'){
    lesson.focusKeys=newKeys[lesson.id];
    lesson.returns=Object.fromEntries([...lesson.focusKeys].filter(key=>homeKeys[key]).map(key=>[key,homeKeys[key]]));
  }
  const fingers={a:'Left little finger',s:'Left ring finger',d:'Left middle finger',f:'Left index finger',g:'Left index finger',h:'Right index finger',j:'Right index finger',k:'Right middle finger',l:'Right ring finger',';':'Right little finger',' ':'Either thumb'};
  Object.assign(fingers,{q:'Left little finger',w:'Left ring finger',e:'Left middle finger',r:'Left index finger',t:'Left index finger',y:'Right index finger',u:'Right index finger',i:'Right middle finger',o:'Right ring finger',p:'Right little finger',z:'Left little finger',x:'Left ring finger',c:'Left middle finger',v:'Left index finger',b:'Left index finger',n:'Right index finger',m:'Right index finger',',':'Right middle finger','.':'Right ring finger'});
  Object.assign(fingers,{'1':'Left little finger','2':'Left ring finger','3':'Left middle finger','4':'Left index finger','5':'Left index finger','6':'Right index finger','7':'Right index finger','8':'Right middle finger','9':'Right ring finger','0':'Right little finger',"'":'Right little finger','/':'Right little finger','-':'Right little finger'});
  const shifted={'!':'1','?':'/',':':';','"':"'"};
  function baseKey(key){return shifted[key]||key.toLowerCase();}
  function shiftKey(key){return /^[A-Z]$/.test(key)||Object.hasOwn(shifted,key)?fingers[baseKey(key)].startsWith('Left')?'ShiftRight':'ShiftLeft':null;}
  for(const key of letters.toUpperCase()+Object.keys(shifted).join(''))fingers[key]=fingers[baseKey(key)]+' + '+(shiftKey(key)==='ShiftLeft'?'Left Shift':'Right Shift');
  function keyName(key){return ({' ':'Space',';':'Semicolon',',':'Comma','.':'Period',"'":'Apostrophe','/':'Slash','?':'Question mark','!':'Exclamation mark',':':'Colon','"':'Double quote','-':'Hyphen'})[key]||(/^[A-Z]$/.test(key)?'Capital '+key:key.toUpperCase());}
  const wordBank='a as add ads all ash ask dad dads dash fad fall falls flash flag flags flask glad glass had hall has jag jags lad lads lag lash sad salad shall'.split(' ');
  const upperWords='quiet write writer type your power flower paper people poetry equip equal yellow youth order water tower wider world greet ready reply early worry tire tireless'.split(' ');
  const lowerWords='zebra zero zinc maze cozy breeze buzz quiz quick box extra exact mix six next voice vivid cave move calm music moon morning name number banana brave brown cabin beach climb cloud dance dream garden journey puzzle'.split(' ');
  function reviewPrompt(lesson,weak,random){
    const keys=[...lesson.keys],out=[];
    const shuffle=items=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};
    const pick=items=>{
      const weights=items.map(item=>1+Math.min(4,[...item].reduce((sum,key)=>sum+(weak[key]||0),0)));
      let value=random()*weights.reduce((sum,weight)=>sum+weight,0);
      for(let i=0;i<items.length;i++){value-=weights[i];if(value<0)return items[i];}
      return items[items.length-1];
    };
    // Cover every introduced key, including punctuation, before adding adaptive practice.
    const coverage=shuffle([...keys]);
    for(let i=0;i<coverage.length;i+=3)out.push(coverage.slice(i,i+3).join(''));
    const words=[...new Set([...wordBank,...upperWords,...lowerWords])].filter(word=>[...word].every(key=>lesson.keys.includes(key)));
    out.push(...shuffle(words).slice(0,6));
    const difficult=keys.filter(key=>weak[key]>0).sort((a,b)=>weak[b]-weak[a]).slice(0,3);
    for(const key of difficult)out.push(key+pick(keys)+key);
    while(out.length<20){
      const width=2+Math.floor(random()*3);
      out.push(Array.from({length:width},()=>pick(keys)).join(''));
    }
    return shuffle(out).join(' ');
  }
  function focusedPrompt(lesson,weak,random){
    const focus=[...lesson.focusKeys],out=[];
    const shuffle=items=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};
    const pick=keys=>{
      const weights=keys.map(key=>1+Math.min(4,weak[key]||0));
      let value=random()*weights.reduce((sum,weight)=>sum+weight,0);
      for(let i=0;i<keys.length;i++){value-=weights[i];if(value<0)return keys[i];}
      return keys[keys.length-1];
    };
    // Reserve practice for every new key before weighting extra repetitions by mistakes.
    const direct=[];for(let i=0;i<8;i++)direct.push(focus[i%focus.length]);
    while(direct.length<16)direct.push(pick(focus));
    out.push(...shuffle(direct));
    const reaches=shuffle(Array.from({length:8},(_,i)=>focus[i%focus.length]));
    for(const key of reaches){
      if(lesson.returns[key])out.push(key,lesson.returns[key]);
      else out.push(key,key);
    }
    const review=[...lesson.keys].filter(key=>!focus.includes(key));
    const pool=review.length?review:focus,tail=shuffle([...pool]).slice(0,8);
    while(tail.length<8)tail.push(pick(pool));
    out.push(...tail);
    return out.join('');
  }
  function generate(lesson,weak={},random=Math.random){
    if(lesson.kind==='extended')return extendedPrompt(lesson,weak,random);
    if(lesson.kind==='review')return reviewPrompt(lesson,weak,random);
    if(lesson.kind==='single'&&lesson.focusKeys)return focusedPrompt(lesson,weak,random);
    let units;
    const keys=[...lesson.keys];
    if(lesson.kind==='words')units=(lesson.section==='Lower Row'?lowerWords:lesson.section==='Upper Row'?upperWords:wordBank).filter(word=>[...word].every(key=>lesson.keys.includes(key)));
    else if(lesson.kind==='single')units=keys;
    else units=keys.map((key,i)=>key+keys[(i+3)%keys.length]+(lesson.kind==='triples'?keys[(i+6)%keys.length]:''));
    const count=lesson.kind==='single'?40:lesson.kind==='words'?16:20;
    const out=[];
    // Guarantee key coverage before adding extra practice for difficult keys.
    const coverage=[...units];
    for(let i=coverage.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[coverage[i],coverage[j]]=[coverage[j],coverage[i]];}
    out.push(...coverage.slice(0,lesson.kind==='words'?8:count));
    while(out.length<count){
      const weights=units.map(unit=>1+Math.min(4,[...unit].reduce((sum,key)=>sum+(weak[key]||0),0)));
      let pick=random()*weights.reduce((a,b)=>a+b,0),chosen=units[units.length-1];
      for(let i=0;i<units.length;i++){pick-=weights[i];if(pick<0){chosen=units[i];break;}}
      out.push(chosen);
    }
    return out.join(lesson.kind==='single'?'':' ');
  }
  function extendedPrompt(lesson,weak,random){
    const shuffle=items=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};
    const pick=items=>{
      const weights=items.map(item=>1+Math.min(4,[...item].reduce((sum,key)=>sum+(weak[key]||0),0)));
      let value=random()*weights.reduce((sum,n)=>sum+n,0);
      for(let i=0;i<items.length;i++){value-=weights[i];if(value<0)return items[i];}return items.at(-1);
    };
    const focus=[...(lesson.focusKeys||'')];
    if(lesson.format==='keys'){
      const out=shuffle([...focus,...focus]);while(out.length<32)out.push(pick(focus));
      const review=[...lesson.keys].filter(key=>!focus.includes(key));while(out.length<40)out.push(pick(review));return out.join('');
    }
    if(lesson.format==='groups'){
      const coverage=shuffle([...focus]),out=[];for(let i=0;i<coverage.length;i+=3)out.push(coverage.slice(i,i+3).join(''));
      while(out.length<20)out.push(Array.from({length:3},()=>pick(focus)).join(''));return out.join(' ');
    }
    const out=[],pool=lesson.samples;
    while(out.length<(lesson.format==='words'?16:3)){
      const choices=pool.filter(sample=>sample!==out.at(-1));out.push(pick(choices));
    }
    if(lesson.format==='review'){
      const coverage=shuffle([...(lesson.coverageKeys||lesson.keys)]);
      for(let i=0;i<coverage.length;i+=4)out.push(coverage.slice(i,i+4).join(''));
    }
    return out.join(' ');
  }
  class Round{
    constructor(text){this.text=text;this.position=0;this.attempts=0;this.errors={};}
    type(key){if(this.done)return false;this.attempts++;const expected=this.next;const correct=key===expected;if(correct)this.position++;else this.errors[expected]=(this.errors[expected]||0)+1;return correct;}
    get next(){return this.text[this.position]||'';}
    get done(){return this.position===this.text.length;}
    get accuracy(){return this.attempts?this.position/this.attempts*100:100;}
  }
  function cleanProgress(raw){
    const out={last:lessons[0].id,hints:true,records:{},weak:{}};
    if(!raw||typeof raw!=='object')return out;
    if(lessons.some(l=>l.id===raw.last))out.last=raw.last;
    if(typeof raw.hints==='boolean')out.hints=raw.hints;
    for(const lesson of lessons){const r=raw.records?.[lesson.id];if(r&&typeof r==='object')out.records[lesson.id]={rounds:Number.isFinite(r.rounds)?Math.max(0,Math.floor(r.rounds)):0,passes:Number.isFinite(r.passes)?Math.min(2,Math.max(0,Math.floor(r.passes))):0,best:Number.isFinite(r.best)?Math.min(100,Math.max(0,r.best)):0};}
    for(const key of Object.keys(fingers)){const n=raw.weak?.[key];if(Number.isFinite(n)&&n>0)out.weak[key]=Math.min(100,n);}
    return out;
  }
  function complete(progress,lesson,round){
    if(!round.done)throw new Error('Finish the round before saving progress.');
    const record=progress.records[lesson.id]||{rounds:0,passes:0,best:0};
    record.rounds++;record.best=Math.max(record.best,round.accuracy);if(round.accuracy>=95)record.passes=Math.min(2,record.passes+1);
    progress.records[lesson.id]=record;
    for(const key of new Set(round.text)){const errors=round.errors[key]||0;progress.weak[key]=Math.min(100,Math.max(0,(progress.weak[key]||0)-1)+errors);}
    return record;
  }
  function recommend(raw){
    const progress=cleanProgress(raw),index=lessons.findIndex(item=>(progress.records[item.id]?.passes||0)<2);
    const next=lessons[index<0?lessons.length-1:index];
    if(index===0&&!progress.records[next.id]?.rounds)return {lessonId:next.id,reason:'Start with F and J to find your home position.'};
    if(index>=0&&progress.records[next.id]?.passes===1)return {lessonId:next.id,reason:'You have one qualifying round. Complete another at 95% accuracy to master this activity.'};
    // Only revisit practiced keys at or before the next unmastered activity.
    // Browsing a later lesson must not imply mastery of its prerequisites.
    const eligible=lessons.slice(0,index<0?lessons.length:index+1).filter(item=>item.focusKeys&&progress.records[item.id]?.rounds>0);
    const difficult=Object.entries(progress.weak).filter(([,mistakes])=>mistakes>=3).sort((a,b)=>b[1]-a[1]);
    for(const [key] of difficult){
      const practice=eligible.find(item=>item.focusKeys.includes(key));
      if(practice){
        const name=keyName(key);
        return {lessonId:practice.id,reason:name+' needs extra practice in your saved results. Revisit its focused lesson.'};
      }
    }
    if(index<0)return {lessonId:next.id,reason:'You have mastered all '+lessons.length+' activities. Keep your skills fresh with a full-keyboard review.'};
    if(progress.records[next.id]?.rounds)return {lessonId:next.id,reason:'Keep building accuracy here. Aim for two rounds at 95% or above.'};
    return {lessonId:next.id,reason:next.kind==='review'?'Check the keys learned so far before moving on.':'This is the next activity in your learning path.'};
  }
  const api={lessons,fingers,baseKey,shiftKey,keyName,generate,Round,cleanProgress,complete,recommend};
  if(typeof module!=='undefined')module.exports=api;else root.KeyRushLearn=api;
})(typeof window!=='undefined'?window:globalThis);
