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

export function field(value,limit,required=true) {
  if(typeof value!=='string'||value.length>limit||(required&&!value.trim()))
    fail(400,'Check the required fields and their length.');
  return value.trim();
}

