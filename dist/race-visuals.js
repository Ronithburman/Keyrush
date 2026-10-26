(() => {
  const sprite='/race-car.webp';
  const colors=[{name:'Cyan',color:'#71e7f2',hue:95},{name:'Violet',color:'#c5a0ff',hue:185},{name:'Coral',color:'#ffa68b',hue:285}];
  let room=null,self=null,lastStage='',celebrationTimer;
  const rows=new Map(),paints=new Map(),completed=new Set();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function paintFor(id){
    if(id===self)return {name:'Lime',color:'#c5f66a',hue:0};
    if(!paints.has(id))paints.set(id,colors[paints.size%colors.length]);
    return paints.get(id);
  }
  function car(paint){
    const vehicle=document.createElement('span');vehicle.className='race-car';vehicle.style.setProperty('--car-hue',paint.hue+'deg');vehicle.style.setProperty('--car-color',paint.color);
    const trail=document.createElement('span');trail.className='car-trail';
    const img=document.createElement('img');img.src=sprite;img.alt='';img.draggable=false;img.width=90;img.height=48;
    const brakes=document.createElement('span');brakes.className='car-brakes';vehicle.append(trail,img,brakes);return vehicle;
  }
  function lane(racer){
    const paint=paintFor(racer.id),row=document.createElement('div');row.className='race-lane'+(racer.id===self?' self':'');row.style.setProperty('--lane-color',paint.color);
    const head=document.createElement('div');head.className='lane-heading';
    const badge=document.createElement('span');badge.className='lane-rank';
    const name=document.createElement('strong'),detail=document.createElement('span');detail.className='lane-detail';head.append(badge,name,detail);
    const road=document.createElement('div');road.className='lane-road';road.setAttribute('aria-hidden','true');
    const grid=document.createElement('span');grid.className='lane-grid';
    const finish=document.createElement('span');finish.className='lane-finish';
    const travel=document.createElement('div');travel.className='car-travel';const mover=document.createElement('div');mover.className='car-mover';mover.append(car(paint));travel.append(mover);road.append(grid,finish,travel);row.append(head,road);return row;
  }
  function render(state){
    if(room!==state.room){room=state.room;rows.forEach(r=>r.remove());rows.clear();paints.clear();completed.clear();lastStage='';}
    self=state.self;
    const parent=document.getElementById('r-lanes'),ids=new Set(state.racers.map(r=>r.id));
    for(const [id,row] of rows)if(!ids.has(id)){row.remove();rows.delete(id);}
    const ordered=[...state.racers].filter(r=>!r.left).sort((a,b)=>(a.rank||999)-(b.rank||999)||b.position-a.position);
    for(const racer of state.racers){
      let row=rows.get(racer.id);if(!row){row=lane(racer);rows.set(racer.id,row);parent.append(row);}
      const percent=Math.max(0,Math.min(100,racer.position/state.length*100));
      row.querySelector('strong').textContent=racer.name+(racer.id===self?' · YOU':'');
      row.querySelector('.lane-rank').textContent=racer.left?'—':state.solo?'SOLO':racer.rank?'#'+racer.rank:state.state==='waiting'||state.state==='countdown'?'•':'#'+(ordered.findIndex(r=>r.id===racer.id)+1);
      row.querySelector('.lane-detail').textContent=racer.left?'Left race':racer.finished?'Finished · '+racer.wpm+' WPM':racer.reconnecting?'Reconnecting…':Math.round(percent)+'%';
      row.querySelector('.car-mover').style.transform='translateX('+percent+'%)';
      row.classList.toggle('disconnected',racer.left||racer.reconnecting);
      row.classList.toggle('car-fast',state.state==='racing'&&!racer.left&&!racer.finished&&!racer.reconnecting&&racer.wpm>=35);
      row.classList.toggle('has-finished',racer.finished);
      if(racer.finished&&!completed.has(racer.id)){
        completed.add(racer.id);if(state.state==='racing'||lastStage==='racing'){row.classList.add('finish-flash');setTimeout(()=>row.classList.remove('finish-flash'),1600);}
      }
    }
    if(state.state==='finished'&&lastStage!=='finished'&&state.racers.some(r=>r.rank===1)&&!reduced.matches){
      const panel=document.getElementById('race-panel');panel.classList.add('race-celebrate');clearTimeout(celebrationTimer);celebrationTimer=setTimeout(()=>panel.classList.remove('race-celebrate'),2200);
    }
    lastStage=state.state;
  }
  function local(state,typing){
    const row=rows.get(state.self);if(!row)return;
    const racer=state.racers.find(r=>r.id===state.self);if(racer?.left||racer?.finished)return;
    // The car responds to local input; positions and the winner still come from the server.
    row.querySelector('.car-mover').style.transform='translateX('+Math.max(0,Math.min(100,typing.position/state.length*100))+'%)';
    row.classList.toggle('braking',!!typing.mistake);
  }
  function lights(state,now){
    const el=document.getElementById('r-countdown');
    if(!el.querySelector('.start-lights'))el.innerHTML='<div class="start-lights" aria-hidden="true"><i></i><i></i><i></i></div><strong class="start-label"></strong>';
    const seconds=Math.ceil((state.start-now)/1000),go=state.state==='racing'&&now-state.start<1800;
    el.hidden=state.state!=='countdown'&&!go;
    const lamps=[...el.querySelectorAll('i')];lamps.forEach((lamp,index)=>{lamp.classList.toggle('lit',go||seconds<=3-index);lamp.classList.toggle('go',go);});
    el.querySelector('.start-label').textContent=go?'GO!':seconds>3?'GRID FORMING · '+seconds+'s':seconds>0?String(seconds):'GET READY';
  }
  function podium(state){
    const target=document.getElementById('r-podium');target.replaceChildren();
    if(state.solo){target.hidden=true;return;}
    const finishers=state.racers.filter(r=>r.finished&&r.rank!==null&&r.rank<=3).sort((a,b)=>a.rank-b.rank);
    target.hidden=!finishers.length;
    for(const racer of finishers){const item=document.createElement('div');item.className='podium-place place-'+racer.rank;item.style.setProperty('--lane-color',paintFor(racer.id).color);item.append(car(paintFor(racer.id)));
      const rank=document.createElement('strong');rank.textContent='#'+racer.rank;const name=document.createElement('span');name.textContent=racer.name+(racer.id===self?' · you':'');const stat=document.createElement('small');stat.textContent=racer.wpm+' WPM';item.append(rank,name,stat);target.append(item);}
  }
  window.KeyRushRaceVisuals={render,local,lights,podium};
})();
