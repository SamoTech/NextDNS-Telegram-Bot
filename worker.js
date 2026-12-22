import {Panel, checkOwner, monitor, telegram} from './panel.js';

const ready = env => Boolean(env.BOT_TOKEN && env.NEXTDNS_API_KEY &&
  /^[1-9]\d{4,17}$/.test(env.OWNER_ID) && /^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(env.PUBLIC_URL));
const instance = env => env.ADMIN.get(env.ADMIN.idFromName('owner:'+env.OWNER_ID));
async function secret(env) {
  const buf = await crypto.subtle.digest('SHA-256',new TextEncoder().encode('nextdns-hook-v1:'+env.BOT_TOKEN));
  return Array.from(new Uint8Array(buf), x=>x.toString(16).padStart(2,'0')).join('');
}
export default {
  async fetch(req,env) {
    const url=new URL(req.url);
    if(url.pathname==='/health' && req.method==='GET' && ready(env))
      return instance(env).fetch('https://internal/status');
    if(url.pathname==='/health' && req.method==='GET')
      return Response.json({service:'NextDNS Telegram Bot',configured:ready(env)},{headers:{'cache-control':'no-store'}});
    if(!ready(env)||req.method!=='POST'||url.pathname!=='/telegram'||url.origin!==env.PUBLIC_URL||
      req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==await secret(env))
      return new Response('Not found',{status:404});
    const update=await req.json();
    if(!checkOwner(update,env.OWNER_ID)) return new Response('ok');
    return instance(env).fetch('https://internal/update',{method:'POST',body:JSON.stringify(update)});
  },
  async scheduled(event,env) {
    if(ready(env)) await instance(env).fetch('https://internal/tick',{method:'POST'});
  }
};
export class Manager {
  constructor(ctx,env){this.ctx=ctx;this.db=ctx.storage;this.env=env}
  async fetch(req){
    const db=this.db, env=this.env;
    if(new URL(req.url).pathname==='/status'){
      const cached=await db.get('probe2');
      if(cached && cached.until>Date.now())return Response.json(cached.report,{headers:{'cache-control':'no-store'}});
      const report={configured:true,telegram:false,webhook:false,nextdns:false,scheduled:!!(await db.get('tick'))};
      await db.put('probe2',{until:Date.now()+60000,report});
      const probes=await Promise.allSettled([
        telegram(env,'getWebhookInfo',{}).then(info=>{
          report.telegram=true;
          report.webhook=info.url===env.PUBLIC_URL+'/telegram' ? 'registered' : info.url?'other':'missing';
          if(info.last_error_date>Date.now()/1000-600)report.delivery='error';
        }),
        new Panel(db,env).api('profiles').then(data=>{report.nextdns=Array.isArray(data)})
      ]);
      for(const [i,probe] of probes.entries()){
        if(probe.status==='rejected'){
          const err=probe.reason;
          report[i?'dnsStatus':'botStatus']=err?.status||(['TypeError','TimeoutError','ReferenceError','SyntaxError'].includes(err?.name)?err.name:'unavailable');
        }
      }
      await db.put('probe2',{until:Date.now()+60000,report});
      return Response.json(report,{headers:{'cache-control':'no-store'}});
    }
    if(new URL(req.url).pathname==='/tick'){
      await db.put('tick',Date.now());
      await db.delete('probe2');
      const code=await secret(env), target=env.PUBLIC_URL+'/telegram';
      if(await db.get('hook')!==target+code || (await db.get('hookCheck')||0)<Date.now()-3600000){
        const info=await telegram(env,'getWebhookInfo',{});
        if(info.url && info.url!==target) return new Response('Other webhook',{status:409});
        if(info.url!==target || await db.get('hook')!==target+code)await telegram(env,'setWebhook',{url:target,secret_token:code,max_connections:1,allowed_updates:['message','callback_query']});
        await db.put('hook',target+code);
        await db.put('hookCheck',Date.now());
      }
      if(await db.get('started')) await monitor(db,env);
      return new Response('ok');
    }
    const u=await req.json();
    if(!checkOwner(u,env.OWNER_ID)) return new Response('Forbidden',{status:403});
    const fresh=await db.transaction(async tx=>{
      const seen=(await tx.get('seen'))||[];
      if(seen.includes(u.update_id))return false;
      await tx.put('seen',[u.update_id,...seen.slice(0,99)]);
      return true;
    });
    if(fresh){
      const panel=new Panel(db,env);
      try{await panel.update(u)}
      catch{await panel.screen('Operation failed. Check permissions, connectivity and current state before retrying.',[]).catch(()=>{})}
    }
    return new Response('ok');
  }
}
