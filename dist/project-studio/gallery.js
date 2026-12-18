'use strict';

const $ = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
const pad = n => String(n).padStart(2, '0');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const symbols = {
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  expand: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  close: 'M5 5l14 14M5 19L19 5',
  zoom: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6M6 10h8m-4-4v8',
  shrink: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6M6 10h8',
  play: 'M6 4l13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6l-6 6'
};
function icon(name) {
  return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+symbols[name]+'"/></svg>';
}
function button(label, shape, handler) {
  const el = document.createElement('button');
  el.type = 'button';
  el.setAttribute('aria-label', label);
  if (shape) el.innerHTML = icon(shape);
  el.addEventListener('click', handler);
  return el;
}

// Native pan-y and pinch-zoom cancel the pointer stream. A horizontal
// drag (finger, stylus or mouse) advances just one slide, never a click.
function swipe(area, change, enabled = () => true) {
  let start = null, suppressClick = false;
  area.addEventListener('pointerdown', e => {
    suppressClick = false;
    start = e.isPrimary && e.button === 0 && enabled() ? e : null;
    if (start) e.target.setPointerCapture(e.pointerId);
  });
  area.addEventListener('pointercancel', () => start = null);
  area.addEventListener('pointerup', e => {
    const down = start;
    start = null;
    if (!down || down.pointerId!==e.pointerId || !enabled()) return;
    const dx = e.clientX - down.clientX;
    const dy = e.clientY - down.clientY;
    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy)*1.5) return;
    suppressClick = true;
    change(dx < 0 ? 1 : -1);
  });
  area.addEventListener('click', e => {
    if (suppressClick && e.detail) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
    suppressClick = false;
  }, true);
}

function arrows(event, change) {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    change(event.key === 'ArrowLeft' ? -1 : 1);
  }
}

const dialog = $('#lightbox'), viewer = $('#viewer'), footer = $('.viewer-foot');
const viewerTitle = $('#viewer-title'), zoomButton = $('#zoom'), openFile = $('#open-file');
const closeButton = $('#close');
let activeGallery = null, opener = null, zoomed = false;
closeButton.innerHTML = icon('close');
closeButton.onclick = () => dialog.close();
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  $('video', viewer)?.pause();
  if (activeGallery) activeGallery.reveal(false);
  activeGallery = null;
  viewer.replaceChildren();
  viewer.className='';
  footer.replaceChildren();
  document.documentElement.classList.remove('viewing');
  opener?.focus({preventScroll:true});
  opener = null;
});
function openViewer(trigger, title, isFilm) {
  opener = trigger;
  viewerTitle.textContent = title;
  dialog.classList.toggle('film', isFilm);
  zoomButton.hidden = isFilm;
  openFile.textContent = isFilm ? 'Open video' : 'Original image';
  document.documentElement.classList.add('viewing');
  dialog.showModal();
  closeButton.focus({preventScroll:true});
}
function setZoom(value) {
  zoomed = value;
  viewer.classList.toggle('magnified', zoomed);
  zoomButton.setAttribute('aria-pressed', String(zoomed));
  zoomButton.setAttribute('aria-label', zoomed ? 'Zoom out' : 'Zoom in');
  zoomButton.innerHTML = icon(zoomed ? 'shrink' : 'zoom');
  const img = $('img', viewer);
  if (!img) return;
  if (zoomed) {
    const width = viewer.clientWidth, height = viewer.clientHeight;
    const w = +img.getAttribute('width'), h = +img.getAttribute('height');
    const scale = Math.max(1, 2 * Math.min(width / w, height / h));
    img.style.width = Math.round(w * scale) + 'px';
    viewer.scrollLeft = (viewer.scrollWidth - width) / 2;
    viewer.scrollTop = (viewer.scrollHeight - height) / 2;
  } else {
    img.style.removeProperty('width');
    viewer.scrollTo(0,0);
  }
}
zoomButton.onclick = () => setZoom(!zoomed);
viewer.addEventListener('click', e => {
  if (activeGallery && e.target.tagName === 'IMG') setZoom(!zoomed);
});
swipe(viewer, d => activeGallery?.step(d), () => !!activeGallery && !zoomed);
dialog.addEventListener('keydown', e => {
  if (activeGallery) arrows(e, d => activeGallery.step(d));
});

function pager(gallery, parent) {
  const caption = document.createElement('span'), controls = document.createElement('span');
  const count = document.createElement('span');
  const prev = button('Previous image', 'prev', () => gallery.step(-1));
  const next = button('Next image', 'next', () => gallery.step(1));
  caption.className = 'caption';
  caption.setAttribute('aria-live','polite');
  caption.setAttribute('aria-atomic','true');
  controls.className = 'paging';
  count.className = 'counter';
  controls.append(prev, count, next);
  if (gallery.total > 1) parent.append(caption, controls);
  else parent.append(caption);
  return () => {
    const i = gallery.index;
    caption.textContent = gallery.current.alt;
    count.textContent = pad(i+1) + ' / ' + pad(gallery.total);
    // Move focus off a boundary button before it becomes disabled.
    if (!i && document.activeElement === prev) next.focus({preventScroll:true});
    if (i === gallery.total-1 && document.activeElement === next) prev.focus({preventScroll:true});
    prev.disabled = i === 0;
    next.disabled = i === gallery.total-1;
  };
}

