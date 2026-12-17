import {fail,field,list,read,save} from './storage.js';
import {sendCopy} from './notify.js';
import {throttle} from './throttle.js';

export async function receive(request,bucket,mailer,recipient) {
  if(Number(request.headers.get('Content-Length'))>32768)fail(413,'Contact form is too large.');
  const data=await request.formData();
  if(data.get('website'))fail(400,'Check the form.');
  const email=field(data.get('email'),254);
  const raw=data.get('message');
  const message=field(typeof raw==='string'?raw.replace(/\r\n?/g,'\n'):raw,2000);
  if(!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email))fail(400,'Check the email address.');
  throttle(request,'contact',5);
  const updated=new Date().toISOString();
  const id=crypto.randomUUID();
  const record={email,message,updated};
  const enabled=!!(mailer&&recipient);
  const saved=await save(bucket,'inbox/'+id,{...record,copy:enabled?'pending':'off'},null,{id,updated});
  // The stored copy is authoritative even if email is temporarily unavailable.
  if(enabled){
    const copy=await sendCopy(mailer,recipient,record);
    try{await save(bucket,'inbox/'+id,{...record,copy},saved.version,{id,updated})}
    catch{console.warn('Could not update email status for a saved contact message.')}
  }
  return {delivered:true};
}

export async function inbox(bucket,summary=false) {
  const messages=await list(bucket,'inbox/');
  if(summary)return {count:messages.length,latest:messages[0]?.id??null};
  return Promise.all(messages.slice(0,50).map(async item=>({
    ...await read(bucket,'inbox/'+item.id),id:item.id
  })));
}

export async function settings(bucket) {
  return await read(bucket,'profile/settings')||{booking:'',photo:'',resume:'',version:''};
}

export async function update(request,bucket) {
  const data=await request.formData();
  const previous=await settings(bucket);
  if(previous.version!==data.get('version'))fail(409,'Settings changed elsewhere. Refresh and try again.');
  const booking=field(data.get('booking'),512,false);
  if(booking&&!/^https:\/\/[a-z0-9.-]+\//i.test(booking))fail(400,'Enter an HTTPS booking link.');
  const next={booking,photo:previous.photo,resume:previous.resume};
  for(const name of ['photo','resume']){
    const file=data.get(name);
    if(data.has('remove-'+name))next[name]='';
    if(!file?.size)continue;
    const allowed=name==='resume'?['application/pdf']:['image/jpeg','image/png','image/webp'];
    if(!allowed.includes(file.type)||file.size>5*1024*1024)
      fail(400,'Use a JPEG, WebP or PNG photo and a PDF résumé, each up to 5 MB.');
    const key='media/'+crypto.randomUUID();
    await bucket.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
    next[name]='/'+key;
  }
  const result=await save(bucket,'profile/settings',next,previous.version);
  for(const name of ['photo','resume']){
    if(previous[name]&&previous[name]!==next[name])await bucket.delete(previous[name].slice(1));
  }
  return result;
}

export function applyProfile(html,profile) {
  const {photo,resume,booking}=profile;
  if(photo)html=html.replace(/<b class="monogram"[^>]*>[^<]*<\/b>/g,
    '<img alt="Ankit Kumar" class="size-28 rounded-full object-cover" src="'+photo+'">');
  if(resume)html=html.replace('</nav>','<a class="resume" href="'+resume+'" target="_blank" rel="noopener">Résumé</a></nav>');
  if(booking)html=html.replace(/<span id="booking-slot"[^>]*><\/span>/,()=>'<a class="action" rel="noopener" href="'+new URL(booking).href.replaceAll('&','&amp;').replaceAll('"','&quot;')+'">Book a call</a>');
  return html;
}

