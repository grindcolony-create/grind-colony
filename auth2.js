/* Grind Colony: email is optional at sign-up, sign in with a username, and gentle reminders to add an email (auth2.js).
   Load this after app2.js and BEFORE app3.js in index.html. */
(()=>{
if(window.__gcAuth2)return;window.__gcAuth2=1;

/* an account made without an email gets a private, undeliverable stand-in address that only Firebase sees */
const SYN='@members.grindcolony.invalid';
const synOf=u=>String(u).trim().toLowerCase()+SYN;
const isSyn=e=>String(e||'').toLowerCase().endsWith(SYN);
const trusted=u=>!!u&&(u.emailVerified||isSyn(u.email));
const EMAIL=/^\S+@\S+\.\S+$/;
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){}};

/* ---------- opening the app: accounts without an email do not need verifying ---------- */
API.restore=()=>new Promise(r=>fa.onAuthStateChanged(async u=>
 r(trusted(u)?fixMe((await fs.doc('users/'+u.uid).get()).data()):null)));

/* ---------- signing in with a username or an email ---------- */
API.signIn=async(id,p)=>{
 id=String(id).trim();
 const c=await fa.signInWithEmailAndPassword(id.includes('@')?id:synOf(id),p);
 if(!trusted(c.user)){try{await c.user.sendEmailVerification(ACS())}catch(e){}await fa.signOut();throw Error('Email not verified. We just sent a fresh link. Open it, then sign in.')}
 const s=await fs.doc('users/'+c.user.uid).get();
 if(!s.exists){await fa.signOut();const x=Error('Profile missing');x.code='app/no-profile';throw x}
 return fixMe(s.data())};

/* ---------- creating an account: the email is optional ---------- */
API.signUp=async(u,p,role,email)=>{
 const k=u.toLowerCase();
 if((await fs.doc('usernames/'+k).get()).exists)throw Error('That username is taken. Try another.');
 const c=await fa.createUserWithEmailAndPassword(email||synOf(u),p);
 const m={id:c.user.uid,username:u,role,habits:[],following:[],photo:''};
 await fs.doc('usernames/'+k).set({uid:c.user.uid,n:u});await fs.doc('users/'+c.user.uid).set(m);
 if(email){try{await c.user.sendEmailVerification(ACS())}catch(e){}await fa.signOut();throw Error('Account created. Open the verification link we emailed you (check spam), then sign in.')}
 return fixMe(m)};

/* ---------- the sign in / create account screen ---------- */
const _av=authView;
authView=function(){
 const f='<label>Email<input id="e" type="email" autocomplete="email"></label>';
 let h=_av();
 h=mode=='in'
  ?h.replace(f,'<label>Username or email<input id="e" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="80"></label>')
  :h.replace(f,'<label>Email (optional)<input id="e" type="email" autocomplete="email"></label><p class="note" style="text-align:left;margin:-4px 0 8px">Add one so you can reset your password if you forget it. You can also add it later. It is never shown to anyone.</p>');
 return h};

const show=m=>{const el=$('.err');el?el.textContent=m:alert(m)};
document.addEventListener('click',async e=>{
 const b=e.target.closest&&e.target.closest('[data-a="go"]');
 if(!b||me)return;
 e.preventDefault();e.stopImmediatePropagation();
 const id=($('#e')&&$('#e').value.trim())||'';
 try{
  const p=$('#p').value;
  if(p.length<8)throw Error('Use at least 8 characters.');
  if(mode=='up'){
   const u=$('#u').value.trim();
   if(!/^[a-z0-9_]{3,20}$/i.test(u))throw Error('Username: 3–20 letters, numbers or _.');
   if(id&&!EMAIL.test(id))throw Error('Enter a valid email, or leave it empty.');
   if(!$('#ok').checked)throw Error('Confirm you are 16+ and accept the Terms and Privacy Policy.');
   me=await API.signUp(u,p,$('#r')&&$('#r').value,id)}
  else{
   if(!id)throw Error('Enter your username or email.');
   me=await API.signIn(id,p)}
  view='colony';start();draw()}
 catch(x){
  const c=(x&&x.code)||'';
  if(mode=='in'&&!id.includes('@')&&/invalid-credential|wrong-password|user-not-found/.test(c))
   show('Username or password is wrong. If you added an email to your account, sign in with that email.');
  else if(mode=='up'&&!id&&c=='auth/email-already-in-use')show('That username is taken. Try another.');
  else bad(x)}},true);

/* "Forgot password?" needs an email: a username alone cannot receive a reset link */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="forgot"]');
 if(!b||me)return;
 const id=($('#e')&&$('#e').value.trim())||'';
 if(id&&!id.includes('@')){
  e.preventDefault();e.stopImmediatePropagation();
  msg='A reset link needs the email on the account. If you never added an email, a forgotten password cannot be reset yet.';draw()}},true);

