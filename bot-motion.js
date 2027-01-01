// Render each rival every frame while keeping route searches on a fixed budget.
const BotMotion=(()=>{
 const T=THREE,clamp=T.MathUtils.clamp;
 const restore=[];
 let clock=0;
 function frame(dt){
  clock+=dt;
  for(const b of competitors)if(b.active&&b.alive){
   b._motionAge=(b._motionAge||0)+dt;
   const span=b._motionSpan||.05,from=b._motionFrom,p=b.g.position;
   const distance=from?Math.hypot(p.x-from.x,p.z-from.z):0;
   const speed=distance/span;
   const target=b.state==='dropping'||b.car?0:clamp(speed/5.5,0,1);
   b._walkBlend=(b._walkBlend||0)+(target-(b._walkBlend||0))*(1-Math.exp(-dt*12));
   b._stepPhase=(b._stepPhase||b.id*.63)+dt*(3+8*b._walkBlend)
  }
 }
 function snapshot(b,span){
  if(!b._motionFrom)b._motionFrom=new T.Vector3();
  b._motionFrom.copy(b.g.position);b._yawFrom=b.g.rotation.y;
  b._motionAge=0;b._motionSpan=Math.max(.01,span)
 }
 function fraction(b){
  if(!b._motionFrom||b._motionFrom.distanceToSquared(b.g.position)>64)return 1;
  return clamp((b._motionAge||0)/(b._motionSpan||.05),0,1)
 }
 function position(b,out=new T.Vector3()){
  const f=fraction(b);
  return f===1?out.copy(b.g.position):out.lerpVectors(b._motionFrom,b.g.position,f)
 }
 function render(draw){
  let count=0;
  try{
   for(const b of competitors){
    if(!b.active||!b.alive||!b.g.visible)continue;
    const f=fraction(b),g=b.g,yaw=g.rotation.y;
    if(b.model?.visible&&b.rig){
     b.rig.pose(clock+b.id,b.danceUntil>competitionClock?0:b._walkBlend||0,b.danceUntil>competitionClock?8:-1,b.state==='dropping',b.hasBlaster);
     if(b.car)for(const l of b.rig.limbs){l.leg.rotation.x=-1.6;l.shin.rotation.x=1.5}
    }
    if(b.proxy?.visible&&b.proxyLimbs){
     const phase=b._stepPhase||0,amp=b._walkBlend||0;
     const air=b.state==='dropping',armed=!!b.hasBlaster&&!air&&!b.car;
     if(b.proxyGear)b.proxyGear.visible=armed;
     b.proxy.position.y=.016*Math.sin(clock*3+b.id)+.059*amp*Math.sin(phase)**2;
     b.proxy.rotation.z=amp*.033*Math.sin(phase);
     for(const l of b.proxyLimbs){
      const stride=l.sign*Math.sin(phase)*amp*l.amplitude;
      l.pivot.rotation.x=l.arm&&armed?-1.44+.065*Math.cos(phase*2)*amp:air?(l.arm?-2.61:-.18+.17*l.sign):b.car?-1.28:stride;
      l.pivot.rotation.z=l.arm&&air?l.side*.47:0;
      l.pivot.rotation.y=l.arm&&armed?(l.side>0?-.71:.32):0
     }
    }
    if(b.danceUntil>competitionClock){
     const beat=(competitionClock+b.id)*11,s=Math.sin(beat),c=Math.cos(beat);

     if(b.proxy?.visible){b.proxy.position.y=.18*s*s;b.proxy.rotation.z=.18*s;
      for(const l of b.proxyLimbs){l.pivot.rotation.x=l.arm?-2.2+.7*c*l.sign:s*l.sign*.7;l.pivot.rotation.z=l.arm?l.side*.77:0}
      if(b.proxyGear)b.proxyGear.visible=false}
    }
    if(f>=1)continue;
    const slot=restore[count]||(restore[count]={position:new T.Vector3()});
    slot.group=g;slot.position.copy(g.position);slot.yaw=yaw;count++;
    const original=slot.position,angle=Math.atan2(Math.sin(yaw-b._yawFrom),Math.cos(yaw-b._yawFrom));
    g.position.lerpVectors(b._motionFrom,original,f);g.rotation.y=b._yawFrom+angle*f;g.updateMatrix()
   }
   return draw()
  }finally{
   for(let i=0;i<count;i++){
    const slot=restore[i],g=slot.group;
    g.position.copy(slot.position);g.rotation.y=slot.yaw;g.updateMatrix();slot.group=null
   }
  }
 }
 return {frame,snapshot,position,render,get time(){return clock}}
})();
