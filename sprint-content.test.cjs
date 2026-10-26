const test=require('node:test'),assert=require('node:assert/strict');
const content=require('./dist/sprint-content.js');
const {create,trend,insights}=require('./dist/progress-store.js');
const backup=require('./dist/progress-backup.js');
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};};
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
test('four categories are available and unknown categories safely fall back to common words',()=>{
 assert.deepEqual(content.categories.map(c=>c.id),['words','sentences','numbers','code']);
 assert.equal(content.category('missing').id,'words');assert.equal(content.label(30),'30s sprint');
 assert.equal(content.label(15,'numbers'),'15s sprint · Numbers & symbols');
 assert.equal(content.generate('missing',seeded(1)),content.generate('words',seeded(1)));
});
test('all categories provide substantial printable practice and vary between runs',()=>{
 for(const {id} of content.categories){
  const a=content.generate(id,seeded(1)),b=content.generate(id,seeded(2));
  assert.ok(a.length>=1000,id);assert.match(a,/^[\x20-\x7e]+$/);assert.notEqual(a,b,id);
  assert.ok(!a.startsWith(' ')&&!a.endsWith(' '));
 }
});
test('common words retain lowercase word practice without adjacent duplicates',()=>{
 for(let seed=0;seed<20;seed++){
  const words=content.generate('words',seeded(seed)).split(' ');assert.equal(words.length,300);
  assert.ok(words.every((word,i)=>/^[a-z]+$/.test(word)&&(!i||word!==words[i-1])));
 }
});
test('sentence, number and code categories offer distinct typing challenges',()=>{
 const sentences=content.generate('sentences',seeded(1)),numbers=content.generate('numbers',seeded(1)),code=content.generate('code',seeded(1));
 assert.match(sentences,/[A-Z]/);assert.match(sentences,/[.!?]/);assert.match(sentences,/,/);
 assert.equal(numbers.split(' ').length,300);assert.match(numbers,/\d/);assert.match(numbers,/[%$+*=]/);assert.doesNotMatch(numbers,/[a-zA-Z]/);
 assert.match(code,/const|function|return/);assert.match(code,/[{};]/);assert.match(code,/=>/);
});
test('constant or invalid random values cannot trap generation in an endless repeat loop',()=>{
 for(const {id} of content.categories)for(const value of [0,1,NaN,-1,Infinity])assert.ok(content.generate(id,()=>value).length>=1000);
});
test('saved categories remain separate in trends, insights and reloads while old word results still count',()=>{
 const storage=memory(),store=create(storage);
 const row=(id,category,wpm=40,seconds=30)=>({id,at:1000+Number(id),mode:'sprint',label:content.label(seconds,category),wpm,accuracy:98,seconds});
 store.add(row('1','words',20));store.add(row('2','sentences',60));store.add(row('3','code',10));store.add(row('4','numbers',90));store.add(row('5','sentences',80,15));
 const rows=create(storage).read();assert.equal(rows.length,5);
 assert.deepEqual(trend(rows,30).map(r=>r.id),['1']);assert.deepEqual(trend(rows,30,'sentences').map(r=>r.id),['2']);
 assert.equal(insights(rows,30,3000).medianWpm,20);assert.equal(insights(rows,30,3000,'code').medianWpm,10);
 assert.equal(insights(rows,30,3000,'numbers').count,1);assert.equal(insights(rows,15,3000,'sentences').medianWpm,80);
});
test('category comparisons require ten full runs of that same category and duration',()=>{
 const rows=Array.from({length:10},(_,i)=>({id:String(i),at:1000+i,mode:'sprint',label:content.label(30,'code'),wpm:i<5?20:30,accuracy:99,seconds:30,score:null}));
 rows.push({...rows[0],id:'early',at:2000,seconds:5,wpm:300});
 assert.equal(insights(rows,30,3000,'code').change,10);assert.equal(insights(rows,30,3000,'sentences').count,0);assert.equal(insights(rows,30,3000).count,0);
});
test('progress backups round-trip every category without a schema migration',()=>{
 const storage=memory(),store=create(storage);
 for(const {id} of content.categories)store.add({id,mode:'sprint',label:content.label(15,id),wpm:30,accuracy:98,seconds:15});
 const data=backup.snapshot(storage,store.read()),roundTrip=backup.parse(JSON.stringify(data));
 assert.deepEqual(roundTrip.sessions.map(r=>r.label),store.read().map(r=>r.label));
 const target=memory();backup.restore(target,roundTrip,[]);assert.equal(create(target).read().length,4);
});
