import * as THREE from './vendor/three.module.min.js';

// Width, height, hanging point, cant and the strips of drafting tape.
const sheets=[
 [1.67,1.24,-4.79,3.71, .021,[[0,.34,-.07]]],
 [1.58,1.18, 4.65,3.51,-.026,[[-.39,.21,.54],[.39,.22,-.58]]],
 [1.25,1.18,-4.52,2.31,-.037,[[-.08,.32,.07]]]
];

export function pinUp(root,texture){
 const tapeMap=texture((c,w,h)=>{
  // Very small irregularities on the torn ends, and crosswise paper fibres.
  for(let r=0;r<h;r++){
   c.fillStyle='rgba(242,222,176,'+(.79+.09*Math.sin(r*19))+')';
   c.fillRect(3+Math.sin(r*7)*3,r,w-7+Math.cos(r*11)*3,1);
  }
  c.fillStyle='rgba(129,100,61,.13)';c.fillRect(3,h-2,w-6,2);
 },192,48);
 const tape=new THREE.MeshStandardMaterial({map:tapeMap,roughness:1,transparent:true,depthWrite:false});
 const shadowMap=texture((c,w,h)=>{
  c.filter='blur(7px)';c.fillStyle='rgba(49,32,15,.24)';c.fillRect(23,23,w-46,h-46);
  c.filter='blur(2px)';c.fillStyle='rgba(31,22,15,.16)';c.fillRect(23,23,w-46,h-46);
 },384,384);
 const shadow=new THREE.MeshBasicMaterial({map:shadowMap,toneMapped:false,transparent:true,depthWrite:false});
 return sheets.map(([w,h,x,y,roll,strips],i)=>{
  const sheet=new THREE.PlaneGeometry(w,h,24,18);
  const p=sheet.attributes.position;
  for(let j=0;j<p.count;j++){
   const u=p.getX(j)/w+.5,v=.5-p.getY(j)/h;
   const corner=i===1?1-u:u;
   const curl=Math.pow(Math.max(0,(corner+v-1.67)/.33),2);
   p.setZ(j,.009*v*Math.sin(9*u+i)+.057*curl);
   p.setY(j,p.getY(j)+.014*curl);
  }
  sheet.computeVertexNormals();
  const print=new THREE.Mesh(sheet,new THREE.MeshStandardMaterial({roughness:.96}));
  print.position.set(x,y,-2.632);print.rotation.z=roll;print.receiveShadow=true;
  print.userData={action:'note',noteIndex:i};
  root.add(print);
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(w*1.14,h*1.14),shadow);
  contact.position.set(.012,-.021,-.014);contact.raycast=()=>{};print.add(contact);
  for(const [offset,length,angle] of strips){
   const tab=new THREE.Mesh(new THREE.PlaneGeometry(w*length,.112),tape);
   tab.position.set(w*offset,h*.5-(strips.length>1?.054:0),.009);
   tab.rotation.z=angle;tab.renderOrder=1;print.add(tab);
  }
  return print;
 });
}

// Use the catalogue title instead of printing a file slug on the wall.
export function captionedPrint(ctx,img,index,entry,catalog,face){
 const {width:w,height:h}=ctx.canvas;
 const caption=catalog.find(p=>p.slug===entry.project)?.name||
  (entry.image.endsWith('/generic-traditional-slide-0.webp')?'Model study':'Studio');
 const pad=w*.047,band=h*.183;
 ctx.fillStyle='#faf8ef';ctx.fillRect(0,0,w,h);
 const scale=Math.min((w-pad*2)/img.naturalWidth,(h-pad-band)/img.naturalHeight);
 const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
 ctx.drawImage(img,(w-iw)/2,pad+(h-pad-band-ih)/2,iw,ih);
 ctx.fillStyle='#272722';
 ctx.font='500 '+w*.080+'px '+face;
 const size=w*.080*Math.min(1,(w*.75)/ctx.measureText(caption).width);
 ctx.font='500 '+size+'px '+face;ctx.textBaseline='middle';
 ctx.fillText(caption,pad,h-band*.48);
 ctx.font='400 '+w*.064+'px '+face;ctx.textAlign='right';
 ctx.fillText('0'+(index+1),w-pad,h-band*.48);
}
