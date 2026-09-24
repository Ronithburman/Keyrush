(function(root){
 'use strict';
 function createThrottle(){
  let strokes=[];
  return {reset(){strokes=[];},record(now){strokes.push(now);},speed(now){
   strokes=strokes.filter(t=>now-t<3000);
   if(!strokes.length)return 0;
   const idle=Math.max(0,now-strokes[strokes.length-1]-650);
   return Math.min(180,strokes.length*4)*Math.exp(-idle/450);
  }};
 }
 function create({contextFactory=()=>new (root.AudioContext||root.webkitAudioContext)(),storage,loadRecording=async()=>{const response=await fetch('/supra-engine.mp3');if(!response.ok)throw Error('Engine recording unavailable');return response.arrayBuffer();}}={}){
  let enabled=true,ctx,bus,engine,recording,loading,room=null,start=null,seen=new Set();const sources=new Set();
  try{storage=storage||root.localStorage;enabled=storage.getItem('keyrush-race-sound')!=='off';}catch{}
  function stop(){for(const source of sources){try{source.stop();}catch{}}sources.clear();engine=null;}
  function track(source,...nodes){sources.add(source);source.onended=()=>{sources.delete(source);source.disconnect();nodes.forEach(n=>n.disconnect());};return source;}
  async function unlock(){if(!enabled)return;try{if(!ctx){ctx=contextFactory();bus=ctx.createGain();bus.gain.value=.22;bus.connect(ctx.destination);}if(ctx.state!=='running')await ctx.resume();if(!loading)loading=loadRecording().then(bytes=>ctx.decodeAudioData(bytes)).then(decoded=>{recording=decoded;}).catch(()=>{});await loading;}catch{/* Audio must never interrupt a race. */}}
  function tone(hz,offset=0,duration=.13,volume=.2){const t=ctx.currentTime+offset,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(bus);track(o,g);o.start(t);o.stop(t+duration+.02);}
  function cheer(){
   // A short synthesized crowd swell with scattered claps and rising whistles.
   const duration=1.7,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++){const t=i/ctx.sampleRate,envelope=Math.sin(Math.PI*t/duration);data[i]=(Math.random()*2-1)*envelope*(.18+.3*Math.pow(Math.max(0,Math.sin(t*67)),12));}
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=buffer;filter.type='bandpass';filter.frequency.value=1100;filter.Q.value=.65;source.connect(filter);filter.connect(bus);track(source,filter);source.start();
   [523,659,784,1047].forEach((hz,i)=>tone(hz,i*.13,.35,.22));
  }
  function loopSegment(offset,duration){
   // Overlap the end with the beginning to avoid clicks at the loop boundary.
   const rate=recording.sampleRate,fade=Math.floor(rate*.12),length=Math.floor(rate*duration),count=length-fade;
   const buffer=ctx.createBuffer(recording.numberOfChannels,count,rate);
   for(let channel=0;channel<recording.numberOfChannels;channel++){
    const input=recording.getChannelData(channel),out=buffer.getChannelData(channel),from=Math.floor(offset*rate);
    for(let i=0;i<count;i++){out[i]=input[from+fade+i]||0;if(i>=count-fade){const blend=(i-(count-fade))/fade;out[i]=out[i]*(1-blend)+(input[from+i-(count-fade)]||0)*blend;}}
    let peak=0;for(const value of out)peak=Math.max(peak,Math.abs(value));if(peak>0)for(let i=0;i<count;i++)out[i]*=.8/peak;
   }
   return buffer;
  }
  function hum(wpm){
   if(!recording)return;
   if(!engine){
    const idle=ctx.createBufferSource(),rev=ctx.createBufferSource(),idleGain=ctx.createGain(),revGain=ctx.createGain();
    idle.buffer=loopSegment(1,2);rev.buffer=loopSegment(8,2);idle.loop=rev.loop=true;
    idleGain.gain.value=revGain.gain.value=0;idle.connect(idleGain);rev.connect(revGain);idleGain.connect(bus);revGain.connect(bus);
    track(idle,idleGain);track(rev,revGain);idle.start();rev.start();engine={idle,rev,idleGain,revGain};
   }
   const drive=Math.sqrt(Math.min(120,Math.max(0,Number.isFinite(wpm)?wpm:0))/120);
   engine.idle.playbackRate.setTargetAtTime(.85+drive*.3,ctx.currentTime,.18);
   engine.rev.playbackRate.setTargetAtTime(.7+drive*.65,ctx.currentTime,.18);
   engine.idleGain.gain.setTargetAtTime(.45*(1-drive),ctx.currentTime,.2);
   engine.revGain.gain.setTargetAtTime(.8*drive,ctx.currentTime,.2);
  }
  function stopEngine(){if(engine){for(const source of [engine.idle,engine.rev]){try{source.stop();}catch{}sources.delete(source);}engine=null;}}
  function update(state,now,active=true,wpm=0){
   if(state?.room!==room){stop();room=state?.room;seen=new Set();start=null;}
   if(state?.start!==start){start=state?.start;for(const key of [...seen])if(key.startsWith('count:'))seen.delete(key);}
   const me=state?.racers?.find(r=>r.id===state.self);
   const audible=active&&enabled&&ctx?.state==='running'&&!state?.left&&!me?.left;
   if(!audible)stop();
   function once(key,play){if(seen.has(key))return;seen.add(key);if(audible)play();}
   if(!state||state.left||me?.left)return stop();
   if(state.state==='countdown'){
    stopEngine();const seconds=Math.ceil((state.start-now)/1000);
    if(seconds>=1&&seconds<=3)once('count:'+seconds,()=>tone(440));
   }else if(state.state==='racing'&&!me?.finished&&now<state.deadline){
    once('go',()=>{if(now-state.start<1500)tone(880,0,.25);});if(audible)hum(wpm);
   }else stopEngine();
   if(me?.finished||state.state==='finished')once('finish',()=>{if(me?.finished&&me.rank===1)cheer();else{tone(659,0,.22);tone(784,.15,.3);}});
  }
  return {unlock,update,stop,get enabled(){return enabled;},setEnabled(value){enabled=!!value;try{storage.setItem('keyrush-race-sound',enabled?'on':'off');}catch{}if(!enabled)stop();else void unlock();}};
 }
 if(typeof module!=='undefined')module.exports={create,createThrottle};else root.KeyRushRaceAudio={create,createThrottle};
})(typeof window!=='undefined'?window:globalThis);
