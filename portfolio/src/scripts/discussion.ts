type CommentRow={name:string;message:string;created:string};
type Reactions={counts:Record<string,number>;selected:string|null};

function readerId(slug:string){
 const key='reaction:'+slug;
 const fresh=crypto.randomUUID();
 try{
   const existing=localStorage.getItem(key);
   if(existing&&/^[a-f0-9-]{36}$/.test(existing))return existing;
   localStorage.setItem(key,fresh);
 }catch{/* Storage may be disabled. Keep the choice for this page visit. */}
 return fresh;
}

function start(slug:string){
 const root=document.getElementById('discussion')!;
 root.hidden=false;
 const form=root.querySelector('form')!;
 const choices=root.querySelectorAll<HTMLButtonElement>('button[data-choice]');
 const list=document.getElementById('comment-list')!;
 const more=document.getElementById('more-comments') as HTMLButtonElement;
 const reader=readerId(slug);
 let selected:string|null=null;
 let next:number|null=null;

 function status(id:string,message:string,error=false){
   const element=document.getElementById(id+'-status')!;
   element.textContent=message;
   element.classList.toggle('error',error);
 }
 async function request(body?:unknown,before?:number|null){
   const response=await fetch('/api/discussion/'+slug+(before?'?before='+before:''),{
     method:body?'POST':'GET',
     headers:{'X-Portfolio-Reader':reader,'X-Portfolio':'1','Content-Type':'application/json'},
     body:body?JSON.stringify(body):undefined
   });
   const data=await response.json().catch(()=>null);
   if(!response.ok||!data)throw Error(data?.error||'Could not load the discussion. Please try again.');
   return data;
 }
 function updateReactions(data:Reactions){
   selected=data.selected;
   for(const button of choices){
     const choice=button.dataset.choice!;
     button.setAttribute('aria-pressed',String(selected===choice));
     button.querySelector('span')!.textContent=String(data.counts[choice]);
     button.disabled=false;
   }
 }
 for(const button of choices){
   button.onclick=async()=>{
     const choice=selected===button.dataset.choice?null:button.dataset.choice;
     choices.forEach(b=>b.disabled=true);
     try{
       updateReactions(await request({kind:'reaction',choice}));
       status('reaction',choice?'Reaction saved. Tap again to remove it.':'Reaction removed.');
     }catch(e){status('reaction',(e as Error).message,true)}
     finally{choices.forEach(b=>b.disabled=false)}
   };
 }
 form.onsubmit=async event=>{
   event.preventDefault();
   const button=form.querySelector('button')!;
   if(button.disabled)return;
   const input=Object.fromEntries(new FormData(form));
   button.disabled=true;
   status('comment','Submitting…');
   try{
     await request({kind:'comment',...input});
     form.reset();
     status('comment','Thanks! Your comment is waiting for review.');
   }catch(e){status('comment',(e as Error).message,true)}
   finally{button.disabled=false}
 };
 function addComment(row:CommentRow){
   const article=document.createElement('article');
   const name=document.createElement('strong');
   name.textContent=row.name;
   const time=document.createElement('time');
   time.dateTime=row.created;
   time.textContent=new Date(row.created).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
   const message=document.createElement('p');
   message.textContent=row.message;
   article.append(name,time,message);
   list.append(article);
 }
 async function load(){
   more.disabled=true;
   status('thread','Loading comments…');
   try{
     const data=await request(undefined,next);
     if(!next)updateReactions(data);
     document.getElementById('comment-count')!.textContent=String(data.total);
     for(const row of data.comments)addComment(row);
     next=data.next;
     more.hidden=!next;
     more.textContent='Load older comments';
     status('thread','');
   }catch(e){
     status('thread',(e as Error).message,true);
     more.textContent='Try again';
     more.hidden=false;
   }finally{more.disabled=false}
 }
 more.onclick=load;
 void load();
}

const slug=location.pathname.match(/^\/blog\/([a-z0-9-]+)(?:\/(?:index\.html)?)?$/)?.[1];
if(slug)start(slug);
