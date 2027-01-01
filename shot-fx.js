// Shared batches. A short spark and a long lightning stroke have the same cost.
const ShotFX=(()=>{
 const T=THREE,V=T.Vector3,Y=new V(0,1,0),Z=new V(0,0,1),o=new T.Object3D(),rgb=new T.Color();
 const batches=[],axis=new V(),point=new V();
 function pool(geo,n,alpha){
  const mat=new T.MeshBasicMaterial({vertexColors:false,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide});
  const mesh=new T.InstancedMesh(geo,mat,n);
  // Three r128 otherwise allocates the colour array from the first active count.
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const group={mesh,n,cursor:0,items:[]};
  batches.push(group);return group
 }
 const beams=pool(new T.CylinderGeometry(1,1,1,5,1,true),520,.85);
 const rings=pool(new T.TorusGeometry(1,.019,5,40),96,.93);
 function allocate(batch,life,color){
  batch.busy=true;const i=batch.cursor++%batch.n;
  const q=batch.items[i]??={p:new V(),rotation:new T.Quaternion(),c:new T.Color()};
  q.life=q.time=life;q.c.setHex(color).convertSRGBToLinear();
  return q
 }
 function line(a,b,c,w=.036,life=.14){
  axis.subVectors(b,a);const length=axis.length();if(length<.002)return;
  const q=allocate(beams,life,c);
  q.p.lerpVectors(a,b,.5);q.rotation.setFromUnitVectors(Y,axis.multiplyScalar(1/length));q.w=w;q.length=length
 }
 function ring(p,n,c,r=1,life=.24,start=.18){
  const q=allocate(rings,life,c);
  q.p.copy(p);q.rotation.setFromUnitVectors(Z,n);q.w=r;q.start=start
 }
 function bolt(a,b,c){
  const n=Math.min(47,Math.ceil(a.distanceTo(b)/1.9)+1),prev=a.clone();
  for(let i=1;i<=n;i++){
   const f=i/n;point.lerpVectors(a,b,f);
   if(i<n){const k=.29*Math.sin(Math.PI*f);point.x+=k*Math.cos(i*2.4);point.y+=k*Math.sin(i*3.8);point.z+=k*Math.cos(i*4.3)}
   line(prev,point,c,.112,.15);line(prev,point,0xefffff,.05,.215);prev.copy(point)
  }
 }
 // All profiles emit into the existing two bounded batches. Their directions
 // follow the actual aim vector. No extra samples enter the projectile solver.
 const right=new V(),up=new V(),a0=new V(),b0=new V(),center=new V(),across=new V();
 const profile={
  blaster:[4,.22,.61,0],pulse:[3,.25,.74,.24],rotor:[3,.14,.44,.66],snip:[4,.18,.91,.78],
  bounce:[5,.15,.27,.21],petal:[6,.33,.44,0],split:[3,.27,.60,1.57],disc:[2,.38,.68,0],
  nova:[8,.37,.54,.21],rock:[5,.31,.78,.4],arc:[4,.24,.52,.27],volt:[2,.22,.71,1.57],shot:[6,.29,.42,.17]
 };
 let step=0,wakeTime=0;
 function flare(p,n,t,scale=1){
  const v=profile[t.t];if(!v||window.TSMeridian?.calm)return;
  const [count,r,len,offset]=v,c=t.c;
  const angle=offset+(t.t==='rotor'||t.t==='bounce'?(++step)*.39:0);
  right.crossVectors(n,Math.abs(n.y)>.99?Z:Y).normalize();up.crossVectors(right,n);
  center.copy(p).addScaledVector(n,.125);
  const life=t.t==='rotor'?.073:t.t==='nova'?.22:.128;
  if(t.t==='bounce'||t.t==='pulse'||t.t==='nova')ring(center,n,c,r*1.57*scale,life*1.28,.055);
  for(let j=0;j<count;j++){
   const x=angle+j*6.283185/count;
   across.copy(right).multiplyScalar(Math.cos(x)).addScaledVector(up,Math.sin(x));
   a0.copy(center).addScaledVector(across,.05*scale);
   b0.copy(center).addScaledVector(across,r*scale).addScaledVector(n,len*scale*(j%2?.64:1));
   line(a0,b0,c,.026*scale,life);
   if(t.t==='petal'||t.t==='split'){
    a0.copy(center).addScaledVector(n,len*1.22);
    line(b0,a0,t.t==='petal'?0xffc3ec:0xffdc68,.023,life*1.25)
   }
  }
 }
 function trace(a,b,t){
  const sn=t.t==='snip',drum=t.t==='rotor',trio=t.t==='pulse';
  const w=sn?.022:drum?.014:trio?.019:.016;
  line(a,b,t.c,w,sn?.107:drum?.042:.061);
  if(sn||trio)line(a,b,0xfffaef,w*.61,.079)
 }
 // Short V-shaped wakes, paced by metres travelled.
 function wake(p,s,c,speed,dt){
  wakeTime+=dt*speed;if(wakeTime<1.3)return;wakeTime%=1.3;
  for(const k of [-1,1]){
   a0.set(p.x-s*1.6+c*k*1.19,.112,p.z-c*1.6-s*k*1.19);
   b0.set(p.x-s*4.9+c*k*2.41,.078,p.z-c*4.9-s*k*2.41);
   line(a0,b0,0xbffff9,.095,.47);
   a0.x-=c*k*.55;a0.z+=s*k*.55;
   line(a0,b0,0x58e6eb,.11,.29)
  }
 }
 function tick(dt){
  if(dt===Infinity)wakeTime=step=0;
  for(const batch of batches){
   const m=batch.mesh;if(dt===Infinity){batch.items.length=batch.cursor=0;batch.busy=m.visible=false;m.count=0;continue}
   if(!batch.busy)continue;
   let count=0;
   for(const q of batch.items){
    if(q.time<=0)continue;
    const f=q.time/q.life;
    o.position.copy(q.p);o.quaternion.copy(q.rotation);
    if(batch===rings)o.scale.setScalar(q.start+(q.w-q.start)*(1-f*f));
    else o.scale.set(q.w*f,q.length,q.w*f);
    o.updateMatrix();m.setMatrixAt(count,o.matrix);m.setColorAt(count++,rgb.copy(q.c).multiplyScalar(.48+.68*f));q.time-=dt
   }
   m.count=count;batch.busy=m.visible=count>0;
   if(count){if(!m.parent)sc.add(m);m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
 }
 function sound(key,p,pitch=1){
  window.Resonance?.effects(key,p,pitch)
 }
 return {tick,line,bolt,ring,sound,flare,trace,wake}
})();
