/* Grind Colony: live.js
   1. Colony comes before My hive (menu order and the page you land on)
   2. You stay on the same page after a refresh (page, Colony filter, Money tab, scroll)
   3. Likes, reposts, replies and views update instantly, no refresh needed
   4. Habit alarm: 15 seconds getting louder, 5 seconds quiet, then repeats until Stop (also in the background) */
(()=>{
if(window.__gcLive)return;window.__gcLive=1;
const PAGES=['hive','colony','alerts','money','me'],FLT=['all','fol','path','mine'],MT=['out','in'],KEY='gc_state';

/* 1. Colony first */
{const i=NAV.findIndex(x=>x[0]=='colony');if(i>0)NAV.unshift(NAV.splice(i,1)[0])}
let fresh=false;
const _si=API.signIn;API.signIn=async(...a)=>{const r=await _si(...a);fresh=true;return r};
const rd=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')||{}}catch(e){return{}}};
let st0=rd();
const _start=start;
start=function(){if(fresh&&me){view='colony';flt='all';mt='out';st0={};fresh=false}return _start.apply(this,arguments)};

/* 2. Stay on the page after a refresh */
const hashView=()=>{const v=(location.hash||'').slice(1);return PAGES.includes(v)?v:null};
let old='';try{old=localStorage.getItem('gc_view')||''}catch(e){}
view=hashView()||(PAGES.includes(st0.v)?st0.v:null)||(PAGES.includes(old)?old:null)||'colony';
let first=true,moved=false,tm=0;
function save(){
 if(!me||!PAGES.includes(view))return;
 try{localStorage.setItem(KEY,JSON.stringify({u:me.id,v:view,flt:flt,mt:mt,y:Math.round(window.scrollY||0)}));localStorage.setItem('gc_view',view)}catch(e){}
 try{if(location.hash!=='#'+view)history.replaceState(null,'','#'+view)}catch(e){}}
const _draw=draw;
draw=function(){
 const firstWithMe=first&&!!me;
 if(firstWithMe){first=false;
  if(st0.u&&st0.u!==me.id){view='colony';flt='all';mt='out';st0={}}
  else{if(FLT.includes(st0.flt))flt=st0.flt;if(MT.includes(st0.mt))mt=st0.mt}}
 const r=_draw.apply(this,arguments);
 if(me){save();patchAll();if(view!='colony')hidePill()}
 if(firstWithMe&&st0.y>0&&st0.v==view){
  ['touchstart','wheel','keydown'].forEach(ev=>addEventListener(ev,()=>{moved=true},{once:true,passive:true}));
  [150,700].forEach(ms=>setTimeout(()=>{if(!moved)scrollTo(0,st0.y)},ms))}
 return r};
addEventListener('scroll',()=>{clearTimeout(tm);tm=setTimeout(save,250)},{passive:true});
addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});

/* 3. Real-time likes, reposts, replies, views */
function patchOne(el,p0){
 const p=(p0.of&&getP(p0.of))||p0;
 const set=(sel,txt,on)=>{const n=el.querySelector(sel);if(!n)return;
  if(n.textContent!==txt)n.textContent=txt;
  if(on!==undefined)n.classList.toggle('on',on)};
 set('.a.like','♥ '+(p.likes||[]).length,(p.likes||[]).includes(me.id));
 set('.a.rs','⟲ '+(p.reshares||[]).length,(p.reshares||[]).includes(me.id));
 set('.a.cm2','Reply '+((p.comments||[]).length+(p.cc||0)));
 set('.vw','◉ '+(p0.views||0)+' views');
 const tm=el.querySelector('header time');
 if(tm){const o=(p0.of&&getP(p0.of))||p0,x=ago(o.ots||o.ts||p0.ots||p0.ts);if(tm.textContent!==x)tm.textContent=x}}
function patchAll(){if(!me)return;
 document.querySelectorAll('.post[data-id]').forEach(el=>{const p=getP(el.dataset.id);if(p)patchOne(el,p)})}
