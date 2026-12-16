import {studioScreens} from './studio-screens.js';
import {porcelain,cutFlowers} from './studio-botany.js';
import {linenBreeze} from './studio-fabric.js';
import {skyVisitor} from './studio-visitor.js';
import {canopy} from './studio-canopy.js';
import {finishObjects,tableShadows,monitorY} from './studio-objects.js';
import {annotate,toolIcons} from './studio-index.js?v=20261216-overlay';
import {sceneDefaults,prepareLayout,applyLayout} from './scene-layout.js';
import * as THREE from './vendor/three.module.min.js';
import {sideLight,plaster as plasterFinish,oak,studioReflection} from './studio-light.js';
import {pinUp,captionedPrint} from './studio-prints.js';
import {loadWallImage} from './wall-image.js';

const stage=document.querySelector('#desk-stage');
const canvas=document.querySelector('#desk-canvas');
const loading=document.querySelector('#desk-loading');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const zh=()=>document.documentElement.lang==='zh-CN';
const say=(en,cn)=>zh()?cn:en;
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});}catch{
 window.deskIntro?.finish();stage.classList.add('has-error');loading.textContent=say('The 3D view is unavailable. Use the top navigation to explore.','当前设备无法显示三维场景，请使用顶部导航浏览。');
}
if(renderer) init().catch(error=>{console.error(error.stack);window.deskIntro?.finish();stage.classList.add('has-error');loading.hidden=false;loading.textContent=say('The desk could not load. All pages are available using the top navigation.','书桌暂时无法加载，你仍可使用顶部导航访问全部页面。');});

