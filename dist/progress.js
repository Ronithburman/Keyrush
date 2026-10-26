(() => {
  'use strict';
  const $=id=>document.getElementById(id),{store,trend,insights,difficultKeys}=KeyRushProgress;
  const panel=document.createElement('section');panel.id='progress-panel';panel.className='game dashboard';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','progress-tab');
  panel.innerHTML=`<div class="p-heading"><div><span class="eyebrow">YOUR PERSONAL RECORD</span><h2>Watch your rhythm grow.</h2></div><a class="p-action" href="#sprint">Start a sprint ↗</a></div>
  <p class="p-storage" id="p-storage"></p>
  <div class="p-stats"><div><span>Sessions saved</span><strong id="p-count">0</strong><small>Up to 500 recent sessions</small></div><div><span>Best Sprint</span><strong id="p-best">—</strong><small>Selected content category · WPM</small></div><div><span>Sprint accuracy</span><strong id="p-accuracy">—</strong><small>Selected content category</small></div><div><span>Lessons mastered</span><strong id="p-mastered">0 / ${KeyRushLearn.lessons.length}</strong><small>Two rounds at 95% or above</small></div></div>
  <div class="p-grid"><section class="p-chart-card"><div class="p-section-heading"><h3>Sprint trends</h3><label>Content <select id="p-category"><option value="words">Common words</option><option value="sentences">Sentences</option><option value="numbers">Numbers &amp; symbols</option><option value="code">Code</option></select></label><label>Duration <select id="p-duration"><option value="15">15 seconds</option><option value="30" selected>30 seconds</option><option value="60">60 seconds</option></select></label></div><p class="p-muted" id="p-trend-copy"></p><div class="p-recent-stats"><div><span>Recent typical speed</span><strong id="p-recent-speed">—</strong><small>Median WPM</small></div><div><span>Recent accuracy</span><strong id="p-recent-accuracy">—</strong><small>Average accuracy</small></div></div><p class="p-muted p-comparison" id="p-comparison"></p><div id="p-chart"></div><div class="p-legend"><span>● WPM</span><span>● Accuracy %</span></div></section>
  <section class="p-course"><h3>Your learning path</h3><progress id="p-course-bar" max="${KeyRushLearn.lessons.length}" value="0" aria-label="Lessons mastered"></progress><p class="p-muted p-course-help">Open a section to see its activities.</p><div id="p-lessons"></div><a href="#learn" class="p-link">Continue learning ↗</a></section></div>
  <section class="p-feedback" aria-label="Practice feedback"><div><h3>Practice this week</h3><strong id="p-practice-time">0s</strong><p class="p-muted" id="p-practice-note"></p></div><div><h3>Keys to revisit</h3><div id="p-difficult-keys"></div><p class="p-muted">Based on mistakes in completed Learn rounds.</p></div><div><h3>Suggested practice</h3><strong id="p-next-title"></strong><p class="p-muted" id="p-next-reason"></p><a class="p-link" href="#learn">View suggestion in Learn ↗</a></div></section>
  <section class="p-arcade"><div class="p-section-heading"><h3>Arcade personal bests</h3><a href="#arcade" class="p-link">Play Orbit ↗</a></div><div id="p-arcade-bests"></div></section>
  <section class="p-history"><div class="p-section-heading"><h3>Recent sessions</h3><label>Mode <select id="p-filter"><option value="all">All modes</option><option value="learn">Learn</option><option value="sprint">Sprint</option><option value="arcade">Arcade</option><option value="race">Race</option></select></label></div><p class="p-muted">Your latest 20 results. Session history starts with this update.</p><span class="sr-only" id="p-history-help">Session history may scroll sideways. Focus the table region and use the left and right arrow keys to scroll.</span><div id="p-history"></div></section>
  <section class="p-backup" aria-labelledby="p-backup-heading"><h3 id="p-backup-heading">Back up your progress</h3><p class="p-muted">Save your session history, lesson progress, and Arcade bests to a file. Import it in another browser to continue without an account. Your file is processed on this device.</p><div class="p-backup-actions"><button class="learn-secondary" id="p-export" type="button">Export backup</button><button class="learn-secondary" id="p-choose-backup" type="button">Choose backup to import</button><input id="p-backup-file" type="file" accept=".json,application/json" hidden></div><div id="p-import-preview" class="p-import-preview" hidden><strong>Review your backup</strong><p id="p-import-summary"></p><p class="p-muted">Import merges with your current progress, keeps better mastery and Arcade bests, and skips duplicate sessions. The newest 500 sessions are retained. Lesson round totals keep the higher saved count.</p><div class="p-backup-actions"><button class="learn-primary" id="p-import-confirm" type="button">Import backup</button><button class="learn-secondary" id="p-import-cancel" type="button">Cancel</button></div></div><p id="p-backup-message" class="p-muted" role="status" aria-live="polite"></p></section>`;
  $('race-panel').after(panel);
  const tab=document.createElement('button');tab.id='progress-tab';tab.role='tab';tab.textContent='05 / Progress';tab.setAttribute('aria-controls','progress-panel');tab.setAttribute('aria-selected','false');tab.tabIndex=-1;document.querySelector('.mode-tabs').append(tab);
  function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  let pendingBackup=null,backupRead=0;
  function cancelImport(){pendingBackup=null;backupRead++;$('p-import-preview').hidden=true;$('p-backup-file').value='';}
  $('p-export').onclick=()=>{
    try{
      const backup=KeyRushBackup.snapshot(localStorage,store.read()),blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
      const link=node('a');link.href=url;link.download='keyrush-progress-'+backup.exportedAt.slice(0,10)+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      $('p-backup-message').textContent='Backup download requested. Keep the JSON file somewhere safe.';
    }catch{$('p-backup-message').textContent='The backup could not be exported. Check that browser storage is available and try again.';}
  };
  $('p-choose-backup').onclick=()=>{cancelImport();$('p-backup-message').textContent='';$('p-backup-file').click();};
  $('p-backup-file').onchange=async()=>{
    const file=$('p-backup-file').files[0],request=++backupRead;pendingBackup=null;$('p-import-preview').hidden=true;
    if(!file)return;
    try{
      if(file.size>2*1024*1024)throw Error('Choose a KeyRush JSON backup smaller than 2 MB.');
      const backup=KeyRushBackup.parse(await file.text());if(request!==backupRead)return;
      const mastered=Object.values(backup.learn.records).filter(record=>record.passes>=2).length;
      pendingBackup=backup;$('p-import-summary').textContent=backup.sessions.length+' saved session'+(backup.sessions.length===1?'':'s')+' and '+mastered+' mastered activit'+(mastered===1?'y':'ies')+'. Exported '+new Date(backup.exportedAt).toLocaleString()+'.';
      $('p-import-preview').hidden=false;$('p-backup-message').textContent='Backup checked. Review it before importing.';$('p-import-confirm').focus();
    }catch(error){if(request===backupRead)$('p-backup-message').textContent=error.message||'This backup could not be read.';}
  };
  $('p-import-cancel').onclick=()=>{cancelImport();$('p-backup-message').textContent='Import canceled. Your progress was not changed.';$('p-choose-backup').focus();};
  $('p-import-confirm').onclick=()=>{
    if(!pendingBackup)return;
    try{
      const merged=KeyRushBackup.restore(localStorage,pendingBackup,store.read());store.reload();cancelImport();
      document.dispatchEvent(new CustomEvent('keyrush:backup-restored',{detail:{learn:merged.learn}}));render();
      $('p-backup-message').textContent='Backup imported. Your merged progress is saved in this browser.';$('p-choose-backup').focus();
    }catch(error){$('p-backup-message').textContent=error.message||'The backup could not be saved. Check browser storage and try again.';}
  };
  function renderFeedback(rows,learn){
    const seconds=Number($('p-duration').value),summary=insights(rows,seconds,Date.now(),$('p-category').value);
    const number=value=>Number.isInteger(value)?String(value):value.toFixed(1);
    $('p-recent-speed').textContent=summary.medianWpm===null?'—':number(summary.medianWpm);
    $('p-recent-accuracy').textContent=summary.accuracy===null?'—':number(summary.accuracy)+'%';
    const contentName=KeyRushSprintContent.category($('p-category').value).title;
    const scope=contentName+' · '+(summary.recentCount?'Latest '+summary.recentCount+' completed '+seconds+'s Sprint'+(summary.recentCount===1?'':'s')+'. ':'Complete a '+seconds+'s Sprint to see your recent speed and accuracy. ');
    $('p-comparison').textContent=scope+(summary.change===null?(summary.count?'Complete '+summary.needed+' more '+seconds+'s Sprint'+(summary.needed===1?'':'s')+' to compare your latest five with the previous five.':'A speed comparison becomes available after 10 matching Sprints.'):(summary.change>0?'+':'')+number(summary.change)+' WPM versus the previous five '+seconds+'s Sprints.');
    const time=Math.floor(summary.practiceSeconds),hours=Math.floor(time/3600),minutes=Math.floor(time%3600/60),remaining=time%60;
    $('p-practice-time').textContent=hours?hours+'h '+minutes+'m':minutes?minutes+'m '+remaining+'s':remaining+'s';
    $('p-practice-note').textContent='Completed sessions saved in the last 7 days. Unfinished attempts are excluded.'+(summary.untimedLearnRounds?' '+summary.untimedLearnRounds+' older Learn round'+(summary.untimedLearnRounds===1?' has':'s have')+' no recorded time.':'');
    const keys=difficultKeys(learn.weak,Object.keys(KeyRushLearn.fingers)),host=$('p-difficult-keys');
    host.replaceChildren(...(keys.length?keys.map(key=>node('span',KeyRushLearn.keyName(key),'p-key-chip')):[node('p','No difficult keys recorded yet.','p-muted')]));
    const suggestion=KeyRushLearn.recommend(learn),lesson=KeyRushLearn.lessons.find(item=>item.id===suggestion.lessonId);
    $('p-next-title').textContent=lesson.title;$('p-next-reason').textContent=suggestion.reason;
  }
  function renderCourse(learn){
    const host=$('p-lessons');
    const expanded=new Set([...host.querySelectorAll('details[open]')].map(group=>group.dataset.section));
    const groups=new Map();
    for(const lesson of KeyRushLearn.lessons){
      if(!groups.has(lesson.section))groups.set(lesson.section,[]);
      groups.get(lesson.section).push(lesson);
    }
    const items=[];
    for(const [section,lessons] of groups){
      const mastered=lessons.filter(lesson=>learn.records[lesson.id]?.passes>=2).length;
      const group=node('details',undefined,'p-row-group');group.dataset.section=section;group.open=expanded.has(section);
      const summary=node('summary',undefined,'p-row-summary');
      summary.append(node('strong',section),node('span',mastered+' / '+lessons.length+' mastered','p-row-count'));
      const bar=node('progress');bar.max=lessons.length;bar.value=mastered;bar.setAttribute('aria-label',section+' activities mastered');summary.append(bar);
      const body=node('div',undefined,'p-row-lessons');
      for(const lesson of lessons){
        const record=learn.records[lesson.id],done=record?.passes>=2;
        const row=node('div',undefined,'p-lesson');
        row.append(node('span',lesson.title),node('span',done?'Mastered':record?.passes===1?'1 / 2 rounds':record?.rounds?'Practicing':'Not started',done?'p-mastered':'p-lesson-status'));
        body.append(row);
      }
      group.append(summary,body);items.push(group);
    }
    host.replaceChildren(...items);
  }
  function chart(rows){
    const series=trend(rows,Number($('p-duration').value),$('p-category').value),host=$('p-chart');host.replaceChildren();
    $('p-trend-copy').textContent=series.length?`${KeyRushSprintContent.category($('p-category').value).title} · Last ${series.length} completed ${$('p-duration').value}s sprint${series.length===1?'':'s'} · oldest to newest`:'Compare results for the same content category and Sprint length.';
    if(!series.length){const empty=node('div',undefined,'p-empty');empty.append(node('strong','Your first benchmark is ahead.'),node('p','Complete a sprint to start your chart.'));host.append(empty);return;}
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 600 220');svg.setAttribute('role','img');svg.setAttribute('aria-label',`Sprint trend: ${series.map(r=>r.wpm+' WPM, '+r.accuracy+'% accuracy').join('; ')}`);
    const max=Math.max(100,Math.ceil(Math.max(...series.map(r=>r.wpm))/25)*25);
    function shape(tag,attrs,text){const el=document.createElementNS(svg.namespaceURI,tag);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;svg.append(el);return el;}
    for(let i=0;i<5;i++){const y=180-i*38;shape('line',{x1:44,x2:556,y1:y,y2:y,stroke:'#343c2e'});shape('text',{x:34,y:y+4,'text-anchor':'end',fill:'#a8b19f','font-size':12},Math.round(max*i/4));shape('text',{x:566,y:y+4,fill:'#a8b19f','font-size':12},i*25+'%');}
    shape('text',{x:44,y:15,fill:'#c5f66a','font-size':12},'WPM');shape('text',{x:556,y:15,'text-anchor':'end',fill:'#93c5fd','font-size':12},'ACCURACY');
    for(const [metric,color,scale]of [['wpm','#c5f66a',max],['accuracy','#93c5fd',100]]){
      const pts=series.map((r,i)=>[series.length===1?300:44+i*512/(series.length-1),180-r[metric]/scale*152]);
      shape('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:color,'stroke-width':2.5});
      pts.forEach(([cx,cy],i)=>{const c=shape('circle',{cx,cy,r:4,fill:color});const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=new Date(series[i].at).toLocaleString()+' · '+series[i][metric]+(metric==='wpm'?' WPM':'% accuracy');c.append(title);});
    }
    host.append(svg);
  }
  function render(){
    const rows=store.read(),sprints=rows.filter(r=>r.mode==='sprint'&&[15,30,60].some(seconds=>r.label===KeyRushSprintContent.label(seconds,$('p-category').value))),learn=KeyRushLearn.cleanProgress(read('keyrush-learn-v1'));
    const mastered=KeyRushLearn.lessons.filter(l=>learn.records[l.id]?.passes>=2).length;
    $('p-storage').textContent=store.available?'Saved in this browser · No account needed. Clearing browser data removes these records.':'Browser storage is unavailable. New results will remain here only for this visit.';
    $('p-count').textContent=rows.length;$('p-best').textContent=sprints.length?Math.max(...sprints.map(r=>r.wpm)):'—';$('p-accuracy').textContent=sprints.length?Math.round(sprints.reduce((sum,r)=>sum+r.accuracy,0)/sprints.length)+'%':'—';$('p-mastered').textContent=mastered+' / '+KeyRushLearn.lessons.length;$('p-course-bar').value=mastered;
    renderCourse(learn);
    renderFeedback(rows,learn);
    $('p-arcade-bests').replaceChildren(...['easy','medium','hard'].map(d=>{const card=node('div'),old=read('keyrush-orbit-v2-best-'+d);const scores=rows.filter(r=>r.mode==='arcade'&&r.label===d).map(r=>r.score||0);const best=Math.max(Number.isFinite(old)&&old>=0?old:0,...scores);card.append(node('span',d[0].toUpperCase()+d.slice(1)),node('strong',best.toLocaleString()),node('small','points'));return card;}));
    chart(rows);const recent=rows.filter(r=>$('p-filter').value==='all'||r.mode===$('p-filter').value).slice(-20).reverse(),host=$('p-history');host.replaceChildren();
    if(!recent.length){host.append(node('p','No completed sessions yet. Finish a lesson, sprint, Arcade run, or race to see it here.','p-empty'));return;}
    const wrap=node('div',undefined,'p-table-wrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Recent session history');wrap.setAttribute('aria-describedby','p-history-help');const table=node('table'),head=node('thead'),hr=node('tr');for(const title of ['When','Mode / session','Result','Accuracy']){const th=node('th',title);th.scope='col';hr.append(th);}head.append(hr);table.append(head);const body=node('tbody');
    for(const r of recent){const tr=node('tr'),when=node('td'),time=node('time',new Date(r.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}));time.dateTime=new Date(r.at).toISOString();when.append(time);const mode=node('td');mode.append(node('strong',r.mode[0].toUpperCase()+r.mode.slice(1)),node('small',r.label));tr.append(when,mode,node('td',r.mode==='arcade'?r.score.toLocaleString()+' pts':r.wpm!==null?r.wpm+' WPM':'Round complete'),node('td',Math.round(r.accuracy)+'%'));body.append(tr);}table.append(body);wrap.append(table);host.append(wrap);
  }
  $('p-duration').onchange=render;$('p-category').onchange=render;$('p-filter').onchange=render;
  document.addEventListener('keyrush:mode',e=>{if(e.detail==='progress')render();});document.addEventListener('keyrush:progress',()=>{if(!panel.hidden)render();});window.addEventListener('storage',()=>{if(!panel.hidden)render();});
})();
