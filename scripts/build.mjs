import fs from 'node:fs';
import path from 'node:path';
const assets={};
for(const name of fs.readdirSync('dist')){if(!fs.statSync(path.join('dist',name)).isFile())continue;const ext=path.extname(name),type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[ext];if(type)assets['/'+name]={body:fs.readFileSync(path.join('dist',name),'utf8'),type};}
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
fs.writeFileSync('dist/server/assets.mjs','export const assets='+JSON.stringify(assets)+';');
fs.copyFileSync('worker/index.mjs','dist/server/index.js');fs.copyFileSync('worker/race.mjs','dist/server/race.mjs');
fs.writeFileSync('dist/server/package.json','{"type":"module"}');
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.cpSync('drizzle','dist/.openai/drizzle',{recursive:true});
console.log('Built Worker, website assets, and database migrations.');
