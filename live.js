/* Grind Colony: live.js */
(()=>{
const PAGES=['hive','colony','search','alerts','money','me'];

{const i=NAV.findIndex(x=>x[0]=='colony');if(i>0)NAV.unshift(NAV.splice(i,1)[0])}
let fresh=false;
const _si=API.signIn;API.signIn=async(...a)=>{const r=await _si(...a);fresh=true;return r};
const _start=start;
start=function(){if(fresh&&me){view='colony';fresh=false}return _start.apply(this,arguments)};

const saved=()=>{let v=(location.hash||'').slice(1);
 if(!PAGES.includes(v)){try{v=localStorage.getItem('gc_view')}catch(e){v=''}}
 return PAGES.includes(v)?v:null};
view=saved()||'colony';
const _draw=draw;
draw=function(){
 if(me&&PAGES.includes(view)){
  try{localStorage.setItem('gc_view',view)}catch(e){}
  try{if(location.hash!=='#'+view)history.replaceState(null,'','#'+view)}catch(e){}}
 return _draw.apply(this,arguments)};

function patchOne(el,p){
 const set=(sel,txt,on)=>{const n=el.querySelector(sel);if(!n)return;
  if(n.textContent!==txt)n.textContent=txt;
  if(on!==undefined)n.classList.toggle('on',on)};
 set('.a.like','♥ '+(p.likes||[]).length,(p.likes||[]).includes(me.id));
 set('.a.rs','⟲ '+(p.reshares||[]).length,(p.reshares||[]).includes(me.id));
 set('.a.cm2','Reply '+(p.comments||[]).length);
 set('.vw','◉ '+(p.views||0)+' views')}
function patchAll(){if(!me)return;
 document.querySelectorAll('.post[data-id]').forEach(el=>{const p=getP(el.dataset.id);if(p)patchOne(el,p)})}
const sameIds=(a,b)=>a.length==b.length&&a.every((x,i)=>x.id==b[i].id);
const typing=()=>document.activeElement&&document.activeElement.matches('#ci');

const _watch=API.watch;
API.watch=cb=>_watch(p=>{
 const prev=posts;
 if(prev.length&&sameIds(prev,p)){
  posts=p;patchAll();
  if(openId){const o=prev.find(x=>x.id==openId),n=p.find(x=>x.id==openId);
   if(o&&n&&(o.comments||[]).length!=(n.comments||[]).length&&!typing())mod()}
  return}
 cb(p);patchAll()});

let xu=null,xid=null;
const _mod=mod;
mod=function(){_mod();live1()};
function live1(){
 if(!openId||posts.some(p=>p.id==openId)){if(xu){xu();xu=null;xid=null}return}
 if(xid==openId)return;
 if(xu)xu();xid=openId;
 xu=fs.doc('posts/'+openId).onSnapshot(d=>{if(!d.exists)return;
  const o=extra[d.id];extra[d.id]={id:d.id,...d.data()};patchAll();
  if(o&&(o.comments||[]).length!=(extra[d.id].comments||[]).length&&!typing())_mod()},()=>{})}

if(me){start();draw()}
})();
