import * as THREE from './vendor/three.module.min.js';

// The photographed skyline is just behind the glazing. Give the ship its own
// depth buffer, then project it between the skyline and the foreground leaves.
// This keeps the real sash, linen and reflections in front at every view angle.
export function skyVisitor({renderer,windowGroup,plane,texture,environment,reduced}){
 let craft,flight;
 return {
  get active(){return !!flight;},
  launch(u){
   if(flight)return;
   craft??=makeCraft(renderer,windowGroup,plane,texture,environment);
   flight={start:performance.now(),side:u<.5?-1:1,still:reduced.matches};
   craft.pane.visible=true;
  },
  step(now,day,width,zoom,yaw,pitch){
   const {side,still,start}=flight;
   const t=(now-start)/(still?1400:4850);
   if(t>=1||(!still&&reduced.matches)){
    craft.pane.visible=false;
    flight=null;
    return;
   }
   const p=still ? .25 : t,phase=p*Math.PI*2;
   // Nearer over the middle of the street, gently banking into each turn.
   const near=Math.sin(p*Math.PI);
   const span=THREE.MathUtils.clamp(365/(width*zoom),.39,.90)*(.90+.13*near);
   const x=still?side*1.5:side*(3.2+span*.55)*(1-2*p);
   // On narrow layouts the Projects label covers most of the lower right pane.
   // Pick a pane once so pinching to zoom cannot jump between flight paths.
   const transom=flight.transom??=(width*zoom<610);
   const wave=Math.sin(phase*1.5-.42);
   const y=transom ? 1.321+.016*wave : .70+.077*wave+.04*near;
   const size=span*1.45;
   const map=craft.pane.material.map;
   map.repeat.set(6.4/size,3.3/size);
   map.offset.set(.5-(x+3.2)/size,.5-(y+1.65)/size);
   craft.draw(phase,day,side,yaw,pitch,transom);
  }
 };
}

function makeCraft(renderer,parent,plane,texture,environment){
 const sky=new THREE.Scene(),ship=new THREE.Group(),rim=new THREE.Group();
 const eye=new THREE.OrthographicCamera(-1.45,1.45,1.45,-1.45,.1,12);
 eye.position.z=5;
 sky.environment=environment;
 sky.add(ship);
 ship.add(rim);
 const fill=new THREE.HemisphereLight(0xe1efff,0x63758a);
 const key=new THREE.DirectionalLight(0xfff1da);
 const edge=new THREE.DirectionalLight(0xb7eaff);
 key.position.set(-4,6,3);edge.position.set(3,2,-3);
 sky.add(fill,key,edge);

 const metal=(color,metalness,roughness)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const alloy=metal('#cdd8e4',.71,.22),belly=metal('#52627a',.48,.31);
 const seam=metal('#122235',.40,.32),glass=metal('#2e7490',.43,.13);
 const ports=new THREE.MeshBasicMaterial(),reactor=new THREE.MeshBasicMaterial();
 function lathe(points,material){
  const profile=points.map(([r,y])=>new THREE.Vector2(r,y));
  const part=new THREE.Mesh(new THREE.LatheGeometry(profile,48),material);
  ship.add(part);
 }
 // Each radius/height profile runs from the keel up to the crown.
 lathe([[0,-.32],[.32,-.32],[.53,-.265],[.76,-.177],[.93,-.11],[1,-.035]],belly);
 lathe([[1,-.035],[1,.062]],seam);
 lathe([[1,.062],[.983,.10],[.90,.161],[.68,.215],[.46,.244],[.38,.248],[0,.248]],alloy);
 lathe([[.455,.24],[.44,.287],[.395,.29]],seam);
 lathe([[.40,.282],[.387,.394],[.345,.51],[.277,.592],[.172,.657],[.09,.68],[0,.69]],glass);
 lathe([[0,-.408],[.25,-.39],[.35,-.347],[.35,-.30]],reactor);
 const haloMap=texture((ctx,w,h)=>{
  const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  g.addColorStop(0,'#efffff');g.addColorStop(.28,'#98eeffba');g.addColorStop(1,'#609fff00');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 },64,64);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap,depthWrite:false}));
 halo.scale.set(1.41,.60,1);halo.position.set(0,-.37,.19);ship.add(halo);
 const trim=new THREE.Mesh(new THREE.TorusGeometry(.915,.028,6,48),alloy);
 trim.rotation.x=Math.PI/2;trim.position.y=-.117;ship.add(trim);

 // Recessed moving lights and a curved reflection on the canopy.
 const portholes=new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,6),ports,12);
 const port=new THREE.Object3D();
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  port.position.set(Math.sin(a),.01,Math.cos(a));
  port.rotation.y=a;port.scale.set(.09,.049,.023);port.updateMatrix();
  portholes.setMatrixAt(i,port.matrix);
 }
 rim.add(portholes);
 const reflection=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:'#e0f8ff'}));
 reflection.scale.set(.051,.105,.027);
 reflection.position.set(-.186,.501,.291);reflection.rotation.set(-.47,-.53,-.43);
 ship.add(reflection);

 const target=new THREE.WebGLRenderTarget(192,192,{
  minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true
 });
 const material=new THREE.MeshBasicMaterial({map:target.texture,transparent:true,depthWrite:false,toneMapped:false});
 const pane=plane(parent,6.4,3.3,0,0,.0045,material);
 pane.raycast=()=>{};
 const clear=new THREE.Color();
 function draw(phase,day,side,yaw,pitch,transom){
  const bank=side*(transom ? .105 : .187)*Math.sin(phase*1.5+.92);
  const nod=.04+(transom ? .21 : .32)*Math.cos(phase*1.33+.75);
  ship.rotation.set(nod+pitch*.5,-yaw,bank,'ZXY');
  rim.rotation.y=phase*side*.83;
  sky.environmentIntensity=.22+.48*day;
  fill.intensity=.44+.92*day;
  key.intensity=.53+2.12*day;
  edge.intensity=2.28-.83*day;
  halo.material.opacity=(.86-.65*day)*(.88+.12*Math.sin(phase*2));
  glass.emissive.setRGB(.009,.07,.125).multiplyScalar(1-.78*day);
  ports.color.setRGB(.36+.64*day,.94,.99-.5*day);
  reactor.color.setRGB(.25+.13*day,.72+.14*Math.sin(phase*2),1);
  const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
  renderer.getClearColor(clear);
  try{
   renderer.setRenderTarget(target);
   renderer.setClearColor(0x000000,0);
   renderer.render(sky,eye);
  }finally{
   renderer.setRenderTarget(previous);
   renderer.setClearColor(clear,alpha);
  }
 }
 return {pane,draw};
}
