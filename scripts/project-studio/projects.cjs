const fs=require('node:fs');
const path=require('node:path');
const editions=require('./editions.cjs');
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const label=(en,zh)=>`<span data-en="${esc(en)}" data-zh="${esc(zh)}">${esc(en)}</span>`;
const number=n=>String(n).padStart(2,'0');

function asset(src){
  if(!/^\/(images|videos)\/[\w./-]+$/.test(src)||src.includes('..')||!fs.existsSync('dist'+src))throw Error('Invalid asset '+src);
  return src;
}

// Read the WebP canvas size without a native image dependency on the publishing server.
function dimensions(src){
  const data=fs.readFileSync('dist'+src);
  if(data.toString('ascii',8,12)!=='WEBP')throw Error('Expected WebP for '+src);
  switch(data.toString('ascii',12,16)){
    case 'VP8X': return {width:1+data.readUIntLE(24,3),height:1+data.readUIntLE(27,3)};
    case 'VP8 ': return {width:data.readUInt16LE(26)&16383,height:data.readUInt16LE(28)&16383};
    case 'VP8L': return {width:1+(data.readUInt16LE(21)&16383),height:1+((data.readUInt32LE(21)>>>14)&16383)};
    default: throw Error('Unknown WebP header for '+src);
  }
}
function getFilm(p,clip){
  const src=asset(clip.src),poster=asset(clip.poster);
  const data=fs.readFileSync('dist'+src);
  const offset=data.indexOf('mvhd');
  if(offset===-1||data[offset+4]!==0)throw Error('Missing film length for '+src);
  const length=Math.round(data.readUInt32BE(offset+20)/data.readUInt32BE(offset+16));
  const duration=number(Math.floor(length/60))+':'+number(length%60);
  const trigger=`<button class="play" type="button" data-film="${src}" data-poster="${poster}" data-title="${esc(p.name)}"><i aria-hidden="true"></i>${label('Watch film','观看影片')}<span>${duration}</span></button>`;
  const player=`<div class="demo"><video playsinline controls preload="none" poster="${poster}" src="${src}" aria-label="${esc(p.name)} · ${esc(clip.title[0])}"></video>
    <button class="demo-start" type="button" hidden><span class="demo-badge"><i aria-hidden="true"></i>${label('Watch film','观看影片')}<time>${duration}</time></span></button></div>`;
  return {trigger,player};
}


module.exports=function buildProjects({projects,models},shell,write){
  const fragment=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
  const viewer=fragment('viewer.html');
  const shared='<link rel="stylesheet" href="/project-studio/gallery.css"><link rel="stylesheet" href="/project-studio/studio.css"><script defer src="/project-studio/studio.js"></script><script defer src="/project-studio/gallery.js"></script>';
  for(const [index,p] of projects.entries()){
    const next=projects[(index+1)%projects.length];
    const isBamor=p.slug==='bamor';
    const head=shared+(isBamor?'':'<link rel="stylesheet" href="/project-studio/edition.css">');
    const mainClass=isBamor?'case':'case portfolio-case';
    const body=isBamor?fragment('bamor.html'):renderEdition(p,models);
    const nav='<div class="next-project"><a href="/projects/">'+label('All projects','全部项目')+'</a><a href="/projects/'+next.slug+'/">'+label('Next: '+next.name+' →','下一个：'+next.name+' →')+'</a></div>';
    write('projects/'+p.slug,shell(p.name,'PROJECTS',body+viewer+nav+'</div>',{mainClass,head}));
  }
};

