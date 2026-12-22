import test from 'node:test';
import assert from 'node:assert/strict';
import {Panel,monitor,detect,checkOwner} from './panel.js';
import worker,{Manager} from './worker.js';
const env={OWNER_ID:'123456',BOT_TOKEN:'fake',NEXTDNS_API_KEY:'fake',PUBLIC_URL:'https://example.workers.dev'};
const msg=(id=123456,text='/start')=>({update_id:1,message:{chat:{id,type:'private'},from:{id},text}});
const cb=(data,id=123456)=>({update_id:2,callback_query:{id:'2',data,message:msg().message,from:{id}}});
class DB extends Map{
 put(k,v){this.set(k,structuredClone(v))}
 transaction(fn){return fn(this)}
}
const good='video.fdemo1-3.fna.fbcdn.net';
function mock(){
 const db=new DB(),requests=[],ps=[{id:'abc',role:'owner',name:'Home'},{id:'xyz',role:'viewer',name:'Shared'}];
 const data={profiles:ps,'profiles/abc/logs':[{domain:good},{domain:'app.eufy.com'}],'profiles/xyz/logs':[],'profiles/abc/allowlist':[],'profiles/abc/denylist':[]};
 global.fetch=async(url,opts)=>{
   const tg=url.startsWith('https://api.telegram.org/');
   const path=new URL(url).pathname.slice(1);
   requests.push({path,tg,method:opts.method,body:opts.body&&JSON.parse(opts.body)});
   return Response.json(tg?{ok:true,result:{}}:{data:data[path]??[]});
 };
 const panel=new Panel(db,env);
 const press=async title=>{
   const button=requests.at(-1).body.reply_markup.inline_keyboard.flat().find(x=>x.text.includes(title));
   assert.ok(button,title);
   await panel.update(cb(button.callback_data));
 };
 return {db,requests,ps,data,panel,press,writes:()=>requests.filter(x=>!x.tg&&x.method!=='GET')};
}
test('owner private only',()=>{
 assert.ok(checkOwner(msg(),env.OWNER_ID));assert.ok(!checkOwner(msg(456),env.OWNER_ID));
 const u=msg();u.message.chat.type='group';assert.ok(!checkOwner(u,env.OWNER_ID));
 assert.ok(!checkOwner(cb('x',432),env.OWNER_ID));assert.ok(!checkOwner(msg(),undefined));
});
test('fail closed on missing env or forged webhook',async()=>{
 for(const e of [{},env])assert.equal((await worker.fetch(new Request(env.PUBLIC_URL+'/telegram',{method:'POST'}),e)).status,404);
});
test('menu click and confirmation',async()=>{
 const {panel,press,requests,writes}=mock();
 await panel.update(msg());await press('Home');await press('Lists');await press('⛔');await press('Add');
 await panel.update(msg(123456,'example.org'));assert.equal(writes().length,0);
 const button=requests.at(-1).body.reply_markup.inline_keyboard[0][0];
 await press('Confirm');await panel.update(cb(button.callback_data));assert.equal(writes().length,1);
 assert.equal(writes()[0].path,'profiles/abc/denylist');
});
test('expiry',async()=>{
 const {db,panel,press,writes}=mock();await panel.route('plan','abc','DELETE','logs',null,'clear');db.get('ui').until=0;
 await press('Confirm');assert.equal(writes().length,0);
});
test('viewer cannot write or delete as owner',async()=>{
 const {panel,db}=mock();
 await panel.route('plan','xyz','POST','denylist',{id:'example.org'},'Blocking');
 assert.ok(!db.get('ui').buttons.some(x=>x[1]==='commit'));
 await assert.rejects(panel.route('plan','xyz','DELETE','',null,'Delete profile permanently'));
});
test('bulk excludes viewer',async()=>{
 const {panel,press,writes}=mock();await panel.input('example.org','*','add','denylist');await press('Confirm');assert.equal(writes().length,1);
});
test('ignore duplicate updates',async()=>{
 const {db,requests}=mock();const m=new Manager({storage:db},env);
 for(let i=0;i<2;i++)await m.fetch(new Request('https://internal/update',{method:'POST',body:JSON.stringify(msg())}));
 assert.equal(requests.filter(x=>x.tg).length,1);
});
test('alerts deduplicate, default read only',async()=>{
 const {db,requests,writes}=mock();await monitor(db,env);await monitor(db,env);
 assert.equal(writes().length,0);assert.equal(requests.filter(x=>x.tg).length,1);
});
test('auto never includes camera or pictures',async()=>{
 const {db,writes}=mock();db.put('mode:abc','auto');await monitor(db,env);
 assert.deepEqual(writes().map(x=>x.body.id),[good]);
 assert.deepEqual(detect([{domain:'scontent.xx.fbcdn.net'},{domain:good,status:'blocked'},{domain:good+'.example.org'}]),[]);
});
test('respect allowlist and disabled rules',async()=>{
 const {db,data,writes}=mock();db.put('mode:abc','auto');data['profiles/abc/allowlist']=[{id:'fbcdn.net'}];await monitor(db,env);
 data['profiles/abc/allowlist']=[];data['profiles/abc/denylist']=[{id:good,active:false}];await monitor(db,env);
 assert.equal(writes().length,0);
});
test('setup redaction',async()=>{
 const {panel,requests,data}=mock();data['profiles/abc/setup']={linkedIp:{updateToken:'HIDDEN'}};
 await panel.route('section','abc','setup');assert.ok(!requests.at(-1).body.text.includes('HIDDEN'));
});
test('reject malformed domain',async()=>{
 await assert.rejects(mock().panel.input('../a.b','abc','add','denylist'));
});
test('paginate profile picker',async()=>{
 const {panel,press,ps}=mock();for(let i=0;i<12;i++)ps.push({id:'id'+i,role:'viewer'});
 await panel.update(msg());await press('Next');await press('Previous');
});
test('safe connection summary cached without account data',async()=>{
 const {db,requests}=mock(),m=new Manager({storage:db},env);
 for(let i=0;i<2;i++){
   const result=await (await m.fetch(new Request('https://internal/status'))).json();
   assert.deepEqual(result,{configured:true,telegram:true,nextdns:true,webhook:'missing',scheduled:false});
 }
 assert.equal(requests.length,2);
});
test('scheduled webhook registration only once and never replace a foreign webhook',async()=>{
 const {db,requests}=mock(),m=new Manager({storage:db},env);
 for(let i=0;i<2;i++)await m.fetch(new Request('https://internal/tick'));
 assert.equal(requests.filter(x=>x.path.endsWith('setWebhook')).length,1);
 global.fetch=async()=>Response.json({ok:true,result:{url:'https://other.example/'}})
 db.delete('hook');
 assert.equal((await m.fetch(new Request('https://internal/tick'))).status,409);
});
test('Cloudflare compatible redirect policy rejects redirects without forwarding credentials',async()=>{
 const {panel}=mock();
 let calls=0;
 global.fetch=async(url,opts)=>{
   calls++;
   assert.equal(opts.redirect,'manual');
   return Response.redirect('https://example.org/',302);
 };
 await assert.rejects(panel.api('profiles'),{status:302});
 assert.equal(calls,1);
});
test('recent logs omit empty search and encode user filters',async()=>{
 const {panel}=mock(),urls=[];
 const api=panel.api.bind(panel);
 panel.api=(path)=>{urls.push(path);return api(path)};
 await panel.route('logs','abc','');
 await panel.route('logs','abc','test&scope');
 assert.deepEqual(urls,['profiles/abc/logs?from=-24h&limit=20','profiles/abc/logs?from=-24h&limit=20&search=test%26scope']);
});
test('two monitoring batches cover eight profiles',async()=>{
 const {db,ps,requests}=mock();
 for(let i=0;i<6;i++)ps.push({id:'p'+i,role:'viewer'});
 await monitor(db,env);await monitor(db,env);
 const paths=requests.filter(r=>r.path.endsWith('/logs')).map(x=>x.path);
 assert.equal(paths.length,10);assert.equal(new Set(paths).size,8);
});
test('bulk auto only after confirmation and only for editable profiles; dashboard reads persisted settings',async()=>{
 const {panel,ps,db,press,requests}=mock();
 for(let i=0;i<7;i++)ps.push({id:'p'+i,role:'owner'});
 await panel.route('bulk','*');await press('Auto-block Facebook video');
 assert.equal(db.get('mode:abc'),undefined);
 await press('Confirm');assert.equal(db.get('mode:xyz'),undefined);
 assert.equal([...db.keys()].filter(k=>k.startsWith('mode:')).length,8);
 await press('Check video blocking');
 assert.equal(requests.at(-1).body.text.match(/Auto/g).length,7);
});
test('video-only matching, no broad rules or image hosts; exact write and readback',async()=>{
 const {db,data,writes,panel,requests}=mock();
 const hosts=['facebook.com','m.facebook.com','fbcdn.net','fna.fbcdn.net','graph.facebook.com','scontent.fdemo1-12.fna.fbcdn.net','static.xx.fbcdn.net','scontent.xx.fbcdn.net','video.xx.fbcdn.net','video.fdemo1-12.fna.fbcdn.net.attacker.test','instagram.com'];
 db.put('mode:abc','auto');
 data['profiles/abc/logs']=[...hosts,good,'video-demo1-1.xx.fbcdn.net'].map(domain=>({domain}));
 await monitor(db,env);
 assert.deepEqual(writes().map(x=>x.body.id),[good,'video-demo1-1.xx.fbcdn.net']);
 data['profiles/abc/denylist']=writes().map(x=>x.body);
 await monitor(db,env);assert.equal(writes().length,2);
 await panel.route('audit','*',0);
 assert.match(requests.at(-1).body.text,/Video rules 2 · Broad or image rules 0/);
});
test('quick log buttons deduplicate and require scoped confirmation, including cancel',async()=>{
 const {panel,requests,data,writes,press}=mock();
 data['profiles/abc/logs']=[{domain:good},{domain:good},{domain:'test.example.org',status:'blocked'}];
 await panel.route('logs','abc','');
 assert.equal(requests.at(-1).body.reply_markup.inline_keyboard.flat().filter(x=>x.text.includes(good)).length,1);
 await press(good);assert.equal(writes().length,0);await press('Cancel');assert.equal(writes().length,0);
 await panel.route('logs','abc','');await press(good);await press('Confirm');
 assert.equal(writes().length,1);assert.equal(writes()[0].path,'profiles/abc/denylist');assert.equal(writes()[0].body.id,good);
});
test('quick action protects Facebook and photo domains, skips existing and allowed entries',async()=>{
 const {panel,data,db,writes}=mock();
 data['profiles/abc/allowlist']=[{id:'example.org'}];
 data['profiles/abc/denylist']=[{id:'example.net'}];
 for(const host of ['facebook.com','fbcdn.net','scontent.xx.fbcdn.net','m.facebook.com','a.example.org','b.example.net']){
  await panel.route('logBlock','abc',host,'',false);
  assert.equal(db.get('ui').buttons.some(x=>x[1]==='commit'),false);
 }
 assert.equal(writes().length,0);
});
test('English onboarding and private webhook round trip with simulated providers',async()=>{
 const {db,requests}=mock(),manager=new Manager({storage:db},env);
 const runtime={...env,ADMIN:{idFromName:x=>x,get:()=>({fetch:(url,opts)=>manager.fetch(new Request(url,opts))})}};
 await worker.scheduled({},runtime);
 const hook=requests.find(x=>x.path.endsWith('/setWebhook')).body;
 const deliver=async id=>worker.fetch(new Request(hook.url,{method:'POST',
   headers:{'X-Telegram-Bot-Api-Secret-Token':hook.secret_token},body:JSON.stringify(msg(id))}),runtime);
 await deliver(654321);
 assert.equal(requests.filter(x=>x.path.endsWith('/sendMessage')).length,0);
 await deliver(123456);
 const replies=requests.filter(x=>x.path.endsWith('/sendMessage'));
 assert.equal(replies.length,1);
 assert.match(replies[0].body.text,/Select a profile/);
 assert.equal(replies[0].body.chat_id,env.OWNER_ID);
 assert.ok(replies[0].body.reply_markup.inline_keyboard.flat().some(x=>x.text.includes('Bulk actions')));
});
