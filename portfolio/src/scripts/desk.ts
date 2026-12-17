type Post = {
 title:string;slug:string;description:string;body:string;tags:string[];
 published:boolean;updated:string;cover:string;version:string;
};
const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const form=byId<HTMLFormElement>('article');
const input=(name:string)=>form.elements.namedItem(name) as HTMLInputElement;
const preview=byId('preview');
const feedback=byId('feedback');
const saved=byId('save-state');
const toggle=byId<HTMLButtonElement>('toggle-preview');
let current:Post|undefined;
let dirty=false,manualSlug=false,busy=false;

function notice(target:HTMLElement,message:string,error=false){
 target.textContent=message;
 target.classList.toggle('error',error);
}

export async function api(path:string,method='GET',body?:unknown){
 const response=await fetch('/api/admin/'+path,{
   method,headers:{'Content-Type':'application/json','X-Portfolio':'1'},
   body:body===undefined?undefined:JSON.stringify(body)
 });
 if(response.redirected||response.status===401)throw Error('Your session expired. Copy any unsaved text and sign in again.');
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Please try again.');
 return data;
}

function editing(){
 preview.hidden=true;byId('body-label').hidden=false;toggle.textContent='Preview';
}
function load(post?:Post){
 current=post;dirty=false;manualSlug=!!post;editing();
 form.reset();
 for(const key of ['title','slug','description','cover','body'] as const)input(key).value=post?.[key]||'';
 input('slug').readOnly=!!post;
 input('tags').value=post?.tags.join(', ')||'';
 byId('state').textContent=post?(post.published?'Published':'Draft'):'New draft';
 byId('draft').textContent=post?.published?'Move to drafts':'Save draft';
 byId('publish').textContent=post?.published?'Publish changes':'Publish';
 byId('delete-post').hidden=!post;
 const view=byId<HTMLAnchorElement>('view');
 view.hidden=!post?.published;
 view.href='/blog/'+post?.slug+'/';
 notice(saved,'');
}
function canSwitch(){return !busy&&(!dirty||confirm('Discard unsaved changes?'))}
function lock(value:boolean){
 busy=value;
 form.querySelectorAll('button,input,textarea').forEach(el=>(el as HTMLInputElement).disabled=value);
}
async function refresh(){
 const posts:Post[]=await api('posts');
 const items=byId('library');
 items.replaceChildren();
 if(!posts.length)items.textContent='Your saved posts will appear here.';
 for(const post of posts){
   const btn=document.createElement('button');
   const edit=document.createElement('span');
   edit.className='edit-label';
   edit.textContent='Edit';
   btn.append(edit,post.title);
   btn.setAttribute('aria-label','Edit '+post.title);
   btn.setAttribute('aria-current',String(post.slug===current?.slug));
   const meta=document.createElement('small');
   meta.textContent=(post.published?'Published':'Draft')+' · '+new Date(post.updated).toLocaleDateString();
   btn.append(meta);
   btn.onclick=async()=>{
     if(!canSwitch())return;
     lock(true);
     try{
       load(await api('posts/'+post.slug));
       items.querySelectorAll('button').forEach(item=>item.setAttribute('aria-current',String(item===btn)));
       form.scrollIntoView({block:'start'});
     }catch(e){notice(feedback,(e as Error).message,true)}
     finally{lock(false)}
   };
   items.append(btn);
 }
}
byId('new').onclick=()=>{
 if(!canSwitch())return;
 load();input('title').focus();
 byId('library').querySelectorAll('button').forEach(item=>item.removeAttribute('aria-current'));
};
form.oninput=event=>{
 dirty=true;notice(saved,'Unsaved changes');
 if(event.target===input('slug'))manualSlug=!!input('slug').value;
 if(!manualSlug)input('slug').value=input('title').value.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,96).replace(/^-|-$/g,'');
};
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=true}});
toggle.onclick=async()=>{
 if(!preview.hidden)return editing();
 if(!input('body').value.trim()){input('body').focus();return}
 lock(true);
 try{
   const result=await api('preview','POST',{body:input('body').value});
   preview.innerHTML=result.html;
   preview.hidden=false;byId('body-label').hidden=true;toggle.textContent='Write';
 }catch(e){notice(saved,(e as Error).message,true)}
 finally{lock(false)}
};
form.onsubmit=event=>event.preventDefault();
byId('publish').onclick=()=>submitPost(true);
byId('draft').onclick=()=>submitPost(false);
byId('delete-post').onclick=async()=>{
 if(busy||!current)return;
 const {title,slug,version}=current;
 if(!confirm('Permanently delete “'+title+'”, its comments, reactions and any unsaved edits? This cannot be undone.'))return;
 lock(true);
 try{
   await api('posts/'+slug,'DELETE',{version});
   load();
   notice(saved,'Post deleted.');
   void refreshComments();
   await refresh();
 }catch(e){notice(saved,(e as Error).message,true)}
 finally{lock(false)}
};
async function submitPost(published:boolean){
 if(busy || !form.reportValidity())return;
 if(!published&&current?.published&&!confirm('Remove this post from the blog and keep it as a draft?'))return;
 const data=Object.fromEntries(new FormData(form));
 lock(true);notice(saved,'Saving…');
 try{
   const result=await api('posts/'+data.slug,'PUT',{...data,published,version:current?.version});
   load(result);notice(saved,published?'Published to your blog.':'Draft saved.');
   await refresh();
 }catch(e){notice(saved,(e as Error).message,true)}
 finally{lock(false)}
};
async function init(){
 try{
   await refresh();
   feedback.textContent='Only you can see drafts. Publishing makes a post visible to everyone with access to this site.';
   byId('workspace').hidden=false;
   void refreshComments();
   if(location.hash==='#inbox')openInbox();
   else void checkMessages();
   window.setInterval(()=>{if(!document.hidden)void checkMessages()},60000);
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)void checkMessages()});
 }catch(e){notice(feedback,(e as Error).message,true)}
}
init();