const fixTs=x=>{if(x&&x.ts&&typeof x.ts!='number'){x.ts=x.ts.toMillis?x.ts.toMillis():(+x.ts||Date.now())}};
const sameIds=(a,b)=>a.length==b.length&&a.every((x,i)=>x.id==b[i].id);
const typing=()=>document.activeElement&&document.activeElement.matches('#ci');
const _watch=cb=>fs.collection('posts').orderBy('ts','desc').limit(POOL).onSnapshot(s=>cb(s.docs.map(d=>({id:d.id,...d.data()}))),()=>{});
API.watch=cb=>_watch(p=>{
 p.forEach(fixTs);
 const prev=posts;
 if(prev.length&&sameIds(prev,p)){
  posts=p;patchAll();reorder();
  if(openId){const o=prev.find(x=>x.id==openId),n=p.find(x=>x.id==openId);
   if(o&&n&&(o.comments||[]).length!=(n.comments||[]).length&&!typing())mod()}
  return}
 const top=atTop();if(top||growing){needRank=true;growing=false}
 cb(p);patchAll();if(!top)reorder()});
let xu=null,xid=null;
const _mod=mod;
mod=function(){_mod();live1();patchAll()};
function live1(){
 if(!openId||posts.some(p=>p.id==openId)){if(xu){xu();xu=null;xid=null}return}
 if(xid==openId)return;
 if(xu)xu();xid=openId;
 xu=fs.doc('posts/'+openId).onSnapshot(d=>{if(!d.exists)return;
  const o=extra[d.id];extra[d.id]={id:d.id,...d.data()};fixTs(extra[d.id]);patchAll();
  if(o&&(o.comments||[]).length!=(extra[d.id].comments||[]).length&&!typing())_mod()},()=>{})}

/* 3a. Reshared cards act on the original post. Whatever you like, repost or reply to stays on your timeline until you refresh */
const T0=Date.now(),SC=new Map(),PIN=new Set();let OPENED=null;
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;
 const a=b.dataset.a,id=b.dataset.v;
 if(a=='send'&&OPENED)PIN.add(OPENED);
 if(!['like','rs','open'].includes(a))return;
 if(a=='open')OPENED=id;
 if(a=='like'||a=='rs')PIN.add(id);
 const p=getP(id);if(p&&p.of&&getP(p.of))b.dataset.v=p.of},true);

/* 3a2. Colony timeline: newest and most engaged first, 30 posts per page, ranked from live counts.
   score = (engagement + 1) x freshness boost / age decay
   engagement = likes x1 + reposts x3 + replies x2 + views x0.1   (counts come live from Firestore)
   freshness  = 1 + 6/(1 + 4h)   (brand-new posts get up to 7x, fading over the first hours; h = age in hours)
   decay      = (h/12 + 1)^0.8   (older posts slowly sink unless people keep engaging)
   The order is frozen while you read or scroll, so cards never jump under your thumb. Counts still change instantly.
   At the top of the page the order updates by itself, otherwise a "New activity" button appears. */
const PAGE=30,CAP=300;let POOL=60,pageN=0,ORDER=null,ORDERF='',needRank=true,growing=false,lastF=null;
const eng=p=>(p.likes||[]).length+3*(p.reshares||[]).length+2*((p.comments||[]).length+(p.cc||0))+(p.views||0)*.1;
const rootOf=p=>(p.of&&getP(p.of))||p;
function scoreOf(p){const o=rootOf(p),h=Math.max(0,(Date.now()-(o.ots||o.ts||0))/36e5);
 return(eng(o)+1)*(1+6/(1+4*h))/Math.pow(h/12+1,.8)}
