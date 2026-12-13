// Conditional writes prevent one device from overwriting edits from another.
export class Database {
  constructor(storage) {
    this.storage=storage;
    this.sql=storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS entries (
      key TEXT PRIMARY KEY, version TEXT NOT NULL, summary TEXT, type TEXT, body BLOB NOT NULL
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS chunks (
      key TEXT, part INTEGER, body BLOB NOT NULL, PRIMARY KEY (key, part)
    )`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, name TEXT NOT NULL,
      message TEXT NOT NULL, created TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0
    )`);
    this.sql.exec('CREATE INDEX IF NOT EXISTS thread ON comments(slug,approved,id)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS moderation ON comments(approved,id)');
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reactions (
      slug TEXT NOT NULL, reader TEXT NOT NULL, choice TEXT NOT NULL, PRIMARY KEY(slug,reader)
    )`);
    this.sql.exec('CREATE INDEX IF NOT EXISTS totals ON reactions(slug,choice)');
  }

  get(key) {
    const [row]=this.sql.exec('SELECT version, type, body FROM entries WHERE key=?',key);
    if(!row)return null;
    if(!row.type)return {etag:row.version,json:()=>JSON.parse(row.body)};
    const chunks=this.sql.exec('SELECT body FROM chunks WHERE key=? ORDER BY part',key);
    const body=new Blob([row.body,...Array.from(chunks,c=>c.body)],{type:row.type});
    return {etag:row.version,body,httpMetadata:{contentType:row.type}};
  }

  async put(key,value,{onlyIf,customMetadata,httpMetadata}={}) {
    const type=httpMetadata?.contentType;
    const bytes=type ? await new Response(value).arrayBuffer() : null;
    const version=crypto.randomUUID();
    // Keep each SQL row comfortably below the platform's blob limit.
    const size=512*1024;
    return this.storage.transactionSync(()=>{
      const [current]=this.sql.exec('SELECT version FROM entries WHERE key=?',key);
      if(onlyIf?.etagMatches && onlyIf.etagMatches!==current?.version)return null;
      if(onlyIf?.etagDoesNotMatch==='*' && current)return null;
      this.sql.exec('INSERT OR REPLACE INTO entries VALUES(?,?,?,?,?)',
        key,version,customMetadata?.summary??null,type??null,bytes?bytes.slice(0,size):value);
      if(bytes){
        for(let i=size;i<bytes.byteLength;i+=size)
          this.sql.exec('INSERT INTO chunks VALUES(?,?,?)',key,i/size,bytes.slice(i,i+size));
      }
      return {etag:version};
    });
  }

  list({prefix}) {
    const rows=this.sql.exec(
      'SELECT key,version,summary FROM entries WHERE key GLOB ? AND summary IS NOT NULL',prefix+'*');
    return {objects:Array.from(rows,r=>({key:r.key,etag:r.version,customMetadata:{summary:r.summary}}))};
  }

  delete(key,version) {
    return this.storage.transactionSync(()=>{
      const result=version
        ? this.sql.exec('DELETE FROM entries WHERE key=? AND version=?',key,version)
        : this.sql.exec('DELETE FROM entries WHERE key=?',key);
      if(!result.rowsWritten)return false;
      if(key.startsWith('posts/')){
        const slug=key.slice('posts/'.length);
        this.sql.exec('DELETE FROM comments WHERE slug=?',slug);
        this.sql.exec('DELETE FROM reactions WHERE slug=?',slug);
      }
      this.sql.exec('DELETE FROM chunks WHERE key=?',key);
      return true;
    });
  }
}
