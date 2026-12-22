const sections={
 security:'🛡 Security',privacy:'🔐 Privacy',parentalControl:'👪 Parental controls',
 settings:'⚙️ General settings','settings/logs':'🗂 Log storage','settings/performance':'⚡ Performance',
 'settings/blockPage':'Block page','settings/logs/drop':'Log redaction',setup:'🌐 Linked IP'
};
const collections={
 denylist:'⛔ Denylist',allowlist:'✅ Allowlist','privacy/blocklists':'Blocklists','privacy/natives':'Native tracking',
 'parentalControl/services':'Services','parentalControl/categories':'Categories',access:'👥 Sharing',rewrites:'🔀 DNS rewrites'
};
const fields={
 threatIntelligenceFeeds:'Threat intelligence',aiThreatDetection:'AI threat detection',cryptojacking:'Cryptojacking',
 dnsRebinding:'DNS rebinding protection',nrd:'Newly registered domains',newlyActiveDomains:'Newly active domains',
 algorithmicallyGeneratedDomains:'Algorithmic domains',ddns:'Dynamic DNS',freeHostingDomains:'Free hosting',
 tunnelingEndpoints:'Tunnel endpoints',dataDropServices:'Data sharing',residentialHosting:'Residential hosting',
 untrustedCertificates:'Untrusted certificates',dnsPayloadDelivery:'Payload delivery via DNS',decentralizedWebGateways:'Decentralized gateways',
 highRiskTlds:'High-risk TLDs',disguisedTrackers:'Disguised trackers',rotatingAdDomains:'Rotating ad domains',
 allowAffiliate:'Affiliate links',safeSearch:'SafeSearch',youtubeRestrictedMode:'YouTube restricted mode',
 blockBypass:'Block bypass',enabled:'Enabled',ip:'Hide client IP',domain:'Hide domain',
 ecs:'Subnet routing',cacheBoost:'Cache boost',cnameFlattening:'Flatten CNAME',bav:'Age verification bypass',web3:'Web3',csam:'Child protection'
};
const stats={status:'Query summary',domains:'Domains',devices:'Devices',ips:'Client IPs',reasons:'Reasons',protocols:'Protocols',queryTypes:'Query types',ipVersions:'IP versions',dnssec:'DNSSEC',encryption:'Encryption',destinations:'Countries'};
const roles={owner:'Owner',editor:'Editor',viewer:'Viewer'};
const listKeys=Object.keys(collections), home=['🏠 Home','home'];
const video=/^video[.-][a-z0-9-]+\.(?:fna|xx)\.fbcdn\.net$/;
const other=/^(?:[\w-]+\.)*(?:googlevideo\.com|tiktokcdn(?:-eu|-us)?\.com|amazonvideo\.com|netflix\.com|eufylife\.com|eufy\.com)$/;
const editable=p=>['owner','editor'].includes(p.role);
const clean=x=>String(x??'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,100);
const label=p=>clean(p.name||'Unnamed')+' · '+p.id;
const view=x=>JSON.stringify(x,(k,v)=>/secret|token|password|fingerprint|updateurl|key/i.test(k)?undefined:v,1);
function ensure(x){if(!x)throw Error('invalid')}
function esc(s){ensure(s && !['.','..'].includes(s)&&!String(s).includes('/'));return encodeURIComponent(s)}
function domain(s){
  s=s.trim().toLowerCase().replace(/\.$/,'');
  ensure(s.length<=253 && s.includes('.') && s.split('.').every(v=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(v)));
  return s;
}
async function call(url,method,body,headers={}){
 const r=await fetch(url,{method,headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),redirect:'manual',signal:globalThis.AbortSignal?.timeout?.(8000)});
 if(!r.ok)throw Object.assign(new Error('API'),{status:r.status});
 const raw=await r.text(), j=raw?JSON.parse(raw):{};
 ensure(!j.errors?.length && j.ok!==false);
 return j;
}
export async function telegram(e,method,data){
 return (await call('https://api.telegram.org/bot'+e.BOT_TOKEN.trim()+'/'+method,'POST',data)).result;
}
const dns=async(e,path,m='GET',b)=>(await call('https://api.nextdns.io/'+path,m,b,{'X-Api-Key':e.NEXTDNS_API_KEY.trim()})).data;
function send(e,text,keyboard=[]){
 return telegram(e,'sendMessage',{chat_id:e.OWNER_ID,text:text.slice(0,3900),protect_content:true,link_preview_options:{is_disabled:true},
 ...(keyboard.length?{reply_markup:{inline_keyboard:keyboard}}:{})});
}
export function checkOwner(u,id){
 const q=u.callback_query,m=q?.message||u.message;
 return !!id && Number.isSafeInteger(u.update_id) && m?.chat?.type==='private' &&
 String(m.chat.id)===String(id)&&String((q||m).from?.id)===String(id);
}
// Actions are stored server-side. Telegram buttons carry only a menu nonce and index.
const modeName={off:'Off',alert:'Alerts only',auto:'Alerts + block Facebook video'};
const paths=p=>'profiles/'+esc(p);
const nav=p=>p&&p!=='*'?['↩ Back to profile','profile',p]:home;
const ask=(title,p,kind,hint,...more)=>[title,'ask',p,kind,hint,...more];
const write=(title,p,m,path,b=null)=>[title,'plan',p,m,path,b,title];
export class Panel {
 constructor(db,e){this.db=db;this.e=e}
 api(...args){return dns(this.e,...args)}
 async screen(text,buttons,extra={}){
   const nonce=crypto.randomUUID().slice(0,12);
   const keys=buttons.map(([text,action,...rest],i)=>action==='url'?{text,url:rest[0]}:{text:clean(text).slice(0,62),callback_data:nonce+':'+i});
   const rows=[];
   for(let i=0;i<keys.length;){
     const n=keys[i].text.length>21||keys[i+1]?.text.length>21?1:2;
     rows.push(keys.slice(i,i+n));i+=n;
   }
   if(!buttons.some(b=>b[1]==='home')){
     rows.push([{text:home[0],callback_data:nonce+':'+buttons.length}]);
     buttons.push(home);
   }
   await this.db.put('ui',{nonce,buttons,until:Date.now()+600000,...extra});
   return send(this.e,text,rows);
 }
 async update(u){
   if(!checkOwner(u,this.e.OWNER_ID))return;
   const q=u.callback_query,ui=await this.db.get('ui');
   if(q){
     const [nonce,k]=String(q.data).split(':');
     const btn=ui?.nonce===nonce && Date.now()<ui.until && ui.buttons[Number(k)];
     await telegram(this.e,'answerCallbackQuery',{callback_query_id:q.id,...(!btn?{text:'Menu expired. Send /start'}:{})}).catch(()=>{});
     if(!btn)return;
     await this.db.delete('ui');
     return this.route(...btn.slice(1));
   }
   const s=u.message.text?.trim();
   if(!s)return;
   if(s==='/start'||s==='/menu'||s==='/cancel'){
     await this.db.put('started',true);
     return this.route('home');
   }
   if(ui?.input&&Date.now()<ui.until&&!s.startsWith('/')){
     await this.db.delete('ui');
     try{return await this.input(s,...ui.input)}
     catch{return this.screen('Invalid input or request failed. Check the value and try again.',[nav(ui.input[0])])}
   }
   return this.screen('Send /start', [home]);
 }
 async page(text,buttons,n,route,tail=[]){
   const b=buttons.slice(n*8,n*8+8);
   if(n)b.push(['⬅ Previous',...route,n-1]);
   if(buttons.length>(n+1)*8)b.push(['Next ➡',...route,n+1]);
   return this.screen(text+' · '+(n+1)+'/'+Math.max(1,Math.ceil(buttons.length/8)),[...b,...tail]);
 }
 async route(op,p,...a){
   const base=op!=='home'&&p&&p!=='*'?paths(p):'',back=nav(p);
   if(op==='home'){
     const ps=await this.api('profiles');
     return this.page('NextDNS Telegram Bot\nSelect a profile. Total '+ps.length+' · Default mode is alerts only',
       ps.map(x=>[label(x)+' · '+roles[x.role],'profile',x.id]),p||0,['home'],
       [ask('➕ New profile','','create','Enter a profile name'),['📦 Bulk actions','bulk','*'],['🔔 Monitor status','health'],['Account and billing','url','https://my.nextdns.io/account']]);
   }
   if(op==='audit'){
     const ps=await this.api('profiles'),start=a[0]||0;
     const lines=await Promise.all(ps.slice(start,start+8).map(async x=>{
       const mode=await this.db.get('mode:'+x.id)||'alert';
       try{
         const root=paths(x.id);
         const denied=await this.api(root+'/denylist');
         const allowed=await this.api(root+'/allowlist');
         const live=denied.filter(v=>video.test(v.id)&&v.active!==false&&!covers(allowed,v.id));
         const broad=denied.filter(v=>v.active!==false&&(['facebook.com','www.facebook.com','m.facebook.com','graph.facebook.com','fbcdn.net','fna.fbcdn.net','xx.fbcdn.net'].includes(v.id)||/^scontent[.-].*fbcdn[.]net$/.test(v.id)));
         const last=await this.db.get('fbcheck:'+x.id);
         return label(x)+' · '+(mode==='auto'?'Auto':modeName[mode])+' · Video rules '+live.length+' · Broad or image rules '+broad.length+(broad.length?' ('+broad.slice(0,3).map(v=>v.id).join(', ')+')':'')+
           (last?' · Last scan '+last.time+' · Failed '+last.failed+' · Pending '+last.left:' · Waiting for scan');
       }catch{return label(x)+' · Read failed'}
     }));
     const buttons=[['Refresh report','audit','*',start],['Scan now','scan']];
     if(start+8<ps.length)buttons.push(['Next','audit','*',start+8]);
     return this.screen('Video rule audit · Direct denylist counts only. This does not test playback. UTC.\n'+lines.join('\n'),buttons);
   }
   if(op==='health'){
     const info=await this.db.get('health');
     return this.screen(info||'Waiting for the first five-minute scan.',[['Scan now','scan'],['🔍 Check video blocking','audit','*',0],home]);
   }
   if(op==='scan'){await monitor(this.db,this.e);return this.route('health')}
   if(op==='bulk')return this.screen('Choose a bulk change. Review the affected profiles before confirming.',
     [ask('Block domain',p,'add','Enter a domain','denylist'),ask('Allow domain',p,'add','Enter a domain','allowlist'),
      ask('Remove block',p,'del','Enter a domain','denylist'),ask('Remove exception',p,'del','Enter a domain','allowlist'),
      ...['safeSearch','blockBypass','youtubeRestrictedMode'].flatMap(k=>[true,false].map(v=>write((v?'Enable ':'Disable ')+fields[k],p,'PATCH','parentalControl',{[k]:v}))),
      ...listKeys.slice(2,6).map(k=>[collections[k],'catalog',p,k,0]),['🎬 Auto-block Facebook video on all','mode',p,'auto'],['🔍 Check video blocking','audit','*',0],['Alerts for all','mode',p,'alert'],['Stop all alerts','mode',p,'off']]);
   if(op==='profile'){
     const item=(await this.api('profiles')).find(x=>x.id===p);ensure(item);
     const mode=await this.db.get('mode:'+p)||'alert';
     const b=[['🛡 Settings','sections',p],['📋 Lists and services','collections',p],['📈 Analytics','stats',p],['🔎 Logs','logs',p,''],['🔔 Monitoring','watch',p],['🎬 Video and cameras','media',p],['👥 Manage access','list',p,'access',0],['⚙ Manage profile','admin',p,item.role]];
     return this.screen(label(item)+' · '+roles[item.role]+'\nMonitoring · '+modeName[mode],b);
   }
   if(op==='admin'){
     const role=a[0],b=[['Linked IP','section',p,'setup'],['DNS rewrites','list',p,'rewrites',0]];
     if(role!=='viewer')b.push(ask('Rename',p,'rename','Enter a new name'),write('Clear logs permanently',p,'DELETE','logs'));
     b.push(write(role==='owner'?'Delete profile permanently':'Leave shared profile',p,'DELETE',''),back);
     return this.screen('Manage '+p,b);
   }
   if(op==='ask')return this.screen(a[1]+'\nReply with the value in one message. Never send API keys or tokens.',[p==='*'?home:back],{input:[p,a[0],...a.slice(2)],until:Date.now()+180000});
   if(op==='sections'||op==='collections'){
     const isSec=op==='sections';
     return this.screen('Choose a section · '+p,[...Object.entries(isSec?sections:collections).map(([k,v])=>[v,isSec?'section':'list',p,k,0]),back]);
   }
   if(op==='section'){
     const k=a[0],data=await this.api(base+'/'+k),b=[];
     for(const [f,v] of Object.entries(data))if(typeof v==='boolean'&&fields[f])
       b.push(write((v?'🟢 Disable':'⚪ Enable')+(f==='enabled'?'':' '+fields[f]),p,'PATCH',k,{[f]:!v}));
     if(k==='setup')b.push(ask('Change DDNS',p,'ddns','Enter a dynamic DNS hostname'),write('Unlink hostname',p,'PATCH','setup',{linkedIp:{ddns:null}}));
     if(k==='settings/logs'){
       for(const [t,v] of Object.entries({'1 hour':3600,'6 hours':21600,'1 day':86400,'1 week':604800,'1 month':2592000,'3 months':7776000,'6 months':15552000,'1 year':31536000,'2 years':63072000}))b.push(write('Retention · '+t,p,'PATCH',k,{retention:v}));
       for(const v of ['eu','us','ch'])b.push(write('Move logs to '+v,p,'PATCH',k,{location:v}));
     }
     if(k==='parentalControl')b.push(['🕒 Recreation time','days',p]);
     return this.screen(sections[k]+' · '+p+'\n'+view(data).slice(0,2500),[...b,back]);
   }
   if(op==='days')return this.screen('Select a day in the profile time zone (default UTC)',
     [...'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ').map((t,i)=>ask(t,p,'schedule','Enter start and end times, e.g. 18:00 20:30 or type clear',i)),back]);
   if(op==='list'||op==='catalog'){
     const [k,n]=a,cat=op==='catalog',arr=await this.api(cat?k:base+'/'+k);
     const rows=arr.map(x=>{
       const id=k==='access'?x.email:x.id;
       const title=k==='access'?clean(id)+' '+roles[x.role]:k==='rewrites'?clean(x.name)+' → '+clean(x.content):clean(x.name||id);
       return cat?write('➕ '+title,p,'POST',k,{id}):[(x.active===false?'⚪ ':'')+title,'entry',p,k,{id,title,active:x.active!==false,recreation:!!x.recreation}];
     });
     const tail=[];
     if(!cat){
       if(listKeys.slice(2,6).includes(k))tail.push(['➕ Add from catalog','catalog',p,k,0]);
       else if(k==='access')for(const r of ['viewer','editor'])tail.push(ask('Invite '+roles[r],p,'invite','Enter the invitee email address',r));
       else tail.push(ask('➕ Add',p,'add',k==='rewrites'?'Enter hostname and target, e.g. home.example.org 192.168.1.2':'Enter the domain only',k));
     }
     return this.page(collections[k]+' · '+arr.length,rows,n,[op,p,k],[...tail,p==='*'?home:back]);
   }
   if(op==='entry'){
     const [k,x]=a,path=k+'/'+esc(x.id),b=[write('Remove '+x.title,p,'DELETE',path)];
     if(k==='access')for(const role of ['viewer','editor'])b.push(write('Change role to '+roles[role],p,'PATCH',path,{role}));
     if(k.startsWith('parentalControl'))b.push(write(x.recreation?'Keep blocked during recreation':'Allow during recreation',p,'PATCH',path,{recreation:!x.recreation}));
     if(k.endsWith('list')||k.startsWith('parentalControl'))b.push(write(x.active?'Disable temporarily':'Enable',p,'PATCH',path,{active:!x.active}));
     return this.screen(collections[k]+'\n'+x.title+'\n'+x.id,[...b,['Back to list','list',p,k,0]]);
   }
   if(op==='stats'){
     if(!a.length)return this.screen('Last 24 hours · DNS query counts only',[...Object.entries(stats).map(([k,v])=>[v,'stats',p,k,0]),back]);
     const [k,n]=a,data=await this.api(base+'/analytics/'+k+'?from=-24h'+(k==='destinations'?'&type=countries':''));
     const b=[['Analytics','stats',p],back];
     const pages=view(data).match(/[\s\S]{1,3000}/gu)||[];
     if(n)b.push(['Previous','stats',p,k,n-1]);
     if(n+1<pages.length)b.push(['Next','stats',p,k,n+1]);
     return this.screen(stats[k]+' · Last 24 hours\n'+(pages[n]||'No data'),b);
   }
   if(op==='logs'){
     const logs=await this.api(base+'/logs?from=-24h&limit=20'+(a[0]?'&search='+encodeURIComponent(a[0]):''));
     const items=new Map();
     for(const x of logs){
       let d;
       try{d=domain(x.domain)}catch{continue}
       if(!items.has(d))items.set(d,x.status==='blocked');
     }
     const buttons=Array.from(items,([d,blocked])=>[(blocked?'⛔ ':'🚫 Block ')+d,'logBlock',p,d,a[0],blocked]);
     const n=a[1]||0;
     const summary=logs.map(x=>String(x.timestamp).slice(11,16)+' '+(x.status==='blocked'?'⛔':'▫️')+' '+clean(x.domain)).join('\n');
     return this.page('Latest 20 results · UTC\n'+(summary||'No results')+'\nSelect a domain to review or block',buttons,n,['logs',p,a[0]],[ask('🔎 Search',p,'search','Enter part of a domain name'),['Refresh','logs',p,a[0]],back]);
   }
   if(op==='logBlock'){
     const [raw,search,blocked]=a,d=domain(raw),ret=['↩ Logs','logs',p,search];
     if(blocked)return this.screen('This request was already blocked. No rule was added.\n'+d,[ret,back]);
     if(['facebook.com','m.facebook.com','www.facebook.com','graph.facebook.com','fbcdn.net','xx.fbcdn.net','fna.fbcdn.net'].includes(d)||/^scontent[.-].*fbcdn[.]net$/.test(d))
       return this.screen('Quick block excludes this host to protect Facebook browsing and photos.\n'+d,[ret,back]);
     const allow=await this.api(base+'/allowlist'),deny=await this.api(base+'/denylist');
     if(covers(allow,d))return this.screen('An allow rule takes priority. Review it before blocking.\n'+d,[['✅ Allowlist','list',p,'allowlist',0],ret]);
     if(covers(deny,d))return this.screen('An existing rule already blocks this domain.\n'+d,[ret]);
     if(deny.some(r=>r.id===d))return this.route('plan',p,'PATCH','denylist/'+esc(d),{active:true},'Reactivate block from logs · '+d);
     return this.route('plan',p,'POST','denylist',{id:d,active:true},'Block in this profile only · '+d+' and all its subdomains');
   }
   if(op==='media'){
     const found=detect(await this.api(base+'/logs?from=-24h&limit=500'));
     return this.screen('Latest 500 results in 24 hours. Select a domain to review. Detection does not prove playback. Blocking Eufy may interrupt security alerts.',
       [...found.slice(0,15).map(d=>write(d,p,'POST','denylist',{id:d})),['Facebook video hosts','videos',p],back]);
   }
   if(op==='videos'){
     const found=detect(await this.api(base+'/logs?from=-7d&search=fbcdn.net&limit=1000')).filter(d=>video.test(d));
     return this.screen('Latest 1,000 matching results in seven days · '+found.length+' video hosts found\n'+found.slice(0,15).join('\n'),
       [...(found.length?[['Block first 15 hosts','batch',p,found.slice(0,15)]]:[]),back]);
   }
   if(op==='watch'){
     const mode=await this.db.get('mode:'+p)||'alert';
     return this.screen('Monitoring · '+modeName[mode]+'\nAlerts cover selected media hosts and Eufy. Auto-blocking targets Facebook video hostnames only.',
       [...Object.entries(modeName).map(([k,v])=>[v,'mode',p,k]),['Last scan result','health'],back]);
   }
   // Resolve current roles here, before constructing a short-lived preview.
   if(['plan','batch','mode'].includes(op)){
     const ps=op==='plan'&&!p?[]:await this.api('profiles');
     const targets=p==='*'?ps.filter(x=>(op==='mode'&&a[0]!=='auto')||editable(x)):ps.filter(x=>x.id===p);
     if(p&&!targets.length)return this.screen('No eligible profiles',[home]);
     const jobs=[];
     if(!p){ensure(op==='plan'&&a[0]==='POST'&&a[1]==='');jobs.push(['POST','profiles',a[2]])}
     for(const x of targets){
       const root=paths(x.id);
       if(op==='mode'&&a[0]!=='auto'){jobs.push(['mode',x.id,a[0]]);continue}
       if(op==='plan'&&a[0]==='DELETE'&&!a[1]){
         ensure((x.role==='owner')===(a[3]==='Delete profile permanently'));
       }else if(!editable(x)|| (op==='plan'&&a[1].startsWith('access')&&x.role!=='owner'))return this.screen('Insufficient permissions',[back]);
       if(op==='batch'){
         for(const id of a[0]){ensure(video.test(id));jobs.push(['POST',root+'/denylist',{id}])}
       }else if(op==='mode')jobs.push(['mode',x.id,a[0]]);
       else jobs.push([a[0],root+(a[1]?'/'+a[1]:''),a[2]]);
     }
     const title=op==='mode'?modeName[a[0]]:op==='batch'?'Block Facebook videos':a[3];
     const review=title+'\n'+targets.map(label).join('\n')+'\n'+jobs.map(([m,k,b])=>m+' '+decodeURIComponent(k)+' '+(b?view(b):'')).join('\n');
     if(jobs.length>35||review.length>3200)return this.screen('Batch too large. Select one profile or fewer domains.',[home]);
     return this.screen('Review and confirm within two minutes\n'+review+'\nDeletion is permanent. Changing storage may make history unavailable. Allow rules take priority.',
       [['✅ Confirm','commit',p,jobs],['Cancel','home']],{until:Date.now()+120000});
   }
   if(op==='commit'){
     const report=[];
     for(const [m,path,b] of a[0]){
       try{
         if(m==='mode'){
           if(b==='auto')await this.db.delete('fbcheck:'+path);
           await this.db.put('mode:'+path,b);
         }
         else await this.api(path,m,b??undefined);
         report.push('✅ '+decodeURIComponent(path));
       }catch{report.push('⚠️ Verify status · '+decodeURIComponent(path))}
     }
     return this.screen(report.join('\n'),[['Scan now','scan'],['🔍 Check video blocking','audit','*',0],home]);
   }
   throw Error('route');
 }
 async input(s,p,kind,k){
   const plan=(m,path,body,title)=>this.route('plan',p,m,path,body,title);
   if(kind==='search')return this.route('logs',p,s.slice(0,180));
   if(kind==='rename'||kind==='create'){
     ensure(s.length<=80);
     return plan(p?'PATCH':'POST','',{name:clean(s)},p?'Rename':'Create profile');
   }
   if(kind==='ddns')return plan('PATCH','setup',{linkedIp:{ddns:domain(s)}},'Update DDNS');
   if(kind==='schedule'){
     const day='sunday monday tuesday wednesday thursday friday saturday'.split(' ')[k];
     const pc=await this.api(paths(p)+'/parentalControl');
     const times={...pc.recreation?.times};
     if(s.toLowerCase()==='clear')delete times[day];
     else{
       const t=s.split(/\s+/);
       ensure(t.length===2&&t.every(x=>/^([01]\d|2[0-3]):(00|30)$/.test(x))&&(t[0]<t[1]||t[1]==='00:00'&&t[0]!==t[1]));
       times[day]={start:t[0]+':00',end:t[1]+':00'};
     }
     return plan('PATCH','parentalControl',{recreation:{timezone:pc.recreation?.timezone||'UTC',times}},'Update weekly schedule');
   }
   if(kind==='invite'){
     ensure(/^[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(s));
     return plan('POST','access',{email:s,role:k},'Send invitation');
   }
   if(kind==='del')return plan('DELETE',k+'/'+domain(s),null,'Remove from '+collections[k]);
   if(kind==='add'){
     if(k==='rewrites'){
       const parts=s.split(/\s+/);ensure(parts.length===2);
       return plan('POST',k,{name:domain(parts[0]),content:parts[1]},'Add rewrite');
     }
     return plan('POST',k,{id:domain(s),active:true},'Add to '+collections[k]);
   }
   throw Error('input');
 }
}
export function detect(rows){
 return [...new Set(rows.filter(x=>['default','allowed','',undefined,null].includes(x.status))
   .map(x=>String(x.domain||'').toLowerCase()).filter(d=>d.length<=180&&(video.test(d)||other.test(d))))];
}
const covers=(rules,d)=>rules.some(x=>x.active!==false&&(d===x.id||d.endsWith('.'+x.id)));
// The manual scan and the scheduled scan share a lock and a rotation cursor.
export async function monitor(db,e){
 const now=Date.now();
 const lock=await db.transaction(async tx=>{
   if((await tx.get('lock'))>now)return false;
   await tx.put('lock',now+240000);return true;
 });
 if(!lock)return;
 try{
   const ps=await dns(e,'profiles');
   const start=(await db.get('index')||0)%Math.max(1,ps.length);
   const batch=ps.slice(start).concat(ps.slice(0,start)).slice(0,5);
   const notes=[],errors=[];
   let count=0,autoBudget=12;
   for(const p of batch){
     const key='events:'+p.id,mode=await db.get('mode:'+p.id)||'alert';
     if(mode==='off')continue;
     try{
       const path=paths(p.id), prior=await db.get(key)||{};
       const seen=Object.fromEntries(Object.entries(prior.seen||{}).filter(([,t])=>t>now-86400000));
       const since=Math.max(now-86400000,(prior.time||now-600000)-60000);
       const rows=await dns(e,path+'/logs?limit=500&from='+encodeURIComponent(new Date(since).toISOString()));
       const found=detect(rows),fresh=found.filter(d=>!seen[d]),blocked=[],failed=[];
       if(mode==='auto'&&editable(p)){
         const last=await db.get('fbcheck:'+p.id);
         const lookback=last&&!last.left&&!last.failed?'&from='+encodeURIComponent(new Date(since).toISOString()):'&from=-7d';
         const history=await dns(e,path+'/logs?limit=1000&search=fbcdn.net'+lookback);
         const candidates=[...new Set([...found,...detect(history)].filter(d=>video.test(d)))];
         let remaining=0;
         if(candidates.length){
         const allow=await dns(e,path+'/allowlist'),deny=await dns(e,path+'/denylist');
         for(const d of candidates){
           if(covers(allow,d)||covers(deny,d)||deny.some(x=>x.id===d))continue;
           if(!autoBudget||blocked.length+failed.length>=4){remaining++;continue}
           if(await db.get('mode:'+p.id)!=='auto')break;
           autoBudget--;
           try{await dns(e,path+'/denylist','POST',{id:d,active:true});blocked.push(d)}
           catch{failed.push(d)}
         }
         }
         await db.put('fbcheck:'+p.id,{time:new Date(now).toISOString().slice(11,16),left:remaining,failed:failed.length});
       }
       if(fresh.length||blocked.length||failed.length){
         notes.push(label(p)+'\n'+(fresh.length?'New hosts · '+fresh.length+'\n'+fresh.slice(0,5).join('\n')+'\n':'')+
           (blocked.length?'Automatically blocked · '+blocked.join(', '):'')+(failed.length?'\nBlock failed · '+failed.join(', '):''));
       }
       for(const d of fresh)seen[d]=now;
       await db.put(key,{time:now,seen:Object.fromEntries(Object.entries(seen).slice(-350))});
       count++;
     }catch{errors.push(p.id)}
   }
   await db.put('index',start+batch.length);
   const status='Last scan UTC · '+new Date(now).toISOString().slice(0,16)+'\nScanned '+count+' of batch '+batch.length+' · Total profiles '+ps.length+
     (errors.length?'\nScan failed · '+errors.join(', '):'');
   await db.put('health',status);
   const outbox=await db.get('outbox')||'';
   if(errors.length && (await db.get('lastError')||0)<now-3600000){notes.push(status);await db.put('lastError',now)}
   if((await db.get('digest')||0)<now-86400000){
     notes.push('Daily monitoring summary\n'+status+'\nThe sample contains DNS queries and does not measure bandwidth.');
     await db.put('digest',now);
   }
   if(notes.length||outbox){
     const text=[outbox,...notes].filter(Boolean).join('\n\n').slice(-3800);
     await db.put('outbox',text);
     await send(e,'🔔 Monitoring NextDNS\n'+text+'\n/start');
     await db.delete('outbox');
   }
 }catch{
   await db.put('health','Could not reach services. Check the API key and Telegram connection.');
   if((await db.get('lastError')||0)<now-3600000){
     await send(e,'⚠️ Monitoring cycle failed. Check connection status.');
     await db.put('lastError',now);
   }
 }finally{await db.delete('lock')}
}
