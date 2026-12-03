(()=>{
if('serviceWorker'in navigator){
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js').then(reg=>{
    reg.addEventListener('updatefound',()=>{const w=reg.installing;
      w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)bar('A new version is ready','Update',()=>{w.postMessage('SKIP_WAITING')},true)})});
  }).catch(()=>{}));
  let rl;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rl)return;rl=1;location.reload()});
}
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let ev=null,el=null;
function bar(text,btn,fn,force){
  if(!force&&(standalone()||localStorage.gc_inst))return;
  if(el)el.remove();
  el=document.createElement('div');el.setAttribute('role','dialog');
  el.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:99;background:#0D0D0D;color:#FFC72C;border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;font:600 14px system-ui;box-shadow:0 3px 0 #E5252A';
  const s=document.createElement('span');s.style.flex='1';s.textContent=text;el.append(s);
  if(btn){const b=document.createElement('button');b.textContent=btn;b.style.cssText='background:#FFC72C;color:#0D0D0D;border:0;border-radius:999px;padding:8px 14px;font:700 14px system-ui';b.onclick=()=>{fn&&fn();el&&el.remove();el=null};el.append(b)}
  const x=document.createElement('button');x.textContent='×';x.setAttribute('aria-label','Close');x.style.cssText='background:none;border:0;color:#FFC72C;font-size:22px';
  x.onclick=()=>{if(!force)localStorage.gc_inst=1;el.remove();el=null};el.append(x);
  document.body.appendChild(el);
}
function iosHelp(){bar('Tap the Share icon, then "Add to Home Screen"');}
window.gcInstall=async()=>{
  if(standalone())return 'installed';
  if(ev){ev.prompt();const r=await ev.userChoice;ev=null;return r.outcome}
  if(ios){delete localStorage.gc_inst;iosHelp();return 'ios'}
  bar('Open your browser menu and choose "Install app" or "Add to Home Screen"');return 'manual';
};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;bar('Install Grind Colony on your phone','Install',()=>window.gcInstall())});
if(ios)addEventListener('load',()=>setTimeout(()=>{if(!standalone()&&!localStorage.gc_inst)iosHelp()},3000));
addEventListener('appinstalled',()=>{localStorage.gc_inst=1;ev=null;if(el){el.remove();el=null}});
if(standalone())document.documentElement.classList.add('standalone');
})();
