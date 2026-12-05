/* Grind Colony: one source of truth for post engagement + reliable view tracking */
(()=>{
if(window.__gcEng)return;window.__gcEng=1;
const COOL=30*60*1000,DWELL=1000,IDLE=120000,RECHECK=60000;

/* 1. A repost always shows the ORIGINAL post's likes, reposts, replies and views */
const _pv=postView;
postView=function(p,full){
 if(p&&p.of){const o=getP(p.of);
  if(o)p=Object.assign({},p,{likes:o.likes,reshares:o.reshares,comments:o.comments,cc:o.cc,views:o.views})}
 return _pv.call(this,p,full)};

/* like, repost and open on a repost card act on the original */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="like"],[data-a="rs"],[data-a="open"]');
 if(!b||!me||!b.dataset.v)return;
 const p=getP(b.dataset.v);
 if(p&&p.of&&getP(p.of))b.dataset.v=p.of},true);

/* 2. Live originals: every card outside the main feed gets live numbers too */
const live=new Map();
const tsFix=d=>{['ts','ots'].forEach(k=>{if(d[k]&&typeof d[k]!='number')d[k]=d[k].toMillis?d[k].toMillis():(+d[k]||0)});return d};
function watchDoc(id){
 if(!me||!id||live.has(id)||posts.some(x=>x.id==id)||live.size>=80)return;
 live.set(id,fs.doc('posts/'+id).onSnapshot(s=>{
  if(!s.exists)return;
  const d=tsFix({id:s.id,...s.data()});
  if(extra[id])Object.assign(extra[id],d);else extra[id]=d;
  paint()},()=>{live.delete(id)}))}
function paint(){
 if(!me)return;
 document.querySelectorAll('.post[data-id]').forEach(el=>{
  let p=getP(el.dataset.id);if(!p)return;
  if(p.of){const o=getP(p.of);if(o)p=o}
  const set=(q,t)=>{const n=el.querySelector(q);if(n&&n.textContent!==t)n.textContent=t};
  set('.vw','◉ '+(p.views||0)+' views');
  set('.a.like','♥ '+(p.likes||[]).length);
  set('.a.rs','⟲ '+(p.reshares||[]).length);
  set('.a.cm2','Reply '+(p.comments||[]).length);
  const lk=el.querySelector('.a.like'),rs=el.querySelector('.a.rs');
  if(lk)lk.classList.toggle('on',(p.likes||[]).includes(me.id));
  if(rs)rs.classList.toggle('on',(p.reshares||[]).includes(me.id))})}
function scan(){
 if(!me){live.forEach(u=>{try{u()}catch(e){}});live.clear();return}
 const need=new Set();
 document.querySelectorAll('.post[data-id]').forEach(el=>{
  const p=getP(el.dataset.id);need.add(p&&p.of?p.of:el.dataset.id)});
 need.forEach(watchDoc);
 if(live.size>60)live.forEach((u,id)=>{if(!need.has(id)){try{u()}catch(e){}live.delete(id)}})}

/* 3. View tracking */
let uid=null,last={},fails={};const q=[];let busy=false;
const KEY=u=>'gc_vt_'+u;
function who(){
 if(!me){uid=null;return null}
 if(uid!==me.id){uid=me.id;try{last=JSON.parse(localStorage.getItem(KEY(uid))||'{}')}catch(e){last={}}}
 return uid}
function save(){try{const k=Object.keys(last);
 if(k.length>400)k.sort((a,b)=>last[a]-last[b]).slice(0,k.length-400).forEach(x=>delete last[x]);
 localStorage.setItem(KEY(uid),JSON.stringify(last))}catch(e){}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function track(id){
 const u=who();if(!u||!id)return;
 const r=getP(id);if(r&&(r.uid==u||r.by==u))return;
 if(Date.now()-(last[id]||0)<COOL||q.includes(id))return;
 q.push(id);pump()}
async function pump(){
 if(busy)return;busy=true;
 try{while(q.length){
  if(navigator.onLine===false)break;
  await send(q.shift());await sleep(250)}}
 finally{busy=false}}
async function send(id){
 const u=uid;if(!u)return;
 const pr=fs.doc('posts/'+id),vr=pr.collection('viewers').doc(u),b=fs.batch();
 b.set(vr,{ts:FV.serverTimestamp()});b.update(pr,{views:FV.increment(1)});
 try{await b.commit();last[id]=Date.now();save();delete fails[id]}
 catch(err){
  const c=err&&err.code;
  if(c=='not-found'){last[id]=Date.now();save();return}
  if(c=='permission-denied'||c=='failed-precondition'||c=='already-exists'){
   try{const s=await vr.get(),t=s.exists&&s.data().ts&&s.data().ts.toMillis?s.data().ts.toMillis():0;
    if(t&&Date.now()-t<COOL){last[id]=t;save();return}}catch(e){}}
  fails[id]=(fails[id]||0)+1;
  console.warn('view not counted yet',id,c);
  if(fails[id]<4)setTimeout(()=>{if(uid===u)track(id)},Math.min(60000,2000*Math.pow(2,fails[id])));
  else{last[id]=Date.now()-COOL+5*60*1000;fails[id]=0}}}
addEventListener('online',()=>{if(q.length)pump()});
API.view=id=>{const p=getP(id);track(p&&p.of?p.of:id);return Promise.resolve()};

/* only count while the tab is showing and the person is active */
let act=Date.now();const bump=()=>{act=Date.now()};
['pointerdown','touchstart','touchmove','wheel','scroll','keydown','mousemove'].forEach(n=>addEventListener(n,bump,{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)bump()});
const tm=new Map(),seenEl=new WeakSet();
function arm(el,ms){
 clearTimeout(tm.get(el));
 tm.set(el,setTimeout(()=>{
  if(!el.isConnected){tm.delete(el);return}
  if(!document.hidden&&me&&Date.now()-act<IDLE){
   const p=getP(el.dataset.id);track(p&&p.of?p.of:el.dataset.id);arm(el,RECHECK)}
  else arm(el,5000)},ms))}
const io=new IntersectionObserver(es=>es.forEach(e=>{
 const el=e.target;
 if(!el.isConnected){io.unobserve(el);clearTimeout(tm.get(el));tm.delete(el);return}
 const ok=e.isIntersecting&&(e.intersectionRatio>=.6||e.intersectionRect.height>=innerHeight*.5);
 if(!ok){clearTimeout(tm.get(el));tm.delete(el);return}
 if(!tm.has(el))arm(el,DWELL)}),{threshold:[0,.1,.25,.4,.5,.6,.75,1]});

/* 4. Hook into every post card that appears */
let st=0;
function hook(){
 document.querySelectorAll('.post[data-id]').forEach(el=>{if(!seenEl.has(el)){seenEl.add(el);io.observe(el)}})}
new MutationObserver(()=>{paint();hook();if(!st)st=setTimeout(()=>{st=0;scan()},300)}).observe(document.body,{childList:true,subtree:true});
setInterval(()=>{if(!document.hidden)scan()},15000);
hook();scan();paint();
})();
/* end of engage.js */
