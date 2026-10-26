export function createStaticHandler(assets){
 const decoded=new WeakMap();
 return function(request){
  const url=new URL(request.url),path=url.pathname==='/'?'/index.html':url.pathname==='/race-car.png'?'/race-car.webp':url.pathname;
  const asset=assets[path];if(!asset)return new Response('Not found',{status:404});
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
  const headers=new Headers({'content-type':asset.type,'cache-control':'no-cache','x-content-type-options':'nosniff'});
  if(asset.etag)headers.set('etag',asset.etag);
  const validators=(request.headers.get('if-none-match')||'').split(',').map(value=>value.trim().replace(/^W\//,''));
  if(asset.etag&&(validators.includes('*')||validators.includes(asset.etag)))return new Response(null,{status:304,headers});
  if(request.method==='HEAD')return new Response(null,{headers});
  let body=asset.body;
  if(asset.binary){if(!decoded.has(asset))decoded.set(asset,Uint8Array.from(atob(asset.body),char=>char.charCodeAt(0)));body=decoded.get(asset);}
  return new Response(body,{headers});
 };
}
