/* ---- Alarm engine (fixed): real-clock countdown, rings on time, keeps ringing in the background until Stop ---- */
(()=>{
const ON=15000,OFF=5000,CYC=ON+OFF,STEP=600,NB=Math.floor(ON/STEP);
let wk=null,ka=null,ra=null,elRing=false,rwav=null,kwav=null,master=null,nodes=[],pre=null,ctx0=0,nextC=0,nextVib=0;
const dismissed=new Set();
const pending=()=>!!(me&&me.habits&&me.habits.some(x=>x.due&&x.due>Date.now()&&!dismissed.has(x.id+':'+x.due)));
const canNote=()=>'Notification'in window&&Notification.permission=='granted';
const reg=()=>('serviceWorker'in navigator)?navigator.serviceWorker.ready.catch(()=>null):Promise.resolve(null);

/* ---------- sound: Web Audio (scheduled on the audio clock) ---------- */
function audio(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state!='running'){const p=AC.resume();if(p&&p.catch)p.catch(()=>{})}}catch(e){}return AC}
function tone(t,v,f,m,list){const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=f;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.setValueAtTime(v,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+.3);
 o.connect(g);g.connect(m);o.start(t);o.stop(t+.32);list.push(o);o.onended=()=>{const k=list.indexOf(o);if(k>-1)list.splice(k,1)}}
/* one 15 second burst of beeps getting louder, starting at audio-clock time t0 */
function burst(t0,m,list){const now=AC.currentTime;for(let i=0;i<NB;i++){const t=t0+i*STEP/1000;if(t<now-.01)continue;
 tone(t,Math.max(.0002,(.1+.9*i/(NB-1))*.7),(i%2)?988:784,m,list)}}
function stopList(l){l.forEach(o=>{try{o.stop()}catch(e){}});l.length=0}
function killSound(){stopList(nodes);nodes=[];if(master){try{master.disconnect()}catch(e){}master=null}try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}}
function preKill(){if(pre){stopList(pre.list);try{pre.m.disconnect()}catch(e){}pre=null}}
function webStart(){if(!audio()||AC.state!='running')return;killSound();master=AC.createGain();master.gain.value=1;master.connect(AC.destination);ctx0=AC.currentTime;nextC=0;ahead()}
function ahead(){if(!AC||!master)return;
 nextC=Math.max(nextC,Math.floor((AC.currentTime-ctx0)*1000/CYC));
 while(ctx0+nextC*CYC/1000<AC.currentTime+45){burst(ctx0+nextC*CYC/1000,master,nodes);nextC++}}
/* the next reminder's first 2 minutes of sound are scheduled the moment it is set, so it rings on time even if timers are slowed */
function preArm(){
 if(!AC||AC.state!='running'||ring)return;
 const hs=me&&me.habits?me.habits.filter(x=>x.due&&x.due>Date.now()&&!dismissed.has(x.id+':'+x.due)).sort((a,b)=>a.due-b.due):[];
 const h=hs[0];if(!h){preKill();return}
 const off=(h.due-Date.now())/1000;
 if(pre&&pre.id==h.id&&pre.due==h.due&&Math.abs((pre.c0-AC.currentTime)-off)<1.5)return;
 preKill();
 const m=AC.createGain();m.gain.value=1;m.connect(AC.destination);
 pre={id:h.id,due:h.due,m:m,list:[],c0:AC.currentTime+off,n:6};
 for(let i=0;i<pre.n;i++)burst(pre.c0+i*CYC/1000,m,pre.list)}

/* ---------- sound: real audio file (phones keep playing <audio> when the screen is off) ---------- */
function hdr(b,r,n){const w=(o,t)=>{for(let i=0;i<t.length;i++)b.setUint8(o+i,t.charCodeAt(i))};
 w(0,'RIFF');b.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,1,true);b.setUint32(24,r,true);b.setUint32(28,r*2,true);b.setUint16(32,2,true);b.setUint16(34,16,true);w(36,'data');b.setUint32(40,n*2,true)}
