(() => {
'use strict';
const $=(s,x=document)=>x.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const listing=$('#listing'),detail=$('#project-detail'),header=$('.mainhead'),nav=$('.detailnav');
let initial=true,active='',where='';
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const clearDialog=()=>$$('dialog[open]').forEach(el=>el.close());
const projectId=()=>location.hash.match(/^#project\/([a-z0-9-]+)$/)?.[1];
const focusNoScroll=el=>{if(!el)return;el.tabIndex=-1;el.focus({preventScroll:true})};
function route(){
  clearDialog();
  const next=projectId();
  const target=next&&$('[data-detail="'+next+'"]');
  const prior=active;
  active=target?next:'';
  const hash=location.hash;
  const escapeDetail=!!prior&&!target;
  const front=!target;
  const bx=active==='banbu';
  header.classList.toggle('in-detail',!!target);
  listing.hidden=!front;detail.hidden=front;
  $('nav',header).hidden=!front;$('.quickpdf').hidden=!front;nav.hidden=front;
  $('.d-full').hidden=!bx;$('.d-save').hidden=!bx;
  $$('.project-detail').forEach(a=>{a.hidden=a!==target});
  if(target){
    const name=target.getAttribute('aria-label');
    document.title=name+' · 肖振的设计作品集';
    $('.navback').href=$('.d-x').href='#work-'+active;
    window.scrollTo({top:0,left:0,behavior:'instant'});
    focusNoScroll(target);
    if(bx){
      const cover=$('.mural',target);
      if(cover.dataset.flavor==='soul')$$('.case-banbu [data-handset],.case-banbu [data-back]').forEach(i=>i.loading='eager');
    }
  }else{
    document.title='肖振 · 设计作品集';
    const dest=hash?document.getElementById(hash.slice(1)):$('#home');
    const jump=dest||$('#works');
    const back=escapeDetail&&!hash&&prior?$('#work-'+prior):jump;
    const smooth=!initial&&!escapeDetail&&!reduced.matches;
    if(escapeDetail)focusNoScroll($('.workpic',back)||back);
    if((hash||escapeDetail||initial)&&back)back.scrollIntoView({block:'start',behavior:smooth?'smooth':'instant'});
  }
  where=hash;initial=false;
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return;
  const a=e.target.closest('a[href^="#"]');
  if(!a)return;
  const raw=a.getAttribute('href');
  if(!raw||(!raw.startsWith('#project/')&&!document.getElementById(raw.slice(1))))return;
  e.preventDefault();
  try{
    if(raw!==location.hash)history.pushState(null,'',raw);
    route();
  }catch{location.hash=raw}
});
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.defaultPrevented&&active&&!$('dialog[open]'))$('.d-x').click();
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
addEventListener('popstate',()=>{if(where!==location.hash)route()});
addEventListener('hashchange',()=>{if(where!==location.hash)route()});
route();
})();
