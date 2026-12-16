// The live canvas and the vector title share the same pull-back.
(() => {
  const html = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'weiyi-desk-intro-seen-v3';
  const duration = 3880;
  // Leave a beat to read the night studio before the light changes.
  const revealAt = 2100, dawnAt = 2220, controlsAt = 2950, daylightAt = 3750;
  if (location.pathname !== '/' || motion.matches) return;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch { return; } // Without session storage, prefer no repeated animation.
  html.classList.add('desk-intro-pending');
  let particleFrame, done = false, startedAt = null, skip, overlay, edgeBlur, timer, revealTimer, layer, liveCanvas, canvasHome, canvasNext, onFinish;
  const restoreCanvas = () => {
    if(liveCanvas){canvasHome.insertBefore(liveCanvas,canvasNext);liveCanvas.style.removeProperty('width');liveCanvas.style.removeProperty('height');liveCanvas=null;}
    layer?.remove();layer=null;
  };
  const animations = [], inert = [];
  const finish = () => {
    if (done) return;
    done = true;cancelAnimationFrame(particleFrame);
    clearTimeout(timer);clearTimeout(revealTimer);
    const focusedSkip = document.activeElement === skip;
    animations.forEach(a => a.cancel());
    restoreCanvas();
    onFinish?.(startedAt !== null);
    onFinish=null;
    html.classList.remove('desk-intro-pending', 'desk-intro-playing');
    inert.forEach(([el, value]) => { el.inert = value; });
    overlay?.remove(); edgeBlur?.remove(); skip?.remove();
    window.removeEventListener('resize', resized);
    window.removeEventListener('pagehide', finish);
    document.removeEventListener('keydown', escape);
    document.removeEventListener('visibilitychange', hidden);
    motion.removeEventListener('change', finish);
    if (focusedSkip) document.querySelector('header a')?.focus({preventScroll:true});
  };
  const escape = e => { if (e.key === 'Escape') { e.preventDefault(); finish(); } };
  const hidden = () => { if (document.hidden) finish(); };
  const resized = () => { if (startedAt !== null) finish(); };
  window.addEventListener('resize', resized);
  window.addEventListener('pagehide', finish);
  document.addEventListener('keydown', escape);
  document.addEventListener('visibilitychange', hidden);
  motion.addEventListener('change', finish);
  // Slow WebGL/assets must not hold visitors behind a loading curtain.
  timer = setTimeout(finish, 8000);
  document.addEventListener('DOMContentLoaded', () => {
    if (done) return;
    clearTimeout(timer); timer = setTimeout(finish, 8000);
    for (const el of document.body.children) {
      if (['SCRIPT','LINK','STYLE'].includes(el.tagName)) continue;
      inert.push([el, el.inert]); el.inert = true;
    }
  }, {once:true});
  window.deskIntro = {
    finish,
    get active(){return !done;},
    get pullingBack(){return !!liveCanvas;},
    get dawnProgress(){
      if(startedAt === null)return 0;
      return Math.min(1,Math.max(0,(performance.now()-startedAt-dawnAt)/(daylightAt-dawnAt)));
    },
    start(points, options = {}) {
      if(done){options.onFinish?.(false);return;}
      if(startedAt !== null)return;
      onFinish=options.onFinish;
      if (motion.matches || document.hidden || scrollY > 20) { finish(); return; }
      const stage = document.querySelector('#desk-stage'), canvas = document.querySelector('#desk-canvas');
      if (!stage || !canvas || points.length !== 4 || !points.flat().every(Number.isFinite)) { finish(); return; }
      const w = stage.clientWidth, h = stage.clientHeight;
      // Match the inner edge of the studio border when returning the canvas.
      const rect=canvas.getBoundingClientRect(),vw=html.clientWidth,vh=innerHeight;
      const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
      const sw = Math.max(...xs)-Math.min(...xs), sh = Math.max(...ys)-Math.min(...ys);
      if (sw < 1 || sh < 1) { finish(); return; }
      const cx = xs.reduce((a,b)=>a+b)/4, cy = ys.reduce((a,b)=>a+b)/4;
      // Uniform scaling around the actual screen; preserve its perspective and aspect ratio.
      const scale = Math.max(vw/sw, vh/sh)*1.045;
      const start = `translate(${vw/2-rect.left-scale*cx}px,${vh/2-rect.top-scale*cy}px) scale(${scale})`;
      const pullAt=1200, landAt=1930, ease='cubic-bezier(.54,.035,.18,1)';
      const settle = `translate(${-w*.010}px,${-h*.010}px) scale(1.02)`;
      const frames = [
        {transform:start,offset:0},{transform:start,offset:pullAt/duration,easing:ease},
        {transform:settle,offset:landAt/duration,easing:'ease-out'},
        {transform:'translate(0px,0px) scale(1)',offset:revealAt/duration},
        {transform:'translate(0px,0px) scale(1)',offset:1}
      ];
      const ns = 'http://www.w3.org/2000/svg';
      overlay = document.createElementNS(ns,'svg'); overlay.classList.add('desk-intro-screen');
      overlay.setAttribute('viewBox',`0 0 ${w} ${h}`); overlay.setAttribute('aria-hidden','true');
      const screen = document.createElementNS(ns,'polygon');
      screen.setAttribute('points',points.map(p=>p.join(',')).join(' ')); screen.setAttribute('fill','#0f141f');
      layer=document.createElement('div');layer.classList.add('desk-intro-fullscreen');
      const frame=document.createElement('div');frame.classList.add('desk-intro-frame');
      Object.assign(frame.style,{left:rect.left+'px',top:rect.top+'px',width:w+'px',height:h+'px'});
      canvasHome=canvas.parentNode;canvasNext=canvas.nextSibling;liveCanvas=canvas;
      canvas.style.width=w+'px';canvas.style.height=h+'px';
      frame.append(canvas);layer.append(frame);document.body.append(layer);
      overlay.append(screen);frame.append(overlay);
      // Keep the type and particles at viewport resolution. Their vanishing point
      // is the projected centre of the real monitor, including on portrait screens.
      const ident=document.createElement('div');ident.className='desk-ident';
      ident.setAttribute('aria-hidden','true');
      const boundary=points.map(([x,y])=>(vw/2+scale*(x-cx))+'px '+(vh/2+scale*(y-cy))+'px');
      ident.style.clipPath='polygon('+boundary.join(',')+')';
      const particles=document.createElement('canvas');
      const dpr=Math.min(2,devicePixelRatio||1);
      particles.width=Math.round(vw*dpr);particles.height=Math.round(vh*dpr);
      const title=document.createElement('div');title.className='desk-ident-type';
      const heading=document.createElement('div');heading.textContent='WEIYI WANG';
      const subheading=document.createElement('div');subheading.textContent='ARCHITECTURE × TECHNOLOGY';
      title.append(heading,subheading);
      ident.append(particles,title);layer.append(ident);
      skip=document.createElement('button');skip.type='button';skip.className='desk-intro-skip';
      skip.textContent=html.lang.startsWith('zh')?'跳过开场  ↗':'Skip intro  ↗';
      skip.addEventListener('click',finish);document.body.append(skip);
      edgeBlur=document.createElement('div'); edgeBlur.classList.add('desk-intro-edge');
      edgeBlur.setAttribute('aria-hidden','true'); layer.append(edgeBlur);
      html.classList.replace('desk-intro-pending','desk-intro-playing');
      const animate = (el,frames,options) => { const a=el.animate(frames,options); animations.push(a); return a; };
      startedAt=performance.now();
      clearTimeout(timer);timer=setTimeout(finish,duration);
      const zoom={duration,fill:'both'};
      animate(frame,frames,zoom);
      animate(document.body,[
        {backgroundColor:'#151a24'},
        {backgroundColor:'#151a24',offset:(dawnAt+130)/duration,easing:'ease-in-out'},
        {backgroundColor:'var(--bg)',offset:daylightAt/duration},
        {backgroundColor:'var(--bg)'}
      ],zoom);
      animate(stage,[{borderColor:'transparent'},{borderColor:'var(--line)'}],
        {delay:controlsAt,duration:duration-controlsAt,fill:'both'});
      animate(ident,[
        {transform:'translate(0,0) scale(1)'},
        {transform:'translate(0,0) scale(1)',offset:pullAt/duration,easing:ease},
        {transform:`translate(${rect.left+cx-vw/2}px,${rect.top+cy-vh/2}px) scale(${1/scale})`,offset:landAt/duration}
      ],zoom);
      animate(overlay,[{opacity:1},{opacity:1,offset:.82},{opacity:0}],{duration:1900,fill:'both'});
      animate(ident,[{opacity:1},{opacity:1,offset:.83},{opacity:0}],{duration:1810,fill:'both'});
      // Sample the actual wordmark, not a second, arbitrarily scaled font.
      // Leave the DOM text sharp and still once the grains reach the strokes.
      const box=heading.getBoundingClientRect(),style=getComputedStyle(heading);
      const c=particles.getContext('2d');
      if(c){
        const stencil=document.createElement('canvas'),s=stencil.getContext('2d');
        stencil.width=Math.ceil(box.width*2);stencil.height=Math.ceil(box.height*2);
        s.scale(2,2);s.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
        s.textBaseline='middle';s.textAlign='center';s.letterSpacing=style.letterSpacing;
        s.fillText(heading.textContent,(box.width+parseFloat(style.paddingLeft))/2,box.height*.512);
        const data=s.getImageData(0,0,stencil.width,stencil.height).data;
        const grains=[],step=Math.max(2,Math.round(parseFloat(style.fontSize)/13));
        for(let y=0;y<stencil.height;y+=step)for(let x=0;x<stencil.width;x+=step){
          if(data[4*(x+y*stencil.width)+3]<90)continue;
          const a=2*Math.PI*Math.random(),r=.1+.95*Math.random()**1.4;
          grains.push({x:box.left+x*.5,y:box.top+y*.5,dx:Math.cos(a)*vw*.50*r,dy:Math.sin(a)*vh*.47*r,
            shift:Math.random()*.22,size:.8+1.36*Math.random(),color:Math.random()<.1?'#f7cd9e':Math.random()<.47?'#a8c4ff':'#fcfeff'});
        }
        c.scale(dpr,dpr);
        const startTime=performance.now(),clamp=t=>Math.max(0,Math.min(1,t));
        function drawParticles(now){
          if(done)return;
          const t=(now-startTime)/1000;
          c.clearRect(0,0,vw,vh);
          if(t>1.76)return;
          for(const p of grains){
            const gather=clamp((t-p.shift)/.68),release=clamp((t-1.10-p.shift*.7)/.54);
            const radius=(1-gather)**2.35+release**1.7*.59;
            c.globalAlpha=(.34+.66*gather)*Math.max(clamp((1.03-t)*6),clamp(release*5))*clamp((1.76-t)*3.3);
            c.fillStyle=p.color;
            c.fillRect(p.x+radius*p.dx,p.y+radius*p.dy,p.size,p.size);
          }
          particleFrame=requestAnimationFrame(drawParticles);
        }
        drawParticles(startTime);
      }
      animate(heading,[{opacity:0},{opacity:1,offset:.29},{opacity:1,offset:.75},{opacity:0}],
        {delay:500,duration:1040,fill:'both'});
      animate(subheading,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none',offset:.43},{opacity:1,offset:.78},{opacity:0}],
        {delay:640,duration:850,fill:'both'});
      animate(skip,[{opacity:.82},{opacity:.82,offset:.9},{opacity:0}],{duration:revealAt,fill:'both'});
      animate(edgeBlur,[{opacity:0},{opacity:0,offset:pullAt/duration},{opacity:.6,offset:1580/duration},{opacity:0,offset:landAt/duration},{opacity:0}],zoom);
      const crop=`inset(${rect.top}px ${Math.max(0,vw-rect.right)}px ${Math.max(0,vh-rect.bottom)}px ${rect.left}px)`;
      animate(layer,[{clipPath:'inset(0px)'},{clipPath:'inset(0px)',offset:landAt/duration},{clipPath:crop,offset:revealAt/duration},{clipPath:crop}],{duration,fill:'both'});
      revealTimer=setTimeout(()=>{skip.hidden=true;restoreCanvas();},revealAt);
      for (const [i,tag] of document.querySelectorAll('#desk-hotspots .desk-hotspot').entries()){
        animate(tag,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],
          {delay:controlsAt+80+i*52,duration:410,easing:'ease-out',fill:'both'});
      }
      for (const el of document.querySelectorAll('header,.desk-heading,.desk-caption,.studio-tools,.studio-legend,#desk-stage > :not(canvas):not(.desk-intro-screen):not(.desk-intro-edge),.home-projects,footer')) {
        animate(el,[{opacity:0},{opacity:0,offset:controlsAt/duration},{opacity:1}],zoom);
      }
    }
  };
})();
