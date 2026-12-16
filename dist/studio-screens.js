// Each display keeps just the current and following cover in memory.
// Motion is driven by the desk's own clock, including its visibility rules.
export function studioScreens({texture,uiFace,say,trackIntroImage,reduced}){
 const data=JSON.parse(document.querySelector('#screen-library').textContent);
 const W=1024,H=600;
 const titleFace='Georgia, "Songti SC", "SimSun", serif';
 const pad=n=>String(n).padStart(2,'0');
 function page(item,image,writing,index,total){
  const slide=document.createElement('canvas');slide.width=W;slide.height=H;
  const c=slide.getContext('2d'),night=document.documentElement.dataset.theme==='night';
  const ink=night?'#e6e8eb':'#1c2024',paper=night?'#17202b':'#f6f5ef';
  const title=say(...item.title);
  function photo(x,y,w,h){
   if(!image.naturalWidth)return;
   const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);
   c.drawImage(image,(image.naturalWidth-w/scale)*.5,(image.naturalHeight-h/scale)*.5,w/scale,h/scale,x,y,w,h);
  }
  function type(text,x,y,size,face=uiFace){
   c.font='400 '+size+'px '+face;c.fillText(text,x,y);
  }
  // Keep all lettering on paper, clear of the lid and of the cover artwork.
  c.fillStyle=paper;c.fillRect(0,0,W,H);
  if(!writing){
   const left=596,right=W-39,col=right-left;
   photo(36,36,524,528);
   c.fillStyle=ink;
   const keywords=say(item.keywords?.en,item.keywords?.zh)||[];
   const linesFor=(text,size)=>{
    c.font='400 '+size+'px '+titleFace;
    const lines=[];let line='';
    for(const word of text.split(' ')){
     const proposed=line?line+' '+word:word;
     if(line&&c.measureText(proposed).width>col){lines.push(line);line=word}
     else line=proposed;
    }
    if(line)lines.push(line);
    return lines;
   };
   // Fit by measured width instead of scaling individual words horizontally.
   const labels=keywords.flatMap(word=>linesFor(word,34));
   let size=100,lines;
   for(;size>=38;size-=2){
    lines=linesFor(title,size);
    if(lines.every(line=>c.measureText(line).width<=col)&&
       lines.length*size*1.03+labels.length*40<=348)break;
   }
   // Leave the lower right to the title. Wrap longer names upwards from
   // the same bottom edge as the photograph, including any descenders.
   c.textAlign='right';
   const baseline=H-36-Math.max(0,c.measureText(lines.at(-1)).actualBoundingBoxDescent);
   lines.forEach((line,i)=>type(line,right,baseline-(lines.length-1-i)*size*1.03,size,titleFace));
   c.textAlign='left';
   type(pad(index+1)+' / '+pad(total),left,80,36);
   c.textAlign='right';type('↗',right,81,61);
   c.fillRect(left,109,col,2.5);
   c.textAlign='left';
   type(String(item.year||''),left,164,34);
   c.fillStyle=night?'#c5cbd2':'#46494c';
   labels.forEach((line,i)=>type(line,left,205+40*i,34,titleFace));
  }else{
   // The desk label identifies Writing. Give the cover the full left column.
   const left=494,right=W-39,col=right-left;
   photo(36,36,422,H-72);
   c.fillStyle=ink;
   c.textAlign='right';type(item.year,right,80,36);
   c.textAlign='left';c.fillRect(left,109,col,2.5);
   // Fit full titles in their original language, including the longer papers.
   const words=title.includes(' ')?title.split(' '):[...title];
   const gap=title.includes(' ')?' ':'';
   for(let size=57;size>=22;size--){
    c.font='400 '+size+'px '+titleFace;
    const lines=[];let line='';
    for(const word of words){
     const trial=line?line+gap+word:word;
     if(line&&c.measureText(trial).width>col){lines.push(line);line=word}
     else line=trial;
    }
    lines.push(line);
    if(lines.length*size*1.09>330&&size>22)continue;
    lines.forEach((l,j)=>type(l,left,138+size*(.89+j*1.09),size,titleFace));
    break;
   }
   c.fillRect(left,484,col,2);
   type(pad(index+1)+' / '+pad(total),left,546,30);
   c.textAlign='right';type('↗',right,549,48);
  }
  return slide;
 }
 function deck(items,writing){
  // Use the texture's mipmaps when the desk shrinks down to phone width.
  const map=texture(()=>{},W,H);
  const ctx=map.image.getContext('2d');
  let current,next,elapsed=0,mix=0;
  const interval=writing?8250:6250,travel=790;
  function render(){
   if(!current?.page)return;
   const x=Math.round(W*mix);
   ctx.drawImage(current.page,-x,0);
   if(next?.page&&x)ctx.drawImage(next.page,W-x,0);
   map.needsUpdate=true;
  }
  function paint(entry){
   entry.page=page(items[entry.index],entry.image,writing,entry.index,items.length);
  }
  function load(index,first=false){
   const image=new Image(),entry={index,image};
   if(first)trackIntroImage(image);
   image.onload=()=>{paint(entry);if(current===entry)render()};
   image.onerror=()=>{entry.failed=true};
   image.src=items[index].cover;
   return entry;
  }
  current=load(0,true);paint(current);render();
  return {
   map,
   get url(){return items[mix>=.5?next.index:current.index].url},
   refresh(){paint(current);if(next?.page)paint(next);render()},
   tick(delta,held){
    // A pause should leave one complete, clickable cover in view.
    if(items.length<2||!delta||(held&&mix===0))return false;
    elapsed+=delta;
    if(!next&&elapsed>interval-2800)next=load((current.index+1)%items.length);
    if(next?.failed){
     const i=(next.index+1)%items.length;
     next=i===current.index?null:load(i);
     if(!next)elapsed=0;
    }
    if(elapsed<interval)return false;
    if(!next?.page){elapsed=interval;return false}
    const t=Math.min(1,(elapsed-interval)/travel);
    mix=t*t*t*(10-15*t+6*t*t);
    if(t>=1){current=next;next=null;elapsed=0;mix=0}
    render();return true;
   }
  };
 }
 const monitor=deck(data.projects,false),laptop=deck(data.writing,true);
 const toggle=document.createElement('button');
 toggle.type='button';toggle.className='screen-toggle';
 const heading=document.querySelector('.desk-heading');
 let paused=false,last=0;
 function updateControl(){
  toggle.hidden=reduced.matches;
  toggle.title=paused?say('Play screen slides','播放屏幕轮播'):say('Pause screen slides','暂停屏幕轮播');
  toggle.setAttribute('aria-label',toggle.title);
  toggle.classList.toggle('is-paused',paused);
 }
 toggle.addEventListener('click',()=>{paused=!paused;updateControl()});
 reduced.addEventListener('change',updateControl);
 new MutationObserver(()=>{monitor.refresh();laptop.refresh();updateControl()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','lang']});
 updateControl();
 document.addEventListener('visibilitychange',()=>{last=0});
 return {
  monitor,laptop,
  mount(){heading.insertBefore(toggle,heading.querySelector('.theme-switch'))},
  step(now,hold){
   const dt=last?Math.min(now-last,180):0;last=now;
   if(window.deskIntro?.active)return false;
   const held=paused||hold||reduced.matches||document.querySelector('dialog[open]');
   const a=monitor.tick(dt,held),b=laptop.tick(dt,held);
   return a||b;
  }
 };
}
