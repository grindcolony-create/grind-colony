/* Grind Colony: followers / following, bio and enlarged profile photo (profile3.js) */
(()=>{
if(window.__gcFol)return;window.__gcFol=1;
const BIO=68;
const safeImg=s=>/^(data:image\/|https:\/\/)/.test(s||'')?s:'';
const avh=(n,ph,cls='')=>{const s=safeImg(ph);
 return s?`<img class="av ${cls}" src="${esc(s)}" alt="">`:`<b class="av ${cls}">${esc(String(n||'?')[0].toUpperCase())}</b>`};
const st=document.createElement('style');
st.textContent='#gcpx{margin:12px 0 2px}.gcbio{margin:0 0 10px;font-size:16px;line-height:1.4;word-break:break-word}'+
 '.gcfc{display:flex;gap:20px;flex-wrap:wrap;margin-bottom:6px}.gcfc button{font:inherit;font-size:15px;color:var(--mu);background:none;border:0;padding:6px 0;min-height:40px;cursor:pointer}'+
 '.gcfc b{color:var(--tx);font-weight:800;margin-right:4px}.gcfm .tb{display:flex;border-bottom:1px solid var(--ln)}'+
 '.gcfm .tb button{flex:1;padding:14px 8px;font:inherit;font-weight:700;color:var(--mu);background:none;border:0;border-bottom:3px solid transparent;cursor:pointer}'+
 '.gcfm .tb button.on{color:var(--tx);border-bottom-color:var(--ac)}'+
 '.gcfm .rw{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--ln);padding:12px 16px;font:inherit;color:var(--tx);cursor:pointer}'+
 '.gcfm .rw small{display:block;color:var(--mu)}';
document.head.appendChild(st);

/* public profile document (name, role, photo; bio is added by the person) */
const PC={},INFO={},CNT={};
const K=n=>typeof n!='number'?n:n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+'M':n>=1e3?(n/1e3).toFixed(1).replace(/\.0$/,'')+'K':n;
let synced='';
function syncProfile(m){
 m=m||me;if(!m)return;
 const k=[m.id,m.username,m.role,m.photo||''].join('|');if(k===synced)return;synced=k;
 fs.doc('profiles/'+m.id).set({username:m.username,role:m.role||'',photo:m.photo||''},{merge:true})
  .catch(e=>{synced='';console.warn('profile sync',e)})}

/* follow relationships: one document per pair (follows/{follower}_{followed}) */
let mine=null,mineUid=null,loadingMine=false,chain=Promise.resolve();
const nameOf=u=>{const p=posts.find(x=>x.uid==u&&x.username);return p?p.username:''};
async function loadMine(){
 if(!me)return;
 if(mineUid!==me.id){mine=null;mineUid=me.id}
 if(mine||loadingMine)return;loadingMine=true;const u=me.id;
 try{const s=await fs.collection('follows').where('from','==',u).get();
  if(me&&me.id==u){mine=new Set(s.docs.map(d=>d.data().to));pushFollows(me.following)}}
 catch(e){console.warn('follows load',e)}
 loadingMine=false}
function pushFollows(list){chain=chain.then(()=>doPush(list)).catch(e=>console.warn(e));return chain}
async function doPush(list){
 if(!me||!mine)return;
 const u=me.id,want=new Set((list||[]).filter(x=>x&&typeof x=='string'&&x!==u));
 const add=[...want].filter(x=>!mine.has(x)),del=[...mine].filter(x=>!want.has(x));
 await Promise.all([
  ...add.map(async x=>{
   const d={from:u,to:x,ts:FV.serverTimestamp(),fromName:me.username},n=nameOf(x);if(n)d.toName=n;
   try{await fs.doc('follows/'+u+'_'+x).set(d);mine.add(x)}
   catch(e){let had=false;try{had=(await fs.doc('follows/'+u+'_'+x).get()).exists}catch(z){}
    if(had)mine.add(x);else console.warn('follow not saved',x,e&&e.code)}}),
  ...del.map(async x=>{
   try{await fs.doc('follows/'+u+'_'+x).delete();mine.delete(x)}catch(e){console.warn('unfollow not saved',x,e&&e.code)}})])}
const _sm=API.saveMe;
API.saveMe=function(m){const r=_sm.apply(this,arguments);
 Promise.resolve(r).then(()=>{if(m&&me&&m.id==me.id){pushFollows(m.following);syncProfile(m)}}).catch(()=>{});return r};

/* live counts for the profile on screen */
let W=null;
function unwatch(){if(W)W.u.forEach(f=>{try{f()}catch(e){}});W=null}
function watch(uid){
 if(W&&W.uid==uid)return;unwatch();W={uid,u:[]};
 const c=CNT[uid]=CNT[uid]||{fr:null,fg:null,frd:[],fgd:[]},cut=a=>a.sort((x,y)=>ms(y.ts)-ms(x.ts));
 const ms=t=>t&&t.toMillis?t.toMillis():(+t||0);
 W.u.push(fs.collection('follows').where('to','==',uid).limit(500).onSnapshot(s=>{c.fr=s.size;c.frd=cut(s.docs.map(d=>d.data()));fill()},e=>console.warn('followers',e&&e.code)));
 W.u.push(fs.collection('follows').where('from','==',uid).limit(500).onSnapshot(s=>{c.fg=s.size;c.fgd=cut(s.docs.map(d=>d.data()));fill()},e=>console.warn('following',e&&e.code)));
 W.u.push(fs.doc('profiles/'+uid).onSnapshot(s=>{PC[uid]=s.exists?s.data():{};fill()},e=>console.warn('profile',e&&e.code)))}
function followingList(uid){
 if(me&&uid==me.id)return fl().filter(x=>x&&x!==me.id).slice().reverse().map(x=>({id:x,name:nameOf(x)}));
 return((CNT[uid]||{}).fgd||[]).filter(d=>d.to).map(d=>({id:d.to,name:d.toName}))}
function curUid(){
 if(!me)return null;
 if(view=='me')return me.id;
 if(view=='user'){const pro=document.querySelector('.pro'),card=pro&&pro.closest('.card'),b=card&&card.querySelector('.chips>[data-a="fol"]');return b?b.dataset.v:null}
 return null}
function paintBox(box,uid){
 const pr=PC[uid]||{},c=CNT[uid]||{},own=uid==me.id,bio=String(pr.bio||'').slice(0,BIO);
 const fgN=(own||c.fg!=null)?followingList(uid).length:'–',fr=c.fr!=null?c.fr:'–';
 const h=(bio?`<p class="gcbio">${esc(bio)}</p>`:'')+
  `<div class="gcfc"><button type="button" data-a="gcfl" data-v="following"><b>${K(fgN)}</b>Following</button><button type="button" data-a="gcfl" data-v="followers"><b>${K(fr)}</b>Followers</button></div>`+
  (own?`<button type="button" class="pick" data-a="gcbio" style="margin-top:2px">${bio?'Edit bio':'Add bio'}</button>`:'');
 if(box.dataset.h!==h){box.innerHTML=h;box.dataset.h=h}}
function inject(){
 const pro=document.querySelector('.pro');
 if(!pro||!me){unwatch();return}
 const uid=curUid();if(!uid)return;
 watch(uid);
 let box=document.getElementById('gcpx');
 if(!box){box=document.createElement('div');box.id='gcpx';pro.insertAdjacentElement('afterend',box)}
 pro.querySelectorAll('p.note').forEach(n=>{if(/^Following \d+$/.test(n.textContent.trim()))n.remove()});
 box.dataset.uid=uid;paintBox(box,uid);
 const a=pro.querySelector('img.av');
 if(a&&!a.dataset.z){a.dataset.z=1;a.style.cursor='zoom-in';a.setAttribute('role','button');a.setAttribute('tabindex','0');a.setAttribute('aria-label','View profile photo')}}
function fill(){
 const box=document.getElementById('gcpx');
 if(box&&me&&box.isConnected&&W)paintBox(box,box.dataset.uid||W.uid);
 refreshList()}

/* followers / following list */
let LS=null;
function closeList(){const o=document.getElementById('gcfm');if(o)o.remove();LS=null}
async function loadInfo(ids){
 const need=ids.filter(x=>!(x in INFO));need.forEach(x=>INFO[x]=null);
 if(!need.length)return;
 for(let i=0;i<need.length;i+=10){const ch=need.slice(i,i+10);
  try{const s=await fs.collection('profiles').where(firebase.firestore.FieldPath.documentId(),'in',ch).get();
   s.forEach(d=>{INFO[d.id]=d.data()});ch.forEach(x=>{if(INFO[x]===null)INFO[x]={}})}
  catch(e){ch.forEach(x=>{if(INFO[x]===null)INFO[x]={}})}}
 refreshList()}
function rows(){
 const c=CNT[LS.uid]||{};
 if(LS.tab=='following')return followingList(LS.uid);
 return(c.frd||[]).map(d=>({id:d.from,name:d.fromName})).filter(r=>r.id)}
function refreshList(){
 const o=document.getElementById('gcfm');if(!o||!LS)return;
 const c=CNT[LS.uid]||{},r=rows();
 o.querySelectorAll('.tb button').forEach(b=>b.classList.toggle('on',b.dataset.v==LS.tab));
 o.querySelector('#gcfn').textContent=((LS.uid==me.id||c.fg!=null)?K(followingList(LS.uid).length):'–')+' following · '+(c.fr!=null?K(c.fr):'–')+' followers';
 const box=o.querySelector('#gcfb');
 const h=r.length?r.map(x=>{const i=INFO[x.id]||{},n=i.username||x.name||'Member';
  return`<button type="button" class="rw" data-a="gcprof" data-v="${esc(x.id)}" data-n="${esc(n)}">${avh(n,i.photo)}<span><b>${esc(n)}</b>${vb(n)}${i.role?`<small>${esc(i.role)}</small>`:''}</span></button>`}).join('')
  :`<p class="empty" style="padding:24px 16px">${LS.tab=='followers'?'No followers yet.':'Not following anyone yet.'}</p>`;
 if(box.dataset.h!==h){box.innerHTML=h;box.dataset.h=h}
 loadInfo(r.map(x=>x.id))}
function openList(uid,tab){
 closeList();LS={uid,tab};
 const nm=(document.querySelector('.pro h1')||{}).textContent||'';
 const o=document.createElement('div');o.id='gcfm';o.className='gcfm';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Followers and following');
 o.style.cssText='position:fixed;inset:0;z-index:96;background:rgba(5,15,35,.8);display:grid;place-items:center;padding:16px';
 o.innerHTML=`<div class="card" style="width:min(94vw,480px);max-height:82vh;overflow:auto;padding:0"><div style="display:flex;align-items:center;gap:8px;padding:12px 16px"><div style="flex:1;min-width:0"><h2 style="margin:0">${esc(nm.trim()||'Profile')}</h2><span class="note" id="gcfn"></span></div><button type="button" class="x" data-a="gcfx" aria-label="Close">×</button></div><div class="tb"><button type="button" data-a="gcft" data-v="following">Following</button><button type="button" data-a="gcft" data-v="followers">Followers</button></div><div id="gcfb"></div></div>`;
 document.body.appendChild(o);refreshList()}
document.addEventListener('keydown',e=>{if(e.key=='Escape'){closeList();closeBio();closePhoto()}});
document.addEventListener('click',e=>{
 const t=e.target;if(!(t instanceof Element)||!me)return;
 const o=document.getElementById('gcfm');
 if(o&&t===o){closeList();return}
 let b;
 if((b=t.closest('[data-a="gcfx"]'))){closeList();return}
 if((b=t.closest('[data-a="gcft"]'))&&LS){LS.tab=b.dataset.v;refreshList();return}
 if((b=t.closest('[data-a="gcfl"]'))){const u=(document.getElementById('gcpx')||{dataset:{}}).dataset.uid||curUid();if(u)openList(u,b.dataset.v);return}
 if(o&&t.closest('#gcfm [data-a="gcprof"]'))closeList();
 if((b=t.closest('[data-a="gcbio"]'))){editBio();return}
 const a=t.closest('.pro img.av');if(a)showPhoto(a)});
document.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches&&e.target.matches('.pro img.av')){e.preventDefault();showPhoto(e.target)}});

