(() => {
  'use strict';
  const groups = [...document.querySelectorAll('[data-pick]')];
  for (const root of groups) {
    const buttons = [...root.querySelectorAll('button[data-which]')];
    const items = [...root.querySelectorAll('[data-option]')];
    function select(i) {
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i?'true':'false'));
      items.forEach((row,j)=>row.hidden=i!==j);
    }
    buttons.forEach((btn,i)=>{
      btn.addEventListener('click',()=>select(i));
      btn.addEventListener('keydown',e=>{
        if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
        e.preventDefault();
        const j=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
        buttons[j].focus({preventScroll:true});select(j);
      });
    });
  }
  const v=document.querySelector('#cinema video'), modal=document.getElementById('cinema');
  let cue;
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-video]');
    if(!button || !v) return;
    if(cue){ v.removeEventListener('loadedmetadata',cue);cue=undefined; }
    if(button.dataset.video!=='starlight')return;
    v.poster='assets/edition/film-smile.webp';
    const t=Number(button.dataset.at);
    if(!(t>0))return;
    cue=()=>{ if(modal?.open&&v.src.includes('starlight')) v.currentTime=Math.min(t,Math.max(v.duration-0.1,0)); };
    if(v.readyState>=1)cue();else v.addEventListener('loadedmetadata',cue,{once:true});
  });
  modal?.addEventListener('close',()=>{if(cue){v.removeEventListener('loadedmetadata',cue);cue=undefined;}});
  document.querySelectorAll('details.archive').forEach(details=>{
    details.addEventListener('toggle',()=>{
      if(!details.open)return;
      for(const i of details.querySelectorAll('img[data-src]')){i.src=i.dataset.src;i.removeAttribute('data-src');}
    });
  });
})();
