const FB={apiKey:"AIzaSyBOhzK-7LoA1QIfb83XV_0b8JCWG2e_Fcc",authDomain:"grind-colony-eu.firebaseapp.com",projectId:"grind-colony-eu",storageBucket:"grind-colony-eu.firebasestorage.app",messagingSenderId:"563375813156",appId:"1:563375813156:web:023ecc2522d754154b9eb1"};
firebase.initializeApp(FB);const fa=firebase.auth(),fs=firebase.firestore(),FV=firebase.firestore.FieldValue,$=s=>document.querySelector(s),app=$('#app');try{fs.settings({experimentalAutoDetectLongPolling:true,merge:true})}catch(e){}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const L=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||d)}catch(e){return JSON.parse(d)}},S=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const VER=['grindcolony','grind_colony','grind-colony'],VB='<svg class="vb" viewBox="0 0 24 24" role="img" aria-label="Verified"><circle cx="12" cy="12" r="10.5" fill="#B8860B" stroke="#6B4410" stroke-width="1.5"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#FFF1C2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',vb=u=>String(u).replace(/[^a-z0-9]/gi,'').toLowerCase()=='grindcolony'?VB:'';
const ACS=()=>({url:location.origin+location.pathname});
let sett=false,me=null,posts=[],notes=[],view=(()=>{try{const P=['hive','colony','alerts','money','me'],h=(location.hash||'').slice(1);if(P.includes(h))return h;const t=JSON.parse(localStorage.getItem('gc_state')||'null');if(t&&P.includes(t.v))return t.v;const o=localStorage.getItem('gc_view');if(P.includes(o))return o}catch(e){}return'colony'})(),flt='all',imgs=[],draft='',pg=null,openId=null,reply=null,mode='in',q='',pp=[],tp={},mt='out',msg='',unsub=[],extra={},seen=new Set(L('gc_sv','[]'));
const ROLES=['Student','Salary earner','Business owner'],AM=['Drink water first thing','Work out for 20 minutes','Check emails and calendar','Plan your top 3 tasks','Read or learn for 15 minutes','Pray, meditate or reflect','Eat a proper breakfast','Review your goals'];
const CUR=['USD','EUR','GBP','NGN','GHS','KES','ZAR','EGP','MAD','XOF','INR','AED','SAR','CAD','AUD','BRL','MXN','CNY','JPY','TRY','CHF'],OUT=['Food','Transport','Bills','Rent','Business costs','Learning','Savings','Other'],INC=['Salary','Business sales','Side income','Gift','Other'];
const dk=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),back=n=>{const d=new Date();d.setDate(d.getDate()-n);return dk(d)},today=()=>back(0);
const done=k=>me.habits.filter(h=>h.log[k]).length;
function streak(){let n=0,i=done(today())?0:1;while(me.habits.length&&done(back(i))){n++;i++}return n}
function hs(h){let n=0,i=h.log[today()]?0:1;while(h.log[back(i)]){n++;i++}return n}
const ago=t=>{const m=(Date.now()-t)/6e4;return m<1?'now':m<60?~~m+'m':m<1440?~~(m/60)+'h':~~(m/1440)+'d'};
const p2=n=>String(n).padStart(2,'0'),hms=ms=>{const s=Math.max(0,~~(ms/1e3));return p2(~~(s/3600))+':'+p2(~~(s%3600/60))+':'+p2(s%60)};
const fl=()=>me.following||[],av=(n,ph,c='')=>ph?`<img class="av ${c}" src="${ph}" alt="">`:`<b class="av ${c}">${esc(String(n||'?')[0].toUpperCase())}</b>`;
const tx=t=>esc(t).replace(/#(\w+)/g,'<b class="ht" data-a="tag" data-v="$1">#$1</b>');
const getP=id=>posts.find(p=>p.id==id)||extra[id];
let fx=L('gc_fx','null');if(!fx||Date.now()-fx.t>864e5)fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.json()).then(j=>{if(j.rates){fx={t:Date.now(),r:j.rates};S('gc_fx',fx)}}).catch(()=>{});
const cv=(a,f,t)=>f==t?a:(fx&&fx.r[f]&&fx.r[t])?a/fx.r[f]*fx.r[t]:null,fmt=(n,c)=>{try{return new Intl.NumberFormat(undefined,{style:'currency',currency:c}).format(n)}catch(e){return c+' '+n.toFixed(2)}};
const mo=()=>me.money||(me.money={base:'USD',tx:[]});

