import MarkdownIt from 'markdown-it';
import {fail,field,list,read,save} from './storage.js';

const md=new MarkdownIt({html:false});
const escape=md.utils.escapeHtml;
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function editor(request,bucket,path,assets) {
  if(path==='/api/admin/posts'&&request.method==='GET')return list(bucket,'posts/');
  const slug=path.slice('/api/admin/posts/'.length);
  if(!slugPattern.test(slug)||slug.length>96)fail(400,'Use lowercase letters, numbers and hyphens for the URL.');
  const key='posts/'+slug;
  if(request.method==='GET')return await read(bucket,key)??fail(404,'Post not found.');
  if(request.method==='DELETE'){
    const version=field((await request.json())?.version,64);
    if(!bucket.delete(key,version))
      fail(409,'This post changed or was deleted. Refresh and review it before deleting.');
    return {deleted:true};
  }
  if(request.method!=='PUT')fail(405,'Unsupported method.');
  if(assets['/blog/'+slug+'/index.html'])fail(409,'A Markdown file already uses this URL.');
  const input=await request.json();
  const title=field(input.title,120);
  const body=field(input.body,120000);
  const description=field(input.description,280,false)||body.replace(/[#*_>`]/g,'').slice(0,155);
  const tags=field(input.tags,120,false).split(',').map(t=>t.trim()).filter(Boolean).slice(0,5);
  const cover=field(input.cover||'',500,false);
  if(cover&&!/^https:\/\/[^\s]+$/i.test(cover))fail(400,'Use an HTTPS link for the cover.');
  const old=await read(bucket,key);
  if((old?.version||'')!==(input.version||''))fail(409,'This URL is taken or the post changed. Copy your edits before reloading.');
  const updated=new Date().toISOString();
  const published=input.published===true;
  const date=published?(old?.date||updated):null;
  const minutes=Math.max(1,Math.ceil(body.split(/\s+/).length/220));
  const summary={title,slug,published,date,updated,minutes};
  return save(bucket,key,{...summary,description,tags,body,cover},old?.version,summary);
}

export async function live(bucket){
  return (await list(bucket,'posts/')).filter(p=>p.published).sort((a,b)=>b.date.localeCompare(a.date));
}

export function cards(posts){
  if(!posts.length)return '';
  return '<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">'+posts.map(p=>
    '<a class="panel" href="/blog/'+p.slug+'/">'+
    (p.cover?'<img class="aspect-video object-cover rounded-xl mb-4" alt="" src="'+escape(p.cover)+'">':'')+
    '<div class="meta">'+p.date.slice(0,10)+' · '+p.minutes+' min read</div>'+
    '<h3 class="my-4">'+escape(p.title)+'</h3><p>'+escape(p.description||'')+'</p>'+
    (p.tags||[]).map(t=>'<span class="tag mt-4 mr-2">'+escape(t)+'</span>').join('')+'</a>'
  ).join('')+'</div>';
}

export async function renderBlog(html,bucket,slug,origin){
  const all=await live(bucket);
  if(!slug){
    if(!all.length)return html;
    const posts=await Promise.all(all.map(p=>read(bucket,'posts/'+p.slug)));
    return html.replace(/<div id="empty-blog"[^>]*>[\s\S]*?<\/div>/,'')
      .replace('<div id="cloud-posts"></div>',()=>cards(posts.filter(p=>p?.published)));
  }
  const post=await read(bucket,'posts/'+slug);
  if(!post?.published)fail(404,'Post not found.');
  const related=all.filter(p=>p.slug!==slug).slice(0,3);
  const article='<div class="page wrap pb-24"><article class="entry">'+
    '<a href="/blog/" class="meta">Back to blog</a><h1>'+escape(post.title)+'</h1>'+
    '<p class="text-xl">'+escape(post.description)+'</p>'+
    '<div class="meta my-8">Ankit Kumar · '+post.date.slice(0,10)+' · '+post.minutes+' min read</div>'+
    post.tags.map(t=>'<span class="tag mr-2">'+escape(t)+'</span>').join('')+
    (post.cover?'<img class="rounded-xl my-8" alt="" src="'+escape(post.cover)+'">':'')+
    '<div class="writing">'+md.render(post.body)+'</div></article>'+
    (related.length?'<h2>More posts</h2>'+cards(related):'')+'</div>';
  return html.replace(/<title>.*?<\/title>/,()=>'<title>'+escape(post.title)+' | Ankit Kumar</title>')
    .replace(/<meta (?:name="description"|property="og:(?:title|description)")[^>]*>/g,'')
    .replace(/<link rel="canonical"[^>]*>/g,'')
    .replace('</head>',()=>'<meta name="description" content="'+escape(post.description)+'"><meta property="og:title" content="'+escape(post.title)+'"><link rel="canonical" href="'+escape(origin)+'/blog/'+slug+'/"></head>')
    .replace(/<main\b[^>]*>[\s\S]*?<\/main>/,()=>'<main id="content">'+article+'</main>');
}

export function addFeed(xml,posts,origin){
  const root=escape(origin)+'/blog/';
  if(xml.includes('</channel>')){
    const entries=posts.map(p=>'<item><title>'+escape(p.title)+'</title><link>'+root+p.slug+'/</link><guid>'+root+p.slug+'/</guid><pubDate>'+new Date(p.date).toUTCString()+'</pubDate></item>').join('');
    return xml.replace('</channel>',()=>entries+'</channel>');
  }
  return xml.replace('</urlset>',()=>posts.map(p=>'<url><loc>'+root+p.slug+'/</loc></url>').join('')+'</urlset>');
}

export const preview=body=>md.render(field(body,120000,false));

