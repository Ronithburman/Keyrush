(() => {
 const $=id=>document.getElementById(id),apply=KeyRushRaceTyping.apply;
 const panel=document.createElement('section');panel.id='race-panel';panel.className='game race';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','race-tab');
 panel.innerHTML=`<div class="race-header"><div><span class="eyebrow" id="r-mode-label">LIVE / MULTIPLAYER</span><h2 id="r-heading">Find your pace. Race together.</h2></div><div class="race-header-tools"><span class="race-badge" id="r-mode-badge">2–4 racers</span><button class="learn-secondary" id="r-sound" type="button" aria-label="Race sound effects" aria-pressed="true">Sound on</button></div></div>
 <div class="race-entry" id="r-entry"><p class="physical-keyboard-note">For racing, connect a physical keyboard. For on-screen typing, try <a href="#learn">Learn</a> or <a href="#sprint">Sprint</a>.</p><div class="race-garage"><div><span class="eyebrow">YOUR RIDE / LIME GT</span><p>Meet your rivals.<br>Own your lane.</p><span class="garage-caption">Accuracy is your accelerator.</span></div><img src="/race-car.webp" alt="Lime-green racing car" width="240" height="120" loading="lazy" decoding="async"></div><p class="race-note" id="r-invitation-note" hidden></p><label for="r-name">Your racing name</label><div class="race-join"><input id="r-name" maxlength="18" autocomplete="nickname" placeholder="Choose a nickname"><button class="learn-primary" id="r-join">Find a race ↗</button></div><div class="race-friend-actions"><button class="learn-secondary" id="r-create" type="button">Create friend room</button><button class="learn-secondary" id="r-solo" type="button" aria-describedby="r-solo-note">Start solo time trial</button><button class="learn-secondary" id="r-public" type="button" hidden>Find a public race instead</button></div><p class="race-note">Join as a guest · Up to 2 minutes · No signup</p><p class="race-note" id="r-solo-note">Solo time trial: one car, a 3-second countdown, and no opponent needed.</p></div>
 <div id="r-match" hidden><div class="race-statusbar"><div><strong id="r-state">Finding racers…</strong><span id="r-detail"></span></div><button class="learn-secondary" id="r-leave">Leave race</button></div><div class="circuit-labels" aria-hidden="true"><span>START GRID</span><span>NIGHT CIRCUIT / 01</span><span>FINISH</span></div><div class="race-lanes" id="r-lanes" role="region" aria-label="Live race track"></div>
 <p id="r-other-invite" class="race-invite-alert" hidden>Another friend invited you. Leave your current race to join their room.</p>
 <section id="r-friends" class="race-friends" aria-label="Friend room invitation" hidden><label for="r-invite-link">Invite your friends</label><div class="race-invite-share"><input id="r-invite-link" readonly spellcheck="false"><button class="learn-secondary" id="r-copy-invite" type="button">Copy invitation link</button></div><p class="race-note" id="r-copy-status" role="status"></p><p class="race-note">Anyone with this link can join. Up to 4 racers · Invitation valid for one hour.</p><p id="r-host-help" class="race-note"></p><button class="learn-primary" id="r-friend-start" type="button" hidden>Start race</button></section>
 <div class="race-countdown" id="r-countdown" hidden>3</div>
 <div id="r-typing" hidden><div class="race-metrics"><span><strong id="r-wpm">0</strong> WPM</span><span><strong id="r-accuracy">100%</strong> accuracy</span><span id="r-time">2:00</span></div><div id="r-track" class="race-passage" tabindex="0" role="textbox" aria-label="Race typing area" aria-multiline="false" aria-describedby="r-help r-readable"><div id="r-text" aria-hidden="true"></div></div><p id="r-readable" class="sr-only"></p><p id="r-help">Type the passage exactly. Use Backspace to fix a mistake.</p></div>
 <div id="r-warmup" hidden><label for="r-warm-input">Warm up while you wait</label><p>find your rhythm and keep a steady pace</p><input id="r-warm-input" autocomplete="off" spellcheck="false" aria-label="Warm-up typing"><small>This does not affect your race. We will bring you back when a match is ready.</small></div>
 <div id="r-empty" hidden><p>No opponent yet. Keep waiting, warm up, or race alone against the clock.</p><div class="race-friend-actions"><button class="learn-secondary" id="r-practice">Practice while waiting</button><button class="learn-secondary" id="r-solo-wait" type="button">Start a solo time trial instead</button></div></div>
 <div id="r-results" class="race-results" hidden><h3 id="r-result-title">Race complete</h3><div id="r-podium" class="race-podium" hidden></div><div id="r-standings"></div><div class="race-result-actions"><button class="learn-primary" id="r-again" aria-describedby="r-result-title r-standings">Race again ↗</button></div></div></div>
 <p class="race-message" id="r-message" role="status" aria-live="polite">Choose a name and meet your next opponents.</p><div class="race-foot">Use a physical keyboard. Switching modes leaves your race.</div>`;
 $('sprint-panel').after(panel);
 const tab=document.createElement('button');tab.id='race-tab';tab.role='tab';tab.textContent='04 / Race';tab.setAttribute('aria-controls','race-panel');tab.setAttribute('aria-selected','false');tab.tabIndex=-1;document.querySelector('.mode-tabs').append(tab);
 let session=null,state=null,local={position:0,attempts:0,mistake:0},buffer='',pending=null,busy=false,pollTimer,joining=false,leaving=false,starting=false,lastSuccess=0,receivedAt=0,selected=false,renderedPassage='',message='',previousState='',warm=false;
 let invitation=KeyRushRaceInvite.parse(location.hash);
 let sharedRoom=null;

 try{session=JSON.parse(sessionStorage.getItem('keyrush-race-session'));$('r-name').value=localStorage.getItem('keyrush-race-name')||'';}catch{}
 if(!$('r-name').value)$('r-name').value='Racer '+Math.floor(Math.random()*9000+1000);
 function note(value){if(message!==value){message=value;$('r-message').textContent=value;}}
 function setInvitation(value){
  invitation=value;
  if(selected)try{history.replaceState(null,'',value.code?'#race?room='+value.code:'#race');}catch{}
 }
 function renderEntry(){
  const hasInvitation=!!invitation.code||!!invitation.error;
  $('r-invitation-note').hidden=!hasInvitation;
  $('r-invitation-note').textContent=invitation.error||'You have been invited to a friend room. Choose a name and join when you are ready.';
  $('r-join').textContent=hasInvitation?"Join friend's room ↗":'Find a race ↗';
  $('r-join').disabled=joining||!!invitation.error;$('r-create').disabled=joining;$('r-public').disabled=joining;
  $('r-solo').disabled=joining;
  $('r-public').hidden=!hasInvitation;
 }
 function readInvitation(){invitation=KeyRushRaceInvite.parse(location.hash);renderEntry();if(state&&state.state!=='idle')render();}
 window.addEventListener('hashchange',readInvitation);
 renderEntry();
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
 async function join(kind='public'){
  if(kind==='invite'&&(!invitation.code||invitation.error)){note(invitation.error||'Ask your friend for an invitation link.');return;}
  if(joining||busy||leaving)return;void audio.unlock();joining=true;$('r-join').disabled=true;$('r-again').disabled=true;note(kind==='solo'?'Preparing your time trial…':'Finding your race…');
  try{if(!session){session=await api('session',{name:$('r-name').value});try{sessionStorage.setItem('keyrush-race-session',JSON.stringify(session));}catch{}}
   resetNetwork();const data=await api(kind==='solo'?'solo':kind==='create'?'create':'join',{name:$('r-name').value,...(kind==='invite'?{invite:invitation.code}:{})});setInvitation({code:data.invite||null,error:null});try{localStorage.setItem('keyrush-race-name',$('r-name').value);}catch{}accept(data);schedule(700);
  }catch(error){if(error.status===401){session=null;try{sessionStorage.removeItem('keyrush-race-session');}catch{}}note(error.message||'Unable to connect. Please try again.');}
  finally{joining=false;renderEntry();$('r-again').disabled=false;}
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
  const hadTypingFocus=document.activeElement===$('r-track');
  previousState=state?.state||'';state=data;receivedAt=performance.now();lastSuccess=receivedAt;
  if(selected&&data.invite&&!invitation.code&&!invitation.error)setInvitation({code:data.invite,error:null});
  const record=KeyRushRaceTyping.resultRecord(data);if(record)KeyRushProgress.record(record);
  if(data.passage){local=apply({position:data.position,attempts:data.attempts,mistake:data.mistake},(pending?.chars||'')+buffer,data.passage);}
  render();updateAudio();
  if(selected&&hadTypingFocus&&data.state==='finished'&&previousState!=='finished')$('r-again').focus({preventScroll:true});
  if(selected&&data.state==='racing'&&previousState!=='racing'&&!data.left){$('r-track').focus({preventScroll:true});document.querySelector('.race-statusbar').scrollIntoView({block:'start'});}
 }
 function render(){
  renderEntry();
  const solo=!!state?.solo&&state.state!=='idle';
  $('r-mode-label').textContent=solo?'SOLO / TIME TRIAL':'LIVE / MULTIPLAYER';
  $('r-mode-badge').textContent=solo?'Solo time trial':'2–4 racers';
  $('r-heading').textContent=solo?'Beat the clock. Find your pace.':'Find your pace. Race together.';
  const inRoom=state&&state.state!=='idle';$('r-entry').hidden=!!inRoom;$('r-match').hidden=!inRoom;if(!inRoom)return;
  const status=state.left?'left':state.state;
  const labels={waiting:'Finding your opponents',countdown:'Racers ready',racing:'Race in progress',finished:'Race complete',left:'You left the race'};
  const live=state.racers.filter(r=>!r.left).length;
  $('r-state').textContent=solo?(status==='countdown'?'Time trial ready':status==='racing'?'Solo time trial':status==='finished'?'Time trial complete':labels[status]):status==='waiting'&&state.invite?'Friend room lobby':labels[status];
  $('r-detail').textContent=solo?(status==='countdown'?'Your time trial starts after the countdown.':status==='racing'?'Finish the passage before the two-minute limit.':''):status==='waiting'?(state.invite?(state.inviteExpired?'Invitation expired. Leave this room to create a new one.':live+'/4 racers joined. '+(state.host?'Start when your friends are ready.':'The host will start the race.')):'You are in the public queue.'):status==='countdown'?'Everyone gets the same passage at the start.':status==='racing'?'Keep a steady rhythm.':'';
  $('r-other-invite').hidden=!(invitation.error||(invitation.code&&invitation.code!==state.invite));
  $('r-other-invite').textContent=invitation.error?'This invitation is invalid. You are still in your current race.':'Another friend invited you. Leave your current race to join their room.';
  $('r-friends').hidden=!state.invite||!['waiting','countdown'].includes(status)||state.inviteExpired;
  if(state.invite){
   if(sharedRoom!==state.room){sharedRoom=state.room;$('r-copy-status').textContent='';}
   $('r-invite-link').value=KeyRushRaceInvite.url(location.href,state.invite);
   $('r-host-help').textContent=state.host?'You are the host. Start with at least 2 racers when everyone is ready.':'Waiting for the host to start. You can share the invitation with more friends.';
  }
  $('r-friend-start').hidden=!state.host||status!=='waiting';$('r-friend-start').disabled=starting||live<2||state.inviteExpired;
  $('r-again').textContent=solo?'Try another time trial ↗':state.invite?'Create another friend room ↗':'Race again ↗';
  $('r-empty').hidden=status!=='waiting'||Date.now()-state.joined<15000||!!state.invite&&live>=2;
  $('r-typing').hidden=status!=='racing';$('r-countdown').hidden=status!=='countdown';$('r-results').hidden=!['finished','left'].includes(status);
  $('r-warmup').hidden=!(warm&&status==='waiting');
  KeyRushRaceVisuals.render(state);KeyRushRaceVisuals.lights(state,now());
  if(state.passage&&renderedPassage!==state.passage){renderedPassage=state.passage;$('r-readable').textContent='Passage to type: '+state.passage;$('r-text').replaceChildren();for(const c of state.passage){const span=document.createElement('span');span.textContent=c;$('r-text').append(span);}}
  paint();
  if(status==='finished'||status==='left'){
   KeyRushRaceVisuals.podium(state);
   const me=state.racers.find(r=>r.id===state.self);$('r-result-title').textContent=status==='left'?'Connection lost. Join another race.':solo?(me?.finished?'Time trial complete.':'Time limit reached.'):me?.rank===1?'First across the line.':'Every race builds rhythm.';
   $('r-standings').replaceChildren();for(const r of state.racers){const row=document.createElement('div');row.className='race-standing';const name=document.createElement('strong'),stats=document.createElement('span');name.textContent=(solo?'':r.rank?'#'+r.rank+' · ':'— · ')+r.name+(r.id===state.self?' (you)':'');stats.textContent=r.left?'Left race':r.finished?r.wpm+' WPM · '+r.accuracy+'% · '+(r.time/1000).toFixed(1)+'s':r.wpm+' WPM · '+r.accuracy+'% · '+(solo?Math.floor(r.position/state.length*100)+'% completed · ':'')+'Time limit';row.append(name,stats);$('r-standings').append(row);}note(status==='left'?'Your connection was away for more than 15 seconds.':solo?'Solo result verified by the race server.':'Results verified by the race server. Finishes within 0.25 seconds share a place.');
  }else note(status==='waiting'?(state.invite?(state.inviteExpired?'This invitation expired. Leave the room to create a new one.':'Share your invitation. The host starts when everyone is ready.'):'Waiting for a real opponent. No bots.'):status==='countdown'?(solo?'Get ready. Your time trial starts in three seconds.':'Get ready. Your race starts together.'):state.racers.find(r=>r.id===state.self)?.finished?'Finished! Waiting for the other racers.':'Type accurately. Backspace fixes a mistake.');
 }
 function paint(){
  if(!state?.passage)return;const invalid=String(!!local.mistake);if($('r-track').getAttribute('aria-invalid')!==invalid)$('r-track').setAttribute('aria-invalid',invalid);KeyRushRaceVisuals.local(state,local);const spans=$('r-text').children;
  for(let i=0;i<spans.length;i++)spans[i].className=i<local.position?'correct':i===local.position?(local.mistake?'race-error':'race-cursor'):'';
  const cursor=spans[local.position];if(cursor)$('r-track').scrollTop=Math.max(0,cursor.offsetTop-$('r-text').offsetTop-50);
  $('r-accuracy').textContent=(local.attempts?Math.round(local.position/local.attempts*100):100)+'%';
  const self=state.racers.find(r=>r.id===state.self);
  $('r-wpm').textContent=self?.finished?self.wpm:Math.round(local.position/5/(Math.max(1000,now()-state.start)/60000));
 }
 async function leave(){if(leaving)return;leaving=true;audio.stop();clearTimeout(pollTimer);$('r-leave').disabled=true;
  // Let any in-flight typing update finish before releasing the room.
  while(busy||joining||starting)await new Promise(resolve=>setTimeout(resolve,50));
  try{if(session)await api('leave');const next=invitation.code&&invitation.code!==state?.invite?invitation:{code:null,error:null};state=null;setInvitation(next);resetNetwork();render();note('Race left. Ready for another?');if(selected)$('r-join').focus({preventScroll:true});}
  catch{note('Could not confirm leaving. Retry Leave race; the server also removes inactive racers after 15 seconds.');}
  finally{leaving=false;$('r-leave').disabled=false;}
 }
 async function startFriends(){
  if(starting||joining||leaving)return;starting=true;$('r-friend-start').disabled=true;void audio.unlock();
  while(busy)await new Promise(resolve=>setTimeout(resolve,50));busy=true;let error;
  try{accept(await api('start'));}catch(caught){error=caught;}
  finally{busy=false;starting=false;render();schedule();if(error)note(error.message||'Could not start this race. Please try again.');}
 }
 async function startSolo(){
  if(joining||starting||leaving)return;
  if(state&&state.state!=='idle'&&state.state!=='finished'&&!state.left){
   if(state.state!=='waiting')return;
   await leave();if(state&&state.state!=='idle')return;
  }
  await join('solo');
 }
 $('r-track').addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;void audio.unlock();
  if(e.key!=='Backspace'&&e.key.length!==1)return;e.preventDefault();
  if(e.repeat||!state?.passage||state.state!=='racing'||state.left||now()>=state.deadline||performance.now()-lastSuccess>3500||local.position>=state.length)return;
  if(buffer.length+(pending?.chars.length||0)>=75){note('Waiting for your connection to catch up…');return;}
  const key=e.key==='Backspace'?'\b':e.key,previousPosition=local.position;buffer+=key;local=apply(local,key,state.passage);if(local.position>previousPosition)throttle.record(performance.now());paint();updateAudio();if(local.position===state.length&&!busy)sync();
 });
 $('r-track').addEventListener('paste',e=>e.preventDefault());$('r-track').addEventListener('drop',e=>e.preventDefault());
 const joinChosen=()=>join(invitation.code||invitation.error?'invite':'public');
 $('r-join').onclick=joinChosen;$('r-again').onclick=()=>join(state?.solo?'solo':state?.invite?'create':'public');$('r-create').onclick=()=>join('create');$('r-public').onclick=()=>{setInvitation({code:null,error:null});renderEntry();void join('public');};$('r-leave').onclick=leave;$('r-name').addEventListener('keydown',e=>{if(e.key==='Enter')joinChosen();});
 $('r-solo').onclick=startSolo;$('r-solo-wait').onclick=startSolo;
 $('r-friend-start').onclick=startFriends;
 $('r-copy-invite').onclick=async()=>{try{await navigator.clipboard.writeText($('r-invite-link').value);$('r-copy-status').textContent='Invitation link copied. Send it to your friends.';}catch{$('r-invite-link').focus();$('r-invite-link').select();$('r-copy-status').textContent='Copy the selected invitation link and send it to your friends.';}};
 $('r-practice').onclick=()=>{warm=true;$('r-warmup').hidden=false;$('r-warm-input').focus();};
 document.addEventListener('keyrush:mode',e=>{const was=selected;selected=e.detail==='race';if(selected)readInvitation();if(!selected)audio.stop();if(was&&!selected&&state&&state.state!=='finished')leave();});
 setInterval(()=>{updateAudio();if(!state)return;KeyRushRaceVisuals.lights(state,now());if(state.state==='racing'){$('r-time').textContent=Math.max(0,Math.ceil((state.deadline-now())/1000))+'s';}if(state.state==='waiting'&&Date.now()-state.joined>15000&&(!state.invite||state.racers.filter(r=>!r.left).length<2))$('r-empty').hidden=false;},200);
 if(session){busy=true;api('tick').then(accept).catch(()=>{session=null;}).finally(()=>{busy=false;schedule();});}
})();
