import {authorize,fail} from './storage.js';

const assets=SITE_ASSETS;
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=value=>Response.json(value,{headers:noStore});

async function serve(request,env){
  const url=new URL(request.url);
  const path=url.pathname;
  const get=request.method==='GET'||request.method==='HEAD';
  const admin=path==='/admin'||path.startsWith('/admin/')||path.startsWith('/api/admin/');
  if(!get && (request.headers.get('Origin')!==url.origin || request.headers.get('X-Portfolio')!=='1'))
    fail(403,'Please use the form on this site.');
  if(admin){
    if(!request.headers.get('oai-authenticated-user-id') && !path.startsWith('/api/'))
      return Response.redirect(url.origin+'/signin-with-chatgpt?return_to=%2Fadmin%2F',302);
    await authorize(request,env);
  }
  if(path==='/api/admin/session' && get)return json({owner:true});
  if(!get)fail(405,'Unsupported method.');
  const file=assets[path] || assets[path.replace(/\/?$/,'/index.html')];
  if(!file) return new Response('Page not found',{status:404});
  const [type,encoded]=file;
  const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
  const headers={...noStore,'Content-Type':type};
  if(admin)headers['X-Robots-Tag']='noindex, nofollow';
  if(path.startsWith('/_astro/'))headers['Cache-Control']='public,max-age=31536000,immutable';
  return new Response(bytes,{headers});
}

export default {
  async fetch(request,env){
    try{return await serve(request,env)}
    catch(error){
      if(error instanceof Response)return error;
      console.error('Portfolio request failed',error.name,error.message);
      return Response.json({error:'Unable to complete this request. Please try again.'},{status:500,headers:noStore});
    }
  }
};