class Gallery {
  constructor(root) {
    this.root = root;
    this.list = $('ul', root);
    this.images = all('li img', this.list);
    this.total = this.images.length;
    this.index = 0;
    this.title = root.getAttribute('aria-label');
    this.list.setAttribute('aria-label', this.title+' thumbnails');
    this.list.hidden = this.total === 1;
    for (const [prefix, max] of [['wide',5.4],['narrow',3.3]]) {
      const visible = Math.min(max, Math.max(1,this.total-0.5));
      root.style.setProperty('--'+prefix, visible);
      root.style.setProperty('--'+prefix+'-gaps', Math.floor(visible));
    }
    const figure = document.createElement('figure');
    const meta = document.createElement('figcaption');
    this.main = button('Enlarge image', null, () => this.open());
    this.main.className = 'large-image';
    this.main.innerHTML = '<img decoding="async" loading="lazy" alt=""><span class="expand">'+icon('expand')+'</span>';
    this.photo = $('img',this.main);
    this.updatePager = pager(this,meta);
    figure.append(this.main,meta);
    root.prepend(figure);
    this.thumbs = this.images.map((img,i) => {
      const thumbnail = button('Show image '+(i+1)+' of '+this.total+' · '+img.alt, null, () => this.select(i));
      img.replaceWith(thumbnail);
      thumbnail.append(img);
      thumbnail.dataset.image=img.getAttribute('src').split('/').pop().split('.')[0].replace('spread-','');
      return thumbnail;
    });
    root.addEventListener('keydown', e => arrows(e, d => this.step(d)));
    swipe(this.main, d => this.step(d));
    this.select(0,false);
    this.observer = new ResizeObserver(() => this.reveal(false));
    this.observer.observe(this.list);
  }
  get current() { return this.images[this.index]; }
  step(delta) { this.select(this.index+delta); }
  reveal(animate=true) {
    if (!this.list.clientWidth) return;
    const item = this.thumbs[this.index].getBoundingClientRect();
    const row = this.list.getBoundingClientRect();
    const offset = item.left - row.left + this.list.scrollLeft;
    const gap = parseFloat(getComputedStyle(this.list).gap);
    const pitch = item.width + gap;
    const last = this.list.scrollWidth-this.list.clientWidth;
    let target;
    if (!this.index) target=0;
    else if (this.index === this.total-1) target=last;
    else if (item.left < row.left-1) target=offset;
    else if (item.right > row.right+1) target=offset-(Math.floor((row.width+gap)/pitch)-1)*pitch;
    if (target != null) this.list.scrollTo({left:target,behavior:animate && !motion.matches?'smooth':'instant'});
  }
  select(index, animate=true) {
    if (index < 0 || index >= this.total) return;
    this.index = index;
    this.photo.alt = this.current.alt;
    this.photo.src = this.current.src;
    this.root.dataset.image = this.current.getAttribute('src').split('/').pop().split('.')[0].replace('spread-','');
    this.main.setAttribute('aria-label', 'Enlarge image '+(index+1)+' of '+this.total+' · '+this.current.alt);
    const thumbFocused = this.list.contains(document.activeElement);
    this.thumbs.forEach((el,i)=>{
      el.setAttribute('aria-current',String(i===index));
      el.tabIndex = i===index ? 0 : -1;
    });
    if (thumbFocused) this.thumbs[index].focus({preventScroll:true});
    this.updatePager();
    this.reveal(animate);
    if (activeGallery === this) this.refreshViewer();
  }
  open() {
    activeGallery = this;
    this.updateLightbox = pager(this,footer);
    openViewer(this.main,this.title,false);
    this.refreshViewer();
  }
  refreshViewer() {
    const image = this.current.cloneNode();
    image.loading = 'eager';
    viewer.replaceChildren(image);
    openFile.href = image.src;
    setZoom(false);
    this.updateLightbox();
  }
}
all('.gallery').forEach(root => new Gallery(root));

