// All transient scenery shares a fixed instance buffer. No particles alter the loot RNG.
const Breakers=(()=>{
 const T=THREE,lim=192,obj=new T.Object3D(),col=new T.Color(),dir=new T.Vector3();
 const sparks=Array.from({length:112},()=>({age:1,life:0,p:new T.Vector3(),v:new T.Vector3()}));
 let mesh,seed=3171,cursor=0,size=0,phase=0,clock=0,kick=0,impact=0,sprint=0,side=0,back=0;
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function init(){
  mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({depthWrite:false,transparent:true,opacity:.83}),lim);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
  mesh.name='Salt spray';sc.add(mesh)
 }
 function stamp(x,y,z,w,h,d,c,a,b,r){
  if(size>=lim)return;
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(a,b,r);obj.updateMatrix();
  mesh.setMatrixAt(size,obj.matrix);mesh.setColorAt(size++,col.set(c))
 }
 function reset(){
  if(!mesh)init();
  for(const s of sparks)s.life=0;
  mesh.visible=false;phase=kick=impact=sprint=side=back=0
 }
 function scatter(p,kind,amount){
  if(window.TSMeridian?.calm)return;
  const burst=kind==='gold',water=kind==='water',dust=kind==='dust';
  for(let i=0;i<amount;i++){
   const q=sparks[cursor++%sparks.length],a=random()*6.283,l=(.4+random())*(burst?2.5:dust?1.2:3.8);
   q.p.copy(p);q.p.y+=burst?.81:.09;
   q.v.set(Math.sin(a)*l,(burst?3:0)+random()*(dust?1.4:4),Math.cos(a)*l);
   q.age=0;q.life=(burst?.69:dust?.31:.39)*(.66+random()*.6);
   q.color=water?0x82faff:burst?(i%2?0xffce24:0xfff4a8):dust?(p.y>30?0xf1faff:0xffd39a):kind;
   q.w=burst?.1:dust?.13:.043;q.h=burst?.24:dust?.105:.18;q.gravity=burst?14:dust?2:10
  }
 }
 function land(p,v){
  impact=Math.min(1,Math.abs(v)/14);scatter(p,p.y<=.05?'water':'dust',14)
 }
 function fire(t){
  kick=window.TSMeridian?.calm?0:Math.min(1,kick*.46+(t.boom||t.t==='snip'?.98:t.pel?.82:t.pack?.23:.44))
 }
 function actor(rig,dt,step){
  if(step>=0||paused||glide||skyd||riding||zip||inCan||Travel.mount||Travel.climbing||Travel.swim||Travel.slide||Mayhem.riding||Rally.active)return;
  const armed=!!gun?.visible,run=sprint,air=Math.min(1,Math.abs(vy)*.29);
  const wave=Math.sin(phase),roll=side*(ads?.09:.18);
  rig.root.rotation.z-=roll;
  rig.body.rotation.y+=side*.27;
  rig.head.rotation.y-=side*.22;
  rig.body.rotation.x+=run*.11+impact*.17-kick*.15;
  rig.root.position.y-=impact*.075;
  rig.head.rotation.x-=run*.11-kick*.10;
  for(const l of rig.limbs){
   const k=l.k;
   l.leg.rotation.z+=side*wave*k*.64;
   l.leg.rotation.x+=back*wave*k*1.42;
   l.shin.rotation.x+=Math.max(0,-wave*k)*run*.35+impact*.3;
   if(air>0){
    l.leg.rotation.x+=air*(k<0?-.51:.46);
    l.shin.rotation.x+=air*(k>0?.51:.08)
   }
   if(armed){l.arm.rotation.x-=kick*.15;l.fore.rotation.x-=kick*.1}
   else if(!swing){l.arm.rotation.z+=k*(air*.34+run*.10);l.fore.rotation.x-=run*.38}
  }
 }
 function frame(dt,p,allow){
  if(!mesh||paused){if(mesh)mesh.visible=false;return}
  clock+=dt;size=0;
  const calm=window.TSMeridian?.calm;
  const stride=Footing.speed,drive=allow&&stride>1,blend=1-Math.exp(-dt*16);
  const right=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+jx;
  const reverse=(k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0)+jz;
  sprint+=((drive&&Travel.running?1:0)-sprint)*blend;
  side+=((drive&&ads?THREE.MathUtils.clamp(right,-1,1):0)-side)*blend;
  back+=((drive&&ads&&reverse>.1?1:0)-back)*blend;
  const prev=phase;phase+=Footing.phase;
  if(drive&&vy===0&&Math.floor(phase/Math.PI)!==Math.floor(prev/Math.PI)&&(Travel.running||p.y<.1)){
   dir.copy(p);const foot=Math.sin(phase-Math.PI/2)>0?.2:-.2;
   dir.x+=Math.cos(pl.rotation.y)*foot;dir.z-=Math.sin(pl.rotation.y)*foot;
   scatter(dir,p.y<.1?'water':'dust',4)
  }
  kick*=Math.exp(-dt*10);impact*=Math.exp(-dt*12);if(calm)impact=kick=0;
  if(!calm)for(const q of sparks){
   if(q.age>=q.life)continue;
   q.age+=dt;q.p.addScaledVector(q.v,dt);q.v.y-=q.gravity*dt;
   const s=Math.sqrt(Math.max(0,1-q.age/q.life));
   stamp(q.p.x,q.p.y,q.p.z,s*q.w,s*q.h,s*q.w,q.color,q.age*7,0,q.age*5)
  }
  // Thin glints rise from visible, unopened chests and disappear as soon as the lid opens.
  if(!calm&&!ads&&!riding)for(const c of loadedChests){
   const v=c.g.position;if(c.open||!c.g.visible||v.distanceToSquared(p)>29*29)continue;
   for(let i=0;i<5;i++){
    const u=(clock*.56+i*.2)%1,a=clock*1.2+i*2.4,w=Math.sin(u*Math.PI)*.065;
    stamp(v.x+Math.sin(a)*.96,v.y+.36+1.65*u,v.z+Math.cos(a)*.74,w,w*2.6,w,i%2?0xffbd16:0xfff9af,0,a,.16)
   }
   if(size>=lim)break
  }
  mesh.count=size;mesh.visible=size>0;
  if(size){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 return {actor,frame,reset,land,fire,scatter,get recoil(){return kick},get landing(){return impact}}
})();