/* bio (max 68 characters) */
let bioEl=null;
function closeBio(){if(bioEl){bioEl.remove();bioEl=null}}
function editBio(){
 closeBio();
 const cur=String((PC[me.id]||{}).bio||'');
 const o=bioEl=document.createElement('div');o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Edit your bio');
 o.style.cssText='position:fixed;inset:0;z-index:97;background:rgba(5,15,35,.8);display:grid;place-items:center;padding:16px';
 o.innerHTML=`<div class="card" style="width:min(94vw,460px)"><h2>Your bio</h2><textarea id="gcbi" maxlength="${BIO}" rows="3" autocomplete="off" placeholder="Write a short bio" style="width:100%;min-height:130px;margin:12px 0 4px;padding:14px;font-size:18px;line-height:1.4;resize:none;box-sizing:border-box"></textarea><div class="note" id="gcbc" style="text-align:right"></div><p class="err" id="gcbe" role="alert"></p><div class="chips"><button type="button" class="btn sm" data-g="s">Save</button><button type="button" class="pick" data-g="c">Cancel</button></div></div>`;
 const inp=o.querySelector('#gcbi'),cnt=o.querySelector('#gcbc'),er=o.querySelector('#gcbe');
 const clean=v=>String(v).replace(/\s+/g,' ').slice(0,BIO);
 const upd=()=>{const v=clean(inp.value);if(inp.value!==v)inp.value=v;cnt.textContent=inp.value.length+'/'+BIO;cnt.style.color=inp.value.length>=BIO?'var(--lk)':''};
 inp.value=cur;upd();inp.addEventListener('input',upd);inp.addEventListener('keydown',e=>{if(e.key=='Enter')e.preventDefault()});
 o.addEventListener('click',async e=>{
  if(e.target===o){closeBio();return}
  const b=e.target.closest&&e.target.closest('[data-g]');if(!b)return;
  if(b.dataset.g=='c'){closeBio();return}
  const v=clean(inp.value).trim();
  if(v.length>BIO){er.textContent='Bio can be at most '+BIO+' characters.';return}
  if(v===cur.trim()){closeBio();return}
  b.disabled=true;er.textContent='';
  try{await fs.doc('profiles/'+me.id).set({username:me.username,role:me.role||'',photo:me.photo||'',bio:v},{merge:true});
   PC[me.id]=Object.assign({},PC[me.id],{bio:v});closeBio();fill()}
  catch(x){b.disabled=false;er.textContent='Could not save your bio. Check your connection and try again.'}});
 document.body.appendChild(o);inp.focus()}

