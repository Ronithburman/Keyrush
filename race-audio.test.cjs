const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('./dist/race-audio.js');
function setup(){
 const nodes=[],saved={};const parameter=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(value){this.value=value;}});
 const node=()=>({connect(){},disconnect(){},gain:parameter(),playbackRate:parameter(),frequency:parameter(),Q:parameter(),start(){this.started=true;},stop(){this.stopped=true;this.onended?.();}});
 const buffer={sampleRate:100,numberOfChannels:1,getChannelData:()=>new Float32Array(3500).fill(.5)};
 const ctx={decodeAudioData:async()=>buffer,state:'running',currentTime:0,sampleRate:100, destination:{},resume:async()=>{},createGain:node,createBiquadFilter:node,createOscillator(){const n=node();nodes.push(n);return n;},createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)}),createBufferSource(){const n=node();nodes.push(n);return n;}};
 const audio=create({contextFactory:()=>ctx,loadRecording:async()=>new ArrayBuffer(0),storage:{getItem:key=>saved[key],setItem:(key,value)=>saved[key]=value}});
 return {audio,nodes,saved};
}
const state=(status='racing',extra={})=>({room:'one',self:'a',start:10000,deadline:130000,state:status,racers:[{id:'a',finished:false,rank:null}],...extra});
test('countdown and go cues play once; engine responds to speed and stops on finish',async()=>{
 const {audio,nodes}=setup();await audio.unlock();
 audio.update(state('countdown'),7100);audio.update(state('countdown'),7200);assert.equal(nodes.length,1);
 audio.update(state('countdown'),8100);audio.update(state('countdown'),9100);assert.equal(nodes.length,3);
 audio.update(state(),10100,true,40);assert.equal(nodes.length,6);const engine=nodes[5],slow=engine.playbackRate.value;
 audio.update(state(),10200,true,100);assert.equal(nodes.length,6);assert.ok(engine.playbackRate.value>slow);
 const finish=state('racing',{racers:[{id:'a',finished:true,rank:1}]});audio.update(finish,11000);assert.ok(engine.stopped);
 const count=nodes.length;audio.update(finish,11100);audio.update({...finish,state:'finished'},12000);assert.equal(nodes.length,count);
});
test('mute, hidden tabs, disconnects and room changes stop all sounds without replaying results',async()=>{
 const {audio,nodes,saved}=setup();await audio.unlock();audio.update(state(),10100);audio.setEnabled(false);
 assert.ok(nodes.every(n=>n.stopped));assert.equal(saved['keyrush-race-sound'],'off');
 audio.update(state('finished',{racers:[{id:'a',finished:true,rank:1}]}),11000);const count=nodes.length;
 audio.setEnabled(true);audio.update(state('finished',{racers:[{id:'a',finished:true,rank:1}]}),11200);assert.equal(nodes.length,count);
 audio.update(state('racing',{room:'two'}),11000);audio.update(state('racing',{room:'two'}),11100,false);assert.ok(nodes.every(n=>n.stopped));
 audio.update(state('racing',{room:'two'}),11200,true);assert.ok(!nodes.at(-1).stopped);
 audio.update(state('racing',{room:'two',left:true}),11300);assert.ok(nodes.every(n=>n.stopped));
});
test('nonwinning finish chimes once and canceled countdown can restart',async()=>{
 const {audio,nodes}=setup();await audio.unlock();audio.update(state('countdown'),7100);
 audio.update(state('waiting',{start:null}),7200);audio.update(state('countdown',{start:20000}),17100);assert.equal(nodes.length,2);
 audio.update(state('finished',{racers:[{id:'a',finished:true,rank:2}]}),21000);assert.equal(nodes.length,4);
 audio.update(state('finished',{racers:[{id:'a',finished:true,rank:2}]}),21100);assert.equal(nodes.length,4);
});
test('unavailable audio or storage does not break racing',async()=>{
 const audio=create({contextFactory:()=>{throw Error('unsupported');},storage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}}});
 await audio.unlock();audio.update(state(),10100);audio.setEnabled(false);assert.equal(audio.enabled,false);
});

test('solo completion chimes once without a competitive winner rank',async()=>{
 const {audio,nodes}=setup();await audio.unlock();
 const finished=state('finished',{solo:true,racers:[{id:'a',finished:true,rank:null}]});
 audio.update(finished,11000);assert.equal(nodes.length,2);
 audio.update(finished,11100);assert.equal(nodes.length,2);
});

test('recent typing builds acceleration around 35 WPM and returns to idle after pauses',()=>{
 const {createThrottle}=require('./dist/race-audio.js'),throttle=createThrottle();
 assert.equal(throttle.speed(0),0);
 for(let i=0;i<9;i++)throttle.record(i*343);
 assert.equal(throttle.speed(2744),36);
 assert.ok(throttle.speed(4000)<10);assert.equal(throttle.speed(6000),0);
 throttle.record(6100);assert.ok(throttle.speed(6100)>0);throttle.reset();assert.equal(throttle.speed(6100),0);
});

test('recorded engine loops crossfade and accelerate at 35 WPM',async()=>{
 const {audio,nodes}=setup();await audio.unlock();audio.update(state(),12000,true,0);
 const idle=nodes[0],rev=nodes[1];assert.equal(idle.loop,true);assert.equal(rev.loop,true);
 const slow=rev.playbackRate.value;audio.update(state(),12100,true,35);assert.ok(rev.playbackRate.value>slow*1.4);
 const samples=rev.buffer.getChannelData(0);assert.ok([...samples].every(Number.isFinite));
 audio.stop();assert.ok(idle.stopped&&rev.stopped);
});