const inFlt=p=>!p.via&&(flt=='all'||(flt=='fol'&&(fl().includes(p.uid)||fl().includes(p.by)))||(flt=='path'&&p.role==me.role)||(flt=='mine'&&(p.by||p.uid)==me.id));
/* one card per story (a repost and its original count as one), scored from the live counts */
function stories(){
 const fo=fl(),g=new Map();
 posts.forEach(p=>{if(!inFlt(p))return;const k=p.of||p.id;let a=g.get(k);if(!a)g.set(k,a=[]);a.push(p)});
 const rows=[];
 g.forEach((arr,k)=>{
  let rep=null;
  if(flt=='mine')rep=arr.find(p=>(p.by||p.uid)==me.id);
  rep=rep||arr.find(p=>PIN.has(p.id));
  if(!rep){const f=arr.filter(p=>p.by&&fo.includes(p.by)).sort((a,b)=>b.ts-a.ts);
   rep=f[0]||arr.find(p=>!p.of)||arr.slice().sort((a,b)=>b.ts-a.ts)[0]}
  const mine=rep.uid==me.id&&!rep.of&&rep.ts>=T0-6e4;   /* your own new post goes first */
  rows.push({k:k,rep:rep,s:mine?1e12+rep.ts:scoreOf(rep)})});
 rows.sort((a,b)=>b.s-a.s||b.rep.ts-a.rep.ts);return rows}
window.feedPage=function(){
 if(!me)return null;
 const r=stories(),cur=new Map(r.map(x=>[x.k,x.rep]));
 if(needRank||!ORDER||ORDERF!=flt){ORDER=r.map(x=>x.k);ORDERF=flt;needRank=false}
 const list=ORDER.map(k=>cur.get(k)).filter(Boolean),pages=Math.max(1,Math.ceil(list.length/PAGE));
 if(pageN>pages-1)pageN=pages-1;if(pageN<0)pageN=0;
 lastF={list:list.slice(pageN*PAGE,(pageN+1)*PAGE),page:pageN,pages:pages,total:list.length,more:posts.length>=POOL&&POOL<CAP};
 return lastF};
window.feedPager=function(F){
 if(!F||(F.pages<2&&!F.more))return'';
 const last=F.page>=F.pages-1,nb=(last&&!F.more)?'disabled':'';
 return'<nav class="pager" aria-label="Timeline pages" style="display:flex;gap:10px;align-items:center;justify-content:space-between;margin:16px 0">'
  +'<button class="pick" data-a="pg" data-v="prev" '+(F.page==0?'disabled':'')+'>← Newer</button>'
  +'<span class="note" style="margin:0">Page '+(F.page+1)+' of '+F.pages+(F.more&&last?'+':'')+'</span>'
  +'<button class="pick" data-a="pg" data-v="next" '+nb+'>Older →</button></nav>'};
const atTop=()=>(window.scrollY||0)<120&&pageN==0&&!openId;
function pill(){let b=document.getElementById('gcnew');
 if(!b){b=document.createElement('button');b.id='gcnew';b.textContent='New activity. Tap to refresh the order';
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:60;background:#FFC72C;color:#0B2A5B;border:0;border-radius:99px;padding:12px 18px;font:700 14px system-ui,sans-serif;box-shadow:0 3px 0 #0B2A5B;min-height:44px';
  b.onclick=()=>{needRank=true;pageN=0;hidePill();draw();scrollTo(0,0)};document.body.appendChild(b)}
 b.hidden=false}
function hidePill(){const b=document.getElementById('gcnew');if(b)b.hidden=true}
/* after live counts arrive: does the ranking now differ from what is shown? */
function reorder(){
 if(!me||view!='colony'||!ORDER){hidePill();return}
 const keys=stories().map(x=>x.k);
 if(keys.length==ORDER.length&&keys.every((k,i)=>k==ORDER[i])){hidePill();return}
 if(atTop()&&idle()){needRank=true;hidePill();draw()}else pill()}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
 if(a=='pg'){e.stopImmediatePropagation();e.preventDefault();
  if(v=='prev')pageN=Math.max(0,pageN-1);
  else if(lastF&&pageN<lastF.pages-1)pageN++;
  else if(lastF&&lastF.more){pageN++;growing=true;POOL=Math.min(CAP,POOL+60);start()}   /* load 60 older posts, then show the next page */
  draw();scrollTo(0,0);return}
 if(a=='flt'||a=='post'||(a=='view'&&v=='colony')){needRank=true;pageN=0;hidePill()}},true);

