(function(root){
  const words = ('aim arc bay sun sky fly ice jet key low map oak red sea top use van win zip calm dawn echo fast glow hope iris jade kite leaf moon nova orbit pearl quiet river solar trail unity vivid water xenon young zebra amber bloom cloud dream earth flame grace heart ivory jewel light music night ocean pulse quick radar shine spark storm titan ultra voice world yellow zenith asteroid balance crystal distant emerald feather galaxy horizon journey lantern meteor nebula planet rhythm satellite thunder universe velocity').split(' ');
  class ArcadeEngine {
    constructor({difficulty='medium',practice=[],random=Math.random}={}) {
      const modes={easy:{shields:5,speed:.03,growth:.003,interval:2.5,step:.1,floor:.8,length:4,min:3},medium:{shields:3,speed:.05,growth:.006,interval:1.8,step:.12,floor:.5,length:5,min:3},hard:{shields:2,speed:.075,growth:.008,interval:1.3,step:.1,floor:.35,length:7,min:5}};
      difficulty=({beginner:'easy',normal:'medium'})[difficulty]||difficulty;
      this.difficulty=modes[difficulty]?difficulty:'medium'; this.settings=modes[this.difficulty]; this.practice=practice; this.random=random;
      this.status='ready'; this.enemies=[]; this.events=[]; this.score=0; this.wave=0;
      this.maxShields=this.settings.shields; this.shields=this.maxShields; this.attempts=0; this.correct=0;
      this.elapsed=0; this.destroyed=0; this.combo=0; this.bestCombo=0;
      this.missed=new Set(); this.target=null; this.nextId=1; this.delay=0;
    }
    start(){this.status='playing';this.nextWave();}
    nextWave(){this.wave++;this.remaining=4+Math.min(this.wave,12);this.spawnIn=.65;this.delay=0;this.events.push({type:'wave',wave:this.wave});}
    spawn(){
      const used=new Set(this.enemies.map(e=>e.word[0]));
      const maxLength=Math.min(10,this.settings.length+Math.floor(this.wave/2));
      const minLength=Math.min(7,this.settings.min+Math.floor((this.wave-1)/3));
      let pool=this.practice.length?this.practice:words.filter(w=>w.length>=minLength&&w.length<=maxLength);
      pool=pool.filter(w=>!used.has(w[0]));
      if(!pool.length)return false;
      const word=pool[Math.floor(this.random()*pool.length)];
      const occupied=this.enemies.filter(e=>e.y<.24).map(e=>e.lane);
      let lanes=[0,1,2,3,4].filter(l=>!occupied.includes(l));
      if(!lanes.length)return false;
      const lane=lanes[Math.floor(this.random()*lanes.length)];
      this.enemies.push({id:this.nextId++,word,typed:0,lane,x:.12+lane*.19,y:.015,speed:this.settings.speed+(this.wave-1)*this.settings.growth});
      this.remaining--;return true;
    }
    update(dt){
      if(this.status!=='playing')return;
      dt=Math.max(0,Math.min(dt,.1));this.elapsed+=dt;
      if(this.delay>0){this.delay-=dt;if(this.delay<=0)this.nextWave();return;}
      this.spawnIn-=dt;
      if(this.remaining>0&&this.spawnIn<=0){const spawned=this.spawn();this.spawnIn=spawned?Math.max(this.settings.floor,this.settings.interval-(this.wave-1)*this.settings.step):.15;}
      for(const enemy of [...this.enemies]){
        enemy.y+=enemy.speed*dt;
        if(enemy.y>=.89){
          this.missed.add(enemy.word);this.enemies=this.enemies.filter(e=>e!==enemy);
          if(this.target===enemy.id)this.target=null;
          this.shields--;this.combo=0;this.events.push({type:'damage',x:enemy.x,y:enemy.y});
          if(this.shields<=0){this.status='over';this.events.push({type:'over'});return;}
        }
      }
      if(this.remaining===0&&this.enemies.length===0)this.delay=2;
    }
    type(letter){
      if(this.status!=='playing'||! /^[a-z]$/.test(letter))return;
      this.attempts++;
      let enemy=this.enemies.find(e=>e.id===this.target);
      if(!enemy){enemy=this.enemies.filter(e=>e.word[0]===letter).sort((a,b)=>b.y-a.y)[0];if(enemy)this.target=enemy.id;}
      if(!enemy||enemy.word[enemy.typed]!==letter){
        this.combo=0;if(enemy)this.missed.add(enemy.word);this.events.push({type:'miss'});return;
      }
      this.correct++;enemy.typed++;this.events.push({type:'shot',x:enemy.x,y:enemy.y});
      if(enemy.typed===enemy.word.length){
        this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);this.destroyed++;
        this.score+=enemy.word.length*10*Math.min(5,1+Math.floor(this.combo/5));
        this.events.push({type:'destroy',x:enemy.x,y:enemy.y});
        this.enemies=this.enemies.filter(e=>e!==enemy);this.target=null;
      }
    }
    pause(){if(this.status==='playing')this.status='paused';}
    resume(){if(this.status==='paused')this.status='playing';}
    get accuracy(){return this.attempts?Math.round(this.correct/this.attempts*100):100;}
    get wpm(){return this.elapsed?Math.round(this.correct/5/(this.elapsed/60)):0;}
  }
  if(typeof module!=='undefined')module.exports=ArcadeEngine;else root.ArcadeEngine=ArcadeEngine;
})(typeof window!=='undefined'?window:globalThis);
