(() => {
  const byId=id=>document.getElementById(id);
  const sprint=document.querySelector('.game');sprint.id='sprint-panel';sprint.setAttribute('role','tabpanel');sprint.setAttribute('aria-labelledby','sprint-tab');
  const tabs=document.createElement('div');tabs.className='mode-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Typing mode');
  tabs.innerHTML='<button id="sprint-tab" role="tab" aria-selected="true" aria-controls="sprint-panel">01 / Sprint</button><button id="arcade-tab" role="tab" aria-selected="false" aria-controls="arcade-panel" tabindex="-1">02 / Arcade</button>';
  sprint.before(tabs);
  const panel=document.createElement('section');panel.id='arcade-panel';panel.className='game';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','arcade-tab');
  panel.innerHTML=`
    <div class="arcade-toolbar"><span class="eyebrow">ORBIT / WORD DEFENCE</span><div class="arcade-options">
    <label class="sr-only" for="a-difficulty">Arcade difficulty</label><select id="a-difficulty"><option value="easy">Easy · 5 shields</option><option value="medium" selected>Medium · 3 shields</option><option value="hard">Hard · 2 shields</option></select>
    <button id="a-sound" aria-pressed="false">Sound off</button><button id="a-effects" aria-pressed="false">Low effects</button><button id="a-pause" disabled>Pause</button></div></div>
    <div class="arcade-hud"><div><small>SCORE</small><strong id="a-score">0000</strong></div><div><small>WAVE</small><strong id="a-wave">01</strong></div><div><small>ACCURACY</small><strong id="a-accuracy">100%</strong></div><div><small>SHIELDS</small><strong id="a-shields" aria-label="3 shields">●●●</strong></div></div>
    <div class="arena" id="arena" tabindex="0" role="group" aria-label="Typing defence arena" aria-describedby="a-help">
    <canvas id="a-canvas" aria-hidden="true"></canvas><div class="enemy-labels" id="a-enemies"></div>
    <div class="arcade-overlay" id="a-overlay"><div class="eyebrow" id="a-kicker">A LITTLE PRESSURE. A LOT OF FLOW.</div><h2 id="a-title">Defend your <em>orbit.</em></h2>
    <p id="a-copy">Type the words. Clear the skies.<br>Every correct letter fires a shot. Finish a word to take down its ship.</p>
    <div class="arcade-brief" id="a-brief"><span>TYPE TO TARGET</span><span>CLEAR EACH WAVE</span><span>PROTECT YOUR SHIELDS</span></div>
    <div class="arcade-summary" id="a-summary" hidden></div><button class="arcade-primary" id="a-start">Launch game ↗</button><button class="arcade-secondary" id="a-practice" hidden>Practice missed words</button><button class="arcade-secondary" id="a-restart" hidden>Start a new run</button>
    <a class="arcade-secondary arcade-home" id="a-home" href="./" hidden>Back to home</a><span class="arcade-best" id="a-best"></span><span class="arcade-mobile">Best played with a physical keyboard.</span></div></div>
    <div class="arcade-bottom"><span id="a-message" role="status" aria-live="polite">Ready for launch.</span><span id="a-help">Type a first letter to lock on · Esc pauses</span></div>`;
  sprint.after(panel);
  const canvas=byId('a-canvas'),ctx=canvas.getContext('2d'),arena=byId('arena');
  let game=new ArcadeEngine(),active=false,sound=false,audio=null,last=0,shots=[],particles=[],flash=0,missUntil=0;
  let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const labels=new Map();const stars=Array.from({length:60},(_,i)=>({x:((i*137.5)%997)/997,y:((i*79)%479)/479,r:i%4===0?1.3:.7}));
  function bestKey(){return 'keyrush-orbit-v2-best-'+byId('a-difficulty').value;}
  function readBest(){try{return Number(localStorage.getItem(bestKey()))||0;}catch{return 0;}}
  function bestText(){byId('a-best').textContent='PERSONAL BEST / '+readBest().toLocaleString()+' PTS';}
  function beep(freq,duration=.06){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const o=audio.createOscillator(),gain=audio.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audio.currentTime);gain.gain.setValueAtTime(.035,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(gain);gain.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}catch{}}
  function hud(){byId('a-score').textContent=String(game.score).padStart(4,'0');byId('a-wave').textContent=String(Math.max(1,game.wave)).padStart(2,'0');byId('a-accuracy').textContent=game.accuracy+'%';byId('a-shields').textContent='●'.repeat(Math.max(0,game.shields))+'○'.repeat(game.maxShields-Math.max(0,game.shields));byId('a-shields').setAttribute('aria-label',game.shields+' shields');}
  function clearVisuals(){labels.forEach(el=>el.remove());labels.clear();shots=[];particles=[];flash=0;}
  function start(practice=[]){byId('a-home').hidden=true;game=new ArcadeEngine({difficulty:byId('a-difficulty').value,practice});clearVisuals();game.start();byId('a-overlay').hidden=true;byId('a-difficulty').disabled=true;byId('a-pause').disabled=false;byId('a-pause').textContent='Pause';arena.focus({preventScroll:true});panel.scrollIntoView({block:"start"});last=performance.now();hud();beep(440,.1);}
  function setOverlay({kicker,title,copy,button}){byId('a-kicker').textContent=kicker;byId('a-title').textContent=title;byId('a-copy').textContent=copy;byId('a-start').textContent=button;byId('a-overlay').hidden=false;byId('a-brief').hidden=true;}
  function pause(){if(game.status!=='playing')return;byId('a-home').hidden=true;game.pause();setOverlay({kicker:'TAKE A BREATH',title:'Your orbit can wait.',copy:'Your run is paused. Resume whenever you’re ready.',button:'Resume game ↗'});byId('a-summary').hidden=true;byId('a-practice').hidden=true;byId('a-restart').hidden=false;byId('a-pause').textContent='Resume';if(active)byId('a-start').focus({preventScroll:true});}
  function resume(){game.resume();byId('a-overlay').hidden=true;byId('a-pause').textContent='Pause';last=performance.now();arena.focus();}
  function finish(){hud();renderLabels();byId('a-home').hidden=false;
    const previous=readBest(),record=!game.practice.length&&game.score>previous;
    if(record){try{localStorage.setItem(bestKey(),String(game.score));}catch{}}
    setOverlay({kicker:game.practice.length?'PRACTICE COMPLETE':record?'NEW PERSONAL BEST':'RUN COMPLETE',title:record?'A new high orbit.':'Every run builds rhythm.',copy:game.missed.size?'Words to revisit: '+[...game.missed].slice(0,6).join(', ')+'.':'Great focus. Launch again and see how far you can go.',button:'Play again ↗'});
    byId('a-summary').replaceChildren();
    for(const [value,label] of [[game.score,'score'],[game.wpm,'WPM'],[game.accuracy+'%','accuracy'],[game.destroyed,'words cleared']]){const d=document.createElement('div'),v=document.createElement('strong'),l=document.createElement('small');v.textContent=value;l.textContent=label;d.append(v,l);byId('a-summary').append(d);}
    byId('a-summary').hidden=false;byId('a-practice').hidden=game.missed.size===0;byId('a-restart').hidden=true;byId('a-difficulty').disabled=false;byId('a-pause').disabled=true;byId('a-message').textContent='Wave '+game.wave+' reached · Best streak: '+game.bestCombo+' words';bestText();byId('a-start').focus();
  }
  function changeMode(arcade){if(arcade)document.dispatchEvent(new Event('keyrush:arcade'));active=arcade;sprint.hidden=arcade;panel.hidden=!arcade;byId('sprint-tab').setAttribute('aria-selected',String(!arcade));byId('arcade-tab').setAttribute('aria-selected',String(arcade));byId('sprint-tab').tabIndex=arcade?-1:0;byId('arcade-tab').tabIndex=arcade?0:-1;document.querySelector('.mode-label').innerHTML=arcade?'<span>02</span> / ARCADE SURVIVAL':'<span>01</span> / TIME ATTACK';document.querySelector('.intro p').textContent=arcade?'Just you, the keys, and a sky full of words.':'Just you, the keys, and the clock.';document.querySelector('.below>div:first-child').innerHTML=arcade?'<span class="key">esc</span> pause your orbit':'<span class="key">esc</span> restart your sprint';if(!arcade)pause();else{resize();last=performance.now();} }
  byId('sprint-tab').onclick=()=>changeMode(false);byId('arcade-tab').onclick=()=>changeMode(true);
  tabs.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='End'?true:e.key==='Home'?false:!active;changeMode(next);byId(next?'arcade-tab':'sprint-tab').focus();}});
  byId('a-start').onclick=()=>game.status==='paused'?resume():start();byId('a-restart').onclick=()=>start();byId('a-practice').onclick=()=>start([...game.missed]);byId('a-pause').onclick=()=>game.status==='paused'?resume():pause();
  byId('a-difficulty').onchange=()=>{bestText();if(game.status==='ready'){game=new ArcadeEngine({difficulty:byId('a-difficulty').value});hud();}};
  byId('a-sound').onclick=()=>{sound=!sound;byId('a-sound').textContent=sound?'Sound on':'Sound off';byId('a-sound').setAttribute('aria-pressed',String(sound));if(sound)beep(600);if(game.status==='playing')arena.focus({preventScroll:true});};
  function setEffects(){byId('a-effects').setAttribute('aria-pressed',String(reduced));}setEffects();byId('a-effects').onclick=()=>{reduced=!reduced;setEffects();if(game.status==='playing')arena.focus({preventScroll:true});};
  document.addEventListener('keydown',e=>{
    if(!active)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(game.status==='playing')pause();else if(game.status==='paused')resume();return;}
    if(game.status!=='playing'||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat||e.target.closest('button,select'))return;
    if(/^[a-zA-Z]$/.test(e.key)){e.preventDefault();game.type(e.key.toLowerCase());processEvents();hud();renderLabels();}
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('blur',pause);
  arena.addEventListener('pointerdown',e=>{if(!e.target.closest('button')&&game.status==='playing')arena.focus();});
  function processEvents(){for(const e of game.events.splice(0)){
    if(e.type==='shot'){shots.push({...e,life:.14});beep(600+game.correct%6*70);}
    if(e.type==='destroy'){if(!reduced)for(let i=0;i<12;i++)particles.push({x:e.x,y:e.y,dx:Math.cos(i*Math.PI/6)*.12,dy:Math.sin(i*Math.PI/6)*.15,life:.45});beep(260,.1);byId('a-message').textContent=game.combo>=5?game.combo+' word streak · '+Math.min(5,1+Math.floor(game.combo/5))+'× multiplier':'Target cleared. Keep your rhythm.';}
    if(e.type==='wave')byId('a-message').textContent=(game.practice.length?'Practice · ':'')+'Wave '+e.wave+' · Find your first target.';
    if(e.type==='miss'){missUntil=performance.now()+650;byId('a-message').textContent='Miss — keep typing the highlighted word.';beep(140,.09);}
    if(e.type==='damage'){flash=.18;beep(100,.18);byId('a-message').textContent='Shield lost. You have '+game.shields+' remaining.';}
    if(e.type==='over')finish();
  }}
  function renderLabels(){const ids=new Set(game.enemies.map(e=>e.id));for(const [id,node] of labels)if(!ids.has(id)){node.remove();labels.delete(id);}
    for(const e of game.enemies){let node=labels.get(e.id);if(!node){node=document.createElement('div');node.className='enemy-word';labels.set(e.id,node);byId('a-enemies').append(node);}node.classList.toggle('target',e.id===game.target);node.style.left=(e.x*100)+'%';node.style.top=(e.y*100+7)+'%';if(node.dataset.typed===String(e.typed))continue;node.dataset.typed=String(e.typed);const typed=document.createElement('b');typed.textContent=e.word.slice(0,e.typed);const next=document.createElement('span');next.className=e.id===game.target?'next-letter':'';next.textContent=e.word[e.typed]||'';node.replaceChildren(typed,next,document.createTextNode(e.word.slice(e.typed+1)));}
  }
  let width=800,height=480;
  function resize(){if(!active)return;const rect=arena.getBoundingClientRect();width=rect.width;height=rect.height;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);draw(0);}
  new ResizeObserver(resize).observe(arena);
  function ship(x,y,size,color,enemy=false){ctx.save();ctx.translate(x,y);if(enemy)ctx.rotate(Math.PI);ctx.strokeStyle=color;ctx.fillStyle=enemy?'#243321':'#c5f66a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.68,size*.6);ctx.lineTo(0,size*.25);ctx.lineTo(-size*.68,size*.6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
  function draw(dt){ctx.clearRect(0,0,width,height);ctx.fillStyle='#10170f';ctx.fillRect(0,0,width,height);
    const gradient=ctx.createRadialGradient(width/2,height,0,width/2,height,width*.65);gradient.addColorStop(0,'#26391c');gradient.addColorStop(1,'#10170f');ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
    for(const s of stars){ctx.fillStyle=s.r>1?'#718662':'#3c4c34';ctx.beginPath();ctx.arc(s.x*width,s.y*height,s.r,0,Math.PI*2);ctx.fill();}
    ctx.strokeStyle='#3b512e';ctx.setLineDash([3,9]);ctx.beginPath();ctx.moveTo(20,height*.94);ctx.lineTo(width-20,height*.94);ctx.stroke();ctx.setLineDash([]);
    for(const e of game.enemies)ship(e.x*width,e.y*height,13,e.id===game.target?'#c5f66a':'#8fa17c',true);
    ship(width/2,height*.94,19,'#d7ff97');ctx.fillStyle='#c5f66a';ctx.fillRect(width/2-2,height*.94+16,4,reduced?5:8+Math.sin(performance.now()/70)*3);
    for(const s of shots){ctx.strokeStyle='#c5f66a';ctx.globalAlpha=Math.max(0,s.life/.14);ctx.lineWidth=reduced?1:2;ctx.beginPath();ctx.moveTo(width/2,height*.91);ctx.lineTo(s.x*width,s.y*height);ctx.stroke();s.life-=dt;}ctx.globalAlpha=1;shots=shots.filter(s=>s.life>0);
    for(const p of particles){p.x+=p.dx*dt;p.y+=p.dy*dt;p.life-=dt;ctx.globalAlpha=Math.max(0,p.life/.45);ctx.fillStyle='#c5f66a';ctx.fillRect(p.x*width,p.y*height,3,3);}ctx.globalAlpha=1;particles=particles.filter(p=>p.life>0);
    if(flash>0){if(!reduced){ctx.fillStyle='#ff797919';ctx.fillRect(0,0,width,height);}flash-=dt;}
    if(performance.now()<missUntil){ctx.strokeStyle='#e5a38b';ctx.lineWidth=2;ctx.strokeRect(1,1,width-2,height-2);}
  }
  function frame(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(active){game.update(dt);processEvents();if(game.status==='playing'){hud();renderLabels();}draw(game.status==='playing'?dt:0);}requestAnimationFrame(frame);}bestText();hud();requestAnimationFrame(frame);
})();