setInterval(patchAll,60000);

/* 3b. Views: count once per post each time the app is opened (not once per phone forever) */
seen.clear();try{localStorage.removeItem('gc_sv')}catch(e){}

/* 3c. Show errors that were silently swallowed (views, alerts) */
const flash=m=>{let b=document.getElementById('gcerr');
 if(!b){b=document.createElement('div');b.id='gcerr';b.setAttribute('role','alert');
  b.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:99;background:#B00020;color:#fff;padding:12px 14px;border-radius:12px;font:14px/1.4 system-ui,sans-serif';
  b.onclick=()=>{b.hidden=true};document.body.appendChild(b)}
 b.hidden=false;b.textContent=m+' (tap to close)';clearTimeout(flash.t);flash.t=setTimeout(()=>{b.hidden=true},15000)};
['view','note'].forEach(k=>{const f=API[k];API[k]=function(){return Promise.resolve(f.apply(this,arguments)).catch(e=>{
 const c=String(e&&e.code||e&&e.message||e);
 flash(c.includes('permission')?'Firebase blocked a '+k+' write (permission-denied). Update your Firestore rules.':'Firebase '+k+' error: '+c);throw e})}});

/* 4. Alarm: 15 seconds getting louder, 5 seconds quiet, repeat until Stop.
   Built so it still rings when the app is in the background:
   - the sound is scheduled on the audio clock IN ADVANCE, the moment a reminder is set (no timer needed at ring time)
   - a Web Worker clock + a looping near-silent audio track keep the page awake
   - the countdown is always calculated from the real clock, so it is correct the moment you return
   - system notification backup, and on Android a button that also sets a real alarm in the phone's Clock app */
const ON=15000,OFF=5000,CYC=ON+OFF,STEP=600,NB=Math.floor(ON/STEP);
let master=null,nodes=[],ctx0=0,nextC=0,wall0=0,lastK=-1,sc=0,wk=null,ka=null,pre=null,armed=new Map();
const reg=()=>('serviceWorker'in navigator)?navigator.serviceWorker.ready.catch(()=>null):Promise.resolve(null);
const canNote=()=>'Notification'in window&&Notification.permission=='granted';
function audio(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state!='running')AC.resume()}catch(e){}return AC}
function tone(t,v,f,m,list){const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=f;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.setValueAtTime(v,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+.3);
 o.connect(g);g.connect(m);o.start(t);o.stop(t+.32);list.push(o);o.onended=()=>{const k=list.indexOf(o);if(k>-1)list.splice(k,1)}}
/* one 15 second burst starting at audio-clock time t0 (beeps already in the past are skipped) */
function burst(t0,m,list){const now=AC.currentTime;for(let i=0;i<NB;i++){const t=t0+i*STEP/1000;if(t<now-.01)continue;
 tone(t,Math.max(.0002,(.1+.9*i/(NB-1))*.7),(i%2)?988:784,m,list)}}
function ahead(){if(!AC||!master)return;
 nextC=Math.max(nextC,Math.floor((AC.currentTime-ctx0)*1000/CYC));
 while(ctx0+nextC*CYC/1000<AC.currentTime+45){burst(ctx0+nextC*CYC/1000,master,nodes);nextC++}}
