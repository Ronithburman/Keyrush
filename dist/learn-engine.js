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
  const fingers={a:'Left little finger',s:'Left ring finger',d:'Left middle finger',f:'Left index finger',g:'Left index finger',h:'Right index finger',j:'Right index finger',k:'Right middle finger',l:'Right ring finger',';':'Right little finger',' ':'Either thumb'};
  const wordBank='a as add ads all ash ask dad dads dash fad fall falls flash flag flags flask glad glass had hall has jag jags lad lads lag lash sad salad shall'.split(' ');
  function generate(lesson,weak={},random=Math.random){
    let units;
    const keys=[...lesson.keys];
    if(lesson.kind==='words')units=wordBank;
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
  const api={lessons,fingers,generate,Round,cleanProgress,complete};
  if(typeof module!=='undefined')module.exports=api;else root.KeyRushLearn=api;
})(typeof window!=='undefined'?window:globalThis);
