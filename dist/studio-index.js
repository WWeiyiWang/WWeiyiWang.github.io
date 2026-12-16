import * as THREE from './vendor/three.module.min.js';
import {monitorY} from './studio-objects.js';

// Anchor each label to its object as the camera moves.
const anchors={
 laptop:[-.27,1.14,-.70],
 camera:[.07,.809,.075],about:[.055,.946,-.084],
 model:[.28,1.55,-.25],paper:[0,.068,.49],ticket:[0,.034,.385]
};
const compactModel=[.36,.005,.67];

const ns='http://www.w3.org/2000/svg';
function svg(parent,tag,attrs){
 const el=document.createElementNS(ns,tag);
 for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
 parent.append(el);return el;
}
export function annotate(stage,objects,hotbox,tools){
 const rows=objects.slice().sort((a,b)=>a.userData.n-b.userData.n).map(g=>{
   const {key,el,n}=g.userData;
   hotbox.append(el);
   el.querySelector('.spot-number').textContent=String(n).padStart(2,'0');
   return {g,key,el,anchor:anchors[key]?new THREE.Vector3(...anchors[key]):g.userData.anchor};
 });
 let last='';
 const v=new THREE.Vector3();
 const screen=rows.find(r=>r.key==='monitor').g;
 function screenX(camera,w,x,y){
  screen.localToWorld(v.set(x,y,.075)).project(camera);
  return (v.x+1)*w/2;
 }
 const dimensions=new ResizeObserver(()=>{last=''});
 for(const {el} of rows)dimensions.observe(el);
 return (camera)=>{
  const w=stage.clientWidth,h=stage.clientHeight;
  // Keep project links clear of the controls even after the visitor orbits the desk.
  const labelBottom=h-(tools?.offsetHeight??4);
  const id=[w,h,labelBottom,camera.zoom,...camera.position.toArray(),...camera.quaternion.toArray(),document.documentElement.lang].map(x=>typeof x==='number'?x.toFixed(4):x).join('/');
  if(last===id)return;
  last=id;
  const scale=h*camera.projectionMatrix.elements[5]/50;
  const compact=matchMedia("(max-width:565px)").matches;
  // Reserve the monitor's projected width so translation and orbit don't
  // draw Writing or About across the image or the lower-right project title.
  const displayLeft=screenX(camera,w,-1.225,monitorY-.36);
  const displayRight=screenX(camera,w,1.225,monitorY-.7);
  const inset=THREE.MathUtils.clamp(scale*.067,4,9);
  const gap=THREE.MathUtils.clamp(scale*.087,4,11);
  const bounds=rows.map(({anchor,el,key,g})=>{
    v.copy(anchor);
    if(compact&&key==='model')v.fromArray(compactModel);
    if(compact&&key==='ticket')v.x=-.54;
    g.localToWorld(v).project(camera);
    const x=(v.x+1)*w/2,y=(1-v.y)*h/2;
    const width=el.offsetWidth,height=el.offsetHeight;
    const below=key==='paper'||key==='ticket'||(compact&&key==='model');
    let left=x-width/2;
    if(key==='laptop')left=Math.min(left,displayLeft-width-inset);
    if(key==='about')left=Math.max(left,displayRight+inset);
    left=THREE.MathUtils.clamp(left,4,w-width-4);
    const flip=below?y+height+gap>labelBottom:y-height-gap<4;
    const top=Math.min(labelBottom-height,below!==flip?y+gap:y-height-gap);
    return {el,x,y,left,top,width,height};
  });
  const placed=[];
  for(const b of bounds){
    const {el,x,y,left,width,height}=b;
    const off=x<0||x>w||y<0||y>h;
    el.tabIndex=off?-1:0;el.style.visibility=off?'hidden':'';
    if(off)continue;
    for(const a of placed){
     if(left<a.left+a.width+4 && left+width+4>a.left && b.top<a.top+a.height+3 && b.top+height+3>a.top)
       b.top= a.top-height-5>0 && (y<a.y||a.top+a.height+5+height>labelBottom) ? a.top-height-5 : a.top+a.height+5;
    }
    el.style.left=left+'px';el.style.top=b.top+'px';
    placed.push(b);
  }
 };
}

const icons={
 'flower-edit':'<circle cx="12" cy="12" r="2.6"/>'+Array.from({length:6},(_,i)=>'<ellipse cx="12" cy="6" rx="2.65" ry="3.25" transform="rotate('+i*60+' 12 12)"/>').join(''),
 'window-edit':'<path d="M3 3H21V21H3ZM12 3V21M3 10H21"/>',
 'notes-edit':'<path d="M3 3H21V21H3ZM3 18L10 11L15 16L18 13L21 16"/><circle cx="15" cy="8" r="1.7"/>',
 reset:'<path d="M2 11H7M2 11V6M2 11A9 9 0 1 1 4 18"/>',
 replay:'<path d="M6 3L21 12L6 21Z"/>'
};
export function toolIcons(bar,reset,replay){
 bar.append(reset,replay);
 for(const el of bar.querySelectorAll('button')){
  const icon=svg(el,'svg',{viewBox:'0 0 24 24','aria-hidden':true});
  icon.innerHTML=icons[el===reset?'reset':el===replay?'replay':el.className];
  el.prepend(icon);
 }
}
