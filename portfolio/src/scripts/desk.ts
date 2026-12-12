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
   btn.textContent=post.title;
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
form.onsubmit=async event=>{
 event.preventDefault();
 const published=(event.submitter as HTMLButtonElement)?.value==='publish';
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
 }catch(e){notice(feedback,(e as Error).message,true)}
}
init();