function stopList(l){l.forEach(o=>{try{o.stop()}catch(e){}});l.length=0}
function killSound(){stopList(nodes);nodes=[];if(master){try{master.disconnect()}catch(e){}master=null}try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}}
function preKill(){if(pre){stopList(pre.list);try{pre.m.disconnect()}catch(e){}pre=null}}
/* schedule the next alarm's first 2 minutes of sound right now, so it plays on time even if the page is frozen */
function preArm(){
 if(!AC||AC.state!='running'||ring)return;
 const hs=me&&me.habits?me.habits.filter(x=>x.due&&x.due>Date.now()).sort((a,b)=>a.due-b.due):[];
 const h=hs[0];if(!h){preKill();return}
 const off=(h.due-Date.now())/1000;
 if(pre&&pre.id==h.id&&pre.due==h.due&&Math.abs((pre.c0-AC.currentTime)-off)<1.5)return;
 preKill();
 const m=AC.createGain();m.gain.value=1;m.connect(AC.destination);
 pre={id:h.id,due:h.due,m:m,list:[],c0:AC.currentTime+off,n:6};
 for(let i=0;i<pre.n;i++)burst(pre.c0+i*CYC/1000,m,pre.list)}
function closeNotes(tag){reg().then(r=>r&&r.getNotifications&&r.getNotifications({tag:tag,includeTriggered:true}).then(l=>l.forEach(n=>n.close()))).catch(()=>{})}
function ringNote(h){if(!canNote())return;reg().then(r=>r&&r.showNotification('⏰ Time’s up',{body:h.name,tag:'gc-ring',renotify:true,requireInteraction:true,silent:false,vibrate:[400,200,400,200,400,200,400],icon:'icon-192.png',badge:'icon-192.png',actions:[{action:'stop',title:'Stop'}],data:{id:h.id}})).catch(()=>{})}
/* keep-alive: a looping, very low (50 Hz, inaudible on phone speakers) tone. Browsers treat pages that play real audio as "in use"
   and do not freeze them; a perfectly silent track is ignored by the browser, so it has to be a real signal */
function wav(){const r=44100,n=r,b=new DataView(new ArrayBuffer(44+n*2)),w=(o,s)=>{for(let i=0;i<s.length;i++)b.setUint8(o+i,s.charCodeAt(i))};
 w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,r,true);b.setUint32(28,r*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)b.setInt16(44+i*2,Math.round(Math.sin(2*Math.PI*50*i/r)*900),true);return URL.createObjectURL(new Blob([b],{type:'audio/wav'}))}
function keepAlive(on){
 if(on){if(!ka){try{ka=new Audio(wav());ka.loop=true;ka.setAttribute('playsinline','')}catch(e){ka=null;return}}
  if(ka.paused){const p=ka.play();if(p&&p.catch)p.catch(()=>{})}
  try{if('mediaSession'in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:ring?'Alarm ringing':'Alarm is set',artist:'Grind Colony',artwork:[{src:'icon-192.png',sizes:'192x192',type:'image/png'}]});navigator.mediaSession.playbackState='playing'}}catch(e){}}
 else if(ka&&!ka.paused){ka.pause();try{if('mediaSession'in navigator)navigator.mediaSession.playbackState='none'}catch(e){}}}
/* backup: ask the system to show a notification at the due time (browsers that support it, works even if the page is closed) */
function triggers(){
 if(!canNote()||typeof TimestampTrigger=='undefined'||!('showTrigger'in Notification.prototype))return;
 const want=new Map();if(me&&me.habits)me.habits.forEach(h=>{if(h.due&&h.due>Date.now())want.set(h.id,h)});
 armed.forEach((d,id)=>{if(!want.has(id)||want.get(id).due!==d){closeNotes('gc-due-'+id);armed.delete(id)}});
 want.forEach((h,id)=>{if(armed.get(id)===h.due)return;armed.set(id,h.due);
  reg().then(r=>r&&r.showNotification('⏰ Time’s up',{body:h.name,tag:'gc-due-'+id,requireInteraction:true,vibrate:[400,200,400,200,400],icon:'icon-192.png',badge:'icon-192.png',showTrigger:new TimestampTrigger(h.due),data:{id:id}})).catch(()=>armed.delete(id))})}
