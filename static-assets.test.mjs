import test from 'node:test';
import assert from 'node:assert/strict';
import {createStaticHandler} from './worker/static-assets.mjs';
const request=(path,options={})=>new Request('https://keyrush.test'+path,options);
const fixture=()=>createStaticHandler({'/index.html':{body:'<h1>KeyRush</h1>',type:'text/html',etag:'"page-one"'},'/app.js':{body:'console.log("ready");',type:'text/javascript',etag:'"script-one"'},'/race-car.webp':{body:btoa('image-bytes'),binary:true,type:'image/webp',etag:'"car-one"'}});
test('static assets retain their content, types and revalidation headers',async()=>{
 const serve=fixture(),response=serve(request('/?route=learn'));assert.equal(response.status,200);assert.equal(await response.text(),'<h1>KeyRush</h1>');assert.equal(response.headers.get('etag'),'"page-one"');assert.equal(response.headers.get('cache-control'),'no-cache');assert.equal(response.headers.get('x-content-type-options'),'nosniff');
});
test('matching strong, weak, listed and wildcard validators return an empty 304 response',async()=>{
 const serve=fixture();for(const value of ['"script-one"','W/"script-one"','"old", W/"script-one"','*']){
  const response=serve(request('/app.js',{headers:{'if-none-match':value}}));assert.equal(response.status,304);assert.equal(await response.text(),'');assert.equal(response.headers.get('etag'),'"script-one"');
 }
 const fresh=serve(request('/app.js',{headers:{'if-none-match':'"older"'}}));assert.equal(fresh.status,200);assert.match(await fresh.text(),/ready/);
});
test('HEAD requests omit bodies and missing assets remain 404',async()=>{
 const serve=fixture();const head=serve(request('/race-car.webp',{method:'HEAD'}));assert.equal(head.status,200);assert.equal(await head.text(),'');assert.equal(head.headers.get('content-type'),'image/webp');
 assert.equal(serve(request('/missing.js')).status,404);assert.equal(serve(request('/app.js',{method:'POST'})).status,405);
});
test('binary assets decode correctly across repeated requests and preserve the old car URL',async()=>{
 const serve=fixture();for(const path of ['/race-car.webp','/race-car.webp','/race-car.png']){
  const response=serve(request(path));assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'image/webp');assert.equal(await response.text(),'image-bytes');
 }
 assert.equal(serve(request('/race-car.png',{headers:{'if-none-match':'"car-one"'}})).status,304);
});
test('a changed asset with a new validator cannot return a stale cached body',async()=>{
 const assets={'/app.js':{body:'old',type:'text/javascript',etag:'"old"'}},serve=createStaticHandler(assets);
 assert.equal(await serve(request('/app.js')).text(),'old');assets['/app.js']={body:'new',type:'text/javascript',etag:'"new"'};
 const response=serve(request('/app.js',{headers:{'if-none-match':'"old"'}}));assert.equal(response.status,200);assert.equal(await response.text(),'new');assert.equal(response.headers.get('etag'),'"new"');
});
test('binary decoding happens once and is skipped for validators and HEAD requests',async()=>{
 const original=globalThis.atob;let calls=0;globalThis.atob=value=>{calls++;return original(value);};
 try{
  const serve=fixture();serve(request('/race-car.webp',{method:'HEAD'}));serve(request('/race-car.webp',{headers:{'if-none-match':'"car-one"'}}));assert.equal(calls,0);
  await serve(request('/race-car.webp')).arrayBuffer();await serve(request('/race-car.png')).arrayBuffer();assert.equal(calls,1);
 }finally{globalThis.atob=original;}
});
