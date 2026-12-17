import {fail} from './storage.js';

// Short-lived, per-source write limits. No IP addresses go into the database.
const limits=new Map();
export function throttle(request,kind,maximum){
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
