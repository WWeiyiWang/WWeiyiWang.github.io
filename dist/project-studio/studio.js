(() => {
 const header=document.querySelector('header'),rail=document.querySelector('.directory');
 const doc=document.documentElement;
 function resize(){
   const h=header.offsetHeight,r=matchMedia('(max-width:900px)').matches?rail.offsetHeight:0;
   doc.style.setProperty('--mast',h+'px');
   doc.style.setProperty('--rail',r+'px');
   window.chapterOffset=h+r+15;
   window.dispatchEvent(new Event('chapterresize'));
 }
 resize();
 const observer=new ResizeObserver(resize);
 [header,rail].forEach(el=>observer.observe(el));
})();
