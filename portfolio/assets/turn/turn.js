/* Local viewer for the author’s second Tunbao mesh. No external library or network request. */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const resource = path => new URL(path, base).href;
  const TAU = Math.PI * 2;
  const startAngle = -0.866;
  let asset;
  function loadMesh() {
    if (asset) return asset;
    asset = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = resource('tunbao.js');
      const cleanup = () => { script.remove(); delete window.__tunbaoGLBData; };
      const timeout = window.setTimeout(() => { cleanup(); reject(Error('Mesh timeout')); }, 30000);
      script.onerror = () => { clearTimeout(timeout); cleanup(); reject(Error('Mesh unavailable')); };
      window.__tunbaoGLBData = async encoded => {
        clearTimeout(timeout);
        cleanup();
        try {
          const bin = atob(encoded);
          const raw = new Uint8Array(bin.length);
          for (let i=0; i<bin.length; ++i) raw[i] = bin.charCodeAt(i);
          const view = new DataView(raw.buffer);
          if (view.getUint32(0,true) !== 0x46546c67 || view.getUint32(8,true)!==raw.byteLength) throw Error('Invalid geometry');
          const length = view.getUint32(12,true);
          const json = JSON.parse(new TextDecoder().decode(raw.subarray(20,20+length)));
          const offset = 28+length;
          const part = id => {
            const b = json.bufferViews[id];
            return new Uint8Array(raw.buffer, offset+(b.byteOffset || 0), b.byteLength);
          };
          const access = json.accessors.map(e => ({...e, bytes:part(e.bufferView)}));
          const images = await Promise.all(json.images.map(info => new Promise((ok,err) => {
            const img = new Image();
            const url = URL.createObjectURL(new Blob([part(info.bufferView)], {type:info.mimeType}));
            img.onload = () => { URL.revokeObjectURL(url); ok(img); };
            img.onerror = () => { URL.revokeObjectURL(url); err(Error('Material unavailable')); };
            img.src = url;
          })));
          resolve({access,images});
        } catch(e){ reject(e); }
      };
      document.head.appendChild(script);
    });
    return asset;
  }
  const VS = '#version 300 es\n'+
  'precision highp float;\n'+
  'layout(location=0) in vec3 position;\n'+
  'layout(location=1) in vec3 normal;\n'+
  'layout(location=2) in vec2 uv;\n'+
  'uniform vec4 rot; uniform vec2 fit; uniform bool ground; uniform float lift;\n'+
  'out vec3 vN; out vec3 vP; out vec2 vUV; out vec2 vFloor;\n'+
  'vec3 turn(vec3 p){vec2 xz=vec2(p.x*rot.x+p.z*rot.y,-p.x*rot.y+p.z*rot.x);return vec3(xz.x,p.y*rot.z-xz.y*rot.w,p.y*rot.w+xz.y*rot.z);}\n'+
  'void main(){ vec3 q=turn(position-vec3(0.0,.329,-.032)); vP=q;vN=turn(normal);vUV=uv;vFloor=position.xz;\n'+
  'float w=1.-q.z/4.6; gl_Position=vec4(q.xy*fit+vec2(0.0,lift*w),-q.z*.3,w); }';
  const FS = '#version 300 es\n'+
  'precision highp float;\n'+
  'in vec3 vN; in vec3 vP; in vec2 vUV; in vec2 vFloor; out vec4 frag;\n'+
  'uniform sampler2D colorMap; uniform sampler2D normalMap; uniform bool ground;\n'+
  'float g(vec2 u){return exp(-dot(u,u));}\n'+
  'void main(){\n'+
  ' if(ground){vec2 a=(vFloor-vec2(.0,-.04)); vec2 b=(abs(a)-vec2(.197,.175))/vec2(.093,.077);\n'+
  ' float alpha=.31*g(a/vec2(.28,.393))+.16*g((a-vec2(.048,-.066))/vec2(.448,.472))+.36*g(b);\n'+
  ' frag=vec4(.221,.158,.104,alpha);return;}\n'+
  ' vec3 N=normalize(vN); vec3 dp1=dFdx(vP),dp2=dFdy(vP); vec2 du1=dFdx(vUV),du2=dFdy(vUV);\n'+
  ' vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*du1.x+b*du2.x;vec3 B=a*du1.y+b*du2.y;\n'+
  ' float s=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));vec3 nm=texture(normalMap,vUV).xyz*2.-1.;\n'+
  ' vec3 m=normalize(N+(.54*s)*(nm.x*T+nm.y*B));\n'+
  ' vec3 p=texture(colorMap,vUV).rgb;vec3 eye=normalize(vec3(0.,0.,4.6)-vP);\n'+
  ' vec3 sun=normalize(vec3(-.63,.87,.65));vec3 fill=normalize(vec3(.86,.25,.78));\n'+
  ' float key=clamp(dot(m,sun)*.68+.32,0.,1.); float bounce=clamp(dot(m,fill)*.55+.45,0.,1.);\n'+
  ' float edge=pow(1.-max(0.,dot(m,eye)),3.);float highlight=pow(max(0.,dot(m,normalize(eye+sun))),36.);\n'+
  ' float ambient=.557+.101*m.y+.404*key+.127*bounce;\n'+
  ' vec3 rgb=p*ambient*vec3(1.019,1.009,.985)+vec3(.045)*highlight+vec3(.048,.044,.035)*edge;\n'+
  ' rgb*=1.-.18*max(0.,-vP.y-.18)*5.; frag=vec4(rgb,1.); }';
  function renderer(gl,mesh){
    function compile(type,source){
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Shader '+gl.getShaderInfoLog(shader));
      return shader;
    }
    const program=gl.createProgram();
    [compile(gl.VERTEX_SHADER,VS),compile(gl.FRAGMENT_SHADER,FS)].forEach(s=>{gl.attachShader(program,s);gl.deleteShader(s);});
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link');
    gl.useProgram(program);
    const loc = name=>gl.getUniformLocation(program,name);
    const buffers=(target,bytes)=>{
      const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,bytes,gl.STATIC_DRAW);
    };
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    mesh.access.slice(0,3).forEach((e,i)=>{
      buffers(gl.ARRAY_BUFFER,e.bytes);gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?2:3,e.componentType,!!e.normalized,0,0);
    });
    buffers(gl.ELEMENT_ARRAY_BUFFER,mesh.access[3].bytes);
    const ground=gl.createVertexArray();gl.bindVertexArray(ground);
    buffers(gl.ARRAY_BUFFER,new Float32Array([-1.4,0,-1.4,1.4,0,-1.4,-1.4,0,1.4,1.4,0,1.4]));
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    mesh.images.forEach((img,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(loc(i?'normalMap':'colorMap'),i);
    });
    const rot=loc('rot'),fit=loc('fit'),isGround=loc('ground'), lift=loc('lift');
    gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return (yaw,tilt,w,h,ratio)=>{
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(rot,Math.cos(yaw),Math.sin(yaw),Math.cos(tilt),Math.sin(tilt));
      const small=Math.min(1,Math.max(0,(450-h/ratio)/205));
      const scale=Math.min(1.51*w/h,2.065-.208*small)*(1.-.27*Math.max(0,tilt-.26));
      gl.uniform1f(lift,.082+.065*small);
      gl.uniform2f(fit,scale*h/w,scale);
      gl.bindVertexArray(ground);gl.disable(gl.DEPTH_TEST);
      gl.uniform1i(isGround,1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST);
      gl.uniform1i(isGround,0);gl.drawElements(gl.TRIANGLES,mesh.access[3].count,gl.UNSIGNED_SHORT,0);
    };
  }
  function prepare(root){
    if(root.dataset.pigReady)return;
    root.dataset.pigReady='waiting';
    const poster=document.createElement('img');
    poster.src=resource('poster.jpg');poster.className='pig-poster';poster.alt='豚宝聚财罐第二代造型模型';
    poster.loading='lazy';poster.decoding='async';poster.draggable=false;poster.setAttribute('data-pig-poster','');
    root.appendChild(poster);
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-label','豚宝模型，拖动或使用左右方向键旋转，按 Home 恢复角度');
    canvas.setAttribute('role','img');canvas.tabIndex=-1;
    root.appendChild(canvas);
    const bar=document.createElement('div');
    bar.className='pig-controls';
    const message=document.createElement('span');
    message.className='pig-caption';message.textContent='左右拖动查看模型';
    const button=(title,path)=>{
      const el=document.createElement('button');
      el.type='button';el.title=title;el.setAttribute('aria-label',title);
      el.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
      return el;
    };
    const left=button('向左转动','M15 5l-7 7 7 7'),right=button('向右转动','M9 5l7 7-7 7'),reset=button('恢复初始角度','M3 10a9 9 0 1 1 1 7M3 4v6h6');
    bar.append(left,message,right,reset);root.appendChild(bar);
    let draw=null,yaw=startAngle,tilt=.207,raf=0,drag=null;
    let requested=false,visible=false;
    function frame(){
      raf=0;
      if(!visible||!draw)return;
      const width=root.clientWidth,height=root.clientHeight;
      if(!width||!height)return;
      const ratio=Math.min(2,Math.max(1.5,window.devicePixelRatio||1),1728/width,1280/height);
      const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      draw(yaw,tilt,w,h,ratio);
      canvas.tabIndex=0;
      root.dataset.pigReady='yes';
    }
    const refresh=()=>{if(!raf&&visible&&draw)raf=requestAnimationFrame(frame);};
    function fallBack(){draw=null;root.dataset.pigReady='static';canvas.tabIndex=-1;canvas.setAttribute('aria-hidden','true');}
    function shift(delta){
      yaw=delta===0?startAngle:(yaw+delta)%TAU;
      if(delta===0)tilt=.207;
      refresh();
    }
    function keyboard(e){
      if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();shift(e.key==='Home'?0:e.key==='ArrowRight'?TAU/12:-TAU/12);
    }
    root.addEventListener('keydown',keyboard);
    left.addEventListener('click',()=>shift(-TAU/12));right.addEventListener('click',()=>shift(TAU/12));reset.addEventListener('click',()=>shift(0));
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||!draw)return;
      drag={x:e.clientX,y:e.clientY,yaw,tilt,id:e.pointerId};
      canvas.setPointerCapture(e.pointerId);canvas.classList.add('pig-grab');
    });
    canvas.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      yaw=(drag.yaw+(e.clientX-drag.x)*TAU/Math.max(160,canvas.clientWidth))%TAU;
      if(e.pointerType==='mouse')tilt=Math.min(.47,Math.max(.06,drag.tilt+(e.clientY-drag.y)*.0025));
      refresh();
    });
    const finish=e=>{if(drag&&e.pointerId===drag.id){canvas.classList.remove('pig-grab');drag=null;}};
    ['pointerup','pointercancel','lostpointercapture'].forEach(key=>canvas.addEventListener(key,finish));
    async function show(){
      if(requested){refresh();return;}
      requested=true;
      try{
        const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:false});
        if(!gl){fallBack();return;}
        canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault();fallBack(); });
        canvas.addEventListener('webglcontextrestored',()=>{requested=false;canvas.tabIndex=0;canvas.removeAttribute('aria-hidden');if(visible)show();});
        draw=renderer(gl,await loadMesh());if(gl.isContextLost()){fallBack();return;}refresh();
      }catch(e){fallBack();console.warn('Tunbao 3D:',e.message);}
    }
    if('ResizeObserver'in window)new ResizeObserver(refresh).observe(root);
    else window.addEventListener('resize',refresh,{passive:true});
    if('IntersectionObserver'in window)new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;
      if(visible)show();
    }).observe(root);else{visible=true;show();}
  }
  const init=()=>document.querySelectorAll('.pig3d[data-pig3d]').forEach(prepare);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
