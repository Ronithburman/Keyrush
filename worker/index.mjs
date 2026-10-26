import {raceApi} from './race.mjs';
import {assets} from './assets.mjs';
import {createStaticHandler} from './static-assets.mjs';
const serveStatic=createStaticHandler(assets);
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/race/'))return raceApi(request,env);
 return serveStatic(request);
}};
