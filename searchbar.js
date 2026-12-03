/* Grind Colony: colony search bar.
   Removes the "Top creators" card and the red "new alerts" banner from the Colony tab,
   and adds a search bar for usernames, topics, trending stories and #hashtags.
   Load this LAST in index.html. */
(()=>{
const _cv=colonyView;
let sq='',tr=false,pp=[],pt=null,seq=0;
const low=s=>String(s==null?'':s).toLowerCase();
const blocked=u=>((me&&me.blocked)||[]).includes(u);
const vbx=n=>typeof vb=='function'?vb(n):'';
const score=p=>(p.likes||[]).length+3*(p.reshares||[]).length+2*((p.cc||0)+(p.comments||[]).length);

function tagsNow(){const c={};
 posts.filter(p=>!p.via&&Date.now()-p.ts<1728e5).forEach(p=>(String(p.text||'').match(/#\w+/g)||[]).forEach(h=>{h=h.toLowerCase();c[h]=(c[h]||0)+1}));
 return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,6)}

function people(t){const m=new Map();
 posts.forEach(p=>{if(p.via||!p.uid||p.uid==me.id||blocked(p.uid))return;if(low(p.username).includes(t))m.set(p.uid,p.username)});
 pp.forEach(x=>{if(x.u&&x.u!=me.id&&!blocked(x.u)&&!m.has(x.u))m.set(x.u,x.n)});
 return[...m].slice(0,8)}

async function lookup(t){
 try{const s=await fs.collection('usernames').orderBy(firebase.firestore.FieldPath.documentId()).startAt(t).endAt(t+'\uf8ff').limit(6).get();
  const r=await Promise.all(s.docs.map(async d=>{const u=d.data().uid;if(!u)return null;let n=d.data().n||d.id;
   try{const p=await fs.doc('profiles/'+u).get();if(p.exists&&p.data().username)n=p.data().username}catch(e){}
   return{u,n}}));
  return r.filter(Boolean)}catch(e){return[]}}

function chips(){const tg=tagsNow(),on=!!(sq.trim()||tr);
 return`<button class="pick ${tr?'on':''}" data-a="sqt" aria-pressed="${tr}">🔥 Trending stories</button>`+
  tg.map(([h,n])=>`<button class="pick" data-a="sq1" data-v="${esc(h)}">${esc(h)} <small>${n}</small></button>`).join('')+
  (on?'<button class="lnk" data-a="sqx">Clear</button>':'')}

function results(){
 const raw=sq.trim();
 if(!raw&&tr){
  const L=posts.filter(p=>!p.via&&!blocked(p.uid)&&Date.now()-p.ts<2592e5&&score(p)>0).sort((a,b)=>score(b)-score(a)).slice(0,10);
  return'<h2>🔥 Trending stories</h2>'+(L.length?L.map(p=>postView(p)).join(''):'<p class="empty">No trending stories yet. Likes, reposts and replies push a post up here.</p>')}
 const isTag=raw[0]=='#',t=low(raw.replace(/^[@#]/,''));
 if(!t)return'';
 const P=isTag?[]:people(t),
  L=posts.filter(p=>!p.via&&!blocked(p.uid)&&(isTag?low(p.text).includes('#'+t):(low(p.text).includes(t)||low(p.username).includes(t)))).sort((a,b)=>b.ts-a.ts).slice(0,30);
 const ph=P.length?`<div class="card"><h2>People</h2><div class="chips" style="margin-top:8px">${P.map(([u,n])=>`<button class="pick" data-a="prof" data-v="${esc(u)}" data-n="${esc(n)}">@${esc(n)}${vbx(n)}</button>`).join('')}</div></div>`:'';
 const lh=L.length?`<h2>Posts</h2>${L.map(p=>postView(p)).join('')}`:'';
 return ph+lh||`<p class="empty">No results for “${esc(raw)}”. Try a username, a topic or a #hashtag.</p>`}

function paint(){
 const on=!!(sq.trim()||tr),f=document.getElementById('gsf'),r=document.getElementById('gsr'),c=document.getElementById('gsc');
 if(!f||!r)return;
 f.hidden=on;r.hidden=!on;r.innerHTML=on?results():'';if(c)c.innerHTML=chips();
 if(typeof watchViews=='function')watchViews()}

colonyView=function(){
 let h=_cv();
 h=h.replace(/<div class="nb red">[\s\S]*?<\/div>/,'').replace(/<div class="card"><h2>Top creators<\/h2>[\s\S]*?<\/div>/,'');
 const on=!!(sq.trim()||tr);
 return`<div class="card" role="search"><input id="gsx" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" value="${esc(sq)}" placeholder="Search people, topics, #hashtags" aria-label="Search the colony"><div class="chips" id="gsc" style="margin-top:10px">${chips()}</div></div><div id="gsf" ${on?'hidden':''}>${h}</div><div id="gsr" ${on?'':'hidden'}>${on?results():''}</div>`};

document.addEventListener('input',e=>{
 if(e.target.id!='gsx')return;
 sq=e.target.value;tr=false;pp=[];paint();clearTimeout(pt);
 const t=low(sq.trim().replace(/^[@#]/,''));
 if(!t||sq.trim()[0]=='#')return;
 const k=++seq;
 pt=setTimeout(async()=>{const r=await lookup(t);if(k!=seq)return;pp=r;paint()},300)});

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="sq1"],[data-a="sqt"],[data-a="sqx"]');
 if(!b)return;
 const a=b.dataset.a;
 if(a=='sq1'){sq=b.dataset.v;tr=false}else if(a=='sqt'){tr=!tr;sq=''}else{sq='';tr=false}
 pp=[];const i=document.getElementById('gsx');if(i)i.value=sq;paint();scrollTo(0,0)});

/* Tapping a #hashtag inside a post now searches here instead of opening the old search page */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="tag"]');
 if(!b||!me)return;
 e.stopImmediatePropagation();e.preventDefault();
 try{openId=null;mod()}catch(x){}
 sq='#'+b.dataset.v;tr=false;pp=[];view='colony';draw();scrollTo(0,0)},true);

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="prof"]');
 if(!b)return;
 sq='@'+(b.dataset.n||'');tr=false;pp=[];const i=document.getElementById('gsx');if(i)i.value=sq;paint();scrollTo(0,0)});

if(me)draw();
})();
   
