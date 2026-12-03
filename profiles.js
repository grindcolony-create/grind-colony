(()=>{
if(window.__gcProf)return;window.__gcProf=1;
const G=window.gc=window.gc||{sett:false};
let U=null;const cache={};
const NTX={like:['♥','liked your post'],reshare:['⟲','reshared your post'],comment:['✎','replied to your post'],reply:['✎','replied to your comment'],follow:['●','followed you']};
let toastEl=null;
function say(t){if(toastEl)toastEl.remove();toastEl=document.createElement('div');toastEl.setAttribute('role','status');
 toastEl.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:98;background:#0D0D0D;color:#FFC72C;padding:10px 18px;border-radius:999px;font:700 14px system-ui;box-shadow:0 3px 0 #E5252A';
 toastEl.textContent=t;document.body.appendChild(toastEl);setTimeout(()=>{toastEl&&toastEl.remove();toastEl=null},2400)}
const st=document.createElement('style');
st.textContent='article.post header strong,article.post .av,.cm>b,.nt .nm,.via .vn{cursor:pointer}.nt .nm{font-weight:800;text-decoration:underline;text-decoration-color:#B8860B;text-underline-offset:3px;text-align:left}.nt .qa{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.nt .qa button{padding:6px 12px;border:1px solid var(--ln);border-radius:999px;font-weight:700;font-size:13px}.nt .qa .on{background:var(--bb);color:var(--bt)}.nt[data-nid]{cursor:pointer}';
document.head.appendChild(st);
function known(uid){const m=new Map();
 Object.values(extra).forEach(p=>p&&p.id&&m.set(p.id,p));
 ((cache[uid]||{}).posts||[]).forEach(p=>m.set(p.id,p));
 posts.forEach(p=>m.set(p.id,p));return[...m.values()]}
async function load(uid){
 const c=cache[uid]||(cache[uid]={posts:[],loading:false,done:false});if(c.loading)return;c.loading=true;
 try{const r=await Promise.all([fs.collection('posts').where('uid','==',uid).limit(80).get(),fs.collection('posts').where('by','==',uid).limit(80).get()]);
  const m=new Map();r.forEach(s=>s.docs.forEach(d=>m.set(d.id,{id:d.id,...d.data()})));
  c.posts=[...m.values()];c.posts.forEach(p=>{if(!posts.some(x=>x.id==p.id))extra[p.id]=p})}catch(e){console.warn(e)}
 c.loading=false;c.done=true;
 if((view=='user'&&U&&U.uid==uid)||(view=='me'&&me&&me.id==uid))draw()}
function info(uid,name){let n=name,role='',ph='';
 known(uid).forEach(p=>{if(p.uid==uid){n=n||p.username;role=role||p.role||'';ph=ph||p.ph||''}else if(p.by==uid){n=n||p.via}});
 return{n:n||'Member',role,ph}}
function activity(uid){
 const out=[],seen=new Set();
 known(uid).forEach(p=>{
  if(!p.via&&p.uid==uid)out.push({ts:p.ts,k:'post',h:postView(p)});
  else if(p.via&&p.by==uid)out.push({ts:p.ts,k:'rs',h:postView(p)});
  (p.comments||[]).forEach(c=>{if(c.uid==uid&&!seen.has(c.id)){seen.add(c.id);
   out.push({ts:c.ts,k:'re',h:`<article class="post"><div class="via" style="margin:0 0 6px">✎ replied to <b>@${esc(p.username)}</b> · ${ago(c.ts)}</div><div class="pb"><p>${tx(c.t)}</p></div><div class="acts"><button class="a" data-a="open" data-v="${p.id}">View thread</button></div></article>`})}})});
 out.sort((a,b)=>b.ts-a.ts);
 const cnt={post:0,rs:0,re:0};out.forEach(o=>cnt[o.k]++);
 return{html:out.map(o=>o.h).join(''),n:out.length,cnt}}
function openUser(uid,name){
 if(!uid)return;
 if(me&&uid==me.id){openId=null;mod();G.sett=false;view='me';draw();scrollTo(0,0);return}
 const from=(view=='user'&&U)?U.from:view;
 openId=null;mod();U={uid,name:name||'',from:from==='user'?'colony':from};view='user';
 load(uid);
 draw();scrollTo(0,0)}
G.userBack=()=>{view=(U&&U.from&&U.from!='user')?U.from:'colony';draw();scrollTo(0,0)};
function userView(){
 const i=info(U.uid,U.name),f=fl().includes(U.uid),a=activity(U.uid),c=cache[U.uid]||{},busy=c.loading&&!c.done;
 return`<button class="lnk" data-a="gcuback" style="margin:2px 0 10px">‹ Back</button>
<div class="card"><div class="pro">${av(i.n,i.ph,'big')}<div><h1>${esc(i.n)}${vb(i.n)}</h1>${i.role?`<span class="role">${esc(i.role)}</span>`:''}<p class="note">${a.cnt.post} posts · ${a.cnt.rs} reshares · ${a.cnt.re} replies</p></div></div>
<div class="chips" style="margin-top:14px"><button class="${f?'pick':'btn sm'}" data-a="fol" data-v="${esc(U.uid)}" aria-pressed="${f}">${f?'Following ✓':'Follow'}</button></div></div>
<h2 style="margin:16px 4px 8px">Activity</h2>${a.n?a.html:`<p class="empty">${busy?'Loading…':'No activity yet.'}</p>`}`}
function myView(){
 if(!(cache[me.id]&&cache[me.id].done)&&!(cache[me.id]&&cache[me.id].loading))load(me.id);
 const a=activity(me.id);
 return`<div class="card"><div class="pro">${av(me.username,me.photo,'big')}<div><h1>${esc(me.username)}${vb(me.username)}</h1><span class="role">${esc(me.role)}</span><p class="note">Following ${fl().length}</p></div></div>
<div style="display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin:14px 0">
<label class="pick" style="display:inline-block">${me.photo?'Change photo':'Add profile photo'}<input id="pf" type="file" accept="image/*" hidden></label>
<button class="btn sm" data-a="gcset" aria-expanded="${G.sett}">Settings</button>
${G.sett?`<div class="card" style="width:100%;margin:0"><h2>Settings</h2><div class="chips" style="margin-top:10px"><button class="btn sm" data-a="th">Light / Dark</button><button class="btn sm" data-a="exp">Download my data</button></div></div>`:''}
<button class="btn sm" data-a="out">Sign out</button></div>
<p class="note" style="margin:12px 0">Your hive is private. Only posts you share appear in the colony.</p><button class="lnk" data-a="delacc" style="color:var(--lk)">Delete my account and data</button></div>
<h2 style="margin:16px 4px 8px">My activity</h2>${a.n?a.html:'<p class="empty">Your posts, reshares and replies will show here.</p>'}`}
meView=function(){return G.userMode?userView():myView()};
{const _cv=colonyView;
 colonyView=function(){const all=posts;posts=all.filter(p=>!p.via);try{return _cv.apply(this,arguments)}finally{posts=all}}}
function alertsHTML(){
 const list=[...notes].sort((x,y)=>y.ts-x.ts);
 if(!list.length)return'<p class="empty">Nothing yet. Likes, reposts, replies and new followers appear here instantly.</p>';
 return list.map(n=>{const t=NTX[n.type]||['●','sent an alert'],f=fl().includes(n.from),nm=esc(n.fromName||'Member');
  return`<div class="nt ${n.read?'':'un'}" data-nid="${n.id}" tabindex="0"><span class="ni ${n.type}">${t[0]}</span>
<div style="flex:1;min-width:0"><button class="nm" data-a="gcprof" data-v="${esc(n.from||'')}" data-n="${nm}">${nm}</button>${vb(n.fromName)} ${t[1]}${n.snip?`<p class="sn">${esc(n.snip)}</p>`:''}
<div class="qa">${n.postId?`<button data-a="gcnote" data-v="${n.id}">Open post</button>`:''}<button data-a="gcprof" data-v="${esc(n.from||'')}" data-n="${nm}">View profile</button>${n.from&&n.from!=(me&&me.id)?`<button class="${f?'on':''}" data-a="fol" data-v="${esc(n.from)}">${f?'Following ✓':(n.type=='follow'?'Follow back':'Follow')}</button>`:''}</div></div><time>${ago(n.ts)}</time></div>`}).join('')}
function openNote(id){
 const n=notes.find(x=>x.id==id);if(!n)return;
 if(!n.read)fs.doc('notes/'+id).update({read:true}).catch(()=>{});
 if(n.type=='follow'||!n.postId){openUser(n.from,n.fromName);return}
 if(getP(n.postId)){openP(n.postId);return}
 fs.doc('posts/'+n.postId).get().then(d=>{
  if(d.exists){extra[d.id]={id:d.id,...d.data()};openP(n.postId)}
  else{say('That post is no longer available');openUser(n.from,n.fromName)}}).catch(()=>say('Could not open that post. Try again.'))}
const _draw=draw;
draw=function(){
 if(!me)return _draw.apply(this,arguments);
 if(view!='me')G.sett=false;
 let r;
 if(view=='user'){
  if(!U){view='colony';return _draw.apply(this,arguments)}
  G.userMode=true;view='me';
  try{r=_draw.apply(this,arguments)}finally{view='user';G.userMode=false}
  const from=U.from||'colony';
  document.querySelectorAll('.nv').forEach(b=>b.classList.toggle('on',b.dataset.v==from));
 }else r=_draw.apply(this,arguments);
 if(view=='alerts'){const c=document.querySelector('.mid > .card');if(c)c.innerHTML=alertsHTML()}
 return r};
document.addEventListener('click',e=>{
 const t=e.target;if(!(t instanceof Element)||!me)return;
 const stop=()=>{e.stopPropagation();e.preventDefault()};
 let b;
 if((b=t.closest('[data-a="gcset"]'))){stop();G.sett=!G.sett;draw();return}
 if((b=t.closest('[data-a="gcuback"]'))){stop();G.userBack();return}
 if((b=t.closest('[data-a="gcprof"],[data-a="prof"]'))){stop();openUser(b.dataset.v,b.dataset.n);return}
 if((b=t.closest('[data-a="gcnote"]'))){stop();openNote(b.dataset.v);return}
 if(t.closest('.nt[data-nid]')&&!t.closest('[data-a]')){stop();openNote(t.closest('.nt').dataset.nid);return}
 if(t.closest('[data-a="fol"]'))return;
 const art=t.closest('article.post[data-id]');
 if(art&&!t.closest('[data-a],button,a,input')){
  const p=getP(art.dataset.id);
  if(p&&t.closest('.via .vn,.via')&&p.by){stop();openUser(p.by,p.via);return}
  if(p&&t.closest('header strong,.av')){stop();openUser(p.uid,p.username);return}}
 const cm=t.closest('.cm');
 if(cm&&t.closest('.cm>b')&&openId){const rid=(cm.querySelector('.rp')||{dataset:{}}).dataset.v,p=getP(openId),c=p&&(p.comments||[]).find(x=>x.id==rid);
  if(c&&c.uid){stop();openUser(c.uid,c.u)}}
 },true);
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.matches&&e.target.matches('.nt[data-nid]'))openNote(e.target.dataset.nid)});
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="like"],[data-a="rs"],[data-a="send"]');
 if(b&&view=='user'&&U)setTimeout(()=>load(U.uid),900)});
if(me)draw();
})();
