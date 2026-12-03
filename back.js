(()=>{
if(window.__gcBack)return;window.__gcBack=1;
let armed=false,last=0,toast=null;
function say(t){if(toast)toast.remove();toast=document.createElement('div');toast.setAttribute('role','status');
 toast.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:98;background:#0D0D0D;color:#FFC72C;padding:10px 18px;border-radius:999px;font:700 14px system-ui;box-shadow:0 3px 0 #E5252A';
 toast.textContent=t;document.body.appendChild(toast);setTimeout(()=>{toast&&toast.remove();toast=null},2000)}
function close(){
 const ov=document.querySelector('.ov,[role=dialog][aria-modal=true],[role=alertdialog]');
 if(ov){if(ov.id=='onb'||ov.id=='onb2')return true;ov.remove();return true}
 if(typeof openId!='undefined'&&openId){openId=null;mod();return true}
 const b=document.querySelector('[data-a="sback"],[data-a="pback"],[data-a="sback2"],[data-a="jb"]');
 if(b){b.click();return true}
 if(view=='user'&&window.gc&&gc.userBack){gc.userBack();return true}
 if(window.gc&&gc.sett&&view=='me'){gc.sett=false;draw();return true}
 if(view!='colony'){view='colony';scrollTo(0,0);draw();return true}
 return false}
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>{
 if(armed)return;armed=true;try{history.replaceState({gc:'base'},'');history.pushState({gc:'app'},'')}catch(e){}},{capture:true,passive:true}));
addEventListener('popstate',()=>{
 if(!armed)return;
 if(typeof me=='undefined'||!me){history.back();return}
 if(close()){history.pushState({gc:'app'},'');return}
 if(Date.now()-last<2000){history.back();return}
 last=Date.now();say('Press back again to exit');history.pushState({gc:'app'},'')});
})();
