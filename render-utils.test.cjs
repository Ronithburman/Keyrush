const test=require('node:test'),assert=require('node:assert/strict');
const {createText,createFrameLoop}=require('./dist/render-utils.js');
function fixture(options){
 const counts={created:0,rebuilds:0,writes:0};
 const doc={createDocumentFragment:()=>({children:[],append(node){this.children.push(node);}}),createElement(){counts.created++;let className='';return {textContent:'',get className(){return className;},set className(value){counts.writes++;className=value;}};}};
 const host={ownerDocument:doc,children:[],replaceChildren(fragment){counts.rebuilds++;this.children=fragment.children;}};
 return {host,counts,view:createText(host,options)};
}
test('typing retains every character node and changes only the letters and cursor that need repainting',()=>{
 const {host,counts,view}=fixture();view.paint('road');const nodes=host.children.slice(),writes=counts.writes;
 assert.equal(view.paint('road','r').correct,1);assert.deepEqual(host.children,nodes);assert.equal(counts.created,4);assert.equal(counts.rebuilds,1);assert.equal(counts.writes-writes,2);
 const unchanged=counts.writes;view.paint('road','r');assert.equal(counts.writes,unchanged);
});
test('mistakes, corrections, deletions, middle edits and excess input retain exact current metrics',()=>{
 const {host,view}=fixture();const text='road home';
 for(const value of ['r','rx','ro','road','road h','road X','road ','ro','ROAD','road home','road home!','']){
  const result=view.paint(text,value),correct=[...value].filter((char,i)=>char===text[i]).length;
  assert.equal(result.correct,correct,value);assert.equal(result.wrong,value.length-correct,value);
  for(let i=0;i<text.length;i++)assert.equal(host.children[i].className,i<value.length?(value[i]===text[i]?'correct':'wrong'):i===value.length?'cursor':'',value+' '+i);
  assert.equal(result.cursor,host.children[value.length]||null);
 }
});
test('new prompts clear old metrics and support Learn classes and visible spaces',()=>{
 const {host,view,counts}=fixture({done:'done',cursor:'current',space:'␣'});view.paint('a b','a ');
 assert.deepEqual(host.children.map(n=>n.textContent),['a','␣','b']);assert.deepEqual(host.children.map(n=>n.className),['done','done','current']);
 view.paint('new','n');assert.equal(counts.rebuilds,2);assert.equal(view.correct,1);assert.equal(view.wrong,0);
 view.reset('new');assert.equal(view.correct,0);assert.equal(view.paint('new').cursor,host.children[0]);
});
test('a long Sprint allocates its spans once rather than recreating them on every keystroke',()=>{
 const {view,counts}=fixture(),text='road home '.repeat(250).trim();view.paint(text);
 for(let i=1;i<=100;i++)view.paint(text,text.slice(0,i));
 assert.equal(counts.created,text.length);assert.equal(counts.rebuilds,1);assert.equal(view.correct,100);
});
test('frame loops schedule nothing until started, prevent duplicates and cancel on pause',()=>{
 const queue=new Map();let sequence=0,frames=0;
 const loop=createFrameLoop({onFrame:()=>{frames++;},request:fn=>{queue.set(++sequence,fn);return sequence;},cancel:id=>queue.delete(id)});
 assert.equal(queue.size,0);loop.start();loop.start();assert.equal(queue.size,1);
 const [id,fn]=queue.entries().next().value;queue.delete(id);fn(100);assert.equal(frames,1);assert.equal(queue.size,1);
 loop.stop();assert.equal(queue.size,0);assert.equal(loop.running,false);loop.start();assert.equal(queue.size,1);loop.stop();
});
test('a finished frame or a stop during rendering cannot keep a background loop alive',()=>{
 for(const insideStop of [false,true]){
  const queue=new Map();let loop;loop=createFrameLoop({onFrame(){if(insideStop)loop.stop();return false;},request:fn=>{queue.set(1,fn);return 1;},cancel:id=>queue.delete(id)});
  loop.start();const fn=queue.get(1);queue.clear();fn(100);assert.equal(queue.size,0);assert.equal(loop.running,false);
 }
});