const messages=byId('messages');
const profile=byId<HTMLFormElement>('profile');
const result=byId('profile-feedback');
function fillSettings(data:Record<string,string>){
 profile.reset();
 for(const key of ['version','booking']){
   (profile.elements.namedItem(key) as HTMLInputElement).value=data[key];
 }
 for(const key of ['photo','resume']){
   const options=byId(key+'-options');
   options.hidden=!data[key];
   options.querySelector('a')!.href=data[key]||'/';
 }
}
byId('settings').onclick=async()=>{
 moderation.hidden=true;
 messages.hidden=true;
 if(!profile.hidden){profile.hidden=true;return}
 try{
   fillSettings(await api('settings'));
   profile.hidden=false;
 }catch(e){notice(feedback,(e as Error).message,true)}
};
profile.onsubmit=async event=>{
 event.preventDefault();
 const btn=profile.querySelector('button')!;
 btn.disabled=true;
 notice(result,'Saving profile…');
 try{
   const response=await fetch('/api/admin/settings',{method:'POST',body:new FormData(profile),headers:{'X-Portfolio':'1'}});
   const data=await response.json();
   if(!response.ok)throw Error(data.error);
   fillSettings(data);
   notice(result,'Your profile is up to date.');
 }catch(e){notice(result,(e as Error).message,true)}
 finally{btn.disabled=false}
};
const mailCount=byId('mail-count');
const mailStatus=byId('mail-status');
const reloadMail=byId<HTMLButtonElement>('refresh-mail');
let latestMessage:string|null|undefined;
let lastViewed:string|null|undefined;
try{lastViewed=localStorage.getItem('desk-last-message')??undefined}catch{}
let mailRequest=0;
async function checkMessages(force=false){
 const request=++mailRequest;
 const container=byId('received');
 if(force){reloadMail.disabled=true;notice(mailStatus,'Checking for messages…')}
 try{
   const summary=await api('inbox?summary=1');
   if(request!==mailRequest)return;
   const fresh=summary.latest&&summary.latest!==lastViewed;
   mailCount.textContent='('+summary.count+')'+(fresh?' · New':'');
   if(messages.hidden||(!force&&latestMessage===summary.latest))return;
   const rows=await api('inbox');
   if(request!==mailRequest)return;
   latestMessage=summary.latest;
   if(!messages.hidden){
     lastViewed=summary.latest;
     if(lastViewed)try{localStorage.setItem('desk-last-message',lastViewed)}catch{}
     mailCount.textContent='('+summary.count+')';
   }
   container.replaceChildren();
   notice(mailStatus,rows.length?(fresh?'New message. ':'')+'Showing '+rows.length+' of '+summary.count+' messages, newest first.':'No messages yet.');
   for(const row of rows){
     const item=document.createElement('article');
     const reply=document.createElement('a');
     reply.href='mailto:'+encodeURIComponent(row.email).replace('%40','@');
     reply.textContent=row.email;
     reply.className='underline';
     item.append(reply,' · '+new Date(row.updated).toLocaleString()+'\n\n'+row.message);
     container.append(item);
   }
 }catch(e){
   if(request!==mailRequest)return;
   mailCount.textContent='!';
   notice(mailStatus,(e as Error).message,true);
 }finally{if(request===mailRequest)reloadMail.disabled=false}
}
function openInbox(){
 moderation.hidden=true;
 profile.hidden=true;
 messages.hidden=false;
 void checkMessages(true);
}
byId('mail').onclick=()=>{
 if(messages.hidden)openInbox();
 else messages.hidden=true;
};
reloadMail.onclick=()=>checkMessages(true);