const links = all('.chapter-nav a'), sections = all('.document-section');
function scrollFlag() {
  const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const ix = atEnd ? sections.length-1 : sections.reduce((n,s,i)=>s.getBoundingClientRect().top<=window.chapterOffset+20?i:n,0);
  if (links[ix].classList.contains('on')) return;
  links.forEach((a,i)=>{
    a.classList.toggle('on',ix===i);
    if (ix===i) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  const nav = links[ix].parentElement;
  const active = links[ix].getBoundingClientRect();
  if (nav.scrollWidth>nav.clientWidth && (active.left < 12 || active.right > nav.clientWidth - 12)) {
    nav.scrollLeft += active.left - nav.getBoundingClientRect().left - (nav.clientWidth-active.width)/2;
  }
}
window.addEventListener('chapterresize',scrollFlag);
window.addEventListener('scroll',scrollFlag,{passive:true});
scrollFlag();

// Redirect bookmarks from the old Interaction tabs to the corresponding study.
const oldView=new URLSearchParams(location.search).get('view');
if(location.hash==='#interaction' && ['posture','rhythm','control'].includes(oldView)){
  location.replace('./#'+oldView);
}
function revealProjectRecord(){
  if(location.hash==='#project-record'||location.hash==='#team'){
    document.getElementById('project-record').open=true;
    if(location.hash==='#team') document.getElementById('team')?.scrollIntoView();
  }
}
revealProjectRecord();
window.addEventListener('hashchange',revealProjectRecord);

// The original 30 fps deployment film is used for both silent loops.
// Pause offscreen loops and respect manual pause and reduced-motion settings.
const loops = all('#motion video, #deployment video');
const demos = all('.demo video');
const allowLoop = new Map(loops.map(v => [v,!motion.matches]));
const visibleLoops = new Set();
function canLoop(v){
  return visibleLoops.has(v) && !document.hidden && !dialog.open && demos.every(d=>d.paused);
}
function syncLoops(){
  for(const v of loops){
    if(!canLoop(v)) v.pause();
    else if(v.paused && allowLoop.get(v)) v.play().catch(()=>{});
  }
}
const visibilityObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.intersectionRatio>=.22) visibleLoops.add(entry.target);
    else visibleLoops.delete(entry.target);
  }
  syncLoops();
},{threshold:[0,.22]});
for(const v of loops){
  v.autoplay=false;
  v.addEventListener('pause',()=>{if(canLoop(v)) allowLoop.set(v,false)});
  v.addEventListener('play',()=>allowLoop.set(v,true));
  visibilityObserver.observe(v);
}
motion.addEventListener('change',()=>{
  for(const v of loops){
    allowLoop.set(v,!motion.matches);
    if(motion.matches) v.pause();
  }
  syncLoops();
});
function pauseDemos(except=null){
  for(const v of demos) if(v!==except) v.pause();
}
const demoVisibility=new IntersectionObserver(entries=>{
  for(const {target:v,isIntersecting} of entries){
    if(!isIntersecting && !v.paused && document.fullscreenElement!==v &&
       document.pictureInPictureElement!==v && !v.webkitDisplayingFullscreen) v.pause();
  }
});
for(const v of demos){
  demoVisibility.observe(v);
  const start=v.parentElement.querySelector('.demo-start');
  const reset=()=>{
    v.controls=false;
    v.tabIndex=-1;
    start.hidden=false;
  };
  reset();
  start.addEventListener('click',async()=>{
    const keyboard=document.activeElement===start && start.matches(':focus-visible');
    start.hidden=true;
    v.controls=true;
    v.tabIndex=0;
    if(keyboard) v.focus({preventScroll:true});
    try{
      if(v.ended) v.currentTime=0;
      await v.play();
    }catch{
      v.controls=true;
      if(v.error) {
        const link=document.createElement('a');
        link.href=v.getAttribute('src');
        link.textContent='Open video ↗';
        link.className='smallLink';
        v.parentElement.after(link);
      }
    }
  });
  v.addEventListener('play',()=>{pauseDemos(v);syncLoops()});
  v.addEventListener('pause',syncLoops);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) pauseDemos();
  syncLoops();
});
new MutationObserver(()=>{
  if(dialog.open)pauseDemos();
  syncLoops();
}).observe(dialog,{attributes:true,attributeFilter:['open']});

// Use the project poster during loading and on replay, not over the playing film.
for(const watchFilm of all('button[data-film]'))watchFilm.addEventListener('click',()=>{
  const video=document.createElement('video');
  const {film:file,poster,title}=watchFilm.dataset;
  const name=title+' · Project film';
  video.controls=true;
  video.playsInline=true;
  video.poster=poster;
  video.setAttribute('aria-label',name);
  const replay=document.createElement('button');
  replay.type='button';
  replay.hidden=true;
  replay.className='film-replay';
  const still=new Image();
  still.src=poster;
  still.alt='';
  const text=document.createElement('span');
  text.className='demo-badge';
  text.append(document.createElement('i'),document.documentElement.lang.startsWith('zh')?'重新播放':'Replay film');
  replay.append(still,text);
  video.addEventListener('ended',()=>{
    video.hidden=true;
    replay.hidden=false;
    if(dialog.open)replay.focus({preventScroll:true});
  });
  replay.addEventListener('click',()=>{
    replay.hidden=true;
    video.hidden=false;
    video.currentTime=0;
    video.focus({preventScroll:true});
    video.play().catch(()=>{});
  });
  viewer.replaceChildren(video,replay);
  openFile.href=file;
  openViewer(watchFilm,name,true);
  video.src=file;
  video.play().catch(()=>{});
});