function ringTick(){
 if(!ring){killSound();closeNotes('gc-ring');clearInterval(rid);rid=null;return}
 audio();ahead();
 const k=Math.floor((Date.now()-wall0)/CYC);
 if(k!==lastK){lastK=k;const h=me&&me.habits.find(x=>x.id==ring);
  if(document.hidden&&h)ringNote(h);
  if(!document.hidden&&navigator.vibrate){const p=[];for(let i=0;i<NB;i++)p.push(300,300);navigator.vibrate(p)}}}
alarm=function(h){
 ring=h.id;audio();killSound();
 const a=$('#al');a.hidden=false;
 a.innerHTML='Time’s up: '+esc(h.name)+'<button data-a="stop" data-v="'+h.id+'">Stop</button>';
 if(AC){
  if(pre&&pre.id==h.id&&pre.due==h.due){master=pre.m;nodes=pre.list;ctx0=pre.c0;nextC=pre.n;wall0=pre.due;pre=null}   /* sound is already scheduled: keep it */
  else{preKill();master=AC.createGain();master.gain.value=1;master.connect(AC.destination);ctx0=AC.currentTime+.05;nextC=0;wall0=Date.now()}}
 else wall0=Date.now();
 lastK=-1;keepAlive(true);
 clearInterval(rid);rid=setInterval(ringTick,1000);ringTick()};
/* the countdown is always worked out from the real clock */
function cdTick(){if(!me||!me.habits)return;document.querySelectorAll('[data-cd]').forEach(el=>{const h=me.habits.find(x=>x.id==el.dataset.cd);if(!h||!h.due)return;
 const r=h.due-Date.now(),s=r>0?hms(r):'Time’s up';if(el.textContent!==s)el.textContent=s})}
/* one clock for everything. A Web Worker keeps ticking in the background where normal timers are slowed down */
function loop(){
 if(me&&me.habits&&!ring){const n=Date.now(),h=me.habits.find(x=>x.due&&x.due<=n);if(h)alarm(h)}
 if(ring)ringTick();
 const pend=!!(me&&me.habits&&me.habits.some(x=>x.due&&x.due>Date.now()));
 keepAlive(pend||!!ring);if(pend&&!ring)preArm();else if(!pend&&!ring)preKill();
 cdTick();triggers()}
try{const u=URL.createObjectURL(new Blob(['setInterval(function(){postMessage(1)},1000)'],{type:'text/javascript'}));wk=new Worker(u);wk.onmessage=loop}catch(e){wk=null;setInterval(loop,1000)}
['visibilitychange','pageshow','focus','online','resume'].forEach(ev=>addEventListener(ev,loop));
document.addEventListener('visibilitychange',loop);document.addEventListener('resume',loop);
/* first touch after a page load unlocks sound; setting a reminder also asks for notification permission */
['pointerdown','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,()=>{audio();loop()},{capture:true,passive:true}));
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;
 if(b.dataset.a=='tdone'){audio();keepAlive(true);try{if('Notification'in window&&Notification.permission=='default')Notification.requestPermission().then(loop)}catch(x){}setTimeout(loop,400)}
 if(b.dataset.a=='stop'){killSound();preKill();closeNotes('gc-ring');closeNotes('gc-due-'+b.dataset.v);armed.delete(b.dataset.v)}},true);
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type=='gc-stop'){const b=document.querySelector('#al [data-a="stop"]');if(b)b.click()}});

/* Phone alarm buttons.
   Android: sets a real alarm in the Clock app. iPhone: adds a Calendar event with an alert at the due time (iOS lets web apps do nothing closer) */
const isAnd=/android/i.test(navigator.userAgent);
const isIos=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const _hvL=hiveView;
hiveView=function(){const h=_hvL.apply(this,arguments);if(!(isAnd||isIos)||!me)return h;
 return h.replace(/(<span class="cd" data-cd="([^"]+)">[^<]*<\/span>)/g,(m,a,id)=>{const x=m
