(()=>{
const BADGE='<svg class="gcv" viewBox="0 0 24 24" role="img" aria-label="Verified account" style="width:1.05em;height:1.05em;vertical-align:-.15em;margin-right:4px;flex:none"><circle cx="12" cy="12" r="10.5" fill="#B8860B" stroke="#6B4410" stroke-width="1.5"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#FFF1C2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const isGC=s=>String(s).replace(/[^a-z0-9]/gi,'').toLowerCase()=='grindcolony';
let raf=0;
function mark(){raf=0;document.querySelectorAll('strong,b,button.lnk,h1,h2,span[role=button]').forEach(el=>{
  if(el.dataset.gv)return;const t=el.textContent.trim();
  if(t.length>30||!isGC(t))return;
  el.dataset.gv=1;el.insertAdjacentHTML('afterbegin',BADGE)})}
new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(mark)}).observe(document.body,{childList:true,subtree:true});

function box(src,round){
  const o=document.createElement('div');
  o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Image viewer');
  o.style.cssText='position:fixed;inset:0;z-index:95;background:rgba(5,15,35,.94);display:grid;place-items:center;padding:16px;cursor:zoom-out';
  o.innerHTML='<button aria-label="Close" style="position:absolute;top:calc(12px + env(safe-area-inset-top,0px));right:16px;color:#fff;font-size:36px;line-height:1">×</button><img alt="">';
  const i=o.querySelector('img');i.src=src;
  i.style.cssText=round?'width:min(86vw,420px);height:min(86vw,420px);object-fit:cover;border-radius:50%;border:4px solid #FFC72C':'max-width:96vw;max-height:86vh;object-fit:contain;border-radius:12px';
  const k=e=>{if(e.key=='Escape')cl()},cl=()=>{o.remove();document.removeEventListener('keydown',k)};
  o.onclick=cl;document.addEventListener('keydown',k);document.body.appendChild(o);o.querySelector('button').focus()}
document.addEventListener('click',e=>{const t=e.target;if(!(t instanceof Element))return;
  if(t.matches('.g img')){e.preventDefault();e.stopImmediatePropagation();box(t.currentSrc||t.src,0)}
  else if(t.matches('img.av')){e.preventDefault();e.stopImmediatePropagation();box(t.currentSrc||t.src,1)}},true);

let sq='',spp=[],st;
function redraw(pos){draw();const i=document.getElementById('gsq');if(i){i.focus();const p=pos==null?i.value.length:pos;i.setSelectionRange(p,p)}}
function trends(){const c={};posts.filter(p=>Date.now()-p.ts<1728e5).forEach(p=>(String(p.text||'').match(/#\w+/g)||[]).forEach(h=>{h=h.toLowerCase();c[h]=(c[h]||0)+1}));return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x[0])}
function bar(all){const tr=trends();
  return `<div class="card" role="search"><input id="gsq" type="search" value="${esc(sq)}" placeholder="Search usernames, #hashtags or topics" aria-label="Search the colony" autocomplete="off">`+
  (spp.length?`<div class="chips" style="margin-top:10px">${spp.map(p=>`<button class="pick" data-a="prof" data-v="${esc(p.u)}" data-n="${esc(p.n)}">@${esc(p.n)}</button>`).join('')}</div>`:'')+
  (!sq&&tr.length?`<div class="chips" style="margin-top:10px">${tr.map(h=>`<button class="pick" data-a="gq" data-v="${esc(h)}">${esc(h)}</button>`).join('')}</div>`:'')+
  (sq?`<button class="lnk" data-a="gq" data-v="" style="margin-top:8px">Clear search</button>`:'')+`</div>`}
const _cv=colonyView;
colonyView=function(){const all=posts,raw=sq.trim().toLowerCase();let h;
  if(raw){const t=raw.replace(/^@/,'');
    posts=all.filter(p=>raw[0]=='#'?String(p.text||'').toLowerCase().includes(raw):(String(p.text||'').toLowerCase().includes(t)||String(p.username||'').toLowerCase().includes(t)))}
  try{h=_cv()}finally{posts=all}
  if(raw)h=h.replace(/<p class="empty">[^<]*<\/p>/,'<p class="empty">No posts match your search.</p>');
  return bar(all)+h};
document.addEventListener('input',e=>{if(e.target.id!='gsq')return;
  sq=e.target.value;redraw(e.target.selectionStart);clearTimeout(st);
  const t=sq.trim().toLowerCase().replace(/^[@#]/,'');
  if(!t||sq.trim()[0]=='#'){spp=[];return}
  st=setTimeout(async()=>{try{
    const s=await fs.collection('usernames').orderBy(firebase.firestore.FieldPath.documentId()).startAt(t).endAt(t+'\uf8ff').limit(6).get();
    spp=s.docs.map(d=>({u:d.data().uid,n:d.data().n||d.id}));
    if(document.getElementById('gsq'))redraw()}catch(x){}},300)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a="gq"]');if(!b)return;sq=b.dataset.v||'';spp=[];redraw()});
mark();if(typeof me!='undefined'&&me)draw();
})();
