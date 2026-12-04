(()=>{
const EMAIL='grindcolony@gmail.com';
const add=()=>document.querySelectorAll('.post .acts:not([data-rp])').forEach(a=>{
  a.dataset.rp='1';
  const b=document.createElement('button');
  b.type='button';b.className='a rep';b.textContent='Report';
  b.setAttribute('aria-label','Report this post');
  a.appendChild(b);
});
new MutationObserver(add).observe(document.body,{childList:true,subtree:true});
add();
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('.rep');
  if(!b)return;
  e.stopPropagation();e.preventDefault();
  const post=b.closest('.post'),id=(post&&post.dataset.id)||'';
  const who=post&&post.querySelector('header strong');
  const body='Post ID: '+id+'\nPosted by: '+(who?who.textContent:'')+'\nWhy are you reporting this post? ';
  location.href='mailto:'+EMAIL+'?subject='+encodeURIComponent('Report post '+id)+'&body='+encodeURIComponent(body);
},true);
})();
