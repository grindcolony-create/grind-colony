const NAV=[['colony','Colony'],['hive','My hive'],['alerts','Alerts'],['money','Money'],['me','Profile']];
function draw(){if(!me){app.innerHTML=authView();return}const B={hive:hiveView,colony:colonyView,alerts:alertsView,money:moneyView,me:meView};
app.innerHTML=`<div class="shell"><nav class="side"><img class="lg2" src="logo.jpg" alt="Grind Colony">${NAV.map(([k,t])=>`<button class="nv ${view==k?'on':''}" data-a="view" data-v="${k}">${t}${k=='alerts'?'<i class="bg" hidden></i>':''}</button>`).join('')}<button class="btn" data-a="share">Share progress</button></nav><section class="mid">${B[view]()}</section><aside class="rail"><div class="card"><h2>Trending</h2>${tags().slice(0,5).map(([h,n])=>`<button class="tg" data-a="tag" data-v="${h.slice(1)}">${esc(h)}<small>${n} posts</small></button>`).join('')||'<p class="note">Post with a #hashtag to start a trend.</p>'}</div></aside></div>`;badge();watchViews()}
/* views are recorded by one observer only (postact.js) through API.view (colony.js); this stays so existing callers keep working */
const watchViews=()=>{};
const idle=()=>!document.activeElement.matches('input,textarea,select');
function start(){unsub.forEach(f=>f&&f());unsub=[];if(!me){posts=[];notes=[];return}
unsub=[API.watch(p=>{posts=p;if(me&&view!='hive'&&idle())draw();if(openId&&!document.activeElement.matches('#ci'))mod()}),API.watchN(me.id,n=>{notes=n;badge();if(view=='alerts'&&idle())draw()})]}
async function boot(){const s=new URLSearchParams(location.search);if(s.get('oobCode')&&s.get('mode')=='verifyEmail'){await fa.applyActionCode(s.get('oobCode')).then(()=>msg='Email verified. You can sign in now.').catch(()=>msg='That link expired. Sign in and we will send a new one.');history.replaceState(null,'',location.pathname)}me=await API.restore();start();draw()}
const bad=e=>{const c=e.code||'',M={'auth/email-already-in-use':'That email already has an account.','auth/weak-password':'Use at least 8 characters.','auth/too-many-requests':'Too many tries. Wait a few minutes.','auth/requires-recent-login':'Sign in again, then retry.','auth/network-request-failed':'No connection. Check your internet and try again.','auth/user-disabled':'This account has been disabled.','auth/invalid-credential':'Email or password is wrong.','auth/wrong-password':'Email or password is wrong.','auth/user-not-found':'Email or password is wrong.','auth/invalid-email':'Enter a valid email.','auth/unauthorized-domain':'This website address is not authorised for sign-in yet.','auth/operation-not-allowed':'Email sign-in is switched off for this app.','auth/invalid-api-key':'Sign-in is misconfigured. Please contact support.','permission-denied':'Signed in, but your profile could not be loaded.','app/no-profile':'Your account exists but its profile is missing. Please contact support.'},m=M[c]||(c.startsWith('auth/')?'Something went wrong ('+c+'). Please try again.':e.message),el=$('.err');console.warn('auth error',c,e.message);el?el.textContent=m:alert(m)};
const img=(f,m=800)=>new Promise(r=>{const i=new Image;i.onload=()=>{const k=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',.6))};i.src=URL.createObjectURL(f)});
let AC,rk=0,ring=null,rid=null;
const beep=()=>{if(!AC)return;rk++;const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=600+Math.min(rk,20)*40;g.gain.value=Math.min(.05+rk*.06,1);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+.35);navigator.vibrate&&navigator.vibrate(200)};
function alarm(h){ring=h.id;rk=0;beep();rid=setInterval(beep,800);const a=$('#al');a.hidden=false;a.innerHTML=`Time’s up: ${esc(h.name)}<button data-a="stop" data-v="${h.id}">Stop</button>`}
setInterval(()=>{if(!me)return;me.habits.forEach(h=>{if(!h.due)return;const r=h.due-Date.now(),el=document.querySelector(`[data-cd="${h.id}"]`);if(r<=0){if(!ring)alarm(h)}else if(el)el.textContent=hms(r)})},1000);
const setTheme=()=>{const t=document.documentElement.dataset.t=='dark'?'light':'dark';document.documentElement.dataset.t=t;localStorage.t=t;document.querySelector('meta[name=theme-color]').content=t=='dark'?'#06122B':'#0B2A5B'};
const openP=id=>{openId=id;reply=null;mod()};
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&openId){openId=null;mod()}});
let qt;document.addEventListener('input',e=>{if(e.target.id=='d')draft=e.target.value;if(e.target.id=='q'){q=e.target.value;$('#sr').innerHTML=srRes();clearTimeout(qt);const t=q.trim().toLowerCase().replace(/^[@#]/,'');qt=setTimeout(async()=>{pp=t&&!q.startsWith('#')?await API.find(t).catch(()=>[]):[];if($('#sr')&&e.target.value==q)$('#sr').innerHTML=srRes()},300)}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id=='bc'){mo().base=t.value;await API.saveMe(me);draw();return}if(t.id=='pf'){me.photo=await img(t.files[0],160);await API.saveMe(me);draw();return}if(t.id!='f')return;for(const f of[...t.files].slice(0,4-imgs.length))imgs.push(await img(f));draw()});
document.addEventListener('click',async e=>{if(e.target.id=='mod'){openId=null;mod();return}const b=e.target.closest('[data-a]');if(!b)return;e.stopPropagation();const a=b.dataset.a,v=b.dataset.v;
try{switch(a){
case'mode':mode=v;msg='';draw();break;case'th':setTheme();break;case'set':sett=!sett;draw();break;
case'go':{const em=$('#e').value.trim(),p=$('#p').value,u=$('#u')&&$('#u').value.trim();if(!/^\S+@\S+\.\S+$/.test(em))throw Error('Enter a valid email.');if(p.length<8)throw Error('Use at least 8 characters.');
if(mode=='up'){if(!/^[a-z0-9_]{3,20}$/i.test(u))throw Error('Username: 3–20 letters, numbers or _.');if(!$('#ok').checked)throw Error('Confirm you are 16+ and accept the Terms and Privacy Policy.')}
me=await API[mode=='up'?'signUp':'signIn'](mode=='up'?u:em,p,$('#r')&&$('#r').value,em);view='colony';start();draw();break}
case'forgot':{const em=$('#e').value.trim();if(!em)throw Error('Type your email first.');await API.reset(em);msg='If that account exists, a reset link is on its way.';draw();break}
case'view':if(view=='alerts'&&v!='alerts')mark();sett=false;view=v;draw();scrollTo(0,0);break;
case'tick':{const h=me.habits.find(x=>x.id==v),t=today();if(!h)break;h.log=h.log||{};h.log[t]?delete h.log[t]:h.log[t]=1;await API.saveMe(me);draw();break}
case'del':me.habits=me.habits.filter(x=>x.id!=v);await API.saveMe(me);draw();break;
case'add':{const n=$('#nh').value.trim();if(!n)break;me.habits.push({id:Date.now()+'',name:n,log:{}});await API.saveMe(me);draw();break}
case'am':me.habits.push({id:Date.now()+'',name:v,log:{},am:1});await API.saveMe(me);draw();break;
case'amall':AM.filter(x=>!me.habits.some(h=>h.name==x)).forEach((x,i)=>me.habits.push({id:Date.now()+'-'+i,name:x,log:{},am:1}));await API.saveMe(me);draw();break;
case'clk':tp[v]=!tp[v];draw();break;
case'tdone':{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();const d=new Date($('#td'+v).value+'T'+$('#th'+v).value+':'+$('#tm'+v).value).getTime();if(!(d>Date.now()))throw Error('Pick a time in the future.');const hh=me.habits.find(x=>x.id==v);if(!hh)break;hh.due=d;tp[v]=false;await API.saveMe(me);draw();break}
case'tclr':{const hh=me.habits.find(x=>x.id==v);if(hh)hh.due=0;await API.saveMe(me);draw();break}
case'stop':{clearInterval(rid);ring=null;const h=me.habits.find(x=>x.id==v);if(h)h.due=0;$('#al').hidden=true;await API.saveMe(me);draw();break}
case'share':pg={d:done(today()),n:me.habits.length,s:streak(),l:me.habits.filter(h=>h.log[today()]).map(h=>h.name).slice(0,6)};draft=draft||'#BuildDaily';view='colony';flt='all';draw();break;
case'rmpg':pg=null;draw();break;case'flt':flt=v;draw();break;case'rm':imgs.splice(v,1);draw();break;
case'post':{if(!draft.trim()&&!imgs.length&&!pg)break;const p={uid:me.id,username:me.username,role:me.role,ph:me.photo||'',text:draft.trim(),imgs,ts:Date.now(),likes:[],reshares:[],comments:[],views:0};if(pg)p.prog=pg;await API.add(p);draft='';imgs=[];pg=null;draw();break}
case'open':openP(v);break;case'close':openId=null;mod();break;case'rpl':reply=v;mod();$('#ci').focus();break;case'nr':reply=null;mod();break;
case'like':{const p=getP(v);if(!p)break;const on=(p.likes||[]).includes(me.id);await API.patch(v,{k:on?'unlike':'like',uid:me.id});if(!on)ping(p,'like');break}
case'rs':{const p=getP(v);if(!p)break;const o=p.of||p.id;
if((p.reshares||[]).includes(me.id)||posts.some(x=>x.by==me.id&&x.of==o)){await fs.doc('posts/'+o).update({reshares:FV.arrayRemove(me.id)});if(o!=p.id)await fs.doc('posts/'+p.id).update({reshares:FV.arrayRemove(me.id)}).catch(console.warn);const s=await fs.collection('posts').where('by','==',me.id).where('of','==',o).get();await Promise.all(s.docs.map(d=>d.ref.delete()));break}
await API.patch(o,{k:'r',uid:me.id});if(o!=p.id)await API.patch(p.id,{k:'r',uid:me.id}).catch(console.warn);Promise.resolve(ping(p,'reshare')).catch(console.warn);const c={uid:p.uid,username:p.username,role:p.role,ph:p.ph||'',text:p.text,imgs:p.imgs||[],via:me.username,by:me.id,of:o,ots:p.ots||p.ts,ts:Date.now(),likes:[],reshares:[],comments:[],views:0};if(p.prog)c.prog=p.prog;await API.add(c);break}
case'send':{const t=$('#ci').value.trim();if(!t)break;const p=getP(openId);if(!p)break;const pr=reply&&(p.comments||[]).find(x=>x.id==reply),c={id:Date.now()+'-'+me.id.slice(0,5),p:reply||null,u:me.username,uid:me.id,t,ts:Date.now()};await API.patch(openId,{k:'c',c});ping(p,'comment');if(pr&&pr.uid!=me.id&&pr.uid!=p.uid)API.note({to:pr.uid,from:me.id,fromName:me.username,type:'reply',postId:p.id,snip:t.slice(0,90),ts:Date.now(),read:false});reply=null;if(!posts.includes(p)){p.comments=[...(p.comments||[]),c]}break}
case'nt':{const n=notes.find(x=>x.id==v);if(!n)break;if(!n.read)fs.doc('notes/'+v).update({read:true});if(n.type=='follow'){view='colony';draw()}else openP(n.postId);break}
case'tag':openId=null;mod();view='colony';draw();break;
case'fol':{const on=fl().includes(v),nf=on?fl().filter(x=>x!=v):[...fl(),v];await API.saveMe({...me,following:nf});me.following=nf;if(!on)API.note({to:v,from:me.id,fromName:me.username,type:'follow',ts:Date.now(),read:false}).catch(console.warn);draw();mod();break}
case'mt':mt=v;draw();break;
case'madd':{const x=parseFloat($('#ma').value);if(!(x>0))throw Error('Enter an amount above 0.');mo().tx.push({id:Date.now()+'',t:mt,a:x,c:$('#mc').value,k:$('#mk').value,n:$('#mn').value.trim(),d:today()});await API.saveMe(me);draw();break}
case'mdel':mo().tx=mo().tx.filter(x=>x.id!=v);await API.saveMe(me);draw();break;
case'exp':{const j=new Blob([JSON.stringify({profile:me,posts:posts.filter(p=>p.uid==me.id)},null,2)],{type:'application/json'}),l=document.createElement('a');l.href=URL.createObjectURL(j);l.download='grind-colony-my-data.json';l.click();break}
case'delacc':if(confirm('Permanently delete your account, habits and posts? This cannot be undone.')){await API.del();me=null;start();draw()}break;
case'out':API.out();me=null;sett=false;start();draw();break}}catch(x){bad(x)}});
boot();
