/* ---- Live view counts: every post card always shows the current view count from Firestore, and views are counted reliably ---- */
(()=>{
/* update every visible card's count in place, even while someone is typing (the full redraw is skipped then) */
const patchViews=list=>{if(!me)return;const m=list?new Map(list.map(x=>[x.id,x])):null;
 document.querySelectorAll('.post[data-id]').forEach(el=>{let p=(m&&m.get(el.dataset.id))||getP(el.dataset.id);if(!p)return;if(p.of){const o=(m&&m.get(p.of))||getP(p.of);if(o)p=o}
  const set=(q,t)=>{const n=el.querySelector(q);if(n&&n.textContent!==t)n.textContent=t};
  set('.vw','◉ '+(p.views||0)+' views');
  set('.a.like','♥ '+(p.likes||[]).length);set('.a.rs','⟲ '+(p.reshares||[]).length);set('.a.cm2','Reply '+(p.comments||[]).length);
  const lk=el.querySelector('.a.like'),rs=el.querySelector('.a.rs');
  if(lk)lk.classList.toggle('on',(p.likes||[]).includes(me.id));if(rs)rs.classList.toggle('on',(p.reshares||[]).includes(me.id))})};
/* every snapshot from Firestore (a view, like, comment from anyone) refreshes the counts straight away */

/* ---- Colony timeline: one continuous screen, 20 posts at a time (the next 20 load as you reach the bottom), newest and most engaged first ----
   score = (engagement + 1) x freshness / age decay
   engagement = likes x1 + reposts x3 + replies x2 + views x0.1
   freshness  = 1 + 6/(1 + 4h)  (brand-new posts get up to 7x, fading over the first hours; h = age in hours)
   decay      = (h/12 + 1)^0.8
   The order is frozen while you read, so cards never jump under your thumb. On refresh, or at the top of the page, it re-ranks;
   Every batch of 20 uses posts from different users where possible (one post per user first, repeats only when there are not enough users). */
const PAGE=20,CAP=100000;let ALL=[],POOL=60,shown=PAGE,ORDER=null,ORDERF='',needRank=true,growing=false,lastF=null;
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
 const base=ALL.length?ALL:posts,src=base.concat(Object.values(extra).filter(x=>x&&!base.some(p=>p.id==x.id)&&base.some(p=>p.of==x.id)));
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
 rows.sort((a,b)=>b.s-a.s||b.rep.ts-a.rep.ts);
 /* each batch of 20 takes the best post of each different user first; a user only repeats when there are not enough other users */
 const out=[],left=rows.slice();
 while(left.length){const used=new Set();
  for(let n=0;n<PAGE&&left.length;n++){let i=left.findIndex(r=>!used.has(r.rep.uid));if(i<0)i=0;const r=left.splice(i,1)[0];used.add(r.rep.uid);out.push(r)}}
 return out}
window.feedPage=function(){
 if(!me)return null;
 const r=stories(),cur=new Map(r.map(x=>[x.k,x.rep]));
 if(needRank||!ORDER||ORDERF!=flt){ORDER=r.map(x=>x.k);ORDERF=flt;needRank=false}
 const list=ORDER.map(k=>cur.get(k)).filter(Boolean);
 lastF={list:list.slice(0,shown),total:list.length,more:list.length>shown||(posts.length>=POOL&&POOL<CAP)};
 return lastF};
/* no page buttons: the timeline is one screen. A small marker at the end tells the app to load the next 20 */
window.feedPager=function(F){return F&&F.more?'<div id="gcmore" style="height:48px;text-align:center" class="note">Loading more posts…</div>':''};
/* reaching the bottom adds the next 20 posts to the same screen */
let loadingMore=false;
function moreNow(){
 if(loadingMore||!me||view!='colony'||!lastF||!lastF.more||openId)return;
 const m=document.getElementById('gcmore');if(!m)return;
 if(m.getBoundingClientRect().top>innerHeight+500)return;
 loadingMore=true;
 if(lastF.total>shown)shown+=PAGE;
 else{shown+=PAGE;growing=true;POOL=Math.min(CAP,POOL+60);start()}   /* load 60 older posts from Firestore */
 const y=scrollY;draw();scrollTo(0,y);setTimeout(()=>{loadingMore=false;moreNow()},400)}
addEventListener('scroll',moreNow,{passive:true});
setInterval(moreNow,1500);
const atTop=()=>(window.scrollY||0)<120&&!openId;
function hidePill(){const b=document.getElementById('gcnew');if(b)b.hidden=true}
function pill(){let b=document.getElementById('gcnew');
 if(!b){b=document.createElement('button');b.id='gcnew';b.textContent='New activity. Tap to refresh the order';
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top,0px));z-index:60;background:#FFC72C;color:#0B2A5B;border:0;border-radius:99px;padding:12px 18px;font:700 14px system-ui,sans-serif;box-shadow:0 3px 0 #0B2A5B;min-height:44px';
  b.onclick=()=>{needRank=true;shown=PAGE;hidePill();draw();scrollTo(0,0)};document.body.appendChild(b)}
 b.hidden=false}