function ringWav(){if(rwav)return rwav;const r=16000,n=r*20,b=new DataView(new ArrayBuffer(44+n*2));hdr(b,r,n);
 for(let i=0;i<NB;i++){const t0=i*STEP/1000,f=(i%2)?988:784,v=(.1+.9*i/(NB-1))*.7*26000,s0=Math.floor(t0*r),len=Math.floor(.3*r);
  for(let j=0;j<len;j++){const t=j/r,env=Math.max(0,Math.min(1,t/.02,(.3-t)/.05));b.setInt16(44+(s0+j)*2,Math.round((Math.sin(2*Math.PI*f*t)>=0?1:-1)*v*env),true)}}
 rwav=URL.createObjectURL(new Blob([b],{type:'audio/wav'}));return rwav}
/* keep-alive: a looping, very low 50 Hz tone (inaudible on phone speakers). Browsers do not freeze a page that is playing audio. */
function keepWav(){if(kwav)return kwav;const r=44100,n=r,b=new DataView(new ArrayBuffer(44+n*2));hdr(b,r,n);
 for(let i=0;i<n;i++)b.setInt16(44+i*2,Math.round(Math.sin(2*Math.PI*50*i/r)*700),true);
 kwav=URL.createObjectURL(new Blob([b],{type:'audio/wav'}));return kwav}
function primeEl(){if(ra)return;try{ra=new Audio(ringWav());ra.loop=true;ra.preload='auto';ra.setAttribute('playsinline','');
 ra.addEventListener('pause',()=>{if(ring&&elRing&&ra){const p=ra.play();if(p&&p.catch)p.catch(()=>{elRing=false})}})}catch(e){ra=null}}
function elStart(){try{primeEl();if(!ra)return;ra.muted=false;ra.currentTime=0;const p=ra.play();
 if(p&&p.then)p.then(()=>{if(ring){elRing=true;killSound();preKill()}else elStop()}).catch(()=>{elRing=false;if(ring){preKill();webStart()}});
 else if(ring){elRing=true}}catch(e){elRing=false;if(ring){preKill();webStart()}}}
function elStop(){elRing=false;if(ra){try{ra.pause();ra.currentTime=0}catch(e){}}}
function meta(t,a){try{if('mediaSession'in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:t,artist:a,album:'Grind Colony',artwork:[{src:'icon-192.png',sizes:'192x192',type:'image/png'}]})}catch(e){}}
function keepAlive(on){
 if(on){
  if(!ka){try{ka=new Audio(keepWav());ka.loop=true;ka.setAttribute('playsinline','');ka.addEventListener('pause',()=>setTimeout(loop,200))}catch(e){ka=null}}
  if(ka&&ka.paused){const p=ka.play();if(p&&p.catch)p.catch(()=>{})}
  if(!ring)meta('Reminder is set','Grind Colony is counting down')}
 else if(ka&&!ka.paused){try{ka.pause()}catch(e){}}}
function loop(){keepAlive(!!(ring||pending()))}
/* a tap unlocks audio on phones (iPhone and Android only allow sound after a touch) */
function unlock(){audio();primeEl();
 if(ra&&!ring&&ra.paused&&!ra.__u){ra.__u=1;try{ra.muted=true;const p=ra.play();
  if(p&&p.then)p.then(()=>{if(ring){ra.muted=false;return}ra.pause();ra.currentTime=0;ra.muted=false}).catch(()=>{ra.__u=0;ra.muted=false});}catch(e){ra.__u=0}}
 if(pending()||ring)loop()}

/* ---------- notification backup ---------- */
function closeNotes(tag){reg().then(r=>r&&r.getNotifications&&r.getNotifications({tag:tag,includeTriggered:true}).then(l=>l.forEach(n=>n.close()))).catch(()=>{})}
function ringNote(h){if(!canNote())return;reg().then(r=>r&&r.showNotification('⏰ Time’s up',{body:h.name,tag:'gc-ring',renotify:true,requireInteraction:true,silent:false,vibrate:[400,200,400,200,400,200,400],icon:'icon-192.png',badge:'icon-192.png',actions:[{action:'stop',title:'Stop'}],data:{id:h.id}})).catch(()=>{})}

