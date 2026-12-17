import assert from 'node:assert/strict';
import {sendCopy} from '../worker/notify.js';
import {receive} from '../worker/contact.js';

const visitor={email:'visitor@example.com',message:'A new question\n<plain text>',updated:new Date().toISOString()};
const owner='owner@example.com';
let sent;
const mock={send:async mail=>{sent=mail}};
assert.equal(await sendCopy(mock,undefined,visitor),'off');
assert.equal(sent,undefined);
assert.equal(await sendCopy(mock,owner,visitor),'accepted');
assert.equal(sent.to,owner);
assert.equal(sent.replyTo,visitor.email);
assert.ok(sent.text.includes(visitor.message));
assert.equal(sent.html,undefined);
const data=new Map();
const bucket={put(key,body){
  data.set(key,JSON.parse(body));
  return {etag:crypto.randomUUID()};
}};
const submit=async mailer=>{
  const form=new FormData();
  form.set('email',visitor.email);
  form.set('message',visitor.message);
  form.set('to','other@example.com');
  const request=new Request('https://example.com/api/contact',{method:'POST',body:form});
  return receive(request,bucket,mailer,owner);
};
assert.deepEqual(await submit({send:async mail=>{
  assert.equal(data.size,1);
  assert.equal(mail.to,owner);
}}),{delivered:true});
assert.equal([...data.values()][0].copy,'accepted');
const warn=console.warn;
try{
  console.warn=()=>{};
  assert.deepEqual(await submit({send:async()=>{throw Error('Offline')}}),{delivered:true});
}finally{console.warn=warn}
assert.equal([...data.values()][1].copy,'failed');
assert.equal([...data.values()][1].message,visitor.message);
assert.equal(data.size,2);
console.log('Owner-only email copies, reply address, plain text and failure handling passed.');
