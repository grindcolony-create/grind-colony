/* ---- Alarm wiring (rebuilt end of live.js) ---- */
const pending=()=>!!(me&&me.habits&&me.habits.some(h=>h.due&&h.due>Date.now()));
/* keep the page awake while a reminder is set or ringing */
function loop(){keepAlive(!!(ring||pending()))}
/* silence everything: sound, notification, banner */
function stopAll(){
 ring=null;clearInterval(rid);rid=null;lastK=-1;
 killSound();elStop();preKill();closeNotes('gc-ring');
 const a=$('#al');if(a)a.hidden=true;
 loop()}
/* the real clock decides when an alarm is due (also called by the background worker) */
function tick(){
 if(!me||!me.habits)return;
 if(!ring){const h=me.habits.filter(x=>x.due&&x.due<=Date.now()).sort((a,b)=>a.due-b.due)[0];if(h)alarm(h)}
 cdTick()}
/* a Web Worker clock is not slowed down like page timers when the screen is off */
function startWorker(){
 if(wk||!window.Worker)return;
 try{const u=URL.createObjectURL(new Blob(['setInterval(function(){postMessage(1)},1000)'],{type:'text/javascript'}));
  wk=new Worker(u);wk.onmessage=tick}catch(e){wk=null}}
/* everything that must be re-checked after the screen redraws or a reminder changes */
function sync(){
 if(!me)return;
 startWorker();preArm();triggers();loop();phoneBtns();cdTick()}
const _dAlarm=draw;
draw=function(){const r=_dAlarm.apply(this,arguments);try{sync()}catch(e){}return r};

/* Stop: silence the sound straight away, then the app's own Stop handler clears the reminder */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="stop"]');
 if(b)stopAll()},true);
/* Setting a reminder: wake audio (needs a tap), ask for notification permission once */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="tdone"],[data-a="clk"]');if(!b)return;
 audio();primeEl();
 try{if('Notification'in window&&Notification.permission=='default'&&b.dataset.a=='tdone')Notification.requestPermission()}catch(x){}},true);

/* Notification Stop button / tapping a notification (sent by sw.js) */
if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',e=>{
 const t=e.data&&e.data.type;
 if(t=='gc-stop'){const b=document.querySelector('#al [data-a="stop"]');if(b)b.click();else stopAll()}
 else if(t=='gc-wake'){audio();tick()}});
/* coming back to the app: catch up with the real clock */
document.addEventListener('visibilitychange',()=>{if(!document.hidden){audio();tick();patchAll();sync()}});
setInterval(()=>{if(!me)return;tick();preArm()},1000);

/* ---- Phone alarm button (Android Clock app, or a calendar alert on iPhone / iPad / computers) ---- */
const pad2=n=>String(n).padStart(2,'0');
const isAndroid=()=>/android/i.test(navigator.userAgent||'');
function toastMsg(t){let b=document.getElementById('gcpal');
 if(!b){b=document.createElement('div');b.id='gcpal';b.setAttribute('role','status');
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom,0px));z-index:98;max-width:92vw;background:#0D0D0D;color:#FFC72C;padding:10px 18px;border-radius:18px;font:700 14px system-ui,sans-serif;text-align:center;box-shadow:0 3px 0 #E5252A';
  document.body.appendChild(b)}
 b.hidden=false;b.textContent=t;clearTimeout(toastMsg.t);toastMsg.t=setTimeout(()=>{b.hidden=true},4500)}
function icsFile(h){
 const d=new Date(h.due),z=x=>x.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',nm=String(h.name||'Habit').replace(/[,;\\\r\n]/g,' ');
 const x=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grind Colony//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+h.id+'-'+h.due+'@grindcolony','DTSTAMP:'+z(new Date()),'DTSTART:'+z(d),'DTEND:'+z(new Date(h.due+9e5)),'SUMMARY:⏰ '+nm,'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+nm,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([x],{type:'text/calendar;charset=utf-8'}));l.download='grind-colony-alarm.ics';
 document.body.appendChild(l);l.click();l.remove()}
function phoneAlarm(h){
 if(!h||!h.due||h.due<=Date.now()){toastMsg('Set a time in the future first.');return}
 const d=new Date(h.due);
 /* Android: the Clock app only takes an hour and minute, so use it for the next 24 hours */
 if(isAndroid()&&h.due-Date.now()<=864e5){
  const nm=encodeURIComponent(String(h.name||'Habit').slice(0,60));
  toastMsg('Setting the alarm in your Clock app for '+pad2(d.getHours())+':'+pad2(d.getMinutes()));
  location.href='intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR='+d.getHours()+';i.android.intent.extra.alarm.MINUTES='+d.getMinutes()+';S.android.intent.extra.alarm.MESSAGE='+nm+';B.android.intent.extra.alarm.SKIP_UI=true;end';
  return}
 /* iPhone, iPad, computers, or an Android alarm more than 24 hours away: a calendar event with an alert at the exact time */
 icsFile(h);
 toastMsg('Open the file to add the alert to your calendar.')}
function phoneBtns(){
 document.querySelectorAll('[data-cd]').forEach(el=>{
  const box=el.parentElement;if(!box||box.querySelector('[data-a="phal"]'))return;
  const b=document.createElement('button');b.type='button';b.className='pick';b.dataset.a='phal';b.dataset.v=el.dataset.cd;
  b.textContent=isAndroid()?'⏰ Set phone alarm':'⏰ Add phone alert';
  b.setAttribute('aria-label','Also set this reminder in your phone Clock or calendar');
  b.style.cssText='padding:6px 12px;min-height:36px';
  el.insertAdjacentElement('afterend',b)})}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-a="phal"]');if(!b)return;
 e.preventDefault();e.stopPropagation();
 phoneAlarm(me&&me.habits&&me.habits.find(x=>x.id==b.dataset.v))},true);

if(me)draw();
})();