/* ---------- the alarm itself (replaces the old beep in app3.js) ---------- */
alarm=function(h){
 if(!h)return;
 ring=h.id;rk=0;clearInterval(rid);rid=null;
 const a=$('#al');if(a){a.hidden=false;a.innerHTML=`Time’s up: ${esc(h.name)}<button data-a="stop" data-v="${h.id}">Stop</button>`}
 meta('⏰ Time’s up',h.name);
 audio();elStart();if(!pre)webStart();
 try{navigator.vibrate&&navigator.vibrate([400,200,400,200,400])}catch(e){}
 nextVib=Date.now()+CYC;
 ringNote(h);loop()};
/* silence everything: sound, notification, banner */
function stopAll(){
 if(ring&&me&&me.habits){const h=me.habits.find(x=>x.id==ring);if(h)dismissed.add(h.id+':'+h.due)}
 ring=null;clearInterval(rid);rid=null;
 killSound();elStop();preKill();closeNotes('gc-ring');
 const a=$('#al');if(a)a.hidden=true;
 loop()}

/* ---------- real clock: countdown + alarm check ---------- */
function cdTick(){
 if(!me||!me.habits)return;
 document.querySelectorAll('[data-cd]').forEach(e=>{
  const h=me.habits.find(x=>x.id==e.dataset.cd);if(!h||!h.due)return;
  const t=hms(h.due-Date.now());if(e.textContent!==t)e.textContent=t})}
function tick(){
 if(!me||!me.habits)return;
 const now=Date.now();
 if(!ring){const h=me.habits.filter(x=>x.due&&x.due<=now&&!dismissed.has(x.id+':'+x.due)).sort((a,b)=>a.due-b.due)[0];if(h)alarm(h)}
 else{
  if(AC&&AC.state!='running')audio();
  if(elRing&&ra&&ra.paused){const p=ra.play();if(p&&p.catch)p.catch(()=>{elRing=false;webStart()})}
  if(!elRing&&master)ahead();
  if(now>=nextVib){nextVib=now+CYC;try{navigator.vibrate&&navigator.vibrate([400,200,400,200,400])}catch(e){}}}
 cdTick();preArm()}
/* a Web Worker clock is not slowed down like page timers when the screen is off */
function startWorker(){
 if(wk||!window.Worker)return;
 try{const u=URL.createObjectURL(new Blob(['setInterval(function(){postMessage(1)},250)'],{type:'text/javascript'}));
  wk=new Worker(u);wk.onmessage=tick}catch(e){wk=null}}
function sync(){
 if(!me)return;
 startWorker();preArm();loop();phoneBtns();cdTick();tick()}
const _dAlarm=draw;
draw=function(){const r=_dAlarm.apply(this,arguments);try{sync()}catch(e){}return r};

/* Stop: silence the sound straight away, then the app's own Stop handler clears the reminder */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="stop"]');
 if(b)stopAll()},true);
/* Ticking the habit done while it rings also stops that alarm */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="tick"]');
 if(!b||!ring||String(b.dataset.v)!==String(ring))return;
 const s=document.querySelector('#al [data-a="stop"]');if(s)s.click();else stopAll()},true);
/* Setting a reminder: wake audio (needs a tap), ask for notification permission once */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="tdone"],[data-a="clk"]');if(!b)return;
 audio();primeEl();unlock();
 try{if('Notification'in window&&Notification.permission=='default'&&b.dataset.a=='tdone')Notification.requestPermission()}catch(x){}
 setTimeout(()=>{try{sync()}catch(x){}},400)},true);
/* any tap on the page unlocks sound for later (iPhone and Android block sound until the person touches the page) */
['pointerdown','touchend','click','keydown'].forEach(n=>document.addEventListener(n,unlock,{capture:true,passive:true}));

/* Notification Stop button / tapping a notification (sent by sw.js) */
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{
 const t=e.data&&e.data.type;
 if(t=='gc-stop'){const b=document.querySelector('#al [data-a="stop"]');if(b)b.click();else stopAll()}
 else if(t=='gc-wake'){audio();tick()}});
/* coming back to the app: catch up with the real clock straight away */
['visibilitychange','pageshow','focus'].forEach(n=>addEventListener(n,()=>{if(!document.hidden){audio();tick();sync()}}));
/* page timers as a second clock (the worker is the main one) */
setInterval(()=>{if(!me)return;tick()},1000);
setInterval(()=>{if(!me)return;if(!document.hidden)cdTick()},250);
})();