async function init(){
 const introAssets=[];
 // Begin decoding the views while geometry and material maps are prepared.
 const configRequest=fetch('/desk-config.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
 const defaultViews={day:'/images/window-editorial-city-day.webp',night:'/images/window-editorial-city-night.webp'};
 const studioViews=new Map();
 function loadView(src){
  if(studioViews.has(src))return studioViews.get(src);
  const image=new Image();
  image.src=src;
  const ready=image.decode().then(()=>image,()=>{studioViews.delete(src);return null;});
  if(!src.startsWith('data:'))studioViews.set(src,ready);
  return ready;
 }
 let customImage=null,storedMode;
 try{
  const saved=JSON.parse(localStorage.getItem('weiyi-window-illustrated-v1')||'null');
  storedMode=saved?.mood||localStorage.getItem('weiyi-theme');
  customImage=saved?.image||null;
 }catch{}
 function viewSource(mood){
  return customImage||config.windowImages?.[mood]||defaultViews[mood];
 }
 let config={};
 const viewsReady=configRequest.then(data=>{
  config=data||{};
  const mode=(storedMode||config.windowMood)==='night'?'night':'day';
  if(window.deskIntro?.active&&!customImage){
   introAssets.push(loadView(viewSource('night')).then(Boolean),loadView(viewSource('day')).then(Boolean));
  }else if(!customImage)loadView(viewSource(mode));
  return mode;
 });
 const trackIntroImage=image=>{
  if(!window.deskIntro?.active)return;
  introAssets.push(new Promise(resolve=>{
   image.addEventListener('load',()=>image.decode().then(()=>resolve(true),()=>resolve(false)),{once:true});
   image.addEventListener('error',()=>resolve(false),{once:true});
  }));
 };

 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0xffffff,1);
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(16,2,.1,90);
 camera.position.set(2.1,3.45,17);camera.lookAt(0,2.1,0);
 const ambient=new THREE.HemisphereLight(0xfff7ec,0xe4bc9a,1.5);scene.add(ambient);
 const sun=new THREE.DirectionalLight(0xfff3e4,2.05);sun.position.set(-8.96,8,-3.84);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;sun.shadow.normalBias=.008;sun.shadow.bias=-.00017;sun.shadow.radius=4.1;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
 const fill=new THREE.DirectionalLight(0xdce5ff,.65);fill.position.set(1,4,-6);scene.add(fill);
 const rim=new THREE.DirectionalLight('#fff6ed',.48);rim.position.set(4,1,3);scene.add(rim);
 const root=new THREE.Group();scene.add(root);
 const mat=(color,roughness=.65,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const white=mat('#ebe9e3'),edge=mat('#b8bdc6'),dark=mat('#27292a',.86),silver=mat('#777a7c',.48,.45),wood=mat('#c9bba3'),paper=mat('#e9e5dc',.94),violet=mat('#656b73'),glass=new THREE.MeshPhysicalMaterial({color:'#354049',roughness:.12,metalness:.3,clearcoat:1,clearcoatRoughness:.12});
 // Small bevels only on broad surfaces; slim structural members remain simple boxes.
 function beveledBox(w,h,d){const g=new THREE.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,n=g.attributes.normal;const sizes=[w,h,d],r=Math.min(.022,Math.min(w,h,d)*.22);for(let i=0;i<p.count;i++){const v=new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i));for(let a=0;a<3;a++){const half=sizes[a]/2,raw=v.getComponent(a);v.setComponent(a,Math.abs(raw)<half*.1?0:Math.sign(raw)*(Math.abs(raw)>half*.9?half:half-r));}const inner=new THREE.Vector3(...sizes.map((d,a)=>THREE.MathUtils.clamp(v.getComponent(a),-d/2+r,d/2-r)));const normal=v.clone().sub(inner).normalize();v.copy(inner).addScaledVector(normal,r);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,normal.x,normal.y,normal.z);}return g;}
 const box=(parent,w,h,d,x,y,z,m)=>{const major=w>.5&&Math.max(h,d)>.5;const o=new THREE.Mesh(major?beveledBox(w,h,d):new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const cyl=(parent,r1,r2,h,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,48),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const plane=(parent,w,h,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);parent.add(o);return o;};
 const texture=(draw,w=1024,h=640)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=renderer.capabilities.getMaxAnisotropy();return tx;};

 const light=sideLight(texture);
 scene.environment=studioReflection(texture);scene.environmentIntensity=.55;
 const uiFace=getComputedStyle(stage).getPropertyValue('--font-ui').trim()||'Arial, sans-serif';
 const screenDrawers=[];
 const slides=studioScreens({texture,uiFace,say,trackIntroImage,reduced});
 new MutationObserver(()=>screenDrawers.forEach(draw=>draw())).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','lang']});
 // Tiny shared surface maps add tactile response without high-resolution assets.
 const surfaceNoise=texture((ctx,w,h)=>{let seed=17;const im=ctx.createImageData(w,h);for(let i=0;i<im.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=120+(seed%17);im.data.set([v,v,v,255],i);}ctx.putImageData(im,0,0);},128,128);surfaceNoise.wrapS=surfaceNoise.wrapT=THREE.RepeatWrapping;surfaceNoise.repeat.set(12,8);
 const wallMat=mat('#ffffff',.98);
 wallMat.map=plasterFinish(texture);wallMat.bumpMap=surfaceNoise;wallMat.bumpScale=.012;
 const wall=plane(root,40,44,0,2,-2.65,wallMat);
 wall.receiveShadow=true;wall.raycast=()=>{};
 // Continue the plaster grain past the original frame in taller views.
 wallMat.map.wrapS=wallMat.map.wrapT=THREE.MirroredRepeatWrapping;
 wallMat.map.repeat.set(40/16,44/8);
 wallMat.map.offset.set((1-40/16)/2,(1-44/8)/2);
 // Broad, scattered light on the far left return. Feather the patch to zero
 // before its edges and avoid stamping simulated foliage on the plaster.
 const splash=texture((c,w,h)=>{
   const wash=c.createLinearGradient(0,0,w,0);
   for(const [at,a] of [[0,0],[.26,.85],[.52,1],[.82,.4],[1,0]])wash.addColorStop(at,'rgba(255,244,212,'+a+')');
   c.fillStyle=wash;c.fillRect(0,0,w,h);
   const fade=c.createLinearGradient(0,0,0,h);
   for(const [at,a] of [[0,0],[.12,1],[.85,1],[1,0]])fade.addColorStop(at,'rgba(255,255,255,'+a+')');
   c.globalCompositeOperation='destination-in';
   c.fillStyle=fade;c.fillRect(0,0,w,h);
   c.globalCompositeOperation='destination-out';
   c.filter='blur(12px)';
   c.transform(1,.58,.075,1,-5,-250);
   c.fillStyle='#111';
   for(const x of [152,427,702])c.fillRect(x,-300,45,h*2);
   for(const y of [68,515,962,1409])c.fillRect(-200,y,w*2,59);
 },800,1400);
 const sunPatch=plane(wall,4.75,8.3,-6.7,0,.009,new THREE.MeshBasicMaterial({map:splash,toneMapped:false,transparent:true,depthWrite:false,opacity:0}));
 sunPatch.raycast=()=>{};
 paper.bumpMap=surfaceNoise;paper.bumpScale=.003;silver.roughness=.38;silver.metalness=.55;dark.roughness=.62;

 // A 2.40 × .88 m worktop, .74 m above the floor (one scene unit ≈ 194 mm).
 const grain=oak(texture);
 const ash=new THREE.MeshStandardMaterial({map:grain,roughness:.59,bumpMap:grain,bumpScale:.004});
 const joinery=mat('#97623d'),steel=mat('#424845',.52,.18),birch=mat('#d9b68e');
 const worktop=box(root,12.36,.133,4.55,0,.0535,0,ash);
 const veneer=ash.clone();veneer.map=grain.clone();veneer.map.repeat.set(1,.07);veneer.map.offset.y=.63;
 veneer.color.set('#e1c6ab');veneer.bumpMap=null;
 box(root,12.35,.127,.009,0,.053,2.276,veneer);
 box(root,12.3,.021,4.49,0,-.022,0,joinery);
 // A thin apron and tapered legs leave the knee space open.
 box(root,10.52,.105,.096,0,-.072,-1.56,joinery);
 for(const x of [-5.2,5.2]){
  box(root,.118,.105,3.24,x,-.072,0,joinery);
  for(const z of [-1.56,1.56]){
   const leg=cyl(root,.107,.074,3.65,x-Math.sign(x)*.084,-1.875,z+Math.sign(z)*.091,joinery);
   leg.rotation.z=Math.sign(x)*.046;
   leg.rotation.x=-Math.sign(z)*.05;
  }
 }
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(16.6,16.36),new THREE.ShadowMaterial({opacity:.16}));ground.rotation.x=-Math.PI/2;ground.position.y=-3.688;ground.receiveShadow=true;scene.add(ground);
 const occlusion=texture((ctx,w,h)=>{const grad=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);grad.addColorStop(0,'rgba(62,32,11,.63)');grad.addColorStop(.45,'rgba(65,35,14,.29)');grad.addColorStop(1,'rgba(47,55,68,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);},64,64);
 function contact(parent,x,z,w,d,y=.126){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:occlusion,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.raycast=()=>{};parent.add(o);}

 // Reuse one keycap geometry for both keyboards.
 function keys(parent,rows,cols,pitch,x,y,z,color){
  const caps=new THREE.InstancedMesh(beveledBox(pitch*.88,.026,pitch*.86),color,rows*cols);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)
   caps.setMatrixAt(r*cols+c,new THREE.Matrix4().makeTranslation(x+c*pitch,y,z+r*pitch));
  caps.receiveShadow=true;parent.add(caps);
  const width=pitch*cols,depth=pitch*rows;
  const legends=texture((c,w,h)=>{
   const symbols=cols===13?['1234567890–+=','QWERTYUIOP[]\\','ASDFGHJKL;:  ','ZXCVBNM,./   ']:['1234567890–','QWERTYUIOP[','ASDFGHJKL;:','ZXCVBNM,./ '];
   c.fillStyle=cols===13?'#47423a':'#e5e1d7';
   c.textAlign='center';c.textBaseline='middle';c.font='24px '+uiFace;
   for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)
    c.fillText(symbols[i][j],j*64+32,i*64+32);
  },cols*64,rows*64);
  const legend=plane(parent,width,depth,x+width/2-pitch/2,y+.014,z+depth/2-pitch/2,new THREE.MeshBasicMaterial({map:legends,transparent:true,depthWrite:false}));
  legend.rotation.x=-Math.PI/2;
 }
 const felt=mat('#414844',.98);felt.bumpMap=surfaceNoise;felt.bumpScale=.003;
 box(root,2.65,.022,1.36,1.39,.133,.38,felt);
 box(root,1.76,.058,.72,1.07,.174,.42,silver);
 keys(root,4,13,.13,.29,.213,.208,white);
 box(root,.72,.027,.105,1.07,.213,.736,white);
 const mouseShell=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),white);
 mouseShell.scale.set(.165,.104,.265);mouseShell.position.set(2.29,.167,.41);mouseShell.castShadow=true;root.add(mouseShell);
 box(root,.024,.019,.105,2.29,.268,.356,steel);
 contact(root,2.29,.41,.54,.7,.146);
 // Studio monographs, linen spines and a ceramic pencil cup.
 const ink=mat('#384755'),clay=mat('#b95031');
 const volumes=[['#93897c','Architecture','建筑'],['#c4c7bf','Technology','科技'],['#d3c5ad','Social Psychology','社会心理学']];
 for(const [i,[shade,en,cn]] of volumes.entries()){
  const color=mat(shade,.89);color.bumpMap=surfaceNoise;color.bumpScale=.003;
  const book=new THREE.Group();root.add(book);book.position.set(-3.29,.199+i*.158,-.88);book.rotation.y=[.065,-.04,.11][i];
  const w=1.68-i*.13;
  box(book,w-.04,.122,1.01,0,0,0,paper);
  for(const side of [-1,1])box(book,w,.018,1.06,0,side*.07,0,color);
  box(book,w,.15,.045,0,0,.512,color);
  const label=texture(()=>{},768,76);
  function lettering(){
   const c=label.image.getContext('2d');
   c.fillStyle=shade;c.fillRect(0,0,768,76);c.fillStyle=i?'#59584e':'#f2eee4';
   c.fillRect(32,14,3,48);c.font='500 39px '+uiFace;c.fillText(say(en,cn),60,51);
   c.font='25px '+uiFace;c.fillText('0'+(i+1),698,47);
   label.needsUpdate=true;
  }
  screenDrawers.push(lettering);lettering();
  plane(book,w-.01,.145,0,0,.536,new THREE.MeshStandardMaterial({map:label,roughness:.88}));
 }

 cyl(root,.226,.195,.50,-1.67,.376,-1.13,white);
 cyl(root,.201,.201,.01,-1.67,.627,-1.13,joinery);
 for(let i=0;i<7;i++){
  const a=i*2.4,h=.52+.16*Math.sin(i*13);
  const pencil=new THREE.Group();root.add(pencil);pencil.position.set(-1.67+.105*Math.cos(a),.61,-1.13+.105*Math.sin(a));
  pencil.rotation.z=-.26*Math.cos(a);pencil.rotation.x=.25*Math.sin(a);
  cyl(pencil,.026,.026,h,0,h/2,0,[ink,clay,birch][i%3]);
  cyl(pencil,.004,.026,.094,0,h+.047,0,birch);
 }
 const objects=[];const hotbox=document.querySelector('#desk-hotspots');
 function item(key,n,en,cn,url,x,z,anchor){const g=new THREE.Group();g.position.set(x,.13,z);g.userData={key,n,en,cn,url,anchor:new THREE.Vector3(...anchor),baseY:.13};root.add(g);const a=document.createElement('a');a.className='desk-hotspot'+(['laptop','monitor'].includes(key)?' desk-hotspot-primary':'');a.href=url;a.innerHTML=`<span class="spot-number">${n}</span><span class="spot-label" data-en="${en}" data-zh="${cn}">${say(en,cn)}</span><span class="spot-arrow" aria-hidden="true">→</span>`;a.setAttribute('aria-label',say(en,cn));hotbox.append(a);g.userData.el=a;objects.push(g);a.addEventListener('mouseenter',()=>setHover(g));a.addEventListener('mouseleave',()=>setHover(null));a.addEventListener('focus',()=>setHover(g));a.addEventListener('blur',()=>setHover(null));return g;}
 const laptop=item('laptop','02','Writing','写作','/writing/',-1.31,.70,[-.95,1.48,0]);laptop.scale.setScalar(1.20);laptop.rotation.y=0;
 box(laptop,1.72,.085,1.2,0,.05,0,silver);box(laptop,1.58,.018,.63,0,.10,-.19,dark);
 keys(laptop,4,11,.135,-.67,.117,-.41,steel);
 box(laptop,.54,.018,.27,0,.104,.34,edge);
 const lid=new THREE.Group();lid.position.set(0,.10,-.55);lid.rotation.x=-.18;laptop.add(lid);
 box(lid,1.74,1.1,.065,0,.53,0,silver);box(lid,1.65,1.01,.02,0,.53,.045,dark);
 const laptopScreen=plane(lid,1.53,.89,0,.53,.06,new THREE.MeshBasicMaterial({toneMapped:false,map:slides.laptop.map}));
 laptopScreen.userData.slides=slides.laptop;
 const monitor=item('monitor','01','Projects','项目','/projects/',1.015,-1.05,[0,monitorY+.723,.078]);
 monitor.scale.setScalar(1.4);
 const standHeight=monitorY-.68;
 box(monitor,1.02,.06,.7,0,.035,.05,silver);
 box(monitor,.19,standHeight,.15,0,.04+standHeight/2,-.06,silver);
 box(monitor,2.45,1.47,.13,0,monitorY,0,dark);
 const monitorScreen=plane(monitor,2.37,1.39,0,monitorY,.074,new THREE.MeshBasicMaterial({toneMapped:false,map:slides.monitor.map}));
 monitorScreen.userData.slides=slides.monitor;

 const cameraBody=mat('#202223',.88);const photo=item('camera','03','Photography','摄影','/other-work/photography/',-4.35,1.05,[.05,1.15,.2]);photo.scale.setScalar(.825);photo.rotation.y=.24;
 box(photo,1.04,.58,.42,0,.34,0,cameraBody);box(photo,1.05,.12,.43,0,.64,0,silver);box(photo,.35,.17,.33,-.06,.74,-.015,cameraBody);
 let lens=cyl(photo,.26,.28,.41,.14,.35,.37,cameraBody);lens.rotation.x=Math.PI/2;
 lens=cyl(photo,.21,.21,.03,.14,.35,.59,silver);lens.rotation.x=Math.PI/2;
 lens=cyl(photo,.175,.175,.035,.14,.35,.612,glass);lens.rotation.x=Math.PI/2;
 cyl(photo,.09,.09,.035,.34,.726,-.03,cameraBody);box(photo,.18,.045,.17,-.34,.73,.03,violet);
 const knurl=mat('#494844',.68,.32),chrome=mat('#b6afa1',.32,.44);
 for(const z of [.235,.31,.35,.39,.43,.47,.51,.557]){
  const ring=cyl(photo,.274,.274,.014,.14,.35,z,z===.235||z===.557?chrome:knurl);
  ring.rotation.x=Math.PI/2;
 }
 box(photo,.21,.49,.16,-.415,.34,.208,knurl);
 box(photo,.215,.105,.038,-.066,.742,.16,glass);
 cyl(photo,.105,.105,.047,-.36,.73,-.012,chrome);
 cyl(photo,.048,.048,.035,-.36,.77,-.012,cameraBody);
 const glint=cyl(photo,.045,.045,.009,.085,.416,.634,mat('#688695',.16,.5));glint.rotation.x=Math.PI/2;

 const model=item('model','05','Models','模型','/other-work/models/',4.39,.99,[.65,1.96,0]);model.scale.setScalar(.86);model.rotation.y=-.24;model.position.y=.1673;
 const plaster=mat('#dbd2be',.86);box(model,1.9,.035,1.34,0,.02,0,mat('#bbae96'));
 // Dom-ino frame. Stair and figure share this local scale in finishObjects.
 for(const x of [-.64,0,.64])for(const z of [-.38,.38]){box(model,.17,.07,.17,x,.0725,z,plaster);box(model,.05,1.24,.05,x,.74,z,plaster);}
 for(const y of [.12])box(model,1.76,.045,1.14,0,y,0,plaster);
 const cv=item('paper','06','CV','履历','/cv/',-2.95,1.61,[.32,.52,.2]);cv.rotation.y=-.12;
 for(let i=0;i<3;i++){const p=box(cv,.82,.012,1.15,i%2*.028,.013+i*.015,i%3*.014,paper);p.rotation.y=(i-3)*.025;}
 const paperTexture=texture((ctx,w,h)=>{ctx.fillStyle='#e9e5dc';ctx.fillRect(0,0,w,h);ctx.fillStyle='#2d2d2d';ctx.font='48px '+uiFace;ctx.fillText('WEIYI WANG',70,110);ctx.font='27px '+uiFace;ctx.fillText('Curriculum Vitae',70,164);ctx.fillStyle='#888';for(let y=240;y<560;y+=48)ctx.fillRect(70,y,y%96===0?680:840,6);},1024,720);
 const topPage=plane(cv,.78,1.11,0,.06,0,new THREE.MeshStandardMaterial({map:paperTexture,roughness:.88}));topPage.receiveShadow=true;topPage.rotation.x=-Math.PI/2;
 box(cv,.05,.027,.19,-.28,.073,-.43,mat('#5930f5'));

 // Exhibition ticket shares the desk's raycasting and accessible hotspot navigation.
 const ticket=item('ticket','07','Exhibition','展览','/exhibition/',2.55,1.55,[.22,.68,.56]);ticket.rotation.y=.18;
 const ticketTex=texture((ctx,w,h)=>{
  ctx.fillStyle='#303b43';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#92839b';ctx.fillRect(0,0,22,h);
  ctx.strokeStyle='#9b958c';ctx.lineWidth=2;ctx.setLineDash([8,9]);ctx.beginPath();ctx.moveTo(w*.76,18);ctx.lineTo(w*.76,h-18);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#eee8db';ctx.font='42px '+uiFace;ctx.fillText('EXHIBITION',48,100);
  ctx.font='18px '+uiFace;ctx.fillText('WEIYI WANG',50,148);
  ctx.font='14px '+uiFace;ctx.fillText('ADMIT ONE',50,224);
  for(let i=0;i<25;i++)ctx.fillRect(w*.81+(i%9)*8,40+Math.floor(i/9)*62,2+i%3,46);
 },640,280);
 box(ticket,1.55,.018,.85,0,.015,0,dark);
 const ticketFace=plane(ticket,1.55,.85,0,.026,0,new THREE.MeshStandardMaterial({map:ticketTex,roughness:.72}));ticketFace.receiveShadow=true;ticketFace.rotation.x=-Math.PI/2;


 // Small framed portrait: the sixth navigation object, using the existing picking system.
 const about=item('about','04','About','关于','/about/',3.15,-.52,[.36,1.24,.08]);about.rotation.y=-.055;const frameFace=new THREE.Group();frameFace.rotation.x=-.16;about.add(frameFace);
 const frameMat=mat('#875934',.77);box(frameFace,.70,.96,.085,0,.50,0,frameMat);box(frameFace,.61,.87,.025,0,.50,.055,paper);
 const portraitMat=mat('#c6c8c8',.72);plane(frameFace,.53,.77,0,.50,.072,portraitMat).receiveShadow=true;
 introAssets.push(new THREE.TextureLoader().loadAsync('/images/about-portrait-20261006.webp').then(tx=>{tx.colorSpace=THREE.SRGBColorSpace;const target=.53/.77,ratio=tx.image.width/tx.image.height;if(ratio>target){tx.repeat.x=target/ratio;tx.offset.x=(1-tx.repeat.x)/2;}else{tx.repeat.y=ratio/target;tx.offset.y=(1-tx.repeat.y)/2;}portraitMat.map=tx;portraitMat.color.set('#ffffff');portraitMat.needsUpdate=true;return true;},()=>false));
 const support=box(about,.055,.64,.06,0,.30,-.27,frameMat);support.rotation.x=-.42;
 // Supporting objects: procedural, replaceable independently of navigation groups.
 // Desktop arrangement: choose a species without replacing site content.
 const bouquet=new THREE.Group();bouquet.position.set(-5.35,.121,-.65);bouquet.scale.setScalar(1.03);bouquet.userData.action='flowers';root.add(bouquet);
 porcelain(bouquet,texture);
 const blooms=new THREE.Group();bouquet.add(blooms);
 function arrangeFlowers(kind){
  cutFlowers(blooms,kind);
  document.querySelectorAll('[data-flower]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.flower===kind)));
 }
 let flowerChoice='poppy';try{flowerChoice=localStorage.getItem('weiyi-flowers')||'poppy';}catch{}arrangeFlowers(['tulip','daisy','poppy'].includes(flowerChoice)?flowerChoice:'tulip');
 const flowerDialog=document.querySelector('#flower-dialog');document.querySelector('#edit-flowers').addEventListener('click',()=>flowerDialog.showModal());
 document.querySelectorAll('[data-flower]').forEach(b=>b.addEventListener('click',()=>{arrangeFlowers(b.dataset.flower);blooms.traverse(light.apply);try{localStorage.setItem('weiyi-flowers',b.dataset.flower);}catch{}document.querySelector('#flower-status').textContent=say('Arrangement updated.','插花已更新。');}));
 // The shade is a reflector with a shallow opal diffuser. Its emissive finish
 // and the light it throws share one dimmer but have different response curves.
 const lampMetal=mat('#534536',.38,.61),lampShade=mat('#dfa12c',.46,.16);
 const lamp=new THREE.Group();lamp.position.set(5.72,.123,-1.4);root.add(lamp);
 lamp.userData.action='lamp';
 cyl(lamp,.3,.33,.07,0,.04,0,lampMetal);
 const stem=cyl(lamp,.032,.035,2.2,0,1.1,0,lampMetal);
 stem.castShadow=false;
 const shade=new THREE.Mesh(new THREE.SphereGeometry(.515,56,32,0,Math.PI*2,0,Math.PI/2),lampShade);
 shade.position.set(0,2.2,0);shade.castShadow=true;shade.receiveShadow=true;lamp.add(shade);
 lampShade.emissive.set('#ffb244');
 lampShade.emissiveMap=texture((ctx,w,h)=>{
   const g=ctx.createLinearGradient(0,0,0,h);
   for(const [at,color] of [[0,'#1d1d1d'],[.52,'#434343'],[.86,'#acacac'],[1,'#fdfdfd']])g.addColorStop(at,color);
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 },8,128);
 const opal=mat('#fff6d4',.74);opal.emissive.set('#ffcf85');
 const diffuser=cyl(lamp,.508,.49,.032,0,2.174,0,opal);
 diffuser.castShadow=false;
 const lampLight=new THREE.SpotLight('#ffd19a',0,6.7,1.32,.66,2);
 lampLight.position.set(0,2.148,0);
 lampLight.target.position.set(-.87,0,1.03);
 lampLight.castShadow=true;
 lampLight.shadow.mapSize.set(1024,1024);
 Object.assign(lampLight.shadow,{bias:-.00024,normalBias:.009,radius:3.5});
 lampLight.shadow.camera.near=.28;
 lamp.add(lampLight,lampLight.target);
 // A weaker, broad secondary reflection off the timber reaches above the rim.
 const bounce=new THREE.PointLight('#ffbe7a',0,4.6,1.65);
 bounce.position.set(-.33,.89,.59);lamp.add(bounce);
 // Soft spill through the opal rim lifts the wall and the shade's underside.
 const spill=new THREE.PointLight('#ffce86',0,3.9,1.45);
 spill.position.set(0,2.07,-.05);lamp.add(spill);
 stem.receiveShadow=false;
 // A narrow highlight along the metal support reflects the diffuser above.
 const stemFinish=stem.material=lampMetal.clone();
 stemFinish.emissive.set('#ffb561');
 stemFinish.emissiveMap=texture((c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   for(const [at,col] of [[0,'#fff'],[.2,'#999'],[.72,'#161616'],[1,'#060606']])g.addColorStop(at,col);
   c.fillStyle=g;c.fillRect(0,0,w,h);
 },8,128);
 // Local lens bloom is limited to the luminous rim. The shade occludes its top.
 const bloom=new THREE.Sprite(new THREE.SpriteMaterial({
  map:texture((c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    for(const [t,a] of [[0,.53],[.4,.27],[.64,.086],[1,0]])g.addColorStop(t,'rgba(255,194,97,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  },128,128),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,toneMapped:false
 }));
 bloom.position.set(0,2.141,.19);bloom.scale.set(1.66,.55,1);
 bloom.raycast=()=>{};lamp.add(bloom);

 // Small studio details remain subordinate to the five navigation objects.
 // A freestanding window makes the view editable without building an entire room.
 const windowGroup=new THREE.Group();windowGroup.position.set(0,3.145,-2.62);root.add(windowGroup);
 const viewMat=new THREE.MeshBasicMaterial({color:'#dce8ed',toneMapped:false,transparent:true});
 const windowPlane=plane(windowGroup,6.4,3.3,0,0,0,viewMat);
 const transitionMat=new THREE.MeshBasicMaterial({toneMapped:false,transparent:true,opacity:0,depthWrite:false});const transitionPane=plane(windowGroup,6.4,3.3,0,0,.003,transitionMat);transitionPane.raycast=()=>{};
 let showCanopy=false;
 const reflectionTex=texture((ctx,w,h)=>{const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(233,240,249,.10)');g.addColorStop(.3,'rgba(233,240,249,.015)');g.addColorStop(.62,'rgba(233,240,249,.045)');g.addColorStop(1,'rgba(233,240,249,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);},128,64);const reflection=plane(windowGroup,6.4,3.3,0,0,.008,new THREE.MeshBasicMaterial({map:reflectionTex,transparent:true,depthWrite:false}));reflection.raycast=()=>{};

 const windowFrame=mat('#75695a',.67);
 const trim=mat('#d3c7ae',.7),bronze=mat('#90744b',.43,.36);
 for(const side of [-1,1]){
  box(windowGroup,.097,3.44,.41,side*3.16,0,.17,trim);
  box(windowGroup,6.4,.085,.40,0,side*1.628,.16,trim);
  box(windowGroup,.025,3.22,.036,side*.054,0,.145,trim);
  box(windowGroup,3.09,.037,.07,side*1.59,1.05,.09,windowFrame);
  const latch=box(windowGroup,.14,.036,.046,side*.081,-.26,.195,bronze);latch.rotation.z=side*.15;
 }
 box(windowGroup,6.94,.089,.76,0,-1.707,.26,ash);
 box(windowGroup,6.66,.105,.33,0,-1.806,.09,trim);
 const shadeTex=texture((c,w,h)=>{
  const fade=c.createLinearGradient(0,0,0,h);
  fade.addColorStop(0,'rgba(34,46,53,.22)');fade.addColorStop(.22,'rgba(255,250,235,.03)');
  fade.addColorStop(.73,'rgba(250,243,220,.02)');fade.addColorStop(1,'rgba(45,51,45,.26)');
  c.fillStyle=fade;c.fillRect(0,0,w,h);
 },64,256);
 const glazing=plane(windowGroup,6.4,3.3,0,0,.016,new THREE.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false}));
 glazing.raycast=()=>{};

 for(const x of [-3.25,3.25])box(windowGroup,.10,3.5,.13,x,0,.08,windowFrame);
 for(const y of [-1.7,1.7])box(windowGroup,6.6,.10,.13,0,y,.08,windowFrame);
 box(windowGroup,.065,3.4,.13,0,0,.1,windowFrame);box(windowGroup,6.8,.08,1.06,0,-1.78,.414,windowFrame);

 // Gathered linen curtains, with real folds and a soft uneven hem.
 const curtains=[],rings={1:[],[-1]:[]};
 for(const side of [-1,1]){
  for(let n=0;n<7;n++){
   const loop=new THREE.Mesh(new THREE.TorusGeometry(.055,.011,6,18),bronze);
   loop.rotation.y=Math.PI/2;loop.position.set(side*(2.72+n*.132),1.88,.477);windowGroup.add(loop);rings[side].push(loop);
  }
  cyl(windowGroup,.057,.057,.09,side*3.79,1.88,.477,bronze).rotation.z=Math.PI/2;
 }
 const weave=texture((c,w,h)=>{
   c.fillStyle='#ffffff';c.fillRect(0,0,w,h);
   c.fillStyle='rgba(103,69,39,.11)';
   for(let x=0;x<w;x+=3)c.fillRect(x,0,1,h);
   for(let y=0;y<h;y+=4)c.fillRect(0,y,w,1);
   c.fillStyle='rgba(112,74,42,.18)';
   for(const x of [2,w-9])c.fillRect(x,0,7,h);
   for(const y of [25,31,h-28,h-22])c.fillRect(0,y,w,2);
 },384,1024);
 const linen=new THREE.MeshStandardMaterial({color:'#7c8794',roughness:.96,transparent:true,map:weave,opacity:.59,depthWrite:false,vertexColors:true,side:THREE.DoubleSide,bumpMap:surfaceNoise,bumpScale:.005});
 for(const side of [-1,1]){
  const geo=new THREE.PlaneGeometry(.92,3.27,60,32);
  geo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3),3));
  const curtain=new THREE.Mesh(geo,linen);
  curtain.renderOrder=3;curtain.scale.y=1.083;curtain.position.set(side*3.06,.056,.49);
  curtain.receiveShadow=true;windowGroup.add(curtain);
  curtain.userData={action:'curtain',rings:rings[side]};
  curtains.push(curtain);}
 const rod=cyl(windowGroup,.021,.021,7.6,0,1.88,.477,bronze);rod.rotation.z=Math.PI/2;
 // A small editable windowsill plant; only a handful of leaves.
 const sillPlant=new THREE.Group();sillPlant.position.set(-2.16,-1.74,.741);sillPlant.scale.setScalar(1.18);windowGroup.add(sillPlant);sillPlant.userData.action='plant';
 cyl(sillPlant,.14,.105,.24,0,.12,0,mat('#e6dfd1'));cyl(sillPlant,.12,.12,.01,0,.24,0,mat('#665d4b'));
 const foliage=new THREE.Group();sillPlant.add(foliage);const foliageMat=mat('#65804d');
 const stripes=texture((ctx,w,h)=>{
  ctx.fillStyle='#e6ecca';ctx.fillRect(0,0,w,h);
  for(let i=0;i<12;i++){
   ctx.fillStyle='#788669';ctx.fillRect(i*16,0,4,h);
   ctx.fillStyle='#fff7cf';
   for(let k=0;k<8;k++)ctx.fillRect(i*16+7,k*21+(i%2)*10,3,4);
  }
 },192,168);
 foliageMat.map=stripes;
 cyl(sillPlant,.148,.145,.032,0,.223,0,paper);cyl(sillPlant,.155,.149,.021,0,.012,0,joinery);
 for(let i=0;i<7;i++){const a=i*2.4,h=.28+(i%3)*.11;const stem=cyl(foliage,.005,.005,h,Math.cos(a)*.045,.24+h/2,Math.sin(a)*.045,foliageMat);const leaf=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),foliageMat);leaf.scale.set(.071,.134,.054);leaf.position.set(Math.cos(a)*.11,.24+h,Math.sin(a)*.1);leaf.rotation.set(.35,a,Math.sin(a)*.65);leaf.castShadow=true;foliage.add(leaf);}
 function plantMode(mode){sillPlant.visible=mode!=='none';foliage.scale.set(1,mode==='compact'?.65:1,1);document.querySelectorAll('[data-plant]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.plant===mode)));}
 let plantChoice='leafy';try{plantChoice=localStorage.getItem('weiyi-plant')||'leafy';}catch{}plantMode(plantChoice);document.querySelector('#edit-plant').hidden=true;
 const plantDialog=document.querySelector('#plant-dialog');document.querySelector('#edit-plant').addEventListener('click',()=>plantDialog.showModal());document.querySelectorAll('[data-plant]').forEach(b=>b.addEventListener('click',()=>{plantMode(b.dataset.plant);try{localStorage.setItem('weiyi-plant',b.dataset.plant);}catch{}}));

 // Editable lightweight wall notes, persisted locally.
 const noteDialog=document.createElement('dialog');noteDialog.className='wall-note-dialog';noteDialog.innerHTML='<form method="dialog"><button class="note-close" aria-label="Close / 关闭">×</button></form><h2><span data-en="Wall notes" data-zh="墙上便签">Wall notes</span></h2><label><span data-en="Note" data-zh="便签">Note</span><select><option value="0">01</option><option value="1">02</option><option value="2">03</option></select></label><label><span data-en="Text" data-zh="文字">Text</span><textarea maxlength="140" rows="4"></textarea></label><label><span data-en="Image" data-zh="贴画图片">Image</span><input type="file" accept="image/jpeg,image/png,image/webp"></label><p class="note-help"><span data-en="Saved in this browser only." data-zh="仅保存在当前浏览器。">Saved in this browser only.</span></p><button type="button" class="note-save"><span data-en="Save" data-zh="保存">Save</span></button> <button type="button" class="note-clear"><span data-en="Remove image" data-zh="移除图片">Remove image</span></button><p class="note-status" role="status"></p>';document.body.append(noteDialog);
 const prototypePrint='/images/bamor/prototype-deployment.webp';
 const notes=[
  {text:'',image:prototypePrint,project:'bamor'},
  {text:'',image:'/images/generic-traditional/cover.webp',project:'generic-traditional'},
  {text:'',image:'/images/digital-flora/cover.webp',project:'digital-flora'}
 ];
 // Earlier versions saved all three sheets even when only one was edited.
 // Upgrade untouched defaults without discarding a visitor's own photos or notes.
 try{
  const saved=JSON.parse(localStorage.getItem('weiyi-wall-notes-20261006'));
  if(Array.isArray(saved)&&saved.length===notes.length)saved.forEach((n,i)=>{
   if(!n||(!n.image&&['A thought in progress.','Look a little closer.','Things to try.'].includes(n.text)))return;
   if(!n.text){
    if(i===0&&n.image==='/images/rural-plug-in/cover.webp'&&n.project==='rural-plug-in')return;
    if(i===1&&n.image==='/images/moon-village/cover.webp'&&n.project==='moon-village')return;
    if(i===2&&!n.project&&(!n.image||n.image==='/images/models/generic-traditional-slide-0.webp'))return;
   }
   notes[i]=n;
  });
 }catch{}
 let wallProjects=[];try{const response=await fetch('/wall-projects.json');if(response.ok)wallProjects=await response.json();}catch{}
 const bamor=wallProjects.find(p=>p.slug==='bamor');
 if(bamor&&!bamor.images.some(im=>im.src===prototypePrint)){
  bamor.images.push({src:prototypePrint,label:'Prototype and Deployment'});
 }
 notes.forEach(n=>{if(!n.project&&n.image==='/images/memory-museum/drawing-1.webp')n.project='memory-museum';if(!n.project&&n.image==='/images/digital-flora/cover.webp')n.project='digital-flora';});
 const projectControls=document.createElement('div');projectControls.className='wall-project-controls';projectControls.innerHTML='<label><span data-en="Linked project" data-zh="关联项目">Linked project</span><select class="wall-project-select"></select></label><label><span data-en="Project image" data-zh="项目图片">Project image</span><select class="wall-image-select"></select></label><img class="wall-image-preview" alt="Selected wall image"><a class="wall-project-preview" target="_blank" rel="noopener"><span data-en="Open project ↗︎" data-zh="打开项目 ↗︎">Open project ↗︎</span></a>';
 noteDialog.querySelector('textarea').parentElement.before(projectControls);
 const projectSelect=projectControls.querySelector('.wall-project-select'),imageSelect=projectControls.querySelector('.wall-image-select'),imagePreview=projectControls.querySelector('img'),projectPreview=projectControls.querySelector('a');
 let pendingWallImage=null;
 function refreshProjectChoices(){const value=projectSelect.value;projectSelect.replaceChildren(new Option(say('No project link','不关联项目'),''),...wallProjects.map(p=>new Option(p.name,p.slug)));projectSelect.value=value;}
 function refreshWallImages(src){const p=wallProjects.find(p=>p.slug===projectSelect.value);imageSelect.replaceChildren();if(src&&!p?.images.some(im=>im.src===src))imageSelect.add(new Option(say('Current image','当前图片'),src));for(const im of p?.images||[])imageSelect.add(new Option(im.label,im.src));imageSelect.disabled=!imageSelect.options.length;if(src&&Array.from(imageSelect.options).some(o=>o.value===src))imageSelect.value=src;pendingWallImage=imageSelect.value||src||null;imagePreview.hidden=!pendingWallImage;if(pendingWallImage)imagePreview.src=pendingWallImage;projectPreview.hidden=!p;if(p)projectPreview.href=p.url;}
 function syncWallEditor(){refreshProjectChoices();projectSelect.value=notes[editingNote].project||'';refreshWallImages(notes[editingNote].image);}
 projectSelect.addEventListener('change',()=>refreshWallImages(wallProjects.find(p=>p.slug===projectSelect.value)?.images[0]?.src||notes[editingNote].image));
 imageSelect.addEventListener('change',()=>{pendingWallImage=imageSelect.value;imagePreview.src=pendingWallImage;imagePreview.hidden=false;});
 const noteMeshes=pinUp(root,texture);let editingNote=0;const noteInput=noteDialog.querySelector('textarea'),noteStatus=noteDialog.querySelector('.note-status');
 function paintNote(i){const entry=notes[i],mesh=noteMeshes[i],ratio=mesh.geometry.parameters.width/mesh.geometry.parameters.height;const tx=texture((ctx,w,h)=>{ctx.fillStyle=i===2?'#e5dfc8':'#ece9e1';ctx.fillRect(0,0,w,h);ctx.fillStyle='#55534e';ctx.font=(i===2?'54px':'32px')+' '+uiFace;const words=(entry.text||'').split(/\s+/);let line='',y=85;for(const word of words){const next=line?line+' '+word:word;if(ctx.measureText(next).width>w-70&&line){ctx.fillText(line,35,y);line=word;y+=(i===2?64:42);}else line=next;}ctx.fillText(line,35,y);},Math.round(512*ratio),512);mesh.material.map?.dispose();mesh.material.map=tx;mesh.material.needsUpdate=true;if(entry.image){
 const src=entry.image;
 const painted=loadWallImage(src).then(img=>{
  // An older load must never overwrite an edited note or disposed texture.
  if(notes[i].image!==src||mesh.material.map!==tx)return true;
  captionedPrint(tx.image.getContext('2d'),img,i,entry,wallProjects,uiFace);
  tx.needsUpdate=true;mesh.material.needsUpdate=true;return true;
 }).catch(()=>false);
 if(window.deskIntro?.active)introAssets.push(painted);
 }}
 function openNote(i){editingNote=i;noteDialog.querySelector('select').value=String(i);noteInput.value=notes[i].text||'';noteStatus.textContent='';syncWallEditor();noteDialog.showModal();}
 noteDialog.querySelector('select').addEventListener('change',e=>{editingNote=Number(e.target.value);noteInput.value=notes[editingNote].text||'';noteStatus.textContent='';syncWallEditor();});
 function localizeNotes(){noteDialog.querySelectorAll('[data-en][data-zh]').forEach(el=>el.textContent=say(el.dataset.en,el.dataset.zh));}localizeNotes();new MutationObserver(localizeNotes).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 function saveNotes(){try{localStorage.setItem('weiyi-wall-notes-20261006',JSON.stringify(notes));noteStatus.textContent=say('Saved in this browser.','已保存在当前浏览器。');}catch{noteStatus.textContent=say('Preview updated; browser storage is full.','预览已更新，但浏览器存储空间不足。');}}
 noteMeshes.forEach((_,i)=>paintNote(i));
 noteDialog.querySelector('.note-save').addEventListener('click',()=>{notes[editingNote].text=noteInput.value;notes[editingNote].project=projectSelect.value||null;notes[editingNote].image=pendingWallImage;paintNote(editingNote);saveNotes();});
 noteDialog.querySelector('.note-clear').addEventListener('click',()=>{notes[editingNote].image=null;pendingWallImage=null;paintNote(editingNote);saveNotes();syncWallEditor();});
 noteDialog.querySelector('input').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10000000){noteStatus.textContent=say('Choose JPG / PNG / WebP under 10 MB.','请选择小于 10 MB 的 JPG、PNG 或 WebP。');return;}const index=editingNote,url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=c.height=384;const ctx=c.getContext('2d'),side=Math.min(im.width,im.height);ctx.drawImage(im,(im.width-side)/2,(im.height-side)/2,side,side,0,0,384,384);notes[index].image=c.toDataURL('image/jpeg',.85);paintNote(index);saveNotes();syncWallEditor();}catch{noteStatus.textContent=say('Could not open image.','无法读取图片。');}finally{URL.revokeObjectURL(url);e.target.value='';}});
 const noteEdit=document.createElement('button');noteEdit.className='notes-edit';noteEdit.innerHTML='<span data-en="Wall notes" data-zh="编辑便签">'+say('Wall notes','编辑便签')+'</span>';stage.append(noteEdit);noteEdit.addEventListener('click',()=>openNote(0));
 windowPlane.userData.action='window';

 const laptopGlow=new THREE.PointLight('#bacfea',0,1.8,2);laptopGlow.position.set(-1.31,.95,1.0);root.add(laptopGlow);
 const screenGlow=new THREE.PointLight('#b4c9f1',0,3,2);screenGlow.position.set(.82,monitor.position.y+(monitorY-.49)*monitor.scale.y,.25);root.add(screenGlow);let currentMood='day';
 let lampLevel=0;
 const daylightSource={intensity:sun.intensity,patch:sunPatch.material.opacity};
 let lightTween=0;
 // Manual switches and the intro use the same photographed light levels.
 function lightingTo(night){
 const power=night?[1,1.48,2.12][lampLevel]:0;
 const values=[
  [scene,'environmentIntensity',night?.125:.31],[light.daylight,'value',night?0:1],
  [daylightSource,'patch',night?0:.44],[rim,'intensity',night?.22:1.02],
  [ambient,'intensity',night?.715:.94],[daylightSource,'intensity',night?.53:4.45],
  [fill,'intensity',night?.34:.49],[lampLight,'intensity',17.2*power],
  [bounce,'intensity',1.38*power],[spill,'intensity',1.32*power],[bloom.material,'opacity',.57*Math.sqrt(power)],
  [stemFinish,'emissiveIntensity',.28*power],[opal,'emissiveIntensity',4.2*power],
  [lampShade,'emissiveIntensity',.84*Math.sqrt(power)],
  [screenGlow,'intensity',night?.78:0],[laptopGlow,'intensity',night?.29:0],
  [wallMat,'emissiveIntensity',night?.02:.074],
  [linen,'opacity',night?.60:.59]
 ].map(([o,k,to])=>({o,k,to,from:o[k]}));
 const colors=[
  [wallMat.color,night?'#94a3b6':'#fffaf7'],[wallMat.emissive,night?'#2a3a59':'#ffefdc'],
  [ambient.color,night?'#88adf8':'#f8f7f6'],[ambient.groundColor,night?'#947f75':'#e8bea1'],
  [rim.color,night?'#b5c5ee':'#fff1e9'],[sun.color,night?'#8daaf2':'#ffe1bb'],
  [linen.color,night?'#acb6ce':'#fff1dc']
 ].map(([o,to])=>({o,to:new THREE.Color(to),from:o.clone()}));
 const from=renderer.getClearColor(new THREE.Color()),to=new THREE.Color(night?'#252c38':'#ffffff'),clear=from.clone();
 const lamps=new Set([lampLight,bounce,spill,bloom.material,stemFinish,opal,lampShade,screenGlow,laptopGlow]);
 return (room,sunlight=room,lamp=room)=>{
  for(const v of values){
   const amount=v.o===daylightSource?sunlight:lamps.has(v.o)?lamp:room;
   v.o[v.k]=THREE.MathUtils.lerp(v.from,v.to,amount);
  }
  for(const v of colors)v.o.copy(v.from).lerp(v.to,room);
  renderer.setClearColor(clear.copy(from).lerp(to,room),1);
 };
 }
 function applyLamp(duration=800){
  const token=++lightTween,update=lightingTo(currentMood==='night'),start=performance.now();
  function step(t){
   if(token!==lightTween)return;
   const p=reduced.matches||!duration?1:THREE.MathUtils.clamp((t-start)/duration,0,1);
   update(p*p*(3-2*p));
   if(p<1)requestAnimationFrame(step);
  }
  step(start);
 }
 function cycleLamp(){if(currentMood!=='night')return;lampLevel=(lampLevel+1)%3;applyLamp();}

 const visitor=skyVisitor({renderer,windowGroup,plane,texture,environment:scene.environment,reduced});
 function skyClick(){
  if(!windowGroup.visible||visitor.active)return;
  const hit=raycaster.intersectObject(windowPlane)[0];
  if(hit&&hit.uv.y>=.64)visitor.launch(hit.uv.x);
 }

 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let pointedScreen=null,hovered=null,drag=null,turn=0,tilt=0,zoomTarget=1,yawNow=0,pitchNow=0,visible=true;const pan=new THREE.Vector3();
 function setHover(g){if(hovered===g)return;hovered=g;objects.forEach(o=>o.userData.el.classList.toggle('is-active',o===g));canvas.style.cursor=g?.userData.action==='curtain'?'ew-resize':g?'pointer':'grab';}
 function pick(event){const r=canvas.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(root.children,true);const hit=hits.find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true;});pointedScreen=hit?.object.userData.slides;if(!hit)return null;let o=hit.object;while(o&&o!==root){if(o.userData.url||o.userData.action)return o;o=o.parent;}return null;}
 // Project the drag onto the rod's own plane. This keeps the curtain under the
 // pointer even after zooming, panning, or orbiting around the desk.
 function railPosition(e){
  const r=canvas.getBoundingClientRect();
  pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
  raycaster.setFromCamera(pointer,camera);
  const ray=raycaster.ray.clone().applyMatrix4(windowGroup.matrixWorld.clone().invert());
  return ray.origin.x+(.49-ray.origin.z)*ray.direction.x/ray.direction.z;
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  const target=pick(e);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false,pan:e.shiftKey};
  if(target?.userData.action==='curtain'&&!e.shiftKey){
   drag.curtain=target;drag.rail=railPosition(e);drag.amount=breeze.amount(target);setHover(target);
  }
  canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!drag){if(e.pointerType!=='touch')setHover(pick(e));return;}
  if(drag.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
  if(drag.moved){
   if(drag.curtain){
    const distance=railPosition(e)-drag.rail;
    drawCurtain(drag.curtain,drag.amount-Math.sign(drag.curtain.position.x)*distance/2.65);
   }else if(drag.pan){
    const dx=(e.clientX-drag.lastX)*.012/camera.zoom,dy=(e.clientY-drag.lastY)*.012/camera.zoom;
    pan.x-=Math.cos(.023+yawNow)*dx;pan.z+=Math.sin(.023+yawNow)*dx;
    pan.y=THREE.MathUtils.clamp(pan.y+dy,-.35,.35);
    pan.x=THREE.MathUtils.clamp(pan.x,-.45,.45);pan.z=THREE.MathUtils.clamp(pan.z,-.25,.25);
   }else{
    turn=THREE.MathUtils.clamp(turn+(e.clientX-drag.lastX)*.006,-.18,.18);
    tilt=THREE.MathUtils.clamp(tilt-(e.clientY-drag.lastY)*.004,-.06,.12);
   }
   if(!drag.curtain)setHover(null);
  }
  drag.lastX=e.clientX;drag.lastY=e.clientY;
 });
 canvas.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9){
   const g=pick(e);
   if(drag.curtain)drawCurtain(drag.curtain,drag.amount<.5?1:0);
   else if(g?.userData.action==='window')skyClick();
   else if(g?.userData.action==='lamp')cycleLamp();
   else if(g?.userData.action==='note'){
    const i=g.userData.noteIndex,p=wallProjects.find(p=>p.slug===notes[i].project);
    if(p)location.href=p.url;else openNote(i);
   }else if(g?.userData.action==='flowers')document.querySelector('#flower-dialog').showModal();
   else if(g?.userData.action==='plant')document.querySelector('#plant-dialog').showModal();
   else if(pointedScreen)location.href=pointedScreen.url;
   else if(g?.userData.url)location.href=g.userData.url;
  }
  drag=null;setHover(e.pointerType==='touch'?null:pick(e));
 });
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId){drag=null;setHover(null)}});
 canvas.addEventListener('pointerleave',()=>{if(!drag)setHover(null)});
 const resetView=document.createElement('button');resetView.type='button';resetView.className='intro-replay';resetView.innerHTML='<span data-en="Reset view" data-zh="恢复视角">'+say('Reset view','恢复视角')+'</span>';resetView.title=say('Drag gently to look around. Shift + drag to pan within the scene.','轻轻拖动查看；Shift + 拖动在场景内平移。');resetView.addEventListener('click',()=>{turn=0;tilt=0;zoomTarget=1;pan.set(0,0,0);curtains.forEach(c=>drawCurtain(c,0));});
 let renderWidth=0,renderHeight=0;
 function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(w===renderWidth&&h===renderHeight)return;renderWidth=w;renderHeight=h;renderer.setSize(w,h,false);const aspect=w/h;const halfHeight=Math.max(6.82/aspect,3.14);
 camera.aspect=aspect;camera.fov=2*Math.atan(halfHeight/25)*180/Math.PI;camera.updateProjectionMatrix();}
 const heading=document.querySelector('.desk-heading');
 new ResizeObserver(resize).observe(stage);resize();
 canvas.addEventListener('wheel',e=>{if(!e.shiftKey || e.ctrlKey)return;const next=THREE.MathUtils.clamp(zoomTarget-(e.deltaY||e.deltaX)*.0007,.9,1.8);if(next!==zoomTarget){e.preventDefault();zoomTarget=next;}},{passive:false});
 const touches=new Map();let pinchDistance=0;
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){drag=null;const p=[...touches.values()];pinchDistance=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);}}});
 canvas.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const p=[...touches.values()],d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);zoomTarget=THREE.MathUtils.clamp(zoomTarget*d/Math.max(1,pinchDistance),.9,1.8);pinchDistance=d;drag=null;}});
 for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>touches.delete(e.pointerId));
 const observer=new IntersectionObserver(([entry])=>visible=entry.isIntersecting);observer.observe(stage);
 // Resolve projected labels only on phones; desktop anchors remain unchanged.
 tableShadows({root,plane,texture});
 finishObjects({root,photo,model,box,cyl,mat,chrome,cameraBody,glass,lamp,lampMetal,bronze,lid,monitor,laptop,silver,about,frameMat,plaster,clay,texture,plane});
 const outside=canopy({windowGroup,texture,plane});
 const breeze=linenBreeze(curtains);
 const pulls=[...document.querySelectorAll('[data-rail]')];
 function drawCurtain(panel,amount){
  breeze.pull(panel,amount);
  pulls[curtains.indexOf(panel)].value=Math.round(100*breeze.amount(panel));
 }
 pulls.forEach((input,i)=>input.addEventListener('input',()=>drawCurtain(curtains[i],input.valueAsNumber/100)));
 function filterSun(){
  const coverage=windowGroup.visible?breeze.coverage:0;
  sun.intensity=daylightSource.intensity*(1-.53*coverage);
  sunPatch.material.opacity=daylightSource.patch*(1-.87*coverage);
 }
 const studioTools=document.createElement('div');
 studioTools.className='studio-tools';
 studioTools.append(...stage.querySelectorAll('.flower-edit,.notes-edit,.window-edit'));
 stage.after(studioTools);
 root.traverse(light.apply);
 const refreshShadows=()=>{renderer.shadowMap.needsUpdate=true;};
 document.addEventListener('click',refreshShadows);document.addEventListener('input',refreshShadows);
 // Keep the original storage keys for the studio's editable objects.
 const layoutEntries=[{id:'18',object:windowGroup,name:'窗户'},...noteMeshes.map((object,i)=>({id:String(19+i),object,name:`海报 ${i+1}`})),{id:'22',object:ticket,name:'门票'}];
 prepareLayout(THREE,layoutEntries);const layoutState=layoutEntries.map(e=>sceneDefaults[e.id]);layoutEntries.forEach((_,i)=>applyLayout(layoutEntries,layoutState,i));
 let sceneEditor;
 if(['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  import('./scene-editor.js').then(({mountSceneEditor})=>sceneEditor=mountSceneEditor(THREE,layoutEntries,{canvas,camera,scene})).catch(console.error);
 }

 const drawIndex=annotate(stage,objects,hotbox,studioTools);
 let lastFrame=0,activeUntil=0,sunrise=null;
 function wake(){activeUntil=performance.now()+1500}
 for(const event of ['pointerdown','pointermove','wheel','click','input','keydown'])document.addEventListener(event,wake,{passive:true});
 window.addEventListener('resize',wake);
 function frame(){requestAnimationFrame(frame);if(!visible||document.hidden||window.deskIntro?.pullingBack)return;
  const now=performance.now();
  if(sunrise)sunrise(window.deskIntro.dawnProgress);
  const moving=slides.step(now,drag||hovered===monitor||hovered===laptop);
  // Static frames yield to the compositor. Run at full rate during a gust or input.
  if(!moving && !visitor.active && !window.deskIntro?.active && now>activeUntil && now-lastFrame<(breeze.active?30:175))return;
  lastFrame=now;
  const gust=breeze.update(now*.001,windowGroup.visible&&!reduced.matches&&!window.deskIntro?.active);
  foliage.rotation.z=gust*.033;
  yawNow=THREE.MathUtils.lerp(yawNow,turn,reduced.matches?1:.12);pitchNow=THREE.MathUtils.lerp(pitchNow,tilt,reduced.matches?1:.12);const angle=.211+pitchNow,radius=25;camera.position.set(Math.sin(.023+yawNow)*Math.cos(angle)*radius,2.24+Math.sin(angle)*radius,Math.cos(.023+yawNow)*Math.cos(angle)*radius);camera.position.add(pan);camera.lookAt(pan.x,2.24+pan.y,pan.z);camera.zoom=THREE.MathUtils.lerp(camera.zoom,zoomTarget,reduced.matches?1:.12);camera.updateProjectionMatrix();
  for(const pane of [viewMat,transitionMat]){
   const tx=pane.map,origin=tx?.userData.origin;
   if(origin)tx.offset.set(origin.x-.055*yawNow,origin.y-.16*pitchNow);
  }
  camera.updateMatrixWorld();outside(yawNow,pitchNow,light.daylight.value,showCanopy);drawIndex(camera);
  if(visitor.active)visitor.step(now,light.daylight.value,renderWidth,camera.zoom,yawNow,pitchNow);
  sceneEditor?.update();filterSun();renderer.render(scene,camera);
 }

 new MutationObserver(()=>objects.forEach(g=>g.userData.el.setAttribute('aria-label',say(g.userData.en,g.userData.cn)))).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stage.classList.add('has-error');loading.hidden=false;loading.textContent=say('The 3D view paused. Reload to resume, or use the links below.','三维场景已暂停，可刷新页面或使用顶部导航。');});
 let imageToken=0;const status=document.querySelector('#window-status');
 let windowBlend=0;function setTexture(tx){showCanopy=Boolean(tx.userData.origin);const token=++windowBlend;if(transitionMat.map&&transitionMat.map!==viewMat.map)transitionMat.map.dispose();transitionMat.map=null;transitionMat.opacity=0;viewMat.color.set('#ffffff');if(!viewMat.map||reduced.matches){viewMat.map?.dispose();viewMat.map=tx;viewMat.needsUpdate=true;return;}transitionMat.map=tx;transitionMat.needsUpdate=true;const start=performance.now();function blend(t){if(token!==windowBlend)return;const p=Math.min(1,(t-start)/800);transitionMat.opacity=p*p*(3-2*p);if(p<1)requestAnimationFrame(blend);else{viewMat.map.dispose();viewMat.map=tx;viewMat.needsUpdate=true;transitionMat.map=null;transitionMat.opacity=0;}}requestAnimationFrame(blend);}
 function save(value){try{localStorage.setItem('weiyi-window-illustrated-v1',JSON.stringify(value));return true;}catch{status.textContent=say('Preview updated, but browser storage is unavailable.','预览已更新，但浏览器无法保存。');return false;}}
 async function chooseMood(mood,persist=true,lightingDuration=persist?800:0){if(mood!=='night')mood='day';if(persist&&mood===currentMood)return;const src=viewSource(mood);if(!await chooseImage(src,mood))return;currentMood=mood;stage.dataset.mood=mood;document.documentElement.dataset.theme=mood;if(persist)try{localStorage.setItem('weiyi-theme',mood);}catch{}applyLamp(lightingDuration);viewMat.opacity=1;if(persist&&save({mood,image:customImage}))status.textContent=say('Saved in this browser.','已保存在此浏览器。');}
 async function chooseImage(src,mood){
  const token=++imageToken;
  const image=await loadView(src);
  if(token!==imageToken)return false;
  if(!image){
   status.textContent=say('This image could not be opened. Try another JPG, PNG or WebP.','无法读取图片，请换一张 JPG、PNG 或 WebP。');
   return false;
  }
  setTexture(makeViewTexture(src,image));
  document.querySelectorAll('#window-dialog button[data-mood]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mood===mood)));
  return true;
 }
 function makeViewTexture(src,image){
  const tx=new THREE.Texture(image);tx.needsUpdate=true;
  tx.colorSpace=THREE.SRGBColorSpace;
  const ratio=image.width/image.height,target=6.4/3.3;
  if(ratio>target)tx.repeat.x=target/ratio;
  else tx.repeat.y=ratio/target;
  tx.offset.set((1-tx.repeat.x)/2,(1-tx.repeat.y)/2);
  if(src===defaultViews.day||src===defaultViews.night){
   // One aspect-correct crop for the entire London panorama. The two
   // exposures share pixel coordinates; camera motion only translates it.
   tx.repeat.multiplyScalar(.542);
   tx.offset.set(.390,.107);
   tx.userData.origin=tx.offset.clone();
  }else if(src.startsWith('/images/window-editorial-')){
   tx.repeat.multiplyScalar(.60);tx.offset.set((1-tx.repeat.x)/2,0);
  }
  return tx;
 }
 // Keep the final day view underneath the night exposure. Both share the
 // same crop and camera, and all light cues follow the intro's single clock.
 function prepareDawn(nightImage){
  transitionMat.map=makeViewTexture(viewSource('night'),nightImage);
  transitionMat.needsUpdate=true;
  if(customImage)transitionMat.color.set('#34456b');
  lightingTo(true)(1);
  const relight=lightingTo(false),smooth=THREE.MathUtils.smoothstep;
  const cool=new THREE.Color('#94abd1'),white=new THREE.Color(0xffffff),warm=new THREE.Color('#ffc587');
  const screens=[monitorScreen.material,laptopScreen.material];
  sunrise=t=>{
   const sky=smooth(t,0,.77),room=smooth(t,.095,.935),ray=smooth(t,.27,1);
   const glow=4*sky*(1-sky);
   transitionMat.opacity=1-sky;
   viewMat.color.setRGB(1+.18*glow,1-.16*glow,1-.32*glow);
   relight(room,ray,smooth(t,.17,.74));
   sun.color.lerp(warm,glow*.8);
   sunPatch.position.y=.65*(1-ray);
   for(const screen of screens)screen.color.copy(cool).lerp(white,room);
  };
  sunrise(0);
  outside(0,0,0,showCanopy);
 }
 function finishDawn(started){
  if(sunrise){
   sunrise(1);
   sunrise=null;
   transitionMat.map.dispose();
   transitionMat.map=null;
   transitionMat.needsUpdate=true;
   transitionMat.color.set(0xffffff);
   outside(0,0,1,showCanopy);
   filterSun();
   wake();
  }
  if(!started&&currentMood!==introPreference)chooseMood(introPreference,false);
 }
 const introPreference=await viewsReady;
 await chooseMood(window.deskIntro?.active?'day':introPreference,false);
 if(!viewMat.map){
  customImage=null;
  await chooseMood(introPreference,false);
 }
 frame();loading.hidden=true;stage.classList.add('is-ready');
 const dialog=document.querySelector('#window-dialog');document.querySelector('#edit-window').addEventListener('click',()=>dialog.showModal());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});

 const upload=document.querySelector('#window-image');
 upload.addEventListener('change',async()=>{
  const file=upload.files[0];if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){status.textContent=say('Choose JPG / PNG / WebP under 10 MB.','请选择小于 10 MB 的 JPG、PNG 或 WebP。');upload.value='';return;}
  upload.disabled=true;const url=URL.createObjectURL(file);
  try{
   const image=new Image();image.src=url;await image.decode();
   const scale=Math.min(1,1600/Math.max(image.width,image.height)),buffer=document.createElement('canvas');
   buffer.width=Math.max(1,Math.round(image.width*scale));buffer.height=Math.max(1,Math.round(image.height*scale));
   const ctx=buffer.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,buffer.width,buffer.height);ctx.drawImage(image,0,0,buffer.width,buffer.height);
   const src=buffer.toDataURL('image/jpeg',.85);
   if(await chooseImage(src,currentMood)){customImage=src;if(save({mood:currentMood,image:src}))status.textContent=say('Your view is saved in this browser.','你的窗景已保存在此浏览器。');}
  }catch{status.textContent=say('Could not open image. Please try another file.','无法读取图片，请尝试其他文件。');}
  finally{URL.revokeObjectURL(url);upload.disabled=false;upload.value='';}
 });
 document.querySelector('#restore-window').addEventListener('click',async()=>{
  customImage=null;await chooseMood(currentMood,false);
  if(save({mood:currentMood}))status.textContent=say('London view restored.','已恢复伦敦窗景。');
 });
 // The stage also has data-mood for styling: never bind its bubbling clicks to theme changes.
 document.querySelectorAll('#window-dialog button[data-mood]').forEach(b=>b.addEventListener('click',()=>chooseMood(b.dataset.mood)));
 const themeSwitch=document.createElement('button');themeSwitch.className='theme-switch';themeSwitch.type='button';
 themeSwitch.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24">
  <path class="to-night" d="M21 14A9.5 9.5 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z"/>
  <g class="to-day"><circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g>
 </svg><span></span>`;
 const themeLabel=themeSwitch.querySelector('span');
 heading.append(themeSwitch);slides.mount();
 function updateThemeSwitch(){
  themeLabel.textContent=currentMood==='night'?say('Day mode','日间模式'):say('Night mode','夜间模式');
  themeSwitch.setAttribute('aria-label',currentMood==='night'?say('Switch to day mode','切换至日间模式'):say('Switch to night mode','切换至夜间模式'));
 }
 themeSwitch.addEventListener('click',async()=>{themeSwitch.disabled=true;await chooseMood(currentMood==='night'?'day':'night');themeSwitch.disabled=false;updateThemeSwitch();});new MutationObserver(updateThemeSwitch).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-theme']});updateThemeSwitch();
 // Explicit replay is the only action which clears this session's intro marker.
 const replay=document.createElement('button');replay.className='intro-replay';replay.type='button';
 const replayLabel=document.createElement('span');replay.append(replayLabel);replayLabel.textContent=say('Replay intro','重播开场');replay.disabled=reduced.matches;
 const updateReplay=()=>{replay.disabled=reduced.matches;replayLabel.textContent=say('Replay intro','重播开场');};
 reduced.addEventListener('change',updateReplay);new MutationObserver(updateReplay).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 replay.addEventListener('click',()=>{if(reduced.matches)return;try{sessionStorage.removeItem('weiyi-desk-intro-seen-v3');}catch{return;}window.scrollTo({top:0,left:0,behavior:'instant'});location.reload();});
 toolIcons(studioTools,resetView,replay);
 // Wait for actual decoded scene images and fonts before starting the four-second clock.
 if(window.deskIntro?.active){
  const ready=await Promise.race([
   Promise.all([...introAssets,document.fonts.ready.then(()=>true)]).then(results=>results.every(Boolean)),
   new Promise(resolve=>setTimeout(()=>resolve(false),8000))
  ]);
  if(!ready)window.deskIntro.finish();
  if(window.deskIntro.active&&viewMat.map){
   const nightImage=customImage?viewMat.map.image:await loadView(viewSource('night'));
   if(nightImage&&window.deskIntro.active)prepareDawn(nightImage);
  }
  // Upload ready textures before the fullscreen pull-back begins.
  filterSun();renderer.render(scene,camera);
 }
 // Project the existing screen geometry after the final responsive camera render.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const vertices=monitorScreen.geometry.attributes.position;
  const points=[0,1,3,2].map(i=>monitorScreen.localToWorld(new THREE.Vector3().fromBufferAttribute(vertices,i)).project(camera)).map(p=>[(p.x*.5+.5)*stage.clientWidth,(-p.y*.5+.5)*stage.clientHeight]);
  window.deskIntro?.start(points,{onFinish:finishDawn});
 }));



}

