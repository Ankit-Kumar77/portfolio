import {fail} from './storage.js';
import {access} from './login.js';
import {editor,renderBlog,live,addFeed,preview} from './posts.js';
import {receive,inbox,settings,update,applyProfile} from './contact.js';
import {discussion,moderate} from './discussion.js';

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
    const challenge=await access(request,env);
    if(challenge)return challenge;
  }
  if(path==='/api/admin/session' && get)return json({owner:true});
  if(path==='/api/admin/comments'||path.startsWith('/api/admin/comments/'))
    return json(moderate(request,env.BUCKET.sql,url));
  const thread=path.match(/^\/api\/discussion\/([a-z0-9-]{1,96})$/);
  if(thread)return json(await discussion(request,env.BUCKET.sql,thread[1],assets,url));
  if(path==='/api/contact' && request.method==='POST')
    return json(await receive(request,env.BUCKET,env.CONTACT_MAIL,env.CONTACT_TO));
  if(path==='/api/admin/inbox' && get)return json(await inbox(env.BUCKET,url.searchParams.has('summary')));
  if(path==='/api/admin/settings'){
    if(get)return json(await settings(env.BUCKET));
    if(request.method==='POST')return json(await update(request,env.BUCKET));
  }
  if(get&&/^\/media\/[a-f0-9-]+$/.test(path)){
    const object=await env.BUCKET.get(path.slice(1));
    if(!object)fail(404,'File not found.');
    return new Response(object.body,{headers:{...noStore,'Content-Type':object.httpMetadata.contentType}});
  }
  if(path==='/api/admin/preview' && request.method==='POST')
    return json({html:preview((await request.json()).body)});
  if(path==='/api/admin/posts'||path.startsWith('/api/admin/posts/'))
    return json(await editor(request,env.BUCKET,path,assets));
  if(!get)fail(405,'Unsupported method.');
  const slug=path.match(/^\/blog\/([a-z0-9-]+)\/?$/)?.[1];
  const existing=assets[path] || assets[path.replace(/\/?$/,'/index.html')];
  const file=existing || (slug && assets['/blog/index.html']);
  if(!file) return new Response('Page not found',{status:404});
  const [type,encoded]=file;
  const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
  const headers={...noStore,'Content-Type':type};
  if(SITE_REVISION)headers['X-Portfolio-Commit']=SITE_REVISION;
  if(/^\/blog(?:\/index\.html|\/)?$/.test(path)||(!existing&&slug)){
    const html=await renderBlog(new TextDecoder().decode(bytes),env.BUCKET,slug,SITE_ORIGIN);
    return new Response(applyProfile(html,await settings(env.BUCKET)),{headers});
  }
  if(path==='/rss.xml'||path==='/sitemap-0.xml'){
    const xml=addFeed(new TextDecoder().decode(bytes),await live(env.BUCKET),SITE_ORIGIN);
    return new Response(xml,{headers});
  }
  if(admin)headers['X-Robots-Tag']='noindex, nofollow';
  if(type.startsWith('text/html')&&!admin){
    let html=applyProfile(new TextDecoder().decode(bytes),await settings(env.BUCKET));
    if(path==='/'||path==='/index.html')
      html=html.replace('<time data-clock=', '<time data-server-ms="'+Date.now()+'" data-clock=');
    return new Response(html,{headers});
  }
  if(path.startsWith('/_astro/'))headers['Cache-Control']='public,max-age=31536000,immutable';
  return new Response(bytes,{headers});
}

export async function handleRequest(request,env) {
  try{return await serve(request,env)}
  catch(error){
    if(error instanceof Response)return error;
    console.error('Portfolio request failed',error.name,error.message);
    return Response.json({error:'Unable to complete this request. Please try again.'},{status:500,headers:noStore});
  }
}