/* enlarged profile photo */
let phEl=null;
function closePhoto(){if(phEl){phEl.remove();phEl=null}}
function showPhoto(a){
 closePhoto();
 const uid=curUid(),pr=PC[uid]||{},src=safeImg(pr.photoL)||a.src;if(!src)return;
 const o=phEl=document.createElement('div');o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Profile photo');
 o.style.cssText='position:fixed;inset:0;z-index:98;background:rgba(5,15,35,.94);display:grid;place-items:center;padding:16px;cursor:zoom-out';
 o.innerHTML='<button type="button" aria-label="Close" style="position:absolute;top:calc(12px + env(safe-area-inset-top,0px));right:16px;color:#fff;font-size:36px;line-height:1;background:none;border:0">×</button><img alt="Profile photo" style="width:min(92vw,84vh,640px);height:auto;max-height:84vh;object-fit:contain;border-radius:12px">';
 o.querySelector('img').src=src;
 o.addEventListener('click',closePhoto);document.body.appendChild(o)}
/* a sharper copy for the enlarged view is saved whenever a new profile photo is chosen */
document.addEventListener('change',async e=>{
 const t=e.target;if(!t||t.id!='pf'||!t.files||!t.files[0]||!me)return;
 try{const big=await img(t.files[0],640);
  await fs.doc('profiles/'+me.id).set({username:me.username,role:me.role||'',photoL:big},{merge:true});
  PC[me.id]=Object.assign({},PC[me.id],{photoL:big})}catch(x){console.warn('photo',x)}},true);

/* delete account: remove public profile and follow links too */
const _del=API.del;
API.del=async function(){
 try{const u=me.id,[a,b]=await Promise.all([fs.collection('follows').where('from','==',u).get(),fs.collection('follows').where('to','==',u).get()]),w=fs.batch();
  a.forEach(d=>w.delete(d.ref));b.forEach(d=>w.delete(d.ref));w.delete(fs.doc('profiles/'+u));await w.commit()}
 catch(e){console.warn('cleanup',e)}
 return _del.apply(this,arguments)};

/* hook into every redraw */
const _d=draw;
draw=function(){const r=_d.apply(this,arguments);
 try{if(me){loadMine();syncProfile(me);inject()}else{unwatch();closeList();mine=null;mineUid=null;synced=''}}catch(e){console.warn(e)}
 return r};
if(me)draw();
})();
/* end of profile3.js */