function renderEdition(p,models){
    const cover=asset(p.cover);
    const d=editions[p.slug];
    const blocks=p.sections.flatMap(s=>s.blocks||[s]);
    const images=blocks.flatMap(s=>s.images||[]);
    const clip=blocks.find(s=>s.type==='video');
    const film=clip&&getFilm(p,clip);
    const brief=blocks.find(s=>s.title[0]==='Project brief').text[0].split(/\n+/).map(v=>v.trim()).filter(Boolean);
    const texts=blocks.filter(s=>s.type==='text'&&s.title[0]!=='Project brief');
    const model=models.find(m=>m.project===p.slug);
    const keywords=p.category[0].replace(/ *· */g,' · ');
    const topText=texts.find(s=>s.title[0]==='My role')||texts.find(s=>s.title[0]==='Research methods');
    const note=s=>`<small>${label(...s.title)}</small><p>${label(...s.text)}</p>`;
    const record=`<details id="project-record"><summary>${label('Project record & credits','项目资料与署名')}</summary>
      <p>${esc(p.name)} · ${esc(p.year)}</p>
      ${texts.map(note).join('\n')}</details>`;
    const hero=`<div class="hero${d.light?' pale':''}" style="--ground:${d.light||'#050506'};--focus:${d.focus};--size:${d.scale}vw">
      <img fetchpriority="high" src="${cover}" alt="${esc(d.alt)}">
      <div class="copy"><span class="micro">${esc(p.previewKeywords.en[0])} &nbsp; / &nbsp; ${esc(p.year)}</span>
      <h1>${d.title.map(esc).join('<br>')}</h1><p>${esc(p.subtitle[0]).replaceAll('\n','<br>')}</p>${film?.trigger||''}</div>
      <a class="down" href="#overview" aria-label="Scroll to project overview">↓</a></div>`;
    const nav=d.chapters.map(([id,en,zh],i)=>`<a href="#${id}"><span>${number(i+1)}</span>${label(en,zh)}</a>`).join('');
    const chapters=[];
    let used=0;
    const paras=[];
    for(const [i,part] of d.chapters.entries()){
      const [id,en,zh,heading,indices,media,frame=1.414,ground='white']=part;
      const marker=`<small>${number(i+1)} &nbsp; ${label(i===0?'Project overview':en,zh)}</small>`;
      const copy=(i===0?heading:indices).map(n=>{
        paras.push(n);
        return `<p>${esc(brief[n])}</p>`;
      }).join('\n');
      let body;
      if(id==='overview'){
        body=`<div class="intro"><div>${marker}<h2 class="lead">${esc(d.question)}</h2>${copy}
          ${model?`<a class="smallLink" href="/other-work/models/#model-${model.slug}">${label('View physical model ↗','查看实体模型 ↗')}</a>`:''}</div>
          <aside><small>${label('Keywords','关键词')}</small><p>${esc(keywords)}</p>${note(topText)}</aside></div>`;
      }else{
        body=`<div class="split"><div>${marker}<h2>${esc(heading)}</h2></div>${copy}</div>`;
        if(media==='film')body+=film.player;
        else{
          const items=[];
          for(const caption of media){
            const image=images[used++];
            const src=asset(image.src);
            const {width,height}=dimensions(src);
            items.push(`<li><img src="${src}" loading="lazy" decoding="async" width="${width}" height="${height}" alt="${esc(caption)}"></li>`);
          }
          body+=`<div class="gallery plates" style="--ratio:${frame};--mat:${ground}" role="region" aria-roledescription="gallery" aria-label="${esc(heading)}">
            <ul class="sources">${items.join('\n')}</ul></div>`;
        }
      }
      if(i===d.chapters.length-1)body+=record;
      chapters.push(`<section class="document-section" id="${id}">${body}</section>`);
    }
    if(used!==images.length||paras.join()!==brief.map((_,i)=>i).join()||!!film!==d.chapters.some(x=>x[5]==='film')||d.title.join(' ')!==p.name)throw Error('Content mismatch for '+p.slug);
    return hero+`
      <div class="inner"><div class="project-document">
        <aside class="directory"><p class="eyebrow">${label('In this project','项目内容')}</p><nav class="chapter-nav" aria-label="Project sections">${nav}</nav></aside>
        <article>${chapters.join('\n')}</article>
      </div>`;
}
