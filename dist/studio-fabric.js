// A travelling pressure front catches each panel in turn. Integrate the tangent
// down each strip to preserve the hanging length, even at the peak of a gust.
export function linenBreeze(curtains) {
  let start, active=false, strength=1, lead=0, duration=4.8;
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const panels=curtains.map(mesh=>{
    const {widthSegments:cols,heightSegments:rows}=mesh.geometry.parameters;
    const position=mesh.geometry.attributes.position;
    return {mesh,cols,rows,position,base:new Float32Array(position.array.length),side:Math.sign(mesh.position.x),amount:0};
  });
  // Keep the outside ring pinned. At full draw the inside edges meet at
  // the centre mullion. The same fabric relaxes into shallower flutes.
  function pull(mesh,fraction){
    const panel=panels.find(p=>p.mesh===mesh);
    const {position,cols,rows,side,base}=panel;
    const f=panel.amount=Math.min(1,Math.max(0,fraction));
    const inner=2.65*(1-f),span=3.51-inner;
    const rings=mesh.userData.rings;
    rings.forEach((ring,i)=>{ring.position.x=side*(inner+.032+(span-.064)*i/(rings.length-1))});
    const colors=mesh.geometry.attributes.color;
    for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
      const u=c/cols,v=r/rows,i=r*(cols+1)+c;
      const phase=2*Math.PI*u*(rings.length-1)+.55*v+.19*Math.sin(8*u+v*3.1);
      const pleat=Math.cos(phase);
      const flare=(u-.5)*.28*v+.13*Math.sin(Math.PI*v);
      const k=i*3;
      base[k]=side*(inner+span*u+flare*(1-f))-mesh.position.x;
      base[k+1]=( .5-v)*3.27+.019*pleat*v-.025*f*Math.sin(Math.PI*u*6)**2;
      base[k+2]=(.094-.039*f)*pleat*(.56+.44*Math.sin(v*1.95))+.027*Math.sin(v*4+u*7);
      const value=.88+.12*pleat*(1-f*.6);
      colors.setXYZ(i,value,value,value);
    }
    position.array.set(base);position.needsUpdate=true;colors.needsUpdate=true;
    mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();
  }
  for(const p of panels)pull(p.mesh,0);
  function reset(){
    if(!active)return;
    for(const {mesh,position,base} of panels){
      position.array.set(base);
      position.needsUpdate=true;
      mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();
    }
    active=false;
  }
  return {
    pull,
    amount(mesh){return panels.find(p=>p.mesh===mesh).amount;},
    get coverage(){return (panels[0].amount+panels[1].amount)*.5;},
    get active(){return active;},
    update(time,enabled){
      if(!enabled){reset();start=undefined;return 0;}
      if(start===undefined)start=time+.75;
      if(time<start)return 0;
      if(time>start+duration+1.1){
        reset();
        start=time+4+Math.random()*6;
        lead=1-lead;
        strength=.66+.42*Math.random();
        duration=3.9+Math.random()*1.6;
        return 0;
      }
      active=true;
      const elapsed=time-start;
      for(const [index,{mesh,cols,rows,position,base,side,amount}] of panels.entries()){
        const primary=index===lead;
        const age=elapsed-(primary?0:.61);
        const amplitude=strength*(primary?1:.58);
        for(let col=0;col<=cols;col++){
          const u=col/cols, loose=(1-u)**1.45;
          let x=0,lift=0,z=0;
          for(let row=1;row<=rows;row++){
            const v=row/rows, p=row*(cols+1)+col, k=p*3;
            const t=age-.24*u-.24*v;
            const pressure=smooth(t/1.25)*smooth((duration-t)/(duration*.66))*amplitude;
            const wave=t*3.8-v*5.3+u*3.1;
            const arc=pressure*(.48+.52*loose)*(.38+.72*v);
            const forward=arc*(1-.66*amount)*(.36+.13*Math.sin(wave)+.08*Math.cos(9*u-2.8*t+v*7));
            const inward=arc*(1-amount)*(.18+.09*Math.cos(wave-.6)+.065*Math.sin(6.6*t-v*8+u*5));
            const length=3.27*mesh.scale.y/rows;
            z+=length*forward;
            x-=side*length*inward;
            lift+=length*(1-Math.sqrt(Math.max(0,1-forward*forward-inward*inward)));
            position.setXYZ(p,base[k]+x,base[k+1]+lift/mesh.scale.y,base[k+2]+z);
          }
        }
        position.needsUpdate=true;
        mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();
      }
      return (lead?1:-1)*strength*smooth(elapsed/1.4)*smooth((duration-elapsed)/2);
    }
  };
}
