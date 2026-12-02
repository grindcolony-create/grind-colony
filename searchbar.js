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

if(me)draw();
})();

/* Grind Colony: inline reminders under each habit.
   Tap the clock on a habit to set a date and time. After Save, only a countdown shows.
   The alarm rings 15 seconds (getting louder), pauses 15 seconds, and repeats until stopped.
   Load this LAST in index.html. */
(()=>{
if(window.__gcRem)return;window.__gcRem=1;
const pad=n=>String(n).padStart(2,'0');
const H12=!!Intl.DateTimeFormat(undefined,{hour:'numeric'}).resolvedOptions().hour12;
let remOpen=null,ringId=null,ringAt=0,t0=0,bi=-1,rtm=null,AC=null,flip=0;
const RM={date:'',h:0,m:0},stopped={};

document.head.insertAdjacentHTML('beforeend',`<style>
.hb.rmw{flex-wrap:wrap}
.rmb{flex:1 1 100%;min-width:0}
.rmp{display:grid;gap:12px;background:var(--ice);border:1px solid var(--line);border-radius:14px;padding:12px}
.rdg{background:var(--ink);color:var(--yel);border-radius:12px;padding:12px 14px;text-align:center;font-family:ui-monospace,"SFMono-Regular","Courier New",monospace}
.rd1{font-size:14px;letter-spacing:.04em;opacity:.85}
.rd2{font-size:34px;font-weight:700;line-height:1.1;letter-spacing:.06em}
.rdr{display:flex;gap:8px;align-items:center}
.rdr select{flex:1 1 0;min-width:0;min-height:48px;font-size:20px;font-weight:700;text-align:center;padding:8px 4px}
.rcol{font-size:24px;font-weight:700}
.rdl{display:grid;gap:4px;font-size:13px;font-weight:600}
.rmp .pick.on{background:var(--ink);color:var(--yel);border-color:var(--ink)}
.rcd{font-family:ui-monospace,"SFMono-Regular","Courier New",monospace;font-size:20px;font-weight:700;letter-spacing:.04em;color:var(--navy);background:var(--ice);border-radius:10px;padding:8px 12px;display:inline-block}
#rmal{position:fixed;left:12px;right:12px;top:calc(56px + env(safe-area-inset-top,0px));z-index:65;background:#0D0D0D;color:#FFC72C;border-radius:16px;padding:12px 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font:600 15px system-ui;box-shadow:0 3px 0 #E5252A}
#rmal span{flex:1 1 100%}
#rmal button{background:#FFC72C;color:#0D0D0D;border-radius:99px;padding:10px 16px;font:700 14px system-ui;min-height:44px}
#rmal button+button{background:none;color:#FFC72C;border:1px solid #FFC72C}
</style>`);

const find=id=>me&&me.habits.find(x=>x.id==id);
const setTs=ts=>{const d=new Date(ts);RM.date=dk(d);RM.h=d.getHours();RM.m=d.getMinutes()};
const tsOf=()=>{const p=RM.date.split('-').map(Number);return new Date(p[0],p[1]-1,p[2],RM.h,RM.m,0,0).getTime()};
const tTxt=(h,m)=>H12?pad(h%12||12)+':'+pad(m)+' '+(h>=12?'PM':'AM'):pad(h)+':'+pad(m);
const dTxt=()=>new Date(tsOf()).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const cd=ms=>{const s=Math.max(0,Math.floor(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return(d?d+'d ':'')+pad(h)+':'+pad(m)+':'+pad(s%60)};
const lbl=h=>{const r=h.at-Date.now();return r>0?'⏳ '+cd(r):r>-36e5?'⏰ Time’s up':'⌛ Missed. Tap the clock to set a new time.'};

function initFor(h){let ts=Date.now()+10*6e4;
 if(h.at&&h.at>Date.now())ts=h.at;
 else if(h.t){const p=h.t.split(':').map(Number),d=new Date();d.setHours(p[0],p[1],0,0);if(d.getTime()>Date.now())ts=d.getTime()}
 setTs(ts)}

const opt=(v,sel,l)=>`<option value="${v}" ${v==sel?'selected':''}>${l}</option>`;
function panel(h){
 const hrs=H12?[...Array(12)].map((_,i)=>i+1):[...Array(24)].map((_,i)=>i),hv=H12?(RM.h%12||12):RM.h,ap=RM.h>=12?'PM':'AM',id=esc(h.id);
 return`<div class="rmp" role="group" aria-label="Reminder for ${esc(h.name)}">
<div class="rdg" aria-live="polite"><div class="rd1" id="rd1">${dTxt()}</div><div class="rd2" id="rd2">${tTxt(RM.h,RM.m)}</div></div>
<div class="chips"><button class="pick ${RM.date==today()?'on':''}" data-a="rmd" data-v="0">Today</button><button class="pick ${RM.date==back(-1)?'on':''}" data-a="rmd" data-v="1">Tomorrow</button><label class="rdl">Other date<input type="date" id="rdd" min="${today()}" value="${RM.date}"></label></div>
<div class="rdr"><select id="rdh" aria-label="Hour">${hrs.map(v=>opt(v,hv,H12?v:pad(v))).join('')}</select><div class="rcol">:</div><select id="rdm" aria-label="Minute">${[...Array(60)].map((_,i)=>opt(i,RM.m,pad(i))).join('')}</select>${H12?`<select id="rda" aria-label="AM or PM">${opt('AM',ap,'AM')}${opt('PM',ap,'PM')}</select>`:''}</div>
<div class="ac"><button class="btn sm" data-a="rms" data-v="${id}">Save</button>${h.at?`<button class="pick" data-a="rmx" data-v="${id}">Remove</button>`:''}<button class="pick" data-a="rmi" data-v="${id}">Add to phone calendar</button><button class="pick" data-a="rmc">Cancel</button></div></div>`}

const cdRow=h=>`<div class="rcd" role="timer" aria-label="Time left" data-rcd="${esc(h.id)}">${lbl(h)}</div>`;

function refresh(){
 const a=document.getElementById('rd1'),b=document.getElementById('rd2'),d=document.getElementById('rdd');
 if(a)a.textContent=dTxt();if(b)b.textContent=tTxt(RM.h,RM.m);if(d)d.value=RM.date;
 document.querySelectorAll('.rmp [data-a="rmd"]').forEach(x=>x.classList.toggle('on',RM.date==(x.dataset.v=='0'?today():back(-1))))}

function inject(){
 document.querySelectorAll('.mid .hb').forEach(r=>{
  const t=r.querySelector('[data-a="tick"]');if(!t)return;
  const h=find(t.dataset.v);if(!h)return;
  const old=r.querySelector(':scope>.rmb');if(old)old.remove();
  const html=remOpen==h.id?panel(h):(h.at?cdRow(h):'');
  if(html){r.classList.add('rmw');const d=document.createElement('div');d.className='rmb';d.innerHTML=html;r.appendChild(d)}})}

function killOld(){document.querySelectorAll('.mid .card').forEach(c=>{const h=c.querySelector('h2');if(h&&/^[^A-Za-z]{0,4}Reminder:/.test(h.textContent))c.remove()})}
const _d=draw;
draw=function(){if(!me){remOpen=null;stopRing()}_d();if(me){killOld();inject()}};

/* ---------- audio ---------- */
function initAC(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state=='suspended')AC.resume()}catch(e){}}
['click','touchstart'].forEach(ev=>document.addEventListener(ev,initAC,{passive:true,capture:true}));
function beep(v){if(!AC)return;try{
 const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime,pk=Math.max(.0002,v*.7);
 o.type='square';o.frequency.value=(flip++%2)?988:784;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(pk,t+.02);g.gain.setValueAtTime(pk,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+.3);
 o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.32)}catch(e){}}
function notify(h){try{if('Notification'in window&&Notification.permission=='granted'&&navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification('Grind Colony',{body:'Time to: '+h.name,icon:'logo.jpg',tag:'rm'+h.id,renotify:true}))}catch(e){}}

/* 15 seconds of sound that gets louder, 15 seconds of quiet, then repeat */
function burst(){
 const h=find(ringId);if(!h||h.at!==ringAt){stopRing();return}
 const el=Date.now()-t0,ph=el%30000;if(ph>=15000)return;
 const k=Math.floor(el/30000);if(k!==bi){bi=k;notify(h)}
 beep(.1+.9*(ph/15000));if(navigator.vibrate)navigator.vibrate(250)}
function startRing(h){
 ringId=h.id;ringAt=h.at;t0=Date.now();bi=-1;initAC();
 let b=document.getElementById('rmal');
 if(!b){b=document.createElement('div');b.id='rmal';b.setAttribute('role','alertdialog');b.setAttribute('aria-label','Reminder');document.body.appendChild(b)}
 b.innerHTML=`<span>⏰ Time to: ${esc(h.name)}</span><button data-a="rmdone" data-v="${esc(h.id)}">Done ✓</button><button data-a="rmstop" data-v="${esc(h.id)}">Stop</button>`;
 burst();clearInterval(rtm);rtm=setInterval(burst,600)}
function stopRing(){clearInterval(rtm);rtm=null;ringId=null;const b=document.getElementById('rmal');if(b)b.remove()}
function finish(id,ok){const h=find(id);stopRing();if(!h)return;stopped[id+'|'+h.at]=1;delete h.at;if(ok)h.log[today()]=1;API.saveMe(me);draw()}

setInterval(()=>{
 if(!me||!me.habits)return;
 const now=Date.now();
 me.habits.forEach(h=>{if(!h.at)return;
  const r=h.at-now,el=document.querySelector('[data-rcd="'+h.id+'"]');
  if(el)el.textContent=lbl(h);
  if(r<=0&&r>-36e5&&!ringId&&!stopped[h.id+'|'+h.at])startRing(h)})},1000);

/* ---------- events ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="rem"]');if(!b||!me)return;
 e.stopImmediatePropagation();e.preventDefault();initAC();
 const id=b.dataset.v,h=find(id);if(!h)return;
 if(remOpen==id)remOpen=null;else{remOpen=id;initFor(h)}
 draw()},true);

document.addEventListener('change',e=>{
 if(!remOpen)return;const i=e.target.id;
 if(i=='rdd'){if(e.target.value)RM.date=e.target.value}
 else if(i=='rdh'||i=='rda'){const hv=+document.getElementById('rdh').value;
  if(H12){const ap=document.getElementById('rda').value;RM.h=(hv%12)+(ap=='PM'?12:0)}else RM.h=hv}
 else if(i=='rdm')RM.m=+e.target.value;
 else return;
 refresh()});

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a]');if(!b||!me)return;
 const a=b.dataset.a,v=b.dataset.v;
 if(a=='rmd'){RM.date=v=='0'?today():back(-1);refresh()}
 else if(a=='rmc'){remOpen=null;draw()}
 else if(a=='rms'){const h=find(v);if(!h)return;const ts=tsOf();
  if(!(ts>Date.now()+5000))return alert('Pick a time in the future.');
  h.at=ts;delete h.t;remOpen=null;API.saveMe(me);draw()}
 else if(a=='rmx'){const h=find(v);if(!h)return;if(ringId==v)stopRing();delete h.at;delete h.t;remOpen=null;API.saveMe(me);draw()}
 else if(a=='rmi'){const h=find(v),ts=tsOf(),d=new Date(ts),f=x=>x.getFullYear()+pad(x.getMonth()+1)+pad(x.getDate())+'T'+pad(x.getHours())+pad(x.getMinutes())+'00',nm=(h?h.name:'Habit').replace(/[,;\r\n]/g,' ');
  const x=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grind Colony//EN','BEGIN:VEVENT','UID:'+v+'-'+ts+'@grindcolony','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+f(d),'DURATION:PT15M','SUMMARY:'+nm,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+nm,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([x],{type:'text/calendar'}));l.download='grind-colony-reminder.ics';document.body.appendChild(l);l.click();l.remove()}
 else if(a=='rmstop')finish(v,false);
 else if(a=='rmdone')finish(v,true)});

if(me)draw();
})();

/* Grind Colony: stay on the same page after a refresh.
   Remembers the page (Hive, Colony, Money, Alerts, Profile), the Hive and Money tabs,
   the Colony filter and how far down you scrolled. Load this LAST in index.html. */
(()=>{
if(window.__gcKeep)return;window.__gcKeep=1;
const KEY='gc_page',OK=['hive','colony','search','alerts','money','me'],W=/^[a-z]{1,12}$/;
let first=true,had=false,moved=false,tm=null;
const store=()=>{try{return window.sessionStorage}catch(e){return null}};
function save(){
 const s=store();if(!s||!me||OK.indexOf(view)<0)return;
 const t=document.querySelector('[data-a="ht"].on');
 try{s.setItem(KEY,JSON.stringify({u:me.id,v:view,mt:typeof mt!='undefined'?mt:'',flt:typeof flt!='undefined'?flt:'',ht:t?t.dataset.v:'',y:Math.round(window.scrollY||0)}))}catch(e){}}
function load(){try{const s=store();return s?JSON.parse(s.getItem(KEY)||'null'):null}catch(e){return null}}
const _d=draw;
draw=function(){
 if(!me){if(had){had=false;const s=store();if(s)s.removeItem(KEY)}return _d.apply(this,arguments)}
 had=true;
 if(!first){_d();save();return}
 first=false;
 _d(); /* the app forces Colony on its very first draw after sign-in */
 const s=load();
 if(s&&s.u==me.id&&OK.indexOf(s.v)>-1){
  view=s.v;
  if(typeof mt!='undefined'&&W.test(s.mt||''))mt=s.mt;
  if(typeof flt!='undefined'&&W.test(s.flt||''))flt=s.flt;
  _d();
  if(s.ht&&W.test(s.ht)){const b=document.querySelector('[data-a="ht"][data-v="'+s.ht+'"]');if(b&&!b.classList.contains('on'))b.click()}
  if(s.y>0){
   ['touchstart','wheel','keydown'].forEach(ev=>addEventListener(ev,()=>{moved=true},{once:true,passive:true}));
   [150,700].forEach(ms=>setTimeout(()=>{if(!moved)scrollTo(0,s.y)},ms))}}
 save()};
addEventListener('scroll',()=>{clearTimeout(tm);tm=setTimeout(save,250)},{passive:true});
addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
if(me)draw();
})();
