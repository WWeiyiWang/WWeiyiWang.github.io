import * as THREE from './vendor/three.module.min.js';

const V=(...p)=>new THREE.Vector3(...p),tau=Math.PI*2;
const radial=(a,r,y)=>V(Math.cos(a)*r,y,Math.sin(a)*r);
function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

// A patch can describe the blade of a leaf, a tubular stalk or a petal.
// Pack each bouquet by material to keep draw calls low.
class Surface {
 constructor(){this.xyz=[];this.rgb=[];this.uv=[];this.index=[]}
 patch(n,m,color,sample){
  const offset=this.xyz.length/3,c=new THREE.Color(color);
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const u=j/m,t=i/n;
   const [p,k]=sample(u,t);
   this.xyz.push(p.x,p.y,p.z);this.rgb.push(c.r*k,c.g*k,c.b*k);this.uv.push(u,t);
   const a=offset+i*(m+1)+j;
   if(i<n&&j<m)this.index.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);
  }
 }
 stem(path,r,color,end=r*.58,n=9){
  const frames=path.computeFrenetFrames(n,false);
  this.patch(n,5,color,(u,t)=>{
   const i=Math.round(t*n),d=r+(end-r)*t;
   return [path.getPointAt(t).addScaledVector(frames.normals[i],d*Math.cos(tau*u))
    .addScaledVector(frames.binormals[i],d*Math.sin(tau*u)),.56+.44*t];
  });
 }
 // Relative pitch, torsion and edge curl are independent of the petiole.
 blade(base,reach,width,bow,color,twist=0,kind='blade'){
  const axis=reach.clone().normalize();
  const transverse=V(-axis.z,0,axis.x).normalize();
  const normal=transverse.clone().cross(axis);
  const length=reach.length(),large=kind==='broad',heart=kind==='heart',small=kind==='fern';
  const n=large?26:small?5:11,m=large?8:small?2:4;
  this.patch(n,m,color,(u,t)=>{
    const a=u*2-1,s=Math.sin(t*Math.PI),lobe=heart?Math.sin(Math.PI*Math.sqrt(t)):s;
    const split=large && ((Math.round(t*n)+(a>0?3:0))%9===5) && Math.abs(a)>.94 && t>.18 && t<.92;
    const spread=width*a*Math.pow(Math.max(.00001,lobe),heart?.72:large?.59:.89)*(split?.74:1);
    const cross=transverse.clone().applyAxisAngle(axis,twist*(t-.15));
    const cup=cross.clone().cross(axis);
    const tip=t-(heart?.165*Math.abs(a)*Math.sin(Math.PI*t**.42)*(1-t):0);
    const p=base.clone().addScaledVector(reach,tip).addScaledVector(normal,s*bow)
      .addScaledVector(cross,spread).addScaledVector(cup,width*s*(.24*Math.abs(a)+.091*a*a*Math.sin(21*t+twist)));
    p.y-=length*.095*t*t*t;
    return [p,(.51+.59*Math.sqrt(t))*(1-.14*a*a)];
  });
 }
 finish(group,map=null,shadow=false){
  if(!this.index.length)return;
  const g=new THREE.BufferGeometry();
  for(const [key,arr,n] of [['position',this.xyz,3],['color',this.rgb,3],['uv',this.uv,2]])g.setAttribute(key,new THREE.Float32BufferAttribute(arr,n));
  g.setIndex(this.index);g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({map,roughness:map?.65:.79,side:THREE.DoubleSide,vertexColors:true,emissiveIntensity:0});
  const mesh=new THREE.Mesh(g,m);mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh;
 }
}

