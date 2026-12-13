import {fail,field} from './storage.js';

const choices=['helpful','love','insightful','celebrate'];
const pageSize=20;

// Short-lived, per-source write limits. No IP addresses go into the database.
const limits=new Map();
function throttle(request,kind,maximum){
  const key=kind+':'+(request.headers.get('CF-Connecting-IP')||'local');
  const now=Date.now();
  let entry=limits.get(key);
  if(!entry||entry.until<=now){
    if(limits.size>=4096)limits.delete(limits.keys().next().value);
    entry={until:now+60000,count:0};
    limits.set(key,entry);
  }
  if(++entry.count>maximum)fail(429,'Please wait a minute before trying again.');
}

function page(sql,url,approved,slug){
  const before=Number(url.searchParams.get('before')??Number.MAX_SAFE_INTEGER);
  if(!Number.isSafeInteger(before)||before<1)fail(400,'Invalid page.');
  const rows=slug
    ? sql.exec('SELECT id,name,message,created FROM comments WHERE slug=? AND approved=1 AND id<? ORDER BY id DESC LIMIT ?',slug,before,pageSize+1)
    : sql.exec('SELECT id,slug,name,message,created FROM comments WHERE approved=? AND id<? ORDER BY id DESC LIMIT ?',approved,before,pageSize+1);
  const comments=Array.from(rows);
  const more=comments.length>pageSize;
  if(more)comments.pop();
  return {comments,next:more?comments.at(-1).id:null};
}

function totals(sql,slug,reader){
  const counts=Object.fromEntries(choices.map(choice=>[choice,0]));
  for(const row of sql.exec('SELECT choice,count(*) AS n FROM reactions WHERE slug=? GROUP BY choice',slug))
    counts[row.choice]=row.n;
  const [vote]=reader?sql.exec('SELECT choice FROM reactions WHERE slug=? AND reader=?',slug,reader):[];
  return {counts,selected:vote?.choice??null};
}

async function submission(request){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail(415,'Expected JSON.');
  if(Number(request.headers.get('Content-Length'))>12288)fail(413,'Message too long.');
  const input=await request.json().catch(()=>null);
  if(!input||typeof input!=='object')fail(400,'Invalid submission.');
  return input;
}

export async function discussion(request,sql,slug,assets,url){
  const reader=request.headers.get('X-Portfolio-Reader');
  if(reader&&!/^[a-f0-9-]{36}$/.test(reader))fail(400,'Invalid reader ID.');
  const input=request.method==='POST'?await submission(request):null;
  // After reading the request, check publication and write synchronously in the same object.
  if(!assets['/blog/'+slug+'/index.html']){
    const [post]=sql.exec('SELECT summary FROM entries WHERE key=?','posts/'+slug);
    if(!post||!JSON.parse(post.summary).published)fail(404,'Post not found.');
  }
  if(request.method==='GET'){
    const [{total}]=sql.exec('SELECT count(*) AS total FROM comments WHERE slug=? AND approved=1',slug);
    return {...page(sql,url,1,slug),total,...totals(sql,slug,reader)};
  }
  if(!input)fail(405,'Unsupported method.');
  if(input.kind==='reaction'){
    if(!reader||!(input.choice===null||choices.includes(input.choice)))fail(400,'Choose a listed reaction.');
    throttle(request,'reaction',30);
    if(input.choice===null)sql.exec('DELETE FROM reactions WHERE slug=? AND reader=?',slug,reader);
    else sql.exec('INSERT INTO reactions VALUES(?,?,?) ON CONFLICT(slug,reader) DO UPDATE SET choice=excluded.choice',slug,reader,input.choice);
    return totals(sql,slug,reader);
  }
  if(input.kind!=='comment'||input.website)fail(400,'Invalid comment.');
  const name=field(input.name??'',50,false)||'Anonymous';
  const message=field(input.message,1200);
  throttle(request,'comment',4);
  if(sql.exec('SELECT id FROM comments WHERE slug=? AND name=? AND message=? LIMIT 1',slug,name,message).toArray().length)
    fail(409,'You already submitted this comment.');
  const [{pending}]=sql.exec('SELECT count(*) AS pending FROM comments WHERE approved=0');
  if(pending>=500)fail(429,'Comments are temporarily paused. Please try later.');
  sql.exec('INSERT INTO comments(slug,name,message,created) VALUES(?,?,?,?)',slug,name,message,new Date().toISOString());
  return {pending:true};
}

export function moderate(request,sql,url){
  if(request.method==='GET'&&url.pathname==='/api/admin/comments'){
    const [{pending}]=sql.exec('SELECT count(*) AS pending FROM comments WHERE approved=0');
    if(url.searchParams.has('count'))return {pending};
    return {pending,...page(sql,url,url.searchParams.get('status')==='approved'?1:0)};
  }
  const id=Number(url.pathname.match(/^\/api\/admin\/comments\/(\d+)$/)?.[1]);
  if(!Number.isSafeInteger(id)||id<1)fail(404,'Comment not found.');
  let result;
  if(request.method==='DELETE')result=sql.exec('DELETE FROM comments WHERE id=?',id);
  else if(request.method==='PUT')result=sql.exec('UPDATE comments SET approved=1 WHERE id=? AND approved=0',id);
  else fail(405,'Unsupported method.');
  if(!result.rowsWritten)fail(409,'This comment has already changed. Refresh the list.');
  return {ok:true};
}
