import * as THREE from './vendor/three.module.min.js';

function seeded(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}

// A second, off-camera sash window. Its muntins and leaves interrupt the
// directional light only, keeping the cool sky bounce intact in the shade.
export function sideLight(texture) {
  const random = seeded(391);
  // Transmittance of the side opening in the plane of the desk. Soft edges
  // model the penumbra. Only the shadow-casting key uses this mask.
  const mask=texture((c,w,h)=>{
    c.fillStyle='#555';c.fillRect(0,0,w,h);
    c.save();c.transform(1,.21,-.53,1,165,-238);
    const wash=c.createLinearGradient(0,0,w,0);
    for(const [at,tint] of [[0,'#aaa'],[.24,'#fff'],[.72,'#fafafa'],[1,'#aaa']])wash.addColorStop(at,tint);
    c.fillStyle=wash;
    for(let i=-1;i<4;i++)for(let j=0;j<3;j++)c.fillRect(i*445,j*401,422,382);
    c.restore();
    // Keep just a few overlapping branches at the edge of the illuminated area.
    for(let i=0;i<17;i++){
      const x=i<12?random()*238:w-random()*118,y=random()*h;
      for(let j=0;j<13;j++){
        c.fillStyle='rgba(28,28,28,'+(.13+random()*.3)+')';
        c.beginPath();c.ellipse(x+(random()-.5)*163,y+(random()-.5)*113,14+random()*30,7+random()*9,random()*3,0,6.29);c.fill();
      }
    }
    c.filter='blur(10px)';c.globalCompositeOperation='copy';c.drawImage(c.canvas,0,0);
  },1280,640);
  mask.colorSpace=THREE.NoColorSpace;
  const daylight={value:1};
  const patched=new Set();
  function apply(object){
    const m=object.material;
    if(!m?.isMeshStandardMaterial || patched.has(m))return;
    patched.add(m);
    m.onBeforeCompile=s=>{
      s.uniforms.sunMask={value:mask};
      s.uniforms.daylight=daylight;
      s.vertexShader='varying vec3 studioPosition;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vec4 localPoint = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          localPoint = instanceMatrix * localPoint;
        #endif
        studioPosition=(modelMatrix*localPoint).xyz;
        #include <project_vertex>`);
      const direct='getDirectionalLightInfo( directionalLight, directLight );';
      const lighting=THREE.ShaderChunk.lights_fragment_begin.replace(direct,direct+`
        #if UNROLLED_LOOP_INDEX == 0
          vec2 uvLight=(studioPosition.xz+vec2(1.12,.48)*studioPosition.y)/vec2(15.,7.5)+vec2(.5,.51);
          directLight.color*=mix(1.,texture2D(sunMask,uvLight).r,daylight);
        #endif
      `);
      s.fragmentShader='varying vec3 studioPosition; uniform sampler2D sunMask; uniform float daylight;\n'
        +s.fragmentShader.replace('#include <lights_fragment_begin>',lighting);
    };
    m.customProgramCacheKey=()=> 'studio-side-light';
  }
  return {apply,daylight};
}

// Warm plaster, diffuse occlusion at the wall junctions and a soft sash shadow.
export function plaster(texture) {
  return texture((c,w,h)=>{
    const random=seeded(175);
    const base=c.createLinearGradient(0,0,0,h);
    ['#dbcab7','#f3e7da','#dfcdbb','#ac9682'].forEach((v,i)=>base.addColorStop([0,.35,.71,1][i],v));
    c.fillStyle=base;c.fillRect(0,0,w,h);
    const wash=(x,y,a,b,col)=>{
      c.save();c.translate(x,y);c.scale(a,b);
      const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'rgba(80,48,22,0)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    };
    wash(1120,779,920,192,'#4c321751');
    wash(1540,400,150,315,'#57342541');
    wash(485,400,140,345,'#63381928');
    wash(1055,607,620,99,'#4729116b');
    for(let i=0;i<540;i++)wash(random()*w,random()*h,5+random()*79,5+random()*54,'rgba(112,85,56,.022)');
    const pix=c.getImageData(0,0,w,h),d=pix.data;
    for(let i=0;i<d.length;i+=4){
      const v=(random()+random()-1)*17;
      d[i]+=v;d[i+1]+=v;d[i+2]+=v;
    }
    c.putImageData(pix,0,0);
  },2048,1024);
}

export function oak(texture) {
  return texture((ctx,w,h)=>{
    const random=seeded(471);
    const grain=ctx.createImageData(w,h),a=grain.data;
    const sin=Math.sin,cos=Math.cos;
    for(let y=0;y<h;y++){
      const board=Math.floor(y*5/h), base=board*83;
      for(let x=0;x<w;x++){
        const u=x+base,v=y+base;
        const bend=sin(u*.004+v*.02)*5+sin(u*.009+v*.008)*2;
        const r=Math.hypot((u-700)*.15,(v-352)*.92);
        const t=v+bend+Math.exp(-r*.023)*18+sin(u*.022+v*.07)*.65;
        const lines=sin(t*1.48+.9*sin(t*.28))+sin(t*.57+sin(u*.03)*.27)+sin(t*.18);
        const ring=Math.pow(.5+.5*cos(1.08*r),4)*Math.exp(-r*.039);
        const k=lines*3.3-30*ring+sin(t*.05)*5+cos(t*.092+u*.005)*4+(random()-.5)*11+[3,-4,0,-3,2][board];
        const j=(y*w+x)*4;
        a[j]=191+k;a[j+1]=145+k;a[j+2]=104+k*.89;a[j+3]=255;
      }
    }
    ctx.putImageData(grain,0,0);
    for(let i=0;i<4400;i++){
      const x=random()*w,y=random()*h;
      ctx.strokeStyle=i%3?'#69331620':'#fddaa83b';
      ctx.lineWidth=.3+random()*.8;
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+29,y+random()*2,x+random()*122,y+random()*4-2);ctx.stroke();
    }
  },1536,576);
}

// A small, shared light tent for glints in glass, glazing and brushed metal.
export function studioReflection(texture) {
  const tx=texture((c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [s,v] of [[0,'#aaa69e'],[.44,'#8d8f93'],[.54,'#44362e'],[.85,'#c39975'],[1,'#5f5954']])g.addColorStop(s,v);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#fff9ea';
    for(const x of [22,65,234,278,387,424])c.fillRect(x,54,36,76);
    c.fillRect(144,65,9,68);
  },512,256);
  tx.mapping=THREE.EquirectangularReflectionMapping;
  return tx;
}