const fixMe=m=>{if(m){m.habits=(Array.isArray(m.habits)?m.habits:[]).filter(Boolean).map(h=>({...h,log:(h.log&&typeof h.log=='object')?h.log:{}}));if(!Array.isArray(m.following))m.following=[]}return m};
const API={
async signUp(u,p,role,email){const k=u.toLowerCase();if((await fs.doc('usernames/'+k).get()).exists)throw Error('That username is taken. Try another.');
const c=await fa.createUserWithEmailAndPassword(email,p);
await fs.doc('usernames/'+k).set({uid:c.user.uid,n:u});await fs.doc('users/'+c.user.uid).set({id:c.user.uid,username:u,role,habits:[],following:[],photo:''});
try{await c.user.sendEmailVerification(ACS())}catch(e){}await fa.signOut();throw Error('Account created. Open the verification link we emailed you (check spam), then sign in.')},
async signIn(email,p){const c=await fa.signInWithEmailAndPassword(email,p);
if(!c.user.emailVerified){try{await c.user.sendEmailVerification(ACS())}catch(e){}await fa.signOut();throw Error('Email not verified. We just sent a fresh link. Open it, then sign in.')}
const s=await fs.doc('users/'+c.user.uid).get();if(!s.exists){await fa.signOut();const x=Error('Profile missing');x.code='app/no-profile';throw x}return fixMe(s.data())},
restore(){return new Promise(r=>fa.onAuthStateChanged(async u=>r(u&&u.emailVerified?fixMe((await fs.doc('users/'+u.uid).get()).data()):null)))},
saveMe:m=>fs.doc('users/'+m.id).set(m),out:()=>fa.signOut(),
reset:async e=>{try{await fa.sendPasswordResetEmail(e,ACS());return}catch(x){const c=(x&&x.code)||'';
 if(c=='auth/unauthorized-continue-uri'||c=='auth/invalid-continue-uri'||c=='auth/missing-continue-uri'){await fa.sendPasswordResetEmail(e);return}
 if(c=='auth/user-not-found')return;
 if(c=='auth/invalid-email')throw Error('Enter a valid email.');
 throw x}},
watchN:(id,cb)=>fs.collection('notes').where('to','==',id).limit(80).onSnapshot(s=>cb(s.docs.map(d=>({id:d.id,...d.data()})))),
note:n=>fs.collection('notes').add(n),readAll(ids){const b=fs.batch();ids.forEach(i=>b.update(fs.doc('notes/'+i),{read:true}));return b.commit()},
watch:cb=>fs.collection('posts').orderBy('ts','desc').limit(30).onSnapshot(s=>cb(s.docs.map(d=>({id:d.id,...d.data()})))),
add:p=>fs.collection('posts').add(p),view:id=>fs.doc('posts/'+id).update({views:FV.increment(1)}),
patch(id,o){const d=fs.doc('posts/'+id);return d.update(o.k=='c'?{comments:FV.arrayUnion(o.c)}:o.k=='r'?{reshares:FV.arrayUnion(o.uid)}:{likes:o.k=='like'?FV.arrayUnion(o.uid):FV.arrayRemove(o.uid)})},
async find(t){const s=await fs.collection('usernames').orderBy(firebase.firestore.FieldPath.documentId()).startAt(t).endAt(t+'\uf8ff').limit(8).get();return s.docs.map(d=>d.data().n||d.id)},
async del(){const id=me.id,[a,b]=await Promise.all([fs.collection('posts').where('uid','==',id).get(),fs.collection('posts').where('by','==',id).get()]),w=fs.batch();a.forEach(d=>w.delete(d.ref));b.forEach(d=>w.delete(d.ref));w.delete(fs.doc('users/'+id));w.delete(fs.doc('usernames/'+me.username.toLowerCase()));await w.commit();await fa.currentUser.delete()}};
const ping=(p,type,o={})=>p.uid!=me.id&&API.note({to:p.uid,from:me.id,fromName:me.username,type,postId:p.id,snip:(p.text||'').slice(0,90),ts:Date.now(),read:false,...o});
const mark=()=>{const u=notes.filter(n=>!n.read).map(n=>n.id);if(u.length)API.readAll(u)};
function badge(){const n=notes.filter(x=>!x.read).length;document.querySelectorAll('.bg').forEach(e=>{e.textContent=n||'';e.hidden=!n});document.title=(n?'('+n+') ':'')+'Grind Colony'}

