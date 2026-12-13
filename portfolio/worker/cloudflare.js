import { DurableObject } from 'cloudflare:workers';
import { handler } from './index.js';
import { Database } from './database.js';
import { access, login, logout } from './login.js';

// All public requests reach this handler through a single private binding.
// Never trust identity headers supplied by clients on either public hostname.
const serve=handler(access);

export class PortfolioStore extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.bucket=new Database(ctx.storage);
  }
  async fetch(request) {
    const path=new URL(request.url).pathname;
    if(path==='/admin/login')return login(request,this.env);
    if(path==='/admin/logout')return logout(request);
    return serve(request,{BUCKET:this.bucket,ADMIN_KEY:this.env.ADMIN_KEY});
  }
}

export default {
  fetch(request,env) {
    const url=new URL(request.url);
    if(url.protocol!=='https:' && !['localhost','127.0.0.1'].includes(url.hostname)){
      url.protocol='https:';
      return Response.redirect(url.href,308);
    }
    return env.PORTFOLIO.getByName('portfolio').fetch(request);
  }
};
