(() => {
'use strict';
const $=(sel,el=document)=>el.querySelector(sel), $$=(sel,el=document)=>Array.from(el.querySelectorAll(sel));
const media=document.body.dataset.base||'media/', assets=window.BANBU_LOOKS||[], reduce=matchMedia('(prefers-reduced-motion: reduce)');
const full=document.body.dataset.edition==='full', pad=n=>String(n).padStart(2,'0');
const moveTo=(x,animate=true)=>x&&x.scrollIntoView({behavior:animate&&!reduce.matches?'smooth':'instant',block:'start'});
const show=el=>{if(el&&!el.open){el.showModal();el.scrollTop=0}};
const baseImg=async target=>{const im=new Image();im.src=target;await im.decode();return im};
let look=0,numbered=false,frameNo=0,gallery=[];
const viewer=$('#viewer'),cab=$('#cabinet'),cinema=$('#cinema'),toc=$('#toc');

function big(idx){
  frameNo=(idx+gallery.length)%gallery.length;
  const fig=gallery[frameNo],target=$('#viewimg'),source=$('img',fig);
  target.src=source.currentSrc||source.src;target.alt=source.alt;
  target.classList.toggle('padded',!!fig.closest('.pair'));
  $('#viewlabel').textContent=source.alt;
  $('.viewbox').classList.remove('expand');
  $('.viewbox').scrollTo(0,0);
  $('.flip',viewer).hidden=gallery.length<2;
  $('.flip span',viewer).textContent=pad(frameNo+1)+' / '+pad(gallery.length);
  $('[data-scale]').setAttribute('aria-label','放大细节');
  show(viewer);
}
function toggleScale(){
  const box=$('.viewbox'),on=box.classList.toggle('expand');
  $('[data-scale]').setAttribute('aria-label',on?'适合窗口':'放大细节');
  if(on)box.scrollTo(Math.max(0,(box.scrollWidth-box.clientWidth)/2),0);
}
function bindViewer(){
  if(!viewer)return;
  $('#viewimg').onclick=toggleScale;
  $('[data-scale]',viewer).onclick=toggleScale;
  for(const dialog of $$('.modal')){
    dialog.addEventListener('click',e=>{
      if(e.target.closest('[data-close]'))dialog.close();
      if(e.target===dialog){
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
      }
    });
    $('[data-prev]',dialog)?.addEventListener('click',()=>flip(dialog,-1));
    $('[data-next]',dialog)?.addEventListener('click',()=>flip(dialog,1));
  }
  cinema.addEventListener('close',()=>{
    const v=$('video',cinema);v.pause();v.removeAttribute('src');v.removeAttribute('poster');v.load();
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-zoom],[data-video]');
    if(!el)return;
    if(el.hasAttribute('data-zoom')){
      const root=el.closest('[data-gallery],.sheet,.project-set,.case-leaf')||document;
      gallery=$$('[data-zoom]',root).filter(k=>k.getClientRects().length);
      if(gallery.includes(el))big(gallery.indexOf(el));
    }else{
      const v=$('video',cinema),id=el.dataset.video;
      const film=id==='starlight';
      v.poster=film?'assets/a026.webp':media+(id==='motion'?'motion':'frame1')+'.webp';
      v.src=film?'assets/starlight.mp4':media+id+'.mp4';
      v.setAttribute('aria-label',el.dataset.title);
      $('.showbar span',cinema).textContent=el.dataset.title;
      show(cinema);v.play().catch(()=>{});
    }
  });
  for(const win of [$('.viewbox'),$('.current-look',cab)]){
    let start=null;
    win.addEventListener('touchstart',e=>{start=e.touches.length===1?e.changedTouches[0]:null},{passive:true});
    win.addEventListener('touchend',e=>{
      if(!start||win.classList.contains('expand')||e.touches.length)return;
      const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.45)flip(win.closest('dialog'),dx>0?-1:1);
      start=null;
    },{passive:true});
  }
}
function flip(dialog,inc){
  if(dialog===viewer&&gallery.length)big(frameNo+inc);
  if(dialog===cab)openTheme(look+inc);
}
function openTheme(idx){
  if(!assets.length||!cab)return;
  look=(idx+assets.length)%assets.length;
  const a=assets[look];
  const im=$('.current-look',cab);
  im.src=media+'sets/'+a.id+(numbered?'-on':'')+'.jpg';
  im.alt=a.name+'，'+(numbered?'显示手数':'隐藏手数');
  $('.access',cab).textContent='NO. '+pad(look+1)+'  /  '+assets.length;
  $('h3',cab).textContent=a.name;
  const dl=$('dl',cab);dl.replaceChildren();
  for(const [label,val] of [['棋盘',a.board],['棋子',a.stone]]){
    const dt=document.createElement('dt'),dd=document.createElement('dd'),row=document.createElement('div');
    dt.textContent=label;dd.textContent=val;row.append(dt,dd);dl.append(row);
  }
  const strip=$('.minis',cab);
  if(!strip.children.length)assets.forEach(item=>{
    const b=document.createElement('button'),i=new Image();
    b.type='button';b.dataset.theme=item.id;b.setAttribute('aria-label',item.name);
    i.src=media+'sets/'+item.id+'.jpg';i.alt='';b.append(i);strip.append(b);
  });
  for(const [j,e] of Array.from(strip.children).entries())e.setAttribute('aria-pressed',String(j===look));
  show(cab);
}
function bindLooks(){
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-skin],button[data-theme],.num-toggle');
    if(!b)return;
    if(b.dataset.skin){
      const root=b.closest('.mural'),id=b.dataset.skin;
      if(root.dataset.flavor===id&&!root.classList.contains('is-changing'))return;
      root.dataset.pending=id;
      const src1=media+'bg-'+id+'.webp',src2=media+'clean-'+id+'.webp';
      root.classList.add('is-changing');
      try{
        await Promise.all([baseImg(src1),baseImg(src2)]);
        if(root.dataset.pending!==id)return;
        $('[data-back]',root).src=src1;
        const hand=$('[data-handset]',root);
        hand.src=src2;hand.alt=b.textContent.trim()+'主题下的半步打谱工作区';
        root.dataset.flavor=id;
        $$('[data-skin]',root).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      }finally{if(root.dataset.pending===id)root.classList.remove('is-changing')}
    }else if(b.dataset.theme){
      openTheme(assets.findIndex(t=>t.id===b.dataset.theme));
    }else{
      numbered=!numbered;
      $$('.num-toggle').forEach(x=>x.setAttribute('aria-pressed',String(numbered)));
      $$('.thumb[data-theme]').forEach(x=>{$('img',x).src=media+'sets/'+x.dataset.theme+(numbered?'-on':'')+'.jpg'});
      if(cab?.open)openTheme(look);
    }
  });
}


