// Motion measured after collision resolution. No filtering of mouse or player coordinates.
const Footing=(()=>{
 let phase=0,speed=0,run=0,height=0,valid=false,lastY=0,entry=0;
 const view={distance:5.2,side:.9,lift:0,fov:0};
 function begin(){speed=phase=0}
 function advance(distance,dt,sprint,aim){
  if(dt<=0)return;
  speed=Math.min(distance/dt,sprint?13.5:aim?4:8);
  phase=speed*dt*(sprint?15/13.5:aim?1.95:1.5)
 }
 function lens(dt,y,active,ground,aim,calm){
  if(!active||!valid||Math.abs(lastY-y)>1.3){height=y;run=0}
  valid=active;lastY=y;
  entry=active?entry+(1-entry)*(1-Math.exp(-dt*10)):0;
  run+=((active&&!calm?Math.max(0,(speed-8)/5.5):0)-run)*(1-Math.exp(-dt*9));
  height+=(y-height)*(1-Math.exp(-dt*(ground?17:32)));
  const free=active?1-aim:0;
  view.distance=active?3.48+free*run*.61-aim*1.25+(1-entry)*1.72*free:5.2-aim*2.4;
  view.side=active?.97-aim*.34+run*.06:.9;
  view.lift=free*(.045+Math.max(-.24,Math.min(.24,height-y)));
  view.fov=free*run*7;
  return view
 }
 function gravity(v,dt,dive){
  const next=v-22*dt;
  if(dive&&next< -42){
   const t=Math.max(0,(v+42)/22);
   return {v:-42,dy:-42*dt+11*t*t}
  }
  return {v:next,dy:dt*(v+next)*.5}
 }
 function rank(r,x,z,yaw){
  if(r<.01)return r;
  const ahead=-(x*Math.sin(yaw)+z*Math.cos(yaw))/r;
  return r+.46*(1-ahead)
 }
 return {begin,advance,lens,gravity,rank,view,get phase(){return phase},get speed(){return speed}}
})();

// A single reusable depth-tested mesh traces the lock. Never attached to a batched chest.
const LockLight=(()=>{
 let root,halo,band,old,time=0;
 function init(){
  const T=THREE;
  root=new T.Group();
  const material=(color,opacity)=>new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide});
  halo=new T.Mesh(new T.RingGeometry(.87,.94,64),material(0xffca53,.42));
  band=new T.Mesh(new T.RingGeometry(.84,.97,64,1,Math.PI/2),material(0xfff6b0,.96));
  halo.rotation.x=band.rotation.x=-Math.PI/2;
  root.add(halo,band);sc.add(root)
 }
 function step(c,amount,dt,still){
  if(!c||c.open||!c.g.visible){if(root)root.visible=false;old=null;return}
  if(!root)init();
  if(c!==old){time=0;old=c}
  time+=dt;
  root.visible=true;root.position.copy(c.g.position);root.position.y+=.065;
  const pulse=still?0:Math.sin(time*4);
  root.scale.setScalar(1+.026*pulse-.09*amount);
  halo.material.opacity=.34+.07*pulse+.18*amount;
  band.geometry.setDrawRange(0,6*Math.round(amount*64))
 }
 return {step}
})();

// Shared soft contact and warm reflection. A bounded pool for the near field only.
const ChestGround=(()=>{
 const T=THREE,limit=128,pose=new T.Object3D();
 let mesh;
 function build(){
  const data=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
   const x=(i%64-31.5)/32,z=((i>>6)-31.5)/32;
   const r=Math.sqrt(x*x+z*z),d=Math.pow(x**4+z**4,.25);
   const shadow=Math.max(0,Math.min(1,(.68-d)*5));
   const glow=Math.max(0,1-r);
   data.set([255-218*shadow,178-151*shadow,46+14*shadow,Math.round(95*shadow+88*glow)],i*4)
  }
  const map=new T.DataTexture(data,64,64);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),limit);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.name='Chest contact';sc.add(mesh)
 }
 function tick(list,eye){
  let count=0;
  for(const c of list){
   const g=c.g;if(!g.visible||c.fxLift||g.position.y<0)continue;
   const d=g.position.distanceToSquared(eye);if(d>=1600)continue;
   if(!mesh)build();
   const fade=Math.min(1,(1600-d)/700);
   pose.position.copy(g.position);pose.position.y+=.028;
   pose.rotation.y=g.rotation.y;pose.scale.set(3.45*fade,1,2.42*fade);
   pose.updateMatrix();mesh.setMatrixAt(count++,pose.matrix);
   if(count===limit)break
  }
  if(mesh){mesh.count=count;mesh.visible=count>0;if(count)mesh.instanceMatrix.needsUpdate=true}
 }
 return {tick}
})();