/* ---- Phone alarm button (Android Clock app, or a calendar alert on iPhone / iPad / computers) ---- */
const pad2=n=>String(n).padStart(2,'0');
const isAndroid=()=>/android/i.test(navigator.userAgent||'');
function toastMsg(t){let b=document.getElementById('gcpal');
 if(!b){b=document.createElement('div');b.id='gcpal';b.setAttribute('role','status');
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:98;max-width:92vw;background:#0D0D0D;color:#FFC72C;padding:10px 18px;border-radius:18px;font:700 14px system-ui,sans-serif;text-align:center;box-shadow:0 3px 0 #E5252A';
  document.body.appendChild(b)}
 b.hidden=false;b.textContent=t;clearTimeout(toastMsg.t);toastMsg.t=setTimeout(()=>{b.hidden=true},4500)}
function icsFile(h){
 const d=new Date(h.due),z=x=>x.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',nm=String(h.name||'Habit').replace(/[,;\\\r\n]/g,' ');
 const x=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grind Colony//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+h.id+'-'+h.due+'@grindcolony','DTSTAMP:'+z(new Date()),'DTSTART:'+z(d),'DTEND:'+z(new Date(h.due+9e5)),'SUMMARY:⏰ '+nm,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+nm,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([x],{type:'text/calendar;charset=utf-8'}));l.download='grind-colony-alarm.ics';
 document.body.appendChild(l);l.click();l.remove()}
function phoneAlarm(h){
 if(!h||!h.due||h.due<=Date.now()){toastMsg('Set a time in the future first.');return}
 const d=new Date(h.due);
 /* Android: the Clock app only takes an hour and minute, so use it for the next 24 hours */
 if(isAndroid()&&h.due-Date.now()<=864e5){
  const nm=encodeURIComponent(String(h.name||'Habit').slice(0,60));
  toastMsg('Setting the alarm in your Clock app for '+pad2(d.getHours())+':'+pad2(d.getMinutes()));
  location.href='intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR='+d.getHours()+';i.android.intent.extra.alarm.MINUTES='+d.getMinutes()+';S.android.intent.extra.alarm.MESSAGE='+nm+';B.android.intent.extra.alarm.SKIP_UI=true;end';
  return}
 /* iPhone, iPad, computers, or an Android alarm more than 24 hours away: a calendar event with an alert at the exact time */
 icsFile(h);
 toastMsg('Open the file to add the alert to your calendar.')}
function phoneBtns(){
 document.querySelectorAll('[data-cd]').forEach(el=>{
  const box=el.parentElement;if(!box||box.querySelector('[data-a="phal"]'))return;
  const b=document.createElement('button');b.type='button';b.className='pick';b.dataset.a='phal';b.dataset.v=el.dataset.cd;
  b.textContent=isAndroid()?'⏰ Set phone alarm':'⏰ Add phone alert';
  b.setAttribute('aria-label','Also set this reminder in your phone Clock or calendar');
  b.style.cssText='padding:6px 12px;min-height:36px';
  el.insertAdjacentElement('afterend',b)})}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="phal"]');if(!b)return;
 e.preventDefault();e.stopPropagation();
 phoneAlarm(me&&me.habits&&me.habits.find(x=>x.id==b.dataset.v))},true);

if(me)draw();
  

