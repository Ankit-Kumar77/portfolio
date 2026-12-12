export function fail(status,message) {
  throw Response.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
}

export async function read(bucket,key) {
  const object=await bucket.get(key);
  return object ? {...await object.json(),version:object.etag} : null;
}

export async function save(bucket,key,data,version,summary={}) {
  const object=await bucket.put(key,JSON.stringify(data),{
    onlyIf:version ? {etagMatches:version} : {etagDoesNotMatch:'*'},
    customMetadata:{summary:JSON.stringify(summary)}
  });
  if(!object)fail(409,'Another device changed this entry. Copy your edits and reload before saving.');
  return {...data,version:object.etag};
}

export async function list(bucket,prefix) {
  const entries=[];
  let cursor;
  do {
    const page=await bucket.list({prefix,cursor,include:['customMetadata']});
    for(const item of page.objects){
      let summary=item.customMetadata?.summary;
      if(!summary)summary=(await bucket.head(item.key))?.customMetadata?.summary;
      if(summary)entries.push({...JSON.parse(summary),version:item.etag});
    }
    cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
  return entries.sort((a,b)=>b.updated.localeCompare(a.updated));
}

export async function authorize(request,env) {
  const id=request.headers.get('oai-authenticated-user-id');
  const email=request.headers.get('oai-authenticated-user-email');
  if(!id || !email)fail(401,'Sign in with ChatGPT to continue.');
  if(!env.ADMIN_EMAIL || email.toLowerCase()!==env.ADMIN_EMAIL.trim().toLowerCase())
    fail(403,'Only the portfolio owner can access this page.');
  // Pin the site-scoped identity on the first verified owner visit.
  let owner=await env.BUCKET.get('access/owner');
  if(!owner){
    await env.BUCKET.put('access/owner',id,{onlyIf:{etagDoesNotMatch:'*'}});
    owner=await env.BUCKET.get('access/owner');
  }
  if(!owner || await owner.text()!==id)fail(403,'Owner account required.');
}

export function field(value,limit,required=true) {
  if(typeof value!=='string'||value.length>limit||(required&&!value.trim()))
    fail(400,'Check the required fields and their length.');
  return value.trim();
}

