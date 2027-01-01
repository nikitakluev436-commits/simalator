// Car meshes are shared by every paint template until the first impact.
const CrashFX=(()=>{
 const T=THREE,owned=new Map(),dummy=new T.Object3D(),color=new T.Color(),v=new T.Vector3(),anchor=new T.Vector3();
 const bins=[];
 function pool(geometry,material,n){
  const m=new T.InstancedMesh(geometry,material,n);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.visible=false;m.count=0;
  bins.push(m);sc.add(m);return m
 }
 const shard=pool(new T.BoxGeometry(),new T.MeshLambertMaterial(),100);
 const flame=pool(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),300);
 const ember=pool(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}),360);
 const smoke=pool(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.43,depthWrite:false}),180);
 function draw(m,x,y,z,w,h,d,c,r=0,t=0){
  if(m.count>=m.instanceMatrix.count)return;
  dummy.position.set(x,y,z);dummy.rotation.set(r,t,t*.28);dummy.scale.set(w,h,d);dummy.updateMatrix();
  m.setColorAt(m.count,color.setHex(c));m.setMatrixAt(m.count++,dummy.matrix)
 }
 function prepare(car){
  if(owned.has(car))return owned.get(car);
  const body=car.children[0],parts=[],state={parts,age:0,origin:new T.Vector3(),bits:[]};
  body.updateMatrixWorld(true);
  const base=body.matrixWorld.clone().invert();
  body.traverse(m=>{
   if(!m.isMesh)return;
   const to=base.clone().multiply(m.matrixWorld);
   // Deformation recomputes face normals. Restore the original independent
   // triangle corners only on first contact, keeping other cars shared.
   m.geometry=m.geometry.userData.expandForDamage?m.geometry.toNonIndexed():m.geometry.clone();const src=m.material;m.material=src.clone();if(m.userData.enamel)PrismPaint.transfer(m.material,src);
   parts.push({m,to,back:to.clone().invert()})
  });
  owned.set(car,state);return state
 }
 function damage(car,speed,point={x:0,z:1},fatal=false){
  if(speed<7||car.userData.wreck)return;
  const s=prepare(car),data=car.userData,side=Math.abs(point.x)>Math.abs(point.z);
  const sign=Math.sign(side?point.x:point.z)||1,offset=side?point.z:point.x;
  const depth=side?1.2:2.32,width=side?2.32:1.2;
  const force=fatal?1:Math.min(.24,.0038*speed+.025);
  data.wear=fatal?100:Math.min(70,(data.wear||0)+Math.round((speed-5)*.47));
  // Apply one continuous deformation field across paint, trim, lamps and bumpers.
  for(const {m,to,back} of s.parts){
   const geo=m.geometry,a=geo.attributes.position;
   let dirty=false;
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(to);
    const across=side?v.z:v.x,along=sign*(side?v.x:v.z);
    const u=T.MathUtils.clamp((along/depth-.32)/.68,0,1);
    if(!u)continue;
    const focus=Math.exp(-1.6*(across/width-offset)**2);
    const k=force*u*(.42+.58*focus),fold=Math.sin(11*along+across*2.7+v.y);
    const crush=depth*k*(.42+.045*fold),skew=k*(.11*Math.sin(7*across+v.y*4)-.12*offset);
    if(side){v.x-=sign*crush;v.z+=skew}else{v.z-=sign*crush;v.x+=skew}
    v.y+=k*(.17*fold+.22*Math.sin(4.2*u)+.14*(v.y-.52));
    v.applyMatrix4(back);a.setXYZ(i,v.x,v.y,v.z);dirty=true
   }
   if(dirty){a.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()}
   if(fatal){
    m.material.color.multiplyScalar(.43);m.material.emissive?.setHex(0);
    if(m.material.shininess!=null)m.material.shininess=7
   }
  }
  for(const wheel of car.children.slice(1,5)){
   const p=wheel.position;if(sign*(side?p.x:p.z)<.5)continue;
   const k=force*Math.exp(-1.2*((side?p.z:p.x)/width-offset)**2);
   if(side)p.x-=sign*.29*k;else p.z-=sign*.41*k;
   wheel.rotation.z+=k*Math.sign(p.x)*.44;wheel.rotation.y+=k*sign*.37
  }
  s.origin.set(side?sign*.72:offset*.86,.76,side?offset*1.68:sign*1.32);
  return s
 }
 function explode(car,vx,vz,point){
  const a=car.rotation.y,sn=Math.sin(a),cs=Math.cos(a);
  if(!point)point={x:0,z:vx*sn+vz*cs>=0?1:-1};
  const paint=car.children[0].children[0].material.color.getHex();
  const s=damage(car,Math.hypot(vx,vz),point,true);if(!s)return;
  car.userData.wreck=true;s.age=0;
  anchor.copy(s.origin).applyQuaternion(car.quaternion).add(car.position);
  const normal=Math.atan2(point.x,point.z)+a;
  for(let i=0;i<31;i++){
   const angle=normal+Math.PI+Math.sin(i*2.4)*1.55,hot=i>9,vel=2+(i*13%17)*(hot?.66:.26);
   s.bits.push({p:anchor.clone(),v:new T.Vector3(Math.sin(angle)*vel,3+i*7%9,Math.cos(angle)*vel),
    hot,tint:hot?0xffc54b:i%2?paint:0x373346,angle})
  }
  WorldAudio.play('explosion',anchor.clone(),.92);
  const d=cam.position.distanceTo(car.position);
  if(!MeteorFX.reduced&&d<46)shake=Math.max(shake,.32*(1-d/46))
 }
 let clock=0;
 function tick(dt){
  clock+=dt;for(const m of bins)m.count=0;
  for(const [car,s] of owned){
   const t=s.age+=dt,wreck=car.userData.wreck;
   if(t>2.8)s.bits.length=0;
   if(!car.visible||car.userData.wear<25||car.position.distanceToSquared(cam.position)>145**2)continue;
   anchor.copy(s.origin).applyQuaternion(car.quaternion).add(car.position);
   const {x,y,z}=anchor;
   for(const b of s.bits){
    const size=Math.min(1,((b.hot?.7:2.8)-t)*3);if(size<=0)continue;
    const p=b.p;b.v.y-=20*dt;p.addScaledVector(b.v,dt);
    if(!b.hot){
     const ground=Hs(p.x,p.z,p.y+.12)+.06;
     if(p.y<ground){p.y=ground;b.v.y=Math.abs(b.v.y)*.29;b.v.x*=.69;b.v.z*=.69}
    }
    draw(b.hot?ember:shard,p.x,p.y,p.z,size*(b.hot?.024:.18),size*(b.hot?.17:.03),size*(b.hot?.024:.11),b.tint,t*8,b.angle+t*4)
   }
   if(wreck){
    const flash=MeteorFX.reduced?0:Math.max(0,1-t*2.35)**2;
    // Overlapping rising tongues, short white-hot cores and drifting cinders.
    for(let j=0;j<9;j++){
     const u=(t*1.38+j/9)%1,r=(1-u)*(.24+flash*.6),angle=j*2.4;
     const X=x+Math.cos(angle)*(.39+flash*.8)+.19*u*u,Z=z+Math.sin(angle)*(.4+flash*.7);
     draw(flame,X,y+.1+u*(1.17+flash*2),Z,r*1.52,r*2.7,r*1.49,flash>.45?0xffee9a:u<.26?0xffcf33:u<.58?0xff7519:0xf53b09,.12*Math.sin(clock*14+j),angle);
     const k=(t*.73+j*.223)%1;
     draw(ember,X+k*.4,y+k*2.4,Z+.17*Math.sin(k*6),.031*(1-k),.085*(1-k),.031*(1-k),0xffab21,k,j)
    }
   }
   for(let j=0;j<5;j++){
    const u=(clock*(wreck?.53:.94)+j/5)%1,r=(wreck?.67:.23)*Math.sin(u*3.14);
    if(wreck&&u>t*.53)continue;
    draw(smoke,x+u*u+.2*Math.sin(j+u*7),y+u*(wreck?4.35:1.65),z+.19*Math.cos(u*8+j),r,r*.95,r,wreck?0x312d37:0x796e75,u,j+u)
   }
  }
  for(const m of bins){
   m.visible=m.count>0;if(!m.visible)continue;
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
  }
 }
 function reset(){
  for(const s of owned.values())for(const {m} of s.parts){m.geometry.dispose();m.material.dispose()}
  owned.clear();for(const m of bins){m.visible=false;m.count=0}
 }
 return {tick,damage,explode,reset}
})();
