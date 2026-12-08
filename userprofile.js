/* Grind Colony: tap any username to open that member's profile and wall (userprofile.js)
   Load this right after app3.js in index.html. */
(()=>{
if(window.__gcUP)return;window.__gcUP=1;

const okImg=s=>typeof s=='string'&&/^(data:image\/|https:\/\/)/.test(s);
const ms=t=>t&&t.toMillis?t.toMillis():(+t||0);
const fixT=o=>{['ts','ots'].forEach(k=>{if(o[k]&&typeof o[k]!='number')o[k]=ms(o[k])})};
const PRO={},WALL={},ST={},H=[];
let pf=null,tab='colony',asUser=false,raf=0;

const sty=document.createElement('style');
sty.textContent='[data-a="gcu"]{cursor:pointer}[data-a="gcu"]:hover{text-decoration:underline}';
document.head.appendChild(sty);

/* ---------- the profile page ---------- */
function wallOf(id){
 const ids=new Set(WALL[id]||[]);
 posts.forEach(p=>{if((p.by||p.uid)==id)ids.add(p.id)});
 return[...ids].map(getP).filter(p=>p&&(p.by||p.uid)==id).sort((a,b)=>ms(b.ts)-ms(a.ts))}

function userView(){
 const id=pf&&pf.id;if(!id)return'<p class="empty">Profile not found.</p>';
 const pr=PRO[id]||{},L=wallOf(id),own=L.find(p=>p.uid==id)||{};
 const nm=pr.username||pf.name||own.username||'Member',role=pr.role||own.role||'',
  ph=okImg(pr.photo)?pr.photo:(okImg(own.ph)?own.ph:''),on=fl().includes(id);
 const body=L.length?L.map(p=>postView(p)).join(''):
  ST[id]=='load'?'<p class="empty">Loading posts…</p>':
  ST[id]=='err'?'<p class="empty">Could not load posts. Check your connection and try again.</p>':
  '<p class="empty">No posts yet.</p>';
 return`<button type="button" class="lnk" data-a="pback">‹ Back</button><div class="card"><div class="pro">${av(nm,ph,'big')}<div><h1>${esc(nm)}${vb(nm)}</h1>${role?`<span class="role">${esc(role)}</span>`:''}</div></div><div class="chips" style="margin-top:12px"><button type="button" class="fol ${on?'on':''}" data-a="fol" data-v="${esc(id)}">${on?'Following':'Follow'}</button></div></div>${body}`}

/* the app only knows its five tabs, so the profile page is drawn through the Profile tab's slot and then marked as view "user" again */
const _me=meView;
meView=function(){return asUser?userView():_me.apply(this,arguments)};
const _d=draw;
draw=function(){
 if(!me||view!='user')return _d.apply(this,arguments);
 let r;asUser=true;view='me';
 try{r=_d.apply(this,arguments)}finally{view='user';asUser=false}
 document.querySelectorAll('.nv').forEach(n=>n.classList.toggle('on',n.dataset.v==tab));
 return r};

/* ---------- loading the member's details and posts ---------- */
const again=id=>{if(me&&view=='user'&&pf&&pf.id==id)draw()};
const qry=(f,id)=>{const b=fs.collection('posts').where(f,'==',id);
 return b.orderBy('ts','desc').limit(30).get().catch(()=>b.limit(100).get())};
function loadUser(id){
 ST[id]='load';
 fs.doc('profiles/'+id).get().then(s=>{PRO[id]=s.exists?s.data():{}}).catch(()=>{if(!PRO[id])PRO[id]={}}).then(()=>again(id));
 Promise.all([qry('uid',id),qry('by',id)].map(p=>p.catch(()=>null))).then(r=>{
  if(!r[0]&&!r[1]){ST[id]='err';again(id);return}
  const ids=new Set();
  r.forEach(s=>s&&s.docs.forEach(d=>{const o={id:d.id,...d.data()};fixT(o);ids.add(o.id);extra[o.id]=Object.assign(extra[o.id]||{},o)}));
  WALL[id]=[...ids];ST[id]='ok';again(id)})}

/* ---------- opening and leaving a profile ---------- */
function openUser(uid,name){
 if(!me||!uid)return;
 if(view=='alerts')mark();
 if(openId){openId=null;mod()}
 sett=false;
 if(uid==me.id){H.length=0;view='me';draw();scrollTo(0,0);return}
 if(view=='user'&&pf&&pf.id==uid){scrollTo(0,0);return}
 if(view=='user'){if(pf)H.push({v:'user',f:pf})}else{H.push({v:view});tab=view}
 if(H.length>30)H.shift();
 pf={id:uid,name:name||''};view='user';draw();scrollTo(0,0);loadUser(uid)}
function goBack(){
 const s=H.pop()||{v:tab||'colony'};
 if(s.v=='user'&&s.f){pf=s.f;view='user';draw();loadUser(pf.id)}
 else{view=s.v||'colony';draw()}
 scrollTo(0,0)}

document.addEventListener('click',e=>{
 const t=e.target;if(!me||!(t instanceof Element))return;
 const b=t.closest('[data-a="gcu"],[data-a="prof"],[data-a="gcprof"],[data-a="pback"]');
 if(!b)return;
 if(b.dataset.a=='pback'){if(view!='user')return;e.preventDefault();e.stopImmediatePropagation();goBack();return}
 if(!b.dataset.v)return;
 /* the followers / following list closes itself (profiles.js), so that one is left to continue */
 if(b.dataset.a!='gcprof'){e.preventDefault();e.stopImmediatePropagation()}
 openUser(b.dataset.v,b.dataset.n)},true);
document.addEventListener('keydown',e=>{
 if(e.key!='Enter'&&e.key!=' ')return;
 const t=e.target;if(t&&t.matches&&t.matches('[data-a="gcu"][role="link"]')){e.preventDefault();t.click()}},true);

/* ---------- make every username on screen tappable ---------- */
function link(el,uid,name){
 el.dataset.a='gcu';el.dataset.v=uid;el.dataset.n=name||el.textContent.trim();
 if(!el.closest('button')){el.setAttribute('role','link');el.tabIndex=0}}
function decorate(){
 raf=0;if(!me)return;
 /* post cards (colony, search, profiles, the open post): the author's name */
 document.querySelectorAll('.post[data-id] header strong:not([data-a])').forEach(el=>{
  const p=getP(el.closest('.post').dataset.id);if(p&&p.uid)link(el,p.uid,p.username)});
 /* "reshared" line on a repost: the person who reshared */
 document.querySelectorAll('.post[data-id] .via:not([data-a])').forEach(el=>{
  const p=getP(el.closest('.post').dataset.id);if(p&&p.by)link(el,p.by,p.via)});
 /* replies inside the open post */
 const op=openId&&getP(openId);
 if(op)document.querySelectorAll('#mod .cm').forEach(el=>{
  const b=el.firstElementChild,r=el.querySelector('.rp');
  if(!b||b.tagName!='B'||b.dataset.a||!r)return;
  const c=(op.comments||[]).find(x=>String(x.id)==r.dataset.v);if(c&&c.uid)link(b,c.uid,c.u)});
 /* alerts: the name of the person who liked, reshared, replied or followed */
 document.querySelectorAll('.nt[data-a="nt"]').forEach(el=>{
  const b=el.querySelector('div > b:not([data-a])'),n=notes.find(x=>x.id==el.dataset.v);
  if(b&&n&&n.from)link(b,n.from,n.fromName)})}
new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(decorate)}).observe(document.body,{childList:true,subtree:true});
decorate();
})();
/* end of userprofile.js */
