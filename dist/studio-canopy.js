import * as THREE from './vendor/three.module.min.js';

// The foreground has its own plane of focus. Keep the centre open for the sky visitor.
export function canopy({windowGroup,texture,plane}){
 const leaves=texture((c,w,h)=>{
  let seed=5180;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const greens=['#454f32','#83914e','#c2b259','#7c8439','#66733f','#b6a14c'];
  function branch(x,y,len,r,a,level){
   const ex=x+len*Math.cos(a),ey=y+len*Math.sin(a);
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+ex)/2+r,(y+ey)/2+r*1.6,ex,ey);
   c.lineWidth=r;c.strokeStyle='#433933';c.stroke();
   if(level>0){
    for(let k=-1;k<=1;k++)branch(ex,ey,len*(.49+.22*rand()),r*.58,a+k*.6+rand()*.48-.24,level-1);
   }else{
    for(let i=0;i<19;i++){
      const dx=(rand()-.5)*74,dy=(rand()-.5)*56;
      c.save();c.translate(ex+dx,ey+dy);c.rotate(rand()*3);
      c.globalAlpha=.57+rand()*.4;
      c.fillStyle=greens[Math.floor(rand()*greens.length)];
      const size=6+rand()*14;
      c.beginPath();c.moveTo(-size,0);
      c.quadraticCurveTo(1,-size*.9,size,0);c.quadraticCurveTo(0,size*.88,-size,0);c.fill();
      c.restore();
    }
   }
  }

  branch(-15,47,105,9,.43,3);
  branch(1606,811,158,16,-2.25,4);
  branch(1578,610,94,8,-2.82,3);
  branch(-10,850,142,11,-.95,3);
  c.filter='blur(1.6px)';c.globalCompositeOperation='copy';c.drawImage(c.canvas,0,0);
 },1600,825);
 const mat=new THREE.MeshBasicMaterial({map:leaves,transparent:true,depthWrite:false,toneMapped:false,opacity:.77});
 const layer=plane(windowGroup,6.32,3.2,0,0,.006,mat);
 layer.raycast=()=>{};
 // The horizon moves more than the nearby trees relative to the reveal.
 return (yaw,pitch,day,active)=>{
  layer.visible=Boolean(active);
  if(!layer.visible)return;
  layer.position.x=.39*yaw;layer.position.y=.27*pitch;
  mat.color.setRGB(.021+day*.98,.038+day*.97,.070+day*.93);
  mat.opacity=.57+day*.18;
 };
}
