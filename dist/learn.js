(() => {
  'use strict';
  const {lessons,fingers,baseKey,shiftKey,keyName,generate,Round,cleanProgress,complete,recommend}=KeyRushLearn;
  const $=id=>document.getElementById(id),storageKey='keyrush-learn-v1';
  let saved,storageAvailable=true;
  try{saved=JSON.parse(localStorage.getItem(storageKey));}catch{storageAvailable=false;}
  const progress=cleanProgress(saved);
  const practiceTimer=KeyRushProgress.createPracticeTimer();
  let lesson=lessons.find(l=>l.id===progress.last),round=null,running=false,currentMode='sprint';
  const panel=document.createElement('section');
  panel.id='learn-panel';panel.className='game learn';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','learn-tab');
  panel.innerHTML=`
    <div class="learn-header"><div><span class="eyebrow">KEYBOARD SKILLS / GUIDED PRACTICE</span><h2>A little practice. Lasting progress.</h2></div><div class="course-count"><strong id="l-mastered">0 / ${lessons.length}</strong><span>lessons mastered</span></div></div>
    <div class="learn-recommendation" id="l-recommendation" role="region" aria-label="Suggested practice"><div><span class="eyebrow">SUGGESTED NEXT</span><strong id="l-suggestion-title"></strong><p id="l-suggestion-reason"></p></div><button class="learn-secondary" id="l-suggestion-open" type="button" aria-describedby="l-suggestion-reason">Open suggested lesson</button></div>
    <div class="learn-layout"><aside class="lesson-sidebar"><h3>Your learning path</h3><div id="l-lessons" class="lesson-list"></div><p>Go at your own pace. Every lesson is open.</p></aside>
    <div class="lesson-main" role="region" aria-labelledby="l-title"><div class="lesson-heading"><div><span class="eyebrow" id="l-number"></span><h3 id="l-title"></h3></div><label class="hint-toggle"><input type="checkbox" id="l-hints" checked> Finger hints</label></div>
    <p class="lesson-description" id="l-description"></p>
    <div class="lesson-stats"><span><strong id="l-accuracy">—</strong> accuracy</span><span><strong id="l-count">0 / 40</strong> keys</span><span id="l-mastery">0 / 2 qualifying rounds</span></div>
    <progress id="l-progress" value="0" max="40" aria-label="Round progress"></progress>
    <div class="practice-surface" id="l-surface"><div id="l-prompt" aria-hidden="true"></div><label for="l-input" class="sr-only">Practice typing</label><input id="l-input" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="l-instruction l-feedback" disabled><span class="practice-focus">Click here to continue typing</span></div>
    <div class="practice-feedback" id="l-feedback" role="status" aria-live="polite">Start when your fingers are ready.</div>
    <div class="lesson-actions"><button class="learn-primary" id="l-start" aria-describedby="l-description l-instruction">Start lesson</button><button class="learn-secondary" id="l-next">Next lesson</button><span id="l-instruction">No timer. Aim for 95% accuracy in two rounds.</span></div>
    <div id="l-result" class="lesson-result" role="status" aria-live="polite" aria-atomic="true" hidden><h4 id="l-result-title"></h4><p id="l-result-copy"></p><div class="result-links"><button class="learn-secondary" data-mode="sprint">Build speed in Sprint ↗</button><button class="learn-secondary" data-mode="arcade">Take a break in Arcade ↗</button></div></div>
    <div class="finger-guide" id="l-guide"><div class="finger-cue"><span class="next-key" id="l-key">F</span><div><strong id="l-finger">Left index finger</strong><span>Return to the home row after each key.</span></div></div><div class="keyboard" id="l-keyboard" role="img" aria-label="US QWERTY keyboard with number, upper, home, and lower rows, punctuation and both Shift keys. Home row: A S D F G H J K L semicolon. F and J have raised bumps."></div><div class="finger-legend"><div><strong>LEFT HAND</strong><span>Q / A / Z · little · W / S / X · ring · E / D / C · middle · R / T / F / G / V / B · index</span></div><div><strong>RIGHT HAND</strong><span>Y / U / H / J / N / M · index · I / K / comma · middle · O / L / period · ring · P / ; · little</span></div></div><p class="placement-tip">Find the bumps on <b>F</b> and <b>J</b> without looking. Rest your other fingers on the home row and your thumbs over Space.</p></div>
    <p class="learn-storage" id="l-storage"></p><p class="learn-mobile">For finger-placement practice, use a physical QWERTY keyboard.</p>
    </div></div>`;
  $('sprint-panel').before(panel);
  const lessonView=KeyRushRendering.createText($('l-prompt'),{done:'done',cursor:'current',space:'␣'});
  const tab=document.createElement('button');tab.id='learn-tab';tab.role='tab';tab.textContent='01 / Learn';tab.setAttribute('aria-controls','learn-panel');tab.setAttribute('aria-selected','false');tab.tabIndex=-1;
  const tabs=document.querySelector('.mode-tabs');tabs.prepend(tab);$('sprint-tab').textContent='02 / Sprint';$('arcade-tab').textContent='03 / Arcade';
  const modes=['learn','sprint','arcade','race','progress'];
  function changeMode(mode,focusTab=false){
    if(!modes.includes(mode))mode='learn';
    const routeHash=mode==='race'&&KeyRushRaceInvite.mode(location.hash)==='race'?location.hash:'#'+mode;
    const previousFocus=document.activeElement;
    currentMode=mode;
    practiceTimer.setActive(running&&mode==='learn'&&!document.hidden);
    for(const name of modes){$(name+'-panel').hidden=name!==mode;$(name+'-tab').setAttribute('aria-selected',String(name===mode));$(name+'-tab').tabIndex=name===mode?0:-1;}
    const copy={progress:['05','PERSONAL PROGRESS','See how far your practice takes you.',''],learn:['01','GUIDED PRACTICE','Find your keys. Build your confidence.','Accuracy first. Speed will follow.'],sprint:['02','TIME ATTACK','Just you, the keys, and the clock.','restart your sprint'],race:['04','LIVE RACING','Find your rhythm. Meet your rivals.','leave your race'],arcade:['03','ARCADE SURVIVAL','Just you, the keys, and a sky full of words.','pause your orbit']}[mode];
    document.querySelector('.mode-label').innerHTML='<span>'+copy[0]+'</span> / '+copy[1];document.querySelector('.intro p').textContent=copy[2];
    document.querySelector('.below>div:first-child').innerHTML=mode==='progress'?'Every completed session counts.':mode==='learn'?'Practice at your own pace.':mode==='race'?'Backspace corrects a mistake.':'<span class="key">esc</span> '+copy[3];
    document.dispatchEvent(new CustomEvent('keyrush:mode',{detail:mode}));
    try{history.replaceState(null,'',routeHash);}catch{}
    if(focusTab||previousFocus?.closest('[role=tabpanel]')?.hidden)$(mode+'-tab').focus({preventScroll:true});
  }
  $('skip-to-practice').onclick=event=>{event.preventDefault();$(currentMode+'-tab').focus();tabs.scrollIntoView({block:'start'});};
  modes.forEach(mode=>$(mode+'-tab').onclick=()=>changeMode(mode));
  tabs.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();let i=modes.indexOf(currentMode);i=e.key==='Home'?0:e.key==='End'?modes.length-1:(i+(e.key==='ArrowRight'?1:modes.length-1))%modes.length;changeMode(modes[i],true);});
  panel.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>changeMode(button.dataset.mode,true));
  window.addEventListener('hashchange',()=>changeMode(KeyRushRaceInvite.mode(location.hash)));
  document.addEventListener('visibilitychange',()=>practiceTimer.setActive(running&&currentMode==='learn'&&!document.hidden));
  document.addEventListener('keyrush:backup-restored',event=>{
    Object.assign(progress,cleanProgress(event.detail.learn));
    selectLesson(lessons.find(item=>item.id===progress.last));
  });
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(progress));storageAvailable=true;}catch{storageAvailable=false;}$('l-storage').textContent=storageAvailable?'Progress saved in this browser. No account needed.':'Progress is available for this visit only. Browser storage is unavailable.';}
  const expandedSections=new Set([lesson.section]);
  function renderSuggestion(){
    const suggestion=recommend(progress),item=lessons.find(l=>l.id===suggestion.lessonId);
    $('l-recommendation').hidden=running;
    $('l-suggestion-title').textContent=item.title;
    $('l-suggestion-reason').textContent=suggestion.reason;
    $('l-suggestion-open').onclick=()=>{selectLesson(item);$('l-start').focus({preventScroll:true});panel.querySelector('.lesson-heading').scrollIntoView({block:'start'});};
  }
  function renderPath(expandSection){
    for(const group of $('l-lessons').querySelectorAll('details')){
      if(group.open)expandedSections.add(group.dataset.section);else expandedSections.delete(group.dataset.section);
    }
    if(expandSection)expandedSections.add(expandSection);
    $('l-lessons').replaceChildren();
    let section,groupLessons;
    lessons.forEach((item,index)=>{
      if(item.section!==section){
        section=item.section;
        const group=document.createElement('details');group.className='lesson-group';group.dataset.section=section;group.open=expandedSections.has(section);
        const heading=document.createElement('summary');heading.className='lesson-section';heading.textContent=section;
        groupLessons=document.createElement('div');groupLessons.className='lesson-group-items';
        group.append(heading,groupLessons);$('l-lessons').append(group);
      }
      const record=progress.records[item.id],mastered=record?.passes>=2;
      const button=document.createElement('button');button.className='lesson-item';button.setAttribute('aria-current',String(item.id===lesson.id));
      const number=document.createElement('span');number.className='lesson-index';number.textContent=mastered?'✓':String(index+1).padStart(2,'0');
      const info=document.createElement('span'),title=document.createElement('strong'),status=document.createElement('small');title.textContent=item.title;status.textContent=mastered?'Mastered':record?.passes===1?'1 of 2 rounds at 95%':record?.rounds?'Keep practicing':item.kind==='extended'?(item.format==='keys'?'New keys':item.format==='groups'?'Number groups':item.format==='review'?'Mixed review':item.format==='words'?'Capitalized words':'Everyday text'):item.kind==='review'?'Mixed review':item.kind==='single'?'Single keys':item.kind==='words'?'Real words':item.kind==='pairs'?'Two-letter groups':'Three-letter groups';info.append(title,status);button.append(number,info);button.onclick=()=>{selectLesson(item);$('l-start').focus({preventScroll:true});panel.querySelector('.lesson-heading').scrollIntoView({block:'start'});};groupLessons.append(button);
    });
    $('l-mastered').textContent=lessons.filter(l=>progress.records[l.id]?.passes>=2).length+' / '+lessons.length;
    renderSuggestion();
  }
  const keyNodes=new Map();
  for(const row of ['1234567890-','qwertyuiop',"asdfghjkl;'",['ShiftLeft',...'zxcvbnm,./','ShiftRight'],' ']){
    const el=document.createElement('div');el.className='keyboard-row';if(row==='1234567890-')el.dataset.numbers='true';
    for(const key of row){const node=document.createElement('span');node.className='keyboard-key'+(key===' '?' space-key':'')+('fj'.includes(key)?' anchor-key':'')+(key.startsWith('Shift')?' shift-key':'');node.textContent=key===' '?'space':key.startsWith('Shift')?'Shift':key.toUpperCase();node.dataset.home=String('asdfghjkl;'.includes(key));el.append(node);keyNodes.set(key,node);}
    $('l-keyboard').append(el);
  }
  let previousGuide='';
  function updateGuide(){
    const key=round?.next||lesson.keys[0],signature=lesson.id+'|'+key+'|'+progress.hints;if(signature===previousGuide)return;previousGuide=signature;
    $('l-key').textContent=key===' '?'␣':key.toUpperCase();$('l-finger').textContent=fingers[key]||'';
    const physical=baseKey(key),shift=shiftKey(key),extended=lesson.kind==='extended';
    for(const [char,node] of keyNodes){
      const isShift=char.startsWith('Shift');node.hidden=isShift?!extended:!extended&&["'",'/','-'].includes(char);
      node.classList.toggle('learned',isShift?extended:[...lesson.keys].some(value=>baseKey(value)===char));
      node.classList.toggle('next',char===physical||char===shift);
    }
    $('l-keyboard').querySelector('[data-numbers]').hidden=![...lesson.keys].some(value=>/[0-9-]/.test(baseKey(value)));
    $('l-guide').hidden=!progress.hints;
    $('l-input').setAttribute('aria-label','Practice typing. Next key: '+keyName(key)+(progress.hints?'. '+fingers[key]:''));
  }
  function paint(){
    const {cursor:current}=lessonView.paint(round.text,round.text.slice(0,round.position));
    $('l-prompt').classList.toggle('single-keys',lesson.kind==='single'||lesson.format==='keys');
    if(current)$('l-surface').scrollTop=Math.max(0,current.offsetTop-$('l-prompt').offsetTop-45);
    $('l-count').textContent=round.position+' / '+round.text.length;$('l-accuracy').textContent=round.attempts?Math.floor(round.accuracy)+'%':'—';$('l-progress').max=round.text.length;$('l-progress').value=round.position;
    updateGuide();
  }
  function freshRound(){round=new Round(generate(lesson,progress.weak));paint();}
  function selectLesson(item){
    practiceTimer.finish();
    lesson=item;running=false;progress.last=item.id;save();renderPath(item.section);
    $('l-number').textContent='LESSON '+String(lessons.indexOf(item)+1).padStart(2,'0')+' / '+lessons.length;$('l-title').textContent=item.title;
    $('l-description').textContent=item.description+(item.focusKeys&&item.kind!=='extended'?' This round concentrates on '+[...item.focusKeys].map(keyName).join(' and ')+'.':item.kind==='review'?' Every round covers the keys learned so far and gives extra practice to keys you have missed.':'');
    $('l-mastery').textContent=(progress.records[item.id]?.passes||0)+' / 2 qualifying rounds';$('l-input').disabled=true;$('l-surface').classList.remove('running');$('l-start').textContent='Start lesson';$('l-result').hidden=true;$('l-next').disabled=lessons.indexOf(item)===lessons.length-1;
    $('l-feedback').textContent='Start when your fingers are ready.';$('l-feedback').classList.remove('mistake');freshRound();
  }
  function start(){freshRound();running=true;practiceTimer.start(currentMode==='learn'&&!document.hidden);$('l-recommendation').hidden=true;$('l-result').hidden=true;$('l-start').textContent='Restart round';$('l-input').disabled=false;$('l-input').value='';$('l-surface').classList.add('running');$('l-feedback').classList.remove('mistake');$('l-feedback').textContent=lesson.kind==='single'||lesson.format==='keys'?'Type each highlighted key. No spaces in this round.':lesson.kind==='extended'?'Type the text exactly. Press Space at each ␣ mark.':lesson.kind==='review'?'Type each word or group. Press Space at each ␣ mark.':'Type each group, then press Space at the ␣ mark.';$('l-input').focus({preventScroll:true});panel.querySelector('.lesson-heading').scrollIntoView({block:'start'});}
  function finish(){
    const seconds=practiceTimer.finish();running=false;$('l-input').disabled=true;$('l-surface').classList.remove('running');const record=complete(progress,lesson,round);save();renderPath();KeyRushProgress.record({mode:'learn',label:lesson.title,accuracy:round.accuracy,seconds});
    $('l-mastery').textContent=record.passes+' / 2 qualifying rounds';$('l-result').hidden=false;
    $('l-result-title').textContent=record.passes>=2?'Lesson mastered. Nicely done.':round.accuracy>=95?'One strong round. Keep going.':'Every careful keystroke counts.';
    const weak=Object.entries(round.errors).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([key])=>keyName(key));
    $('l-result-copy').textContent=Math.floor(round.accuracy)+'% accuracy · '+round.text.length+' keys completed. '+(record.passes>=2?'Try the next lesson or practice again.':round.accuracy>=95?'Complete another round at 95% to master this lesson.':'Try again at a comfortable pace. Aim for 95%.')+(weak.length?' Focus on '+weak.join(', ')+'; future rounds will give them extra practice.':'');
    $('l-feedback').textContent='Round complete.';$('l-start').textContent='Practice again';$('l-start').focus({preventScroll:true});
  }
  function type(key){
    if(!running||currentMode!=='learn')return;
    const expected=round.next,correct=round.type(key);
    $('l-feedback').classList.toggle('mistake',!correct);
    if(!correct)$('l-feedback').textContent='Try '+keyName(expected)+(progress.hints?' with '+fingers[expected].toLowerCase():'')+'. You can keep going.';
    else if($('l-feedback').textContent!=='Keep a comfortable rhythm.')$('l-feedback').textContent='Keep a comfortable rhythm.';
    paint();if(round.done)finish();
  }
  $('l-input').addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();$('l-start').focus();return;}
    if(e.key.length===1){e.preventDefault();if(!e.repeat)type(e.key);}
    if(e.key==='Backspace')e.preventDefault();
  });
  // Support direct text input from mobile keyboards while blocking pasted completions.
  $('l-input').addEventListener('beforeinput',e=>{if(e.inputType==='insertFromPaste'||e.inputType==='insertFromDrop'){e.preventDefault();return;}});
  $('l-input').addEventListener('paste',e=>e.preventDefault());$('l-input').addEventListener('drop',e=>e.preventDefault());
  $('l-input').addEventListener('input',e=>{const value=e.target.value;e.target.value='';for(const key of value){if(!running)break;type(key);}});
  $('l-surface').onclick=()=>{if(running)$('l-input').focus({preventScroll:true});};
  $('l-start').onclick=start;$('l-next').onclick=()=>{const next=lessons[lessons.indexOf(lesson)+1];if(next){selectLesson(next);$('l-start').focus({preventScroll:true});}};
  $('l-hints').checked=progress.hints;$('l-hints').onchange=e=>{progress.hints=e.target.checked;save();updateGuide();};
  selectLesson(lesson);const initialMode=KeyRushRaceInvite.mode(location.hash);changeMode(modes.includes(initialMode)?initialMode:'learn');
})();
