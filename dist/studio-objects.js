import * as THREE from './vendor/three.module.min.js';

// Panel centre above the stand's base, in monitor-local units.
export const monitorY=1.32;

// A soft contact pass for small occluders below the resolution of the sun map.
// Registered in desk coordinates so every layer moves with the tabletop.
export function tableShadows({root,plane,texture}) {
 const tx=texture((c,w,h)=>{
  const sx=w/12.36,sz=h/4.55;
  function shade(x,z,width,depth,blur,opacity,angle=0,round=false){
   c.save();c.translate(w/2+x*sx,h/2+z*sz);c.rotate(-angle);
   c.fillStyle='rgba(39,18,8,'+opacity+')';c.filter='blur('+blur+'px)';
   if(round){c.beginPath();c.ellipse(0,0,width*sx/2,depth*sz/2,0,0,2*Math.PI);c.fill()}
   else c.fillRect(-width*sx/2,-depth*sz/2,width*sx,depth*sz);
   c.restore();
  }
  for(const [x,z,a,b,rot,round] of [
   [-1.31,.70,2.07,1.44,0],[1.015,-.98,1.46,1.03,0],[-4.35,1.05,.874,.407,.24],
   [-2.95,1.61,.86,1.18,-.12],[2.55,1.55,1.59,.88,.18],[3.15,-.58,.75,.36,-.055],
   [4.39,.99,1.66,1.19,-.24],[-3.29,-.88,1.72,1.12,.065],
   [5.72,-1.4,.79,.79,0,true],[-5.35,-.65,.44,.44,0,true],
   [1.39,.38,2.69,1.39,0]
  ]){
   shade(x+.035,z+.03,a+.1,b+.06,14,.32,rot,round);
   shade(x+.016,z,a,b,4,.55,rot,round);
  }
  shade(-4.19,1.39,.44,.57,7,.45,.24,true);
  shade(1.05,-.93,3.45,.87,33,.20);
  shade(5.68,-1.56,.83,.08,5,.62,.44);
 },1536,568);
 const ao=plane(root,12.35,4.54,0,.122,0,new THREE.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false,depthWrite:false}));
 ao.rotation.x=-Math.PI/2;ao.raycast=()=>{};
}

