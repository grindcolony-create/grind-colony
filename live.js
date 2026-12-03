/* Grind Colony: live.js
   1. Colony comes before My hive (menu order and the page you land on)
   2. You stay on the same page after a refresh (page, Colony filter, Money tab, scroll)
   3. Likes, reposts, replies and views update instantly, no refresh needed
   4. Habit alarm: 15 seconds getting louder, 15 seconds quiet, then repeats until Stop */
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
 if(me){save();patchAll()}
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
  set('.vw','◉ '+(p0.views||0)+' views')}
function patchAll(){if(!me)return;
 document.querySelectorAll('.post[data-id]').forEach(el=>{const p=getP(el.dataset.id);if(p)patchOne(el,p)})}
const fixTs=x=>{if(x&&x.ts&&typeof x.ts!='number'){x.ts=x.ts.toMillis?x.ts.toMillis():(+x.ts||Date.now())}};
const sameIds=(a,b)=>a.length==b.length&&a.every((x,i)=>x.id==b[i].id);
const typing=()=>document.activeElement&&document.activeElement.matches('#ci');
const _watch=API.watch;
API.watch=cb=>_watch(p=>{
 p.forEach(fixTs);
 const prev=posts;
 if(prev.length&&sameIds(prev,p)){
  posts=p;patchAll();
  if(openId){const o=prev.find(x=>x.id==openId),n=p.find(x=>x.id==openId);
   if(o&&n&&(o.comments||[]).length!=(n.comments||[]).length&&!typing())mod()}
  return}
 cb(p);patchAll()});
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
/* 3a. Reshared cards act on the original post */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;
 if(!['like','rs','open'].includes(b.dataset.a))return;
 const p=getP(b.dataset.v);if(p&&p.of&&getP(p.of))b.dataset.v=p.of},true);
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

/* 4. Alarm: 15 seconds louder and louder, 15 seconds quiet, repeat until Stop */
alarm=function(h){
 ring=h.id;const t0=Date.now();
 try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}
 const a=$('#al');a.hidden=false;
 a.innerHTML='Time’s up: '+esc(h.name)+'<button data-a="stop" data-v="'+h.id+'">Stop</button>';
 let n=0;
 const pulse=()=>{
  const ph=(Date.now()-t0)%30000;if(ph>=15000||!AC)return;
  try{const v=Math.max(.0002,(.1+.9*(ph/15000))*.7),o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;
   o.type='square';o.frequency.value=(n++%2)?988:784;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.setValueAtTime(v,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+.3);
   o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.32)}catch(e){}
  if(navigator.vibrate)navigator.vibrate(200)};
 pulse();rid=setInterval(pulse,600)};

if(me){start();draw()}
})();