// Celadon glaze over a tapered foot and a recessed mouth. The flutes fade
// into the neck so that the shoulder remains a continuous surface.
export function porcelain(group,texture){
 const outline=[[.14,0],[.154,.006],[.158,.028],[.176,.039],[.19,.055],[.208,.087],
  [.245,.193],[.266,.32],[.27,.427],[.249,.52],[.21,.591],[.156,.65],[.119,.691],
  [.104,.73],[.098,.803],[.111,.841],[.126,.85],[.128,.865],[.12,.873],[.101,.874],
  [.091,.863],[.079,.802],[.089,.714],[.147,.62],[.175,.52],[.001,.52]];
 const g=new THREE.LatheGeometry(outline.map(q=>new THREE.Vector2(...q)),128);
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){
  const y=pos.getY(i),a=Math.atan2(pos.getX(i),pos.getZ(i));
  const f=THREE.MathUtils.smoothstep(y,.035,.26)*(1-THREE.MathUtils.smoothstep(y,.49,.735));
  const fluted=1+f*(.036*Math.cos(16*a)+.006*Math.cos(32*a));
  pos.setXYZ(i,pos.getX(i)*fluted,y,pos.getZ(i)*fluted);
 }
 g.computeVertexNormals();
 const glaze=texture((c,w,h)=>{
  const grad=c.createLinearGradient(0,h,0,0),r=random(132);
  for(const [u,color] of [[0,'#967d5e'],[.074,'#cab59d'],[.09,'#91a79c'],[.25,'#b8c9b7'],[.44,'#e0e6d6'],[.57,'#bfcfc0'],[.66,'#e3e5d4'],[.703,'#c2ab85'],[.76,'#546b64'],[1,'#202827']])grad.addColorStop(u,color);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  for(let i=0;i<1600;i++){c.fillStyle='#6b513c45';c.fillRect(w*r(),h*r(),.45+1.3*r(),1.6*r())}
  for(let y=0;y<h;y+=4){c.fillStyle='#ffefd621';c.fillRect(0,y,w,r()*1.3)}
 },384,512);
 const ceramic=new THREE.MeshPhysicalMaterial({map:glaze,roughness:.32,clearcoat:.57,clearcoatRoughness:.24,bumpMap:glaze,bumpScale:.002});
 const vase=new THREE.Mesh(g,ceramic);vase.castShadow=vase.receiveShadow=true;group.add(vase);
}

export function cutFlowers(parent,kind){
 for(const o of [...parent.children]){o.geometry.dispose();o.material.dispose();o.removeFromParent()}
 const green=new Surface(),petals=new Surface(),seeds=new Surface();
 const tulip=kind==='tulip',daisy=kind==='daisy';
 const rnd=random(192);
 const locations=[[-.38,1.55,.067],[.055,2.04,-.086],[.41,1.433,.116],[-.19,1.84,-.177],[.27,1.776,.01]];
 for(const [i,[x,y,z]] of locations.entries()){
  const bud=i>=3&&!daisy;
  const top=V(x,y,z),s=i%2?-1:1;
  const stem=new THREE.CubicBezierCurve3(V(x*.06,.68,z*.1),V(0,1.12,0),V(x*.91+s*.16,y-.23,z-.04),top);
  green.stem(stem,.013,'#778464',.008,15);
  for(let j=0;j<3;j++){
   const o=stem.getPoint(.21+j*.18),reach=.28+.09*rnd(),a=2.4*(i+j)+.71;
   green.blade(o,radial(a,reach*(tulip?.64:.89),reach*(tulip?1.55:.55)),.052+rnd()*.032,reach*.19,j%2?'#536350':'#7e8966',.71*s);
  }
  const tilt=new THREE.Euler(tulip||bud?.21:.76+.49*rnd(),rnd()-.48,-x+.08*s);
  const scale=bud?.49:daisy?.78+rnd()*.22:.86+rnd()*.16;
  const orient=p=>p.multiplyScalar(scale).applyEuler(tilt).add(top);
  const count=tulip||bud?6:daisy?15:6;
  for(let j=0;j<count;j++){
   const a=j*tau/count+i,cupped=tulip||bud;
   const color=tulip?'#d3a397':daisy?'#eee8d9':bud?'#9f695a':j%2?'#c77e6d':'#b76e5c';
   const maxRadius=(cupped?.102:daisy?.206:.22)*(.9+.17*rnd());
   petals.patch(11,8,color,(u,v)=>{
    const width=Math.sin(v*Math.PI)**(daisy?.41:.32);
    const angle=a+(u-.5)*width*(daisy?.57:1.82);
    const radius=.014+maxRadius*(cupped?Math.sin(2.2*v):v);
    const curl=(u-.5)**2*.12+Math.sin(13*u+4*j)*.011;
    const height=cupped?.28*v:(.025+.036*(j%2))*v+.026*Math.sin(Math.PI*v)+curl*v;
    return [orient(radial(angle,radius,height)),.45+.66*v];
   });
  }
  if(!bud&&!tulip){
   const color=daisy?'#c7a66c':'#392929';
   seeds.patch(8,12,color,(u,v)=>[orient(radial(u*tau,.055*Math.sin(v*Math.PI),.06-.037*Math.cos(v*Math.PI))),1]);
   for(let j=0;j<16;j++){
    const a=j*tau/16;
    const filament=new THREE.LineCurve3(orient(radial(a,.033,.046)),orient(radial(a,.066,.084+.018*rnd())));
    seeds.stem(filament,.002,daisy?'#cba76b':'#503229',.005,2);
   }
  }
 }
 green.finish(parent,null,true);petals.finish(parent,null,true);seeds.finish(parent);
}