function authView(){return`<main class="auth"><img class="lg" src="logo.jpg" alt="Grind Colony"><div class="tabs"><button data-a="mode" data-v="in" class="${mode=='in'?'on':''}">Sign in</button><button data-a="mode" data-v="up" class="${mode=='up'?'on':''}">Create account</button></div>
${mode=='up'?'<label>Username (public)<input id="u" autocomplete="username" maxlength="20"></label>':''}<label>Email<input id="e" type="email" autocomplete="email"></label><label>Password<input id="p" type="password" minlength="8" autocomplete="${mode=='in'?'current-password':'new-password'}"></label>
${mode=='up'?`<label>I am a<select id="r">${ROLES.map(r=>`<option>${r}</option>`).join('')}</select></label><label class="chk"><input id="ok" type="checkbox"><span>I am 16 or older and agree to the <a class="lnk" href="terms.html">Terms</a> and <a class="lnk" href="privacy.html">Privacy Policy</a>.</span></label>`:''}
<p class="err" role="alert">${esc(msg)}</p>${mode=='in'?'<button class="lnk" data-a="forgot">Forgot password?</button>':''}<button class="btn" data-a="go">${mode=='in'?'Sign in':'Create account'}</button><button class="lnk" data-a="th">Switch light / dark</button><p class="note">Your habits stay private. You choose what to share.</p></main>`}

function hiveView(){const rem=AM.filter(x=>!me.habits.some(h=>h.name==x)),t=today(),n=me.habits.length,d=done(t),w=[...Array(7)].reduce((a,_,i)=>a+done(back(i)),0);
const cells=[...Array(28)].map((_,i)=>{const k=back(27-i),c=done(k);return`<i class="c l${!n||!c?0:c<n?1:2} ${k==t?'today':''}" title="${k}"></i>`});
const row=h=>{const o=tp[h.id],hr=new Date(Date.now()+36e5).getHours();return`<div class="hb"><button class="tick ${h.log[t]?'on':''}" data-a="tick" data-v="${h.id}" aria-label="Mark ${esc(h.name)} done"></button><span>${esc(h.name)}${h.am?' <em class="role">Morning</em>':''}</span><small>${hs(h)}d</small><button class="clk" data-a="clk" data-v="${h.id}" aria-label="Set reminder">⏱</button><button class="x" data-a="del" data-v="${h.id}" aria-label="Remove ${esc(h.name)}">×</button>
${o?`<div class="sub"><input type="date" id="td${h.id}" min="${t}" value="${t}"><select id="th${h.id}" aria-label="Hour">${[...Array(24)].map((_,i)=>`<option ${i==hr?'selected':''}>${p2(i)}</option>`).join('')}</select>:<select id="tm${h.id}" aria-label="Minute">${[...Array(60)].map((_,i)=>`<option>${p2(i)}</option>`).join('')}</select><button class="btn sm" data-a="tdone" data-v="${h.id}">Done</button></div>`:''}
${h.due&&!o?`<div class="sub"><span class="cd" data-cd="${h.id}">${hms(h.due-Date.now())}</span><button class="x" data-a="tclr" data-v="${h.id}" aria-label="Clear reminder">×</button></div>`:''}</div>`};
return`<h1>My hive<span class="priv">Only you see this</span></h1><div class="card"><div class="stats"><div><b>${d}/${n}</b><span>done today</span></div><div><b>${streak()}</b><span>day streak</span></div><div><b>${n?Math.round(w/(n*7)*100):0}%</b><span>this week</span></div></div><div class="comb">${[0,1,2,3].map(r=>`<div class="r">${cells.slice(r*7,r*7+7).join('')}</div>`).join('')}</div><p class="note">Gold cell: every habit done. Blue: some. Red dot: today.</p></div>
<div class="card"><h2>Morning routine</h2>${rem.length?`<div class="chips" style="margin-top:10px">${rem.map(x=>`<button class="pick" data-a="am" data-v="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div><button class="btn sm" data-a="amall" style="margin-top:12px">Add full routine</button>`:'<p class="note">Full routine added.</p>'}</div>
<div class="card"><h2>Today’s habits</h2>${n?me.habits.slice().sort((a,b)=>!!b.am-!!a.am).map(row).join(''):'<p class="empty">No habits yet. Add the first one you will repeat daily.</p>'}<div class="add"><input id="nh" maxlength="50" placeholder="e.g. Study 2 hours, Call 5 leads"><button class="btn sm" data-a="add">Add habit</button></div></div><button class="btn" data-a="share">Share today’s progress</button>`}
                                                                
