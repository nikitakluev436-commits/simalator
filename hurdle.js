// Sweep the same curve at planning and playback. No horizontal teleport through a wall.
const Hurdle=(()=>{
 const T=THREE,probe=new T.Vector3();
 function pose(c,f,p){
  const t=T.MathUtils.smoothstep(f,.17,.86);
  p.lerpVectors(c.a,c.b,t);
  const up=T.MathUtils.smoothstep(f,0,.28),down=T.MathUtils.smoothstep(f,.71,1);
  p.y=c.a.y+(c.high-c.a.y)*up+(c.b.y-c.high)*down+.15*Math.sin(Math.PI*f)
 }
 function clear(p){
  if(H(p.x,p.z)>p.y+.08)return false;
  for(const q of FrontierWorld.boxNear(p.x,p.z)){
   if(q.inactive||q.chunk&&q[5]<=0||q[7]>=p.y+1.76)continue;
   if(p.x>q[0]-.295&&p.x<q[1]+.295&&p.z>q[2]-.295&&p.z<q[3]+.295&&
      (q.surface?q.surface(p.x):q[8])>p.y+.035)return false
  }
  for(const q of FrontierWorld.circleNear(p.x,p.z)){
   if(q.inactive||q.grove?.bush||p.y>=q.hi||p.y+1.76<=q.lo)continue;
   if((p.x-q[0])**2+(p.z-q[1])**2<(q[2]+.31)**2)return false
  }
  for(const c of nearChests(p.x,p.z,2)){
   const v=c.g.position;
   if(p.y<v.y+.75&&p.y+1.75>v.y&&(v.x-p.x)**2+(v.z-p.z)**2<.96)return false
  }
  return true
 }
 function plan(p,q,dx,dz){
  if(q.inactive||q.pane||q.stair||q[8]-p.y>1.55||q[8]-p.y<.6)return null;
  const tx=Math.abs(dx)<.001?Infinity:((dx>0?q[1]:q[0])-p.x)/dx;
  const tz=Math.abs(dz)<.001?Infinity:((dz>0?q[3]:q[2])-p.z)/dz;
  const distance=Math.min(tx,tz)+1.13;
  if(distance<1.35||distance>4.5)return null;
  const b=p.clone();b.x+=dx*distance;b.z+=dz*distance;
  b.y=Scenery.floor(b);
  if(Math.abs(b.y-p.y)>.55)return null;
  const c={a:p.clone(),b,t:0,d:.27+distance*.041,high:q[8]+.08,hurdle:true};
  for(let i=1;i<=48;i++){
   pose(c,i/48,probe);if(!clear(probe))return null
  }
  return c
 }
 function move(c,f,p){
  const steps=Math.max(1,Math.ceil((f-(c.last||0))*48)),start=c.last||0;
  for(let i=1;i<=steps;i++){
   pose(c,start+(f-start)*i/steps,probe);
   if(!clear(probe))return false;
   p.copy(probe)
  }
  c.last=f;return true
 }
 return {move,plan}
})();