/* ---- Live view counts: every post card always shows the current view count from Firestore, and views are counted reliably ---- */
(()=>{
/* update every visible card's count in place, even while someone is typing (the full redraw is skipped then) */
const patchViews=()=>{if(!me)return;
 document.querySelectorAll('.post[data-id]').forEach(el=>{const p=getP(el.dataset.id),n=el.querySelector('.vw');if(!p||!n)return;
  const t='◉ '+(p.views||0)+' views';if(n.textContent!==t)n.textContent=t})};
/* every snapshot from Firestore (a view, like, comment from anyone) refreshes the counts straight away */

/* ---- Colony timeline: 30 posts per page, newest and most engaged first (ranked from the live counts) ----
   score = (engagement + 1) x freshness / age decay
   engagement = likes x1 + reposts x3 + replies x2 + views x0.1
   freshness  = 1 + 6/(1 + 4h)  (brand-new posts get up to 7x, fading over the first hours; h = age in hours)
   decay      = (h/12 + 1)^0.8
   The order is frozen while you read, so cards never jump under your thumb. On refresh, or at the top of the page, it re-ranks;
   otherwise a "New activity" button appears. */
const PAGE=30,CAP=100000;let POOL=60,pageN=0,ORDER=null,ORDERF='',needRank=true,growing=false,lastF=null;
const T0=Date.now(),PIN=new Set();
const fixTs=x=>{if(x&&x.ts&&typeof x.ts!='number')x.ts=x.ts.toMillis?x.ts.toMillis():(+x.ts||Date.now())};
const sameIds=(a,b)=>a.length==b.length&&a.every((x,i)=>x.id==b[i].id);
const eng=p=>(p.likes||[]).length+3*(p.reshares||[]).length+2*((p.comments||[]).length+(p.cc||0))+(p.views||0)*.1;
const rootOf=p=>(p.of&&getP(p.of))||p;
const scoreOf=p=>{const o=rootOf(p),h=Math.max(0,(Date.now()-(o.ots||o.ts||0))/36e5);return(eng(o)+1)*(1+6/(1+4*h))/Math.pow(h/12+1,.8)};
const inFlt=p=>!p.via&&(flt=='all'||(flt=='fol'&&(fl().includes(p.uid)||fl().includes(p.by)))||(flt=='path'&&p.role==me.role)||(flt=='mine'&&(p.by||p.uid)==me.id));
function stories(){
 const fo=fl(),g=new Map();
 /* originals of reposts that are older than the loaded posts are included, so old posts never drop out of the colony */
 const src=posts.concat(Object.values(extra).filter(x=>x&&!posts.some(p=>p.id==x.id)&&posts.some(p=>p.of==x.id)));
 src.forEach(p=>{if(!inFlt(p))return;const k=p.of||p.id;let a=g.get(k);if(!a)g.set(k,a=[]);a.push(p)});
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
function hidePill(){const b=document.getElementById('gcnew');if(b)b.hidden=true}
function pill(){let b=document.getElementById('gcnew');
 if(!b){b=document.createElement('button');b.id='gcnew';b.textContent='New activity. Tap to refresh the order';
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:60;background:#FFC72C;color:#0B2A5B;border:0;border-radius:99px;padding:12px 18px;font:700 14px system-ui,sans-serif;box-shadow:0 3px 0 #0B2A5B;min-height:44px';
  b.onclick=()=>{needRank=true;pageN=0;hidePill();draw();scrollTo(0,0)};document.body.appendChild(b)}
 b.hidden=false}
function reorder(){
 if(!me||view!='colony'||!ORDER){hidePill();return}
 const keys=stories().map(x=>x.k);
 if(keys.length==ORDER.length&&keys.every((k,i)=>k==ORDER[i])){hidePill();return}
 if(atTop()&&idle()){needRank=true;hidePill();draw()}else pill()}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
 if(a=='like'||a=='rs')PIN.add(v);
 if(a=='pg'){e.stopImmediatePropagation();e.preventDefault();
  if(v=='prev')pageN=Math.max(0,pageN-1);
  else if(lastF&&pageN<lastF.pages-1)pageN++;
  else if(lastF&&lastF.more){pageN++;growing=true;POOL=Math.min(CAP,POOL+60);start()}   /* load 60 older posts, then show the next page */
  draw();scrollTo(0,0);return}
 if(a=='flt'||a=='post'||(a=='view'&&v=='colony')){needRank=true;pageN=0;hidePill()}},true);
/* leaving Colony and coming back, or opening the app, ranks fresh */
const _w=cb=>fs.collection('posts').orderBy('ts','desc').limit(POOL).onSnapshot(s=>cb(s.docs.map(d=>({id:d.id,...d.data()}))),()=>{});
API.watch=cb=>_w(p=>{
 p.forEach(fixTs);
 if(!posts.length||!sameIds(posts,p)){const top=atTop();if(top||growing||!posts.length){needRank=true;growing=false}}
 cb(p);patchViews();
 loadOrig(p);
 if(posts.length&&ORDER)reorder()});
/* fetch (and keep live) the original of any repost whose original is older than the loaded posts */
const asked=new Set();
function loadOrig(p){p.forEach(x=>{const id=x.of;if(!id||asked.has(id)||p.some(y=>y.id==id))return;asked.add(id);
 fs.doc('pos
