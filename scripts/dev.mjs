import http from 'node:http';
import fs from 'node:fs';
import worker from '../dist/server/index.js';
import {database} from './local-db.mjs';
fs.mkdirSync('.local',{recursive:true});const DB=database('.local/race.sqlite');
// Serialize the local SQLite adapter to emulate D1 transaction ordering.
let previous=Promise.resolve();
http.createServer((req,res)=>{previous=previous.then(async()=>{try{let body='';for await(const chunk of req){body+=chunk;if(body.length>8192){res.writeHead(413);res.end();return;}}const request=new Request('http://127.0.0.1:4173'+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body}: {})});const response=await worker.fetch(request,{DB});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch(e){console.error(e);res.writeHead(500);res.end('Preview error');}});}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));
