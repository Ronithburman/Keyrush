import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const assets={};
for(const name of fs.readdirSync('dist')){
 if(!fs.statSync(path.join('dist',name)).isFile())continue;
 const ext=path.extname(name),type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'}[ext];
 if(type){const bytes=fs.readFileSync(path.join('dist',name)),binary=['.png','.webp','.mp3'].includes(ext);assets['/'+name]={body:bytes.toString(binary?'base64':'utf8'),type,binary,etag:'"'+createHash('sha256').update(bytes).digest('hex')+'"'};}
}
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/server/assets.mjs','export const assets='+JSON.stringify(assets)+';');
fs.copyFileSync('worker/index.mjs','dist/server/index.js');fs.copyFileSync('worker/race.mjs','dist/server/race.mjs');fs.copyFileSync('worker/race-passages.mjs','dist/server/race-passages.mjs');
fs.copyFileSync('worker/static-assets.mjs','dist/server/static-assets.mjs');
fs.writeFileSync('dist/server/package.json','{"type":"module"}');
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.cpSync('drizzle','dist/.openai/drizzle',{recursive:true});
console.log('Built Worker, website assets, and database migrations.');
