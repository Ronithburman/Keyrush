(() => {
  'use strict';
  const $=id=>document.getElementById(id),{store,trend}=KeyRushProgress;
  const panel=document.createElement('section');panel.id='progress-panel';panel.className='game dashboard';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','progress-tab');
  panel.innerHTML=`<div class="p-heading"><div><span class="eyebrow">YOUR PERSONAL RECORD</span><h2>Watch your rhythm grow.</h2></div><a class="p-action" href="#sprint">Start a sprint ↗</a></div>
  <p class="p-storage" id="p-storage"></p>
  <div class="p-stats"><div><span>Sessions saved</span><strong id="p-count">0</strong><small>Up to 500 recent sessions</small></div><div><span>Best Sprint</span><strong id="p-best">—</strong><small>Words per minute</small></div><div><span>Sprint accuracy</span><strong id="p-accuracy">—</strong><small>Average across saved sprints</small></div><div><span>Lessons mastered</span><strong id="p-mastered">0 / ${KeyRushLearn.lessons.length}</strong><small>Two rounds at 95% or above</small></div></div>
  <div class="p-grid"><section class="p-chart-card"><div class="p-section-heading"><h3>Sprint trends</h3><label>Duration <select id="p-duration"><option value="15">15 seconds</option><option value="30" selected>30 seconds</option><option value="60">60 seconds</option></select></label></div><p class="p-muted" id="p-trend-copy"></p><div id="p-chart"></div><div class="p-legend"><span>● WPM</span><span>● Accuracy %</span></div></section>
  <section class="p-course"><h3>Your learning path</h3><progress id="p-course-bar" max="${KeyRushLearn.lessons.length}" value="0" aria-label="Lessons mastered"></progress><div id="p-lessons"></div><a href="#learn" class="p-link">Continue learning ↗</a></section></div>
  <section class="p-arcade"><div class="p-section-heading"><h3>Arcade personal bests</h3><a href="#arcade" class="p-link">Play Orbit ↗</a></div><div id="p-arcade-bests"></div></section>
  <section class="p-history"><div class="p-section-heading"><h3>Recent sessions</h3><label>Mode <select id="p-filter"><option value="all">All modes</option><option value="learn">Learn</option><option value="sprint">Sprint</option><option value="arcade">Arcade</option><option value="race">Race</option></select></label></div><p class="p-muted">Your latest 20 results. Session history starts with this update.</p><div id="p-history"></div></section>`;
  $('race-panel').after(panel);
  const tab=document.createElement('button');tab.id='progress-tab';tab.role='tab';tab.textContent='05 / Progress';tab.setAttribute('aria-controls','progress-panel');tab.setAttribute('aria-selected','false');tab.tabIndex=-1;document.querySelector('.mode-tabs').append(tab);
  function node(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function chart(rows){
    const series=trend(rows,Number($('p-duration').value)),host=$('p-chart');host.replaceChildren();
    $('p-trend-copy').textContent=series.length?`Last ${series.length} completed ${$('p-duration').value}s sprint${series.length===1?'':'s'} · oldest to newest`:'Compare your speed and accuracy at the same sprint length.';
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
    const rows=store.read(),sprints=rows.filter(r=>r.mode==='sprint'),learn=KeyRushLearn.cleanProgress(read('keyrush-learn-v1'));
    const mastered=KeyRushLearn.lessons.filter(l=>learn.records[l.id]?.passes>=2).length;
    $('p-storage').textContent=store.available?'Saved in this browser · No account needed. Clearing browser data removes these records.':'Browser storage is unavailable. New results will remain here only for this visit.';
    $('p-count').textContent=rows.length;$('p-best').textContent=sprints.length?Math.max(...sprints.map(r=>r.wpm)):'—';$('p-accuracy').textContent=sprints.length?Math.round(sprints.reduce((sum,r)=>sum+r.accuracy,0)/sprints.length)+'%':'—';$('p-mastered').textContent=mastered+' / '+KeyRushLearn.lessons.length;$('p-course-bar').value=mastered;
    $('p-lessons').replaceChildren(...KeyRushLearn.lessons.map(l=>{const row=node('div',undefined,'p-lesson');row.append(node('span',l.title),node('span',learn.records[l.id]?.passes>=2?'Mastered':(learn.records[l.id]?.passes||0)+' / 2',learn.records[l.id]?.passes>=2?'p-mastered':''));return row;}));
    $('p-arcade-bests').replaceChildren(...['easy','medium','hard'].map(d=>{const card=node('div'),old=read('keyrush-orbit-v2-best-'+d);const scores=rows.filter(r=>r.mode==='arcade'&&r.label===d).map(r=>r.score||0);const best=Math.max(Number.isFinite(old)&&old>=0?old:0,...scores);card.append(node('span',d[0].toUpperCase()+d.slice(1)),node('strong',best.toLocaleString()),node('small','points'));return card;}));
    chart(rows);const recent=rows.filter(r=>$('p-filter').value==='all'||r.mode===$('p-filter').value).slice(-20).reverse(),host=$('p-history');host.replaceChildren();
    if(!recent.length){host.append(node('p','No completed sessions yet. Finish a lesson, sprint, Arcade run, or race to see it here.','p-empty'));return;}
    const wrap=node('div',undefined,'p-table-wrap'),table=node('table'),head=node('thead'),hr=node('tr');for(const title of ['When','Mode / session','Result','Accuracy']){const th=node('th',title);th.scope='col';hr.append(th);}head.append(hr);table.append(head);const body=node('tbody');
    for(const r of recent){const tr=node('tr'),when=node('td'),time=node('time',new Date(r.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}));time.dateTime=new Date(r.at).toISOString();when.append(time);const mode=node('td');mode.append(node('strong',r.mode[0].toUpperCase()+r.mode.slice(1)),node('small',r.label));tr.append(when,mode,node('td',r.mode==='arcade'?r.score.toLocaleString()+' pts':r.wpm!==null?r.wpm+' WPM':'Round complete'),node('td',Math.round(r.accuracy)+'%'));body.append(tr);}table.append(body);wrap.append(table);host.append(wrap);
  }
  $('p-duration').onchange=render;$('p-filter').onchange=render;
  document.addEventListener('keyrush:mode',e=>{if(e.detail==='progress')render();});document.addEventListener('keyrush:progress',()=>{if(!panel.hidden)render();});window.addEventListener('storage',()=>{if(!panel.hidden)render();});
})();
