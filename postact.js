/* Grind Colony: counts post views reliably, and Edit / Delete on your own posts (only once a post is 2 hours old) */
(()=>{
/* counts a view when 60% of a post, or half the screen (tall posts), has been visible for 1 second while the tab is showing.
   Never counts your own post. Scrolling past, switching feeds or a hidden tab create no views; API.view (colony.js) dedupes per user. */
const DWELL=1000,tm=new Map();
const vo=new IntersectionObserver(es=>es.forEach(e=>{
 const el=e.target,ok=e.isIntersecting&&(e.intersectionRatio>=.6||e.intersectionRect.height>=innerHeight*.5);
 if(!ok){clearTimeout(tm.get(el));tm.delete(el);return}
 if(tm.has(el))return;
 tm.set(el,setTimeout(()=>{tm.delete(el);
  if(document.hidden||!me||!el.isConnected)return;
  const id=el.dataset.id,p=getP(id);if(!p||p.uid==me.id)return;
  vo.unobserve(el);API.view(id)},DWELL))}),{threshold:[0,.25,.6]});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)document.querySelectorAll('.post[data-id]').forEach(el=>{vo.unobserve(el);vo.observe(el)})});

/* ---- Edit / delete your own post, only once it is 2 hours old ----
   RULE 'after'  = allowed only after the post is 2 hours old
   RULE 'within' = allowed only during the first 2 hours
   (change RULE below to switch) */
const LOCK=2*36e5,RULE='after';
const mineP=p=>!!(p&&me&&!p.via&&!p.of&&p.uid==me.id);
const canChange=p=>{const a=Date.now()-(p.ts||0);return RULE=='after'?a>=LOCK:a<=LOCK};
function lockMsg(p){
 if(RULE=='within')return'Posts can only be edited or deleted within 2 hours of posting.';
 const m=Math.max(1,Math.ceil((LOCK-(Date.now()-(p.ts||0)))/6e4)),h=Math.floor(m/60);
 return'You can edit or delete a post once it is 2 hours old. Try again in '+(h?h+'h ':'')+(m%60)+'m.'}
function editBox(p){
 const o=document.createElement('div');o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Edit your post');
 o.style.cssText='position:fixed;inset:0;z-index:96;background:rgba(5,15,35,.8);display:grid;place-items:center;padding:16px';
 o.innerHTML='<div class="card" style="width:min(94vw,480px)"><h2>Edit your post</h2><textarea maxlength="500" style="width:100%;min-height:120px;margin:10px 0"></textarea><div class="chips"><button type="button" class="btn sm" data-g="s">Save</button><button type="button" class="pick" data-g="c">Cancel</button></div></div>';
 const ta=o.querySelector('textarea');ta.value=p.text||'';
 const cl=()=>{o.remove();document.removeEventListener('keydown',k)},k=e=>{if(e.key=='Escape')cl()};
 o.addEventListener('click',async e=>{
  if(e.target===o){cl();return}
  const b=e.target.closest&&e.target.closest('[data-g]');if(!b)return;
  if(b.dataset.g=='c'){cl();return}
  const t=ta.value.trim();
  if(!t&&!(p.imgs&&p.imgs.length)&&!p.prog){alert('A post cannot be empty.');return}
  if(!canChange(p)){alert(lockMsg(p));cl();return}
  if(t==(p.text||'')){cl();return}
  b.disabled=true;
  try{await fs.doc('posts/'+p.id).update({text:t});cl()}catch(x){b.disabled=false;alert('Could not save your edit. Check your connection and try again.')}});
 document.addEventListener('keydown',k);document.body.appendChild(o);ta.focus()}
function delPost(p){
 if(!confirm('Delete this post? This cannot be undone.'))return;
 fs.doc('posts/'+p.id).delete().then(()=>{delete extra[p.id];if(openId==p.id){openId=null;try{mod()}catch(x){}}})
  .catch(()=>alert('Could not delete the post. Check your connection and try again.'))}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="gcedit"],[data-a="gcdel"]');if(!b||!me)return;
 e.preventDefault();e.stopImmediatePropagation();
 const p=getP(b.dataset.v);if(!mineP(p))return;
 if(!canChange(p)){alert(lockMsg(p));return}
 b.dataset.a=='gcedit'?editBox(p):delPost(p)},true);

/* every post card: watch it for views, and show Edit / Delete on your own posts when the rule allows it */
const seenEl=new WeakSet;let raf=0;
function decorate(){raf=0;if(!me)return;
 document.querySelectorAll('.post[data-id]').forEach(el=>{
  const id=el.dataset.id,p=getP(id);if(!p)return;
  if(!seenEl.has(el)){seenEl.add(el);vo.observe(el)}
  const a=el.querySelector('.acts'),has=a&&a.querySelector('.gcx'),ok=mineP(p)&&canChange(p);
  if(a&&ok&&!has)a.insertAdjacentHTML('beforeend','<button type="button" class="a gcx" data-a="gcedit" data-v="'+esc(id)+'">Edit</button><button type="button" class="a gcx" data-a="gcdel" data-v="'+esc(id)+'">Delete</button>');
  else if(has&&!ok)a.querySelectorAll('.gcx').forEach(x=>x.remove())})}
new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(decorate)}).observe(document.body,{childList:true,subtree:true});
setInterval(()=>{if(!document.hidden)decorate()},20000);   /* unlocks Edit / Delete on screen the moment a post reaches 2 hours */
decorate();
})();
/* end of postact.js */
