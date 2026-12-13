import {fail} from './storage.js';

const cookie='__Host-portfolio';
const ttl=12*60*60;
const encoder=new TextEncoder();
const headers={
  'Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, nofollow',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  // A no-referrer policy can turn the Origin of a browser form POST into "null".
  // Preserve it for our own sign-in form while keeping cross-site referrers private.
  'Referrer-Policy':'same-origin'
};
const configured=env=>typeof env.ADMIN_KEY==='string' && env.ADMIN_KEY.length>=32;

function form(error='',status=200) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Writing desk | Ankit Kumar</title>
    <style>
    *{box-sizing:border-box}body{margin:0;display:grid;min-height:100svh;place-items:center;background:#08121a;color:#f0f9ff;font:1rem/1.5 system-ui}
    main{width:min(90%,26rem);padding:2rem;border:1px solid #334155;border-radius:1rem;background:#111e29}
    a{color:#80e6ce;text-decoration:none}h1{letter-spacing:-.04em}input,button{display:block;border-radius:.55rem;padding:.8rem;font:inherit;width:100%;margin-top:.6rem}
    input{border:1px solid #657787;background:#08121a;color:inherit}button{cursor:pointer;background:#80e6ce;color:#08121a;border:0;font-weight:700;margin-top:1.25rem}
    p{color:#ffb5a4}</style></head><body><main><a href="/">← Ankit Kumar</a><h1>Writing desk</h1>
    <form method="post" action="/admin/login"><input hidden autocomplete="username" name="username" value="owner">
    <label>Owner key<input name="key" type="password" required maxlength="128" autocomplete="current-password"></label>
    ${error?'<p role="alert">'+error+'</p>':''}<button>Sign in</button></form></main></body></html>`,
    {status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}

async function sign(secret,data) {
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=await crypto.subtle.sign('HMAC',key,encoder.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

function same(a,b) {
  return a.length===b.length && /^[\x20-\x7e]+$/.test(a) &&
    crypto.subtle.timingSafeEqual(encoder.encode(a),encoder.encode(b));
}

function redirect(path,value='') {
  return new Response(null,{status:303,headers:{...headers,Location:path,
    'Set-Cookie':cookie+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(value?ttl:0)}});
}

export async function login(request,env) {
  if(request.method==='GET')return form();
  const url=new URL(request.url);
  if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||
     !request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded'))
    return form('We couldn’t verify where this sign-in came from. Open /admin/ directly in a new tab and try again.',403);
  if(!configured(env))return new Response('Owner access has not been configured.',{status:503,headers});
  const input=(await request.formData()).get('key');
  if(typeof input!=='string'||!same(input,env.ADMIN_KEY))return form('Check your owner key and try again.',401);
  const expires=Date.now()+ttl*1000;
  return redirect('/admin/',expires+'.'+await sign(env.ADMIN_KEY,url.origin+'|'+expires));
}

export async function access(request,env) {
  const url=new URL(request.url);
  const session=request.headers.get('Cookie')?.split(/;\s*/).find(v=>v.startsWith(cookie+'='));
  if(configured(env)&&session){
    const [expires,sig]=session.slice(cookie.length+1).split('.');
    if(Number(expires)>Date.now()&&sig&&same(sig,await sign(env.ADMIN_KEY,url.origin+'|'+expires)))return;
  }
  if(url.pathname.startsWith('/api/'))fail(401,'Sign in to the writing desk to continue.');
  return form();
}

export function logout(request) {
  if(request.headers.get('Sec-Fetch-Site')==='cross-site')return new Response(null,{status:403,headers});
  return redirect('/');
}