export function finishObjects({root,photo,model,box,cyl,mat,chrome,cameraBody,glass,lamp,lampMetal,bronze,lid,monitor,laptop,silver,about,frameMat,plaster,clay,texture,plane}) {
 const wire=(parent,points,r,m)=>{
   const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
   const obj=new THREE.Mesh(new THREE.TubeGeometry(curve,40,r,7,false),m);
   parent.add(obj);obj.castShadow=true;obj.receiveShadow=true;return obj;
 };
 const rim=mat('#24211f',.6,.22);
 const tan=mat('#855536',.68);
 // One continuous leather loop anchored to eyelets on both sides.
 const leather=wire(photo,[[-.52,.54,.03],[-.63,.16,.07],[-.88,.021,.39],[-.88,.024,.66],[-.4,.024,.89],[.12,.024,.81],[.50,.027,.52],[.56,.12,.21],[.54,.53,.03]],.024,rim);
 leather.scale.z=.98;
 for(const side of [-1,1]){
  const lug=new THREE.Mesh(new THREE.TorusGeometry(.048,.009,6,16),chrome);
  lug.position.set(.53*side,.54,.03);photo.add(lug);
  box(photo,.068,.09,.035,.54*side,.46,.059,tan).rotation.z=-side*.25;
 }
 box(photo,1.045,.046,.425,0,.026,0,rim);
 box(photo,.28,.026,.24,-.06,.84,-.016,chrome);
 const lensFace=texture((c,w,h)=>{
   c.translate(w/2,h/2);
   c.fillStyle='#141515';c.beginPath();c.arc(0,0,254,0,6.29);c.fill();
   for(const radius of [249,218,191,158,113,92]){
    c.strokeStyle='#595451';c.lineWidth=3;c.beginPath();c.arc(0,0,radius,0,6.29);c.stroke();
   }
   const gradient=c.createRadialGradient(-34,-55,3,0,0,151);
   gradient.addColorStop(0,'#66777e');gradient.addColorStop(.38,'#192934');gradient.addColorStop(.68,'#100f17');gradient.addColorStop(1,'#34342d');
   c.fillStyle=gradient;c.beginPath();c.arc(0,0,149,0,6.29);c.fill();
   c.fillStyle='#050708';c.beginPath();c.arc(0,0,66,0,6.29);c.fill();
   c.fillStyle='#e9e1ce';c.font='20px Arial';c.rotate(-1.15);
   for(const letter of 'STUDIO   •   35 mm   1:2.0'){c.fillText(letter,0,-222);c.rotate(.1)}
   c.fillStyle='#d7eeffbf';c.beginPath();c.ellipse(-83,-76,30,12,-.69,0,6.3);c.fill();
 },512,512);
 plane(photo,.50,.50,.14,.35,.648,new THREE.MeshBasicMaterial({map:lensFace,alphaTest:.25,toneMapped:false}));
 const grip=texture((c,w,h)=>{
   c.fillStyle='#282522';c.fillRect(0,0,w,h);
   for(let j=0;j<64;j++)for(let i=0;i<27;i++){c.fillStyle='#514c45';c.fillRect(i*5+(j%2)*2,j*5,3,2)}
 },128,320);
 plane(photo,.205,.48,-.415,.34,.29,new THREE.MeshStandardMaterial({map:grip,roughness:.78}));
 // Lacquered lamp with a rolled edge, a weighted base and a braided cord.
 cyl(lamp,.518,.513,.021,0,2.195,0,bronze);

 cyl(lamp,.054,.062,.18,0,2.075,0,bronze).castShadow=false;
 cyl(lamp,.345,.392,.064,0,.065,0,lampMetal);
 cyl(lamp,.089,.12,.046,0,.119,0,bronze);
 wire(root,[[5.87,.166,-1.59],[5.99,.144,-1.76],[5.76,.14,-1.97],[5.3,.14,-2.13],[5.18,.115,-2.31],[5.1,-.46,-2.4]],.014,rim);
 box(laptop,.31,.012,.033,0,.086,.593,rim);
 for(const side of [-1,1])box(laptop,.19,.047,.058,side*.62,.108,-.534,rim);
 cyl(lid,.012,.012,.011,0,1.008,.058,glass).rotation.x=Math.PI/2;
 const trimHeight=monitorY-.73;
 box(monitor,.27,trimHeight,.043,0,.054+trimHeight/2,.031,silver);
 box(monitor,.033,.009,.009,1.087,monitorY-.714,.068,mat('#dcefdc'));
 // 1:30 architectural model. One local unit represents 5 m. 3.1 m storeys, 1 m clear flights,
 // 18 rises of 172 mm and 280 mm goings, 900 mm handrails.
 const card=mat('#b7a28b',.83),ivory=mat('#f3eddd',.91);
 box(model,1.94,.058,1.38,0,-.026,0,card);
 box(model,1.94,.013,1.38,0,.001,0,ivory);
 const rise=.62/18,going=.056,front=.25,back=front-8*going;
 for(const y of [.74,1.36]){
  for(const [x,w] of [[-.4,.96],[.7,.36]])box(model,w,.045,1.14,x,y,0,plaster);
  for(const [z,d] of [[-.495,.15],[.41,.32]])box(model,.44,.045,d,.3,y,z,plaster);
  const level=y+.0225;
  box(model,.44,.034,.222,.3,level-.31-.017,back-.111,plaster);
  for(const [x,z,dir,start] of [[.19,front,-1,level-.62],[.41,back,1,level-.31]]){
   for(let i=0;i<8;i++)box(model,.207,rise+.011,going,x,start+rise*(i+.5)-.0055,z+dir*going*(i+.5),plaster);
   const end=z+dir*going*8;
   const slope=Math.atan2(.31-rise,8*going);
   box(model,.19,.017,Math.hypot(.31-rise,8*going),x,start+.127,(z+end)/2,plaster).rotation.x=-dir*slope;
   const railX=x+dir*.095;
   for(const i of [0,3,7])cyl(model,.004,.004,.18,railX,start+rise*(i+1)+.09,z+dir*going*i,card);
   wire(model,[[railX,start+rise+.18,z],[railX,start+.18+.31,end]],.005,card);
  }
  for(const x of [.08,.52])cyl(model,.004,.004,.2,x,level+.10,-.42,card);
  wire(model,[[.08,level+.2,-.42],[.52,level+.2,-.42]],.005,card);
 }
 // Guard the exterior sides and back of the stairwell, leaving the landing open.
 for(const y of [.7625,1.3825])for(const x of [.08,.52]){
  cyl(model,.004,.004,.2,x,y+.10,.25,card);
  wire(model,[[x,y+.2,-.42],[x,y+.2,.25]],.005,card);
 }
 // Smoked acrylic. A single translucent surface keeps the tiny figure
 // readable against the slabs without a full-screen refraction pass.
 const person=new THREE.Group();person.position.set(-.345,.7625,.245);person.rotation.y=1.17;model.add(person);
 const acrylic=new THREE.MeshPhysicalMaterial({
  color:'#75838b',transparent:true,opacity:.64,depthWrite:false,
  ior:1.49,roughness:.26,clearcoat:.62,clearcoatRoughness:.18
 });
 function oval(at,radii){
  const part=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),acrylic);
  part.position.set(...at);part.scale.set(...radii);person.add(part);
 }
 function limb(a,b,r1,r2){
  const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const seg=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,dir.length(),10),acrylic);
  seg.position.set(...a).addScaledVector(dir,.5);seg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  person.add(seg);
 }
 // One unbroken A-line silhouette. The shoulders open straight down to
 // the hem, with no bodice or waist seam. Scale stays at 1.72 m.
 oval([0,.319,.008],[.023,.025,.023]);
 limb([0,.281,.004],[0,.296,.008],.009,.009);
 const shift=new THREE.LatheGeometry([
  [.001,.101],[.086,.101],[.087,.105],[.036,.266],
  [.029,.275],[.017,.281],[.001,.282]
 ].map(([r,y])=>new THREE.Vector2(r,y)),32);
 const vertices=shift.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const y=vertices.getY(i);
  vertices.setZ(i,vertices.getZ(i)*.89+.006-(.282-y)*.075);
 }
 shift.computeVertexNormals();
 person.add(new THREE.Mesh(shift,acrylic));
 for(const d of [-1,1]){
  const knee=[d*.015,.097,d*.021],ankle=[d*.017,.011,d*.044];
  limb([d*.015,.102,d*.020],knee,.009,.008);limb(knee,ankle,.008,.006);
  oval([ankle[0],.006,ankle[2]+.008],[.009,.006,.018]);
 }
 for(const s of [-1,1]){
  box(about,.017,.97,.032,s*.344,.51,.067,frameMat).rotation.x=-.16;
 }
}
