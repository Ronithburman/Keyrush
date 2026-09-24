(() => {
 const $=id=>document.getElementById(id),apply=KeyRushRaceTyping.apply;
 const panel=document.createElement('section');panel.id='race-panel';panel.className='game race';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','race-tab');
 panel.innerHTML=`<div class="race-header"><div><span class="eyebrow">LIVE / MULTIPLAYER</span><h2>Find your pace. Race together.</h2></div><div class="race-header-tools"><span class="race-badge">2–4 racers</span><button class="learn-secondary" id="r-sound" type="button" aria-label="Race sound effects" aria-pressed="true">Sound on</button></div></div>
 <div class="race-entry" id="r-entry"><div class="race-garage"><div><span class="eyebrow">YOUR RIDE / LIME GT</span><p>Meet your rivals.<br>Own your lane.</p><span class="garage-caption">Accuracy is your accelerator.</span></div><img src="/race-car.png" alt="Lime-green racing car" width="240" height="120"></div><label for="r-name">Your racing name</label><div class="race-join"><input id="r-name" maxlength="18" autocomplete="nickname" placeholder="Choose a nickname"><button class="learn-primary" id="r-join">Find a race ↗</button></div><p class="race-note">Join as a guest · Up to 2 minutes · No signup</p></div>
 <div id="r-match" hidden><div class="race-statusbar"><div><strong id="r-state">Finding racers…</strong><span id="r-detail"></span></div><button class="learn-secondary" id="r-leave">Leave race</button></div><div class="circuit-labels" aria-hidden="true"><span>START GRID</span><span>NIGHT CIRCUIT / 01</span><span>FINISH</span></div><div class="race-lanes" id="r-lanes" role="region" aria-label="Live race track"></div>
 <div class="race-countdown" id="r-countdown" hidden>3</div>
 <div id="r-typing" hidden><div class="race-metrics"><span><strong id="r-wpm">0</strong> WPM</span><span><strong id="r-accuracy">100%</strong> accuracy</span><span id="r-time">2:00</span></div><div id="r-track" class="race-passage" tabindex="0" role="textbox" aria-label="Race typing area" aria-multiline="false" aria-describedby="r-help"><div id="r-text"></div></div><p id="r-help">Type the passage exactly. Use Backspace to fix a mistake.</p></div>
 <div id="r-warmup" hidden><label for="r-warm-input">Warm up while you wait</label><p>find your rhythm and keep a steady pace</p><input id="r-warm-input" autocomplete="off" spellcheck="false" aria-label="Warm-up typing"><small>This does not affect your race. We will bring you back when a match is ready.</small></div>
 <div id="r-empty" hidden><p>No opponent yet. Keep waiting, or warm up while we find someone.</p><button class="learn-secondary" id="r-practice">Practice while waiting</button></div>
 <div id="r-results" class="race-results" hidden><h3 id="r-result-title">Race complete</h3><div id="r-podium" class="race-podium" hidden></div><div id="r-standings"></div><div class="race-result-actions"><button class="learn-primary" id="r-again">Race again ↗</button><a class="learn-secondary" href="./">Back to home</a></div></div></div>
 <p class="race-message" id="r-message" role="status" aria-live="polite">Choose a name and meet your next opponents.</p><div class="race-foot">Use a physical keyboard. Switching modes leaves your race.</div>`;
 $('sprint-panel').after(panel);
 const tab=document.createElement('button');tab.id='race-tab';tab.role='tab';tab.textContent='04 / Race';tab.setAttribute('aria-controls','race-panel');tab.setAttribute('aria-selected','false');tab.tabIndex=-1;document.querySelector('.mode-tabs').append(tab);
 let session=null,state=null,local={position:0,attempts:0,mistake:0},buffer='',pending=null,busy=false,pollTimer,joining=false,leaving=false,lastSuccess=0,receivedAt=0,selected=false,renderedPassage='',message='',previousState='',warm=false;

 try{session=JSON.parse(sessionStorage.getItem('keyrush-race-session'));$('r-name').value=localStorage.getItem('keyrush-race-name')||'';}catch{}
 if(!$('r-name').value)$('r-name').value='Racer '+Math.floor(Math.random()*9000+1000);
 function note(value){if(message!==value){message=value;$('r-message').textContent=value;}}
 async function api(action,body={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
  try{const response=await fetch('/api/race/'+action,{method:'POST',headers:{'content-type':'application/json',...(session?{authorization:'Bearer '+session.id+':'+session.token}:{})},body:JSON.stringify(body),signal:controller.signal});const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error||'Connection interrupted.'),{status:response.status});return data;}finally{clearTimeout(timeout);}
 }
 const audio=KeyRushRaceAudio.create(),throttle=KeyRushRaceAudio.createThrottle();
 function soundButton(){$('r-sound').textContent=audio.enabled?'Sound on':'Sound off';$('r-sound').setAttribute('aria-pressed',String(audio.enabled));}
 soundButton();$('r-sound').onclick=()=>{audio.setEnabled(!audio.enabled);soundButton();};
 function updateAudio(){audio.update(state,now(),selected&&!document.hidden&&!leaving&&performance.now()-lastSuccess<3500,throttle.speed(performance.now()));}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.stop();else updateAudio();});
 window.addEventListener('pagehide',()=>audio.stop());
 const now=()=>state?state.serverNow+performance.now()-receivedAt:Date.now();
 function resetNetwork(){throttle.reset();buffer='';pending=null;local={position:0,attempts:0,mistake:0};renderedPassage='';warm=false;}
 async function join(){
  if(joining||busy||leaving)return;void audio.unlock();joining=true;$('r-join').disabled=true;$('r-again').disabled=true;note('Finding your race…');
  try{if(!session){session=await api('session',{name:$('r-name').value});try{sessionStorage.setItem('keyrush-race-session',JSON.stringify(session));}catch{}}
   resetNetwork();const data=await api('join',{name:$('r-name').value});try{localStorage.setItem('keyrush-race-name',$('r-name').value);}catch{}accept(data);schedule(700);
  }catch(error){if(error.status===401){session=null;try{sessionStorage.removeItem('keyrush-race-session');}catch{}}note(error.message||'Unable to connect. Please try again.');}
  finally{joining=false;$('r-join').disabled=false;$('r-again').disabled=false;}
 }
 function schedule(delay=700){clearTimeout(pollTimer);if(state&&state.state!=='idle'&&state.state!=='finished'&&!state.left&&!leaving)pollTimer=setTimeout(sync,delay);}
 async function sync(){
  if(busy||leaving||!session)return;busy=true;
  if(!pending&&buffer){pending={sequence:(state.sequence||0)+1,chars:buffer};buffer='';}
  try{const data=await api('tick',pending||{});if(pending&&data.sequence>=pending.sequence)pending=null;accept(data);}
  catch(error){if(error.status===401){session=null;state=null;resetNetwork();render();note('Your guest session expired. Find a race to rejoin.');}
   else if(error.status===409||error.status===400){pending=null;buffer='';note('Resynchronizing your typing…');}
   else note(error.status===429?error.message:'Reconnecting… Your place is held for up to 15 seconds.');}
  finally{busy=false;schedule(performance.now()-lastSuccess>3000?1500:700);}
 }
 function accept(data){
  previousState=state?.state||'';state=data;receivedAt=performance.now();lastSuccess=receivedAt;
  const result=data.racers?.find(r=>r.id===data.self);
  if(data.room&&!data.left&&result&&!result.left&&(result.finished||data.state==='finished'))KeyRushProgress.record({id:'race-'+data.room+'-'+data.self,mode:'race',label:result.finished?'Finished race':'Time limit',wpm:result.wpm,accuracy:result.accuracy,seconds:result.time!==null?result.time/1000:120});
  if(data.passage){local=apply({position:data.position,attempts:data.attempts,mistake:data.mistake},(pending?.chars||'')+buffer,data.passage);}
  render();updateAudio();
  if(selected&&data.state==='racing'&&previousState!=='racing'&&!data.left){$('r-track').focus({preventScroll:true});document.querySelector('.race-statusbar').scrollIntoView({block:'start'});}
 }
 function render(){
  const inRoom=state&&state.state!=='idle';$('r-entry').hidden=!!inRoom;$('r-match').hidden=!inRoom;if(!inRoom)return;
  const status=state.left?'left':state.state;
  const labels={waiting:'Finding your opponents',countdown:'Racers ready',racing:'Race in progress',finished:'Race complete',left:'You left the race'};
  $('r-state').textContent=labels[status];$('r-detail').textContent=status==='waiting'?'You are in the public queue.':status==='countdown'?'Everyone gets the same passage at the start.':status==='racing'?'Keep a steady rhythm.':'';
  $('r-empty').hidden=status!=='waiting'||Date.now()-state.joined<15000;
  $('r-typing').hidden=status!=='racing';$('r-countdown').hidden=status!=='countdown';$('r-results').hidden=!['finished','left'].includes(status);
  $('r-warmup').hidden=!(warm&&status==='waiting');
  KeyRushRaceVisuals.render(state);KeyRushRaceVisuals.lights(state,now());
  if(state.passage&&renderedPassage!==state.passage){renderedPassage=state.passage;$('r-text').replaceChildren();for(const c of state.passage){const span=document.createElement('span');span.textContent=c;$('r-text').append(span);}}
  paint();
  if(status==='finished'||status==='left'){
   KeyRushRaceVisuals.podium(state);
   const me=state.racers.find(r=>r.id===state.self);$('r-result-title').textContent=status==='left'?'Connection lost. Join another race.':me?.rank===1?'First across the line.':'Every race builds rhythm.';
   $('r-standings').replaceChildren();for(const r of state.racers){const row=document.createElement('div');row.className='race-standing';const name=document.createElement('strong'),stats=document.createElement('span');name.textContent=(r.rank?'#'+r.rank+' · ':'— · ')+r.name+(r.id===state.self?' (you)':'');stats.textContent=r.left?'Left race':r.finished?r.wpm+' WPM · '+r.accuracy+'% · '+(r.time/1000).toFixed(1)+'s':r.wpm+' WPM · '+r.accuracy+'% · Time limit';row.append(name,stats);$('r-standings').append(row);}note(status==='left'?'Your connection was away for more than 15 seconds.':'Results verified by the race server. Finishes within 0.25 seconds share a place.');
  }else note(status==='waiting'?'Waiting for a real opponent. No bots.':status==='countdown'?'Get ready. Your race starts together.':state.racers.find(r=>r.id===state.self)?.finished?'Finished! Waiting for the other racers.':'Type accurately. Backspace fixes a mistake.');
 }
 function paint(){
  if(!state?.passage)return;KeyRushRaceVisuals.local(state,local);const spans=$('r-text').children;
  for(let i=0;i<spans.length;i++)spans[i].className=i<local.position?'correct':i===local.position?(local.mistake?'race-error':'race-cursor'):'';
  const cursor=spans[local.position];if(cursor)$('r-track').scrollTop=Math.max(0,cursor.offsetTop-$('r-text').offsetTop-50);
  $('r-accuracy').textContent=(local.attempts?Math.round(local.position/local.attempts*100):100)+'%';
  const self=state.racers.find(r=>r.id===state.self);
  $('r-wpm').textContent=self?.finished?self.wpm:Math.round(local.position/5/(Math.max(1000,now()-state.start)/60000));
 }
 async function leave(){if(leaving)return;leaving=true;audio.stop();clearTimeout(pollTimer);$('r-leave').disabled=true;
  // Let any in-flight typing update finish before releasing the room.
  while(busy||joining)await new Promise(resolve=>setTimeout(resolve,50));
  try{if(session)await api('leave');state=null;resetNetwork();render();note('Race left. Ready for another?');}
  catch{note('Could not confirm leaving. Retry Leave race; the server also removes inactive racers after 15 seconds.');}
  finally{leaving=false;$('r-leave').disabled=false;}
 }
 $('r-track').addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;void audio.unlock();
  if(e.key!=='Backspace'&&e.key.length!==1)return;e.preventDefault();
  if(e.repeat||!state?.passage||state.state!=='racing'||state.left||now()>=state.deadline||performance.now()-lastSuccess>3500||local.position>=state.length)return;
  if(buffer.length+(pending?.chars.length||0)>=75){note('Waiting for your connection to catch up…');return;}
  const key=e.key==='Backspace'?'\b':e.key,previousPosition=local.position;buffer+=key;local=apply(local,key,state.passage);if(local.position>previousPosition)throttle.record(performance.now());paint();updateAudio();if(local.position===state.length&&!busy)sync();
 });
 $('r-track').addEventListener('paste',e=>e.preventDefault());$('r-track').addEventListener('drop',e=>e.preventDefault());
 $('r-join').onclick=join;$('r-again').onclick=join;$('r-leave').onclick=leave;$('r-name').addEventListener('keydown',e=>{if(e.key==='Enter')join();});
 $('r-practice').onclick=()=>{warm=true;$('r-warmup').hidden=false;$('r-warm-input').focus();};
 document.addEventListener('keyrush:mode',e=>{const was=selected;selected=e.detail==='race';if(!selected)audio.stop();if(was&&!selected&&state&&state.state!=='finished')leave();});
 setInterval(()=>{updateAudio();if(!state)return;KeyRushRaceVisuals.lights(state,now());if(state.state==='racing'){$('r-time').textContent=Math.max(0,Math.ceil((state.deadline-now())/1000))+'s';}if(state.state==='waiting'&&Date.now()-state.joined>15000)$('r-empty').hidden=false;},200);
 if(session){busy=true;api('tick').then(accept).catch(()=>{session=null;}).finally(()=>{busy=false;schedule();});}
})();