/* ---------- reminder to add an email (Colony and Profile) ---------- */
const K=()=>'gc_em_'+(me?me.id:'');
const num=k=>+ls(k)||0;
function banner(){
 const old=document.getElementById('gcem');if(old)old.remove();
 const u=fa.currentUser;
 if(!me||!u||!isSyn(u.email)||(view!='colony'&&view!='me'))return;
 if(Date.now()<num(K()+'_p'))return;                          /* confirmation link already sent */
 if(view=='colony'&&Date.now()<num(K()+'_s'))return;          /* "Not now" hides it on Colony for a day */
 const mid=document.querySelector('#app .mid');if(!mid)return;
 mid.insertAdjacentHTML('afterbegin',`<div class="card" id="gcem" style="border-left:4px solid var(--ac)"><h2>Protect your account</h2><p class="note" style="text-align:left;margin:6px 0 10px">Add an email so you can reset your password if you ever forget it. Without one, a forgotten password means a lost account. We never show your email to anyone.</p><div class="chips"><button type="button" class="btn sm" data-a="gcem">Add email</button>${view=='colony'?'<button type="button" class="lnk" data-a="gcemx">Not now</button>':''}</div></div>`)}
new MutationObserver(banner).observe(app,{childList:true});

let box=null;
function closeBox(){if(box){box.remove();box=null}}
function emailBox(){
 closeBox();
 const o=box=document.createElement('div');
 o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Add your email');
 o.style.cssText='position:fixed;inset:0;z-index:96;background:rgba(5,15,35,.8);display:grid;place-items:center;padding:16px';
 o.innerHTML='<div class="card" style="width:min(94vw,440px)"><h2>Add your email</h2><p class="note" style="text-align:left;margin:6px 0 10px">We will send a link to confirm it. After you confirm, sign in with this email from then on.</p><label>Email<input id="gce" type="email" autocomplete="email" autocapitalize="none"></label><label>Your password<input id="gcp" type="password" autocomplete="current-password"></label><p class="err" id="gcx" role="alert"></p><div class="chips"><button type="button" class="btn sm" data-g="s">Send confirmation link</button><button type="button" class="pick" data-g="c">Cancel</button></div></div>';
 const er=o.querySelector('#gcx');
 o.addEventListener('click',async ev=>{
  if(ev.target===o){closeBox();return}
  const b=ev.target.closest&&ev.target.closest('[data-g]');if(!b)return;
  if(b.dataset.g=='c'){closeBox();return}
  const em=o.querySelector('#gce').value.trim(),pw=o.querySelector('#gcp').value,u=fa.currentUser;
  if(!EMAIL.test(em)){er.textContent='Enter a valid email.';return}
  if(!pw){er.textContent='Enter your password to confirm it is you.';return}
  if(!u){er.textContent='Sign in again, then retry.';return}
  b.disabled=true;er.textContent='';
  try{
   await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,pw));
   await u.verifyBeforeUpdateEmail(em,ACS());
   ls(K()+'_p',String(Date.now()+3*864e5));
   o.firstChild.innerHTML='<h2>Check your inbox</h2><p style="margin:10px 0">We sent a confirmation link to <b></b>. Open it (check spam too) to finish. After that, sign in with this email.</p><button type="button" class="btn sm" data-g="c">Done</button>';
   o.querySelector('b').textContent=em;banner()}
  catch(x){
   b.disabled=false;
   const c=(x&&x.code)||'',M={'auth/wrong-password':'That password is not right.','auth/invalid-credential':'That password is not right.','auth/email-already-in-use':'That email is already used by another account.','auth/invalid-email':'Enter a valid email.','auth/too-many-requests':'Too many tries. Wait a few minutes.','auth/network-request-failed':'No connection. Check your internet and try again.'};
   er.textContent=M[c]||'Could not send the link. Please try again.'}});
 document.body.appendChild(o);o.querySelector('#gce').focus()}
document.addEventListener('keydown',e=>{if(e.key=='Escape')closeBox()});
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="gcem"],[data-a="gcemx"]');
 if(!b||!me)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(b.dataset.a=='gcem')emailBox();
 else{ls(K()+'_s',String(Date.now()+864e5));banner()}},true);

/* ---------- the link in the "confirm your new email" message ---------- */
{const s=new URLSearchParams(location.search);
 if(s.get('oobCode')&&s.get('mode')=='verifyAndChangeEmail'){
  const code=s.get('oobCode');history.replaceState(null,'',location.pathname);
  fa.applyActionCode(code)
   .then(()=>alert('Email confirmed. Next time you sign in, use this email.'))
   .catch(()=>alert('That link expired. Open Profile and add your email again.'))}}
})();
/* end of auth2.js */