function reorder(){
 if(!me||view!='colony'||!ORDER){hidePill();return}
 const keys=stories().map(x=>x.k);
 if(keys.length==ORDER.length&&keys.every((k,i)=>k==ORDER[i])){hidePill();return}
 if(atTop()&&idle()){needRank=true;hidePill();draw()}else pill()}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
 if(a=='like'||a=='rs')PIN.add(v);
 if(a=='flt'||a=='post'||(a=='view'&&v=='colony')){needRank=true;shown=PAGE;hidePill()}},true);
/* leaving Colony and coming back, or opening the app, ranks fresh */
const _w=cb=>fs.collection('posts').orderBy('ts','desc').limit(POOL).onSnapshot(s=>cb(s.docs.map(d=>({id:d.id,...d.data()}))),()=>{});
API.watch=cb=>_w(p=>{
 try{p.forEach(fixTs);ALL=p;patchViews(p)}catch(e){console.warn(e)}   /* counts update first, straight from the snapshot, whatever happens below */
 try{
  if(!posts.length||!sameIds(posts,p)){const top=atTop();if(top||growing||!posts.length){needRank=true;growing=false}}
  cb(p);
 }finally{
  try{patchViews(p);loadOrig(p);if(posts.length&&ORDER)reorder()}catch(e){console.warn(e)}}});

/* originals of reposts that are older than the loaded posts are fetched once, so they keep their place in the colony */
const asked=new Set();
function loadOrig(list){list.forEach(x=>{const o=x.of;if(!o||asked.has(o)||extra[o]||list.some(y=>y.id==o))return;asked.add(o);
 fs.doc('posts/'+o).get().then(d=>{if(d.exists){extra[o]={id:d.id,...d.data()};fixTs(extra[o]);reorder()}}).catch(()=>{})})}

/* ---- the ONE place a view is recorded: once per signed-in user per post, atomically, and retried until it lands ----
   posts/{id}/viewers/{uid} marks "this user has viewed this post" and posts/{id}.views is incremented in the SAME batch,
   so a view can never be counted twice (the second batch is refused because the viewer doc exists) and can never be lost
   half-way. The viewed list is kept per user (not per device) and a view only counts as done once the server confirmed it. */
{const DONE='gc_vd_',PEND='gc_vp_',ld=k=>{try{return new Set(JSON.parse(localStorage.getItem(k)||'[]'))}catch(e){return new Set}},
  sv=(k,s)=>{try{localStorage.setItem(k,JSON.stringify([...s].slice(-500)))}catch(e){}};
 let uid=null,done=new Set,pend=new Set,timer=0;const busy=new Set,dead=new Set,tries={};
 const who=()=>{if(!me){uid=null;return null}if(uid!==me.id){uid=me.id;done=ld(DONE+uid);pend=ld(PEND+uid)}return uid};
 const fin=(id,u,ok)=>{busy.delete(id);delete tries[id];if(u!==uid)return;pend.delete(id);sv(PEND+u,pend);if(ok){done.add(id);sv(DONE+u,done)}};
 const later=()=>{if(timer||!pend.size)return;timer=setTimeout(()=>{timer=0;flush()},Math.min(3e5,5e3*2**Math.min(6,Math.max(0,...Object.values(tries)))))};
 const send=id=>{const u=who();if(!u||busy.has(id)||dead.has(id)||done.has(id))return;busy.add(id);
  const pr=fs.doc('posts/'+id),vr=pr.collection('viewers').doc(u),b=fs.batch();
  b.set(vr,{ts:FV.serverTimestamp()});b.update(pr,{views:FV.increment(1)});
  return b.commit().then(()=>fin(id,u,true)).catch(async err=>{
   const c=err&&err.code;tries[id]=(tries[id]||0)+1;
   if(c=='not-found'){fin(id,u,false);return}                                   /* post was deleted: nothing to count */
   if(c=='permission-denied'||c=='already-exists'||c=='failed-precondition'){
    /* refused: either this user's view is already stored (counted before), or the rules are not accepting views */
    let had=false;try{had=(await vr.get()).exists}catch(e){}
    if(had){fin(id,u,true);return}
    if(tries[id]>=3){busy.delete(id);dead.add(id);console.warn('view not counted: Firestore rules refused it',id);return}}
   busy.delete(id);console.warn('view not counted yet, will retry',id,c);later()})};
 function flush(){if(!who())return;[...pend].forEach(send);later()}
 API.view=id=>{if(!who()||!id||done.has(id))return Promise.resolve();pend.add(id);sv(PEND+uid,pend);return Promise.resolve(send(id)).catch(()=>{})};
 addEventListener('online',flush);setInterval(()=>{if(!document.hidden)flush()},30000);setTimeout(flush,3000)}
/* if sign-in finished before this file loaded, the app is still on the old 30-post listener: switch it to the live one now */
if(me&&typeof start=='function')start();
})();
/* end of colony.js */
