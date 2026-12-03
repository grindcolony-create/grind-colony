/* Grind Colony: gold verified badge + tap-to-zoom photos.
   (The old search bar that used to live here was removed: searchbar.js now provides the one search bar.) */
(()=>{
const BADGE='<svg class="gcv" viewBox="0 0 24 24" role="img" aria-label="Verified account" style="width:1.05em;height:1.05em;vertical-align:-.15em;margin-left:4px;flex:none"><circle cx="12" cy="12" r="10.5" fill="#B8860B" stroke="#6B4410" stroke-width="1.5"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#FFF1C2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const isGC=s=>String(s).replace(/[^a-z0-9]/gi,'').toLowerCase()=='grindcolony';
let raf=0;
function mark(){raf=0;document.querySelectorAll('strong,b,button.lnk,h1,h2,span[role=button]').forEach(el=>{
  if(el.dataset.gv)return;const t=el.textContent.trim();
  if(t.length>30||!isGC(t))return;
  el.dataset.gv=1;
  if(el.querySelector('svg.vb,svg.gcv'))return;
  const n=el.nextElementSibling;if(n&&n.matches('svg.vb,svg.gcv'))return;
  el.insertAdjacentHTML('beforeend',BADGE)})}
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
mark();
})();