/* Six fixed continuations, matching the bundled SGF. This is a study with two choices. */
const lines={
  A:[
    ['挡 K8',['F8','J8','K8','K9'],'黑棋从 G5 连到 K9，斜线成五。',['G5','K9']],
    ['挡 K9',['F8','J8','K9','K8'],'黑棋从 G8 连到 K8，横线成五。',['G8','K8']]
  ],
  B:[
    ['黑 F8',['J8','F8','E8','J6','J11'],'白棋先走 E8，挡住黑棋的冲四。黑走 J6 后，白落 J11 成五。',['J7','J11']],
    ['黑 E8',['J8','E8','F8','J11','J6'],'白棋先补 F8。黑走 J11 后，白落 J6 成五。',['J6','J10']],
    ['黑 J6',['J8','J6','J11'],'黑棋挡下端，白棋在另一端 J11 连成五子。',['J7','J11']],
    ['黑 J11',['J8','J11','J6'],'黑棋挡上端，白棋在另一端 J6 连成五子。',['J6','J10']]
  ]
};
function bindLesson(el){
  const moves=$('.newmoves',el),guide=$('.route-guide',el),opts=$('.paths',el),report=$('.outcome',el),indicator=$('.democap span',el),reset=$('[data-reset]',el);
  const make=(name,attr,parent,text='')=>{const node=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [key,value] of Object.entries(attr))node.setAttribute(key,value);if(text)node.textContent=text;parent.appendChild(node);return node};
  const xy=key=>[35+(key.charCodeAt(0)-65)*40,35+(15-Number(key.slice(1)))*40];
  const init=report.innerHTML;
  let active='';
  function draw(side,j){
    const [label,positions,meaning,win]=lines[side][j];
    moves.replaceChildren();guide.replaceChildren();
    positions.forEach((key,i)=>{
      const [x,y]=xy(key);
      make('circle',{cx:x,cy:y,r:17.7,fill:i%2?'url(#blk)':'url(#wht)',stroke:'#201608','stroke-opacity':'.28'},moves);
      make('text',{x,y:y+5,'text-anchor':'middle','font-size':15,'font-family':'Arial','font-weight':700,fill:i%2?'#fff':'#15352c'},moves,String(12+i));
    });
    const [x1,y1]=xy(win[0]),[x2,y2]=xy(win[1]);
    const shift=side==='A'?-9:9;
    make('line',{x1:x1+shift,y1:y1+shift,x2:x2+shift,y2:y2+shift,stroke:side==='A'?'#ef8352':'#027b54','stroke-width':4,'stroke-linecap':'round',opacity:'.92'},guide);
    $('strong',report).textContent=side==='A'?'F8　黑棋有两个成五点':'J8　白棋先形成活四';
    $('p',report).textContent=meaning;
    indicator.textContent='第 '+(11+positions.length)+' 手　/　'+(side==='A'?'黑胜':'白胜');
    $$('.paths button',el).forEach((x,i)=>x.setAttribute('aria-pressed',String(i===j)));
  }
  function pick(side){
    const wasPoint=document.activeElement?.classList.contains('pt');
    active=side;
    reset.disabled=false;
    $$('.pt',el).forEach(x=>x.hidden=true);
    $$('.picks button',el).forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.move===active)));
    opts.replaceChildren();
    lines[side].forEach(([label],j)=>{
      const btn=document.createElement('button');
      btn.type='button';btn.textContent=label;btn.dataset.line=side+j;
      btn.addEventListener('click',()=>draw(side,j));opts.append(btn);
    });
    opts.hidden=false;
    draw(active,0);
    if(wasPoint)$('.picks button[aria-pressed=true]',el).focus({preventScroll:true});
  }
  $$('[data-move]',el).forEach(b=>b.addEventListener('click',()=>pick(b.dataset.move)));
  reset.addEventListener('click',()=>{
    moves.replaceChildren();guide.replaceChildren();
    $$('.pt',el).forEach(x=>x.hidden=false);
    $$('.picks button',el).forEach(x=>x.setAttribute('aria-pressed','false'));
    report.innerHTML=init;indicator.textContent='第 11 手';
    opts.hidden=true;opts.replaceChildren();active='';reset.disabled=true;
    $('.picks button',el).focus({preventScroll:true});
  });
}
let now=0,pending=false;
const sheets=full?$$('.sheet'):[];
function update(){
  pending=false;
  const ref=innerHeight*.42;
  let i=0;
  sheets.forEach((x,j)=>{if(x.getBoundingClientRect().top<=ref)i=j});
  if(document.documentElement.scrollHeight-innerHeight-scrollY<4)i=sheets.length-1;
  now=i;
  $('.countnum').innerHTML=pad(i+1)+' <b>/ '+sheets.length+'</b>';
  $('.bar div').style.width=((i+1)/sheets.length*100)+'%';
  $('[data-step="-1"]').disabled=i===0;$('[data-step="1"]').disabled=i===sheets.length-1;
  $$('.toclist a').forEach(a=>{if(a.hash==='#'+sheets[i].id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
}
function jump(i){
  const s=sheets[Math.max(0,Math.min(i,sheets.length-1))];
  if(!s)return;
  try{history.replaceState(null,'','#'+s.id)}catch{}
  moveTo(s);
}
function queue(){if(!pending){pending=true;requestAnimationFrame(update)}}
function init(){
  bindViewer();bindLooks();$$('.lesson').forEach(bindLesson);
  if(full){
    $('#showtoc').onclick=()=>{
      show(toc);
      const a=$('[aria-current=true]',toc);if(a)a.scrollIntoView({block:'nearest'});
    };
    $$('#toc a').forEach(a=>a.addEventListener('click',e=>{
      e.preventDefault();toc.close();jump(Number(a.hash.slice(2))-1);
    }));
    $$('[data-step]').forEach(b=>b.addEventListener('click',()=>jump(now+Number(b.dataset.step))));
    addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
    addEventListener('load',()=>{
      const m=location.hash.match(/^#(?:p|page-|page)?0?([1-9]|[12]\d|3[0-4])$/);
      if(m&&scrollY<100)moveTo(sheets[+m[1]-1],false);
      queue();
    });update();
  }
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||e.target.matches('textarea,input,select,[contenteditable]'))return;
    const top=$('dialog[open]');
    if(top){
      if((top===viewer||top===cab)&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();flip(top,e.key==='ArrowLeft'?-1:1);
      }
      return;
    }
    if(!full)return;
    const narrow=matchMedia('(max-width:860px)').matches;
    if(e.key==='ArrowLeft'||(e.key==='PageUp'&&!narrow)){e.preventDefault();jump(now-1)}
    if(e.key==='ArrowRight'||(e.key==='PageDown'&&!narrow)){e.preventDefault();jump(now+1)}
    if(e.key==='Home'||e.key==='End'){e.preventDefault();jump(e.key==='Home'?0:sheets.length-1)}
  });
}
init();
})();