type Review={id:number;slug:string;name:string;message:string;created:string};
const moderation=byId('moderation');
const reviews=byId('reviews');
const reviewStatus=byId('review-status');
const older=byId<HTMLButtonElement>('older');
let reviewFilter='pending',reviewRequest=0;
function showCount(count:number){
 byId('pending-count').textContent=count?' ('+count+')':'';
}
function renderReview(row:Review){
 const item=document.createElement('article');
 const post=document.createElement('a');
 post.href='/blog/'+row.slug+'/#discussion';
 post.target='_blank';
 post.rel='noopener';
 post.textContent=row.slug;
 post.className='underline';
 const text=document.createElement('p');
 text.textContent=row.message;
 const actions=document.createElement('div');
 actions.className='tools';
 item.append(row.name+' on ',post,' · '+new Date(row.created).toLocaleString(),text,actions);
 function action(approve:boolean){
   const button=document.createElement('button');
   button.className='action '+(approve?'primary':'danger');
   button.textContent=approve?'Approve':'Delete comment';
   button.onclick=async()=>{
     if(!approve&&!confirm('Permanently delete this comment?'))return;
     const buttons=actions.querySelectorAll('button');
     buttons.forEach(b=>b.disabled=true);
     try{
       await api('comments/'+row.id,approve?'PUT':'DELETE');
       item.remove();
       notice(reviewStatus,approve?'Comment approved.':'Comment deleted.');
       if(!reviews.childElementCount)await refreshComments();
       else await countPending();
     }catch(e){notice(reviewStatus,(e as Error).message,true)}
     finally{buttons.forEach(b=>b.disabled=false)}
   };
   actions.append(button);
 }
 if(reviewFilter==='pending')action(true);
 action(false);
 reviews.append(item);
}
async function countPending(){
 const data=await api('comments?count=1');
 showCount(data.pending);
}
async function refreshComments(before?:number){
 const request=++reviewRequest;
 try{
   if(moderation.hidden){await countPending();return}
   if(!before)reviews.replaceChildren();
   older.hidden=true;
   notice(reviewStatus,'Loading comments…');
   const data=await api('comments?status='+reviewFilter+(before?'&before='+before:''));
   if(request!==reviewRequest)return;
   showCount(data.pending);
   for(const row of data.comments)renderReview(row);
   notice(reviewStatus,reviews.childElementCount?'':reviewFilter==='pending'?'No comments awaiting review.':'No approved comments yet.');
   older.hidden=!data.next;
   older.onclick=()=>refreshComments(data.next);
 }catch(e){
   if(request!==reviewRequest)return;
   if(before)older.hidden=false;
   notice(reviewStatus,(e as Error).message,true);
 }
}
byId('comments').onclick=()=>{
 messages.hidden=true;
 profile.hidden=true;
 moderation.hidden=!moderation.hidden;
 if(!moderation.hidden)void refreshComments();
};
for(const filter of ['pending','approved']){
 byId(filter).onclick=()=>{
   reviewFilter=filter;
   for(const button of ['pending','approved'])byId(button).setAttribute('aria-pressed',String(button===filter));
   void refreshComments();
 };
}

