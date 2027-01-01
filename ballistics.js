// Shot behaviours are shared by the player and competitors. Motion is
// evaluated before the existing swept collision checks, including the dome.
const ShotCraft=(()=>{
 const T=THREE,V=T.Vector3,Y=new V(0,1,0),Z=new V(0,0,1),cache=new Map(),arcs=[];
 const special=new Set(['split','petal']);
 function template(t){
  if(cache.has(t.t))return cache.get(t.t);
  const g=new T.Group(),light=new T.MeshBasicMaterial({color:new T.Color(t.c).convertSRGBToLinear()}),white=new T.MeshBasicMaterial({color:0xfffee6});
  const add=(geo,mat)=>{const o=new T.Mesh(geo,mat);g.add(o);return o};
  if(t.t==='petal'){
   const petal=add(new T.OctahedronGeometry(.132),light);petal.scale.set(1,3.25,.75);
   const heart=add(new T.SphereGeometry(.09,8,6),white);heart.position.y=.178
  }else{
   add(new T.OctahedronGeometry(.162),light).scale.y=2.1;
   for(const h of [-.17,.17]){const o=add(new T.TorusGeometry(.135,.022,5,14),white);o.rotation.x=1.57;o.position.y=h}
  }
  cache.set(t.t,g);return g
 }
 function mesh(t){return special.has(t.t)?template(t).clone():EchoFlight.model(t)}
 function aim(b){b.m.quaternion.setFromUnitVectors(Y,b.v.clone().normalize())}
 function setup(b,index=0,focus=false){
  if(EchoFlight.has(b.T.t))return EchoFlight.start(b,index,focus);
  if(!special.has(b.T.t))return b;
  b.range=0;b.reflections=0;
  if(b.T.t==='petal'&&index){
   const a=(index-1)*Math.PI/3,forward=b.v.clone().normalize();
   const right=new V().crossVectors(forward,Math.abs(forward.y)>.98?Z:Y).normalize();
   const up=new V().crossVectors(right,forward);
   b.drift=right.multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a)*.46).multiplyScalar(focus?1.08:2.65);
   b.axis=b.v.clone();b.focus=focus?29:21;b.radius=0
  }
  return b
 }
 const arcGeo=new T.CylinderGeometry(.038,.038,1,5);
 const arcMat=new T.MeshBasicMaterial({color:0xa5fcff,transparent:true,opacity:.96,depthWrite:false});
 function flash(a,b){
  if(arcs.length>12)return;
  const group=new T.InstancedMesh(arcGeo,arcMat,10),o=new T.Object3D(),v=a.clone();
  group.frustumCulled=false;group.position.copy(a);
  for(let i=1;i<=10;i++){
   const w=a.clone().lerp(b,i*.1);
   if(i<10){w.y+=.28*Math.sin(i*2.66);w.x+=.226*Math.cos(i*4);w.z+=.246*Math.sin(i*7)}
   o.position.copy(w).lerp(v,.5).sub(a);o.scale.set(1,w.distanceTo(v),1);
   o.quaternion.setFromUnitVectors(Y,w.clone().sub(v).normalize());o.updateMatrix();group.setMatrixAt(i-1,o.matrix);v.copy(w)
  }
  sc.add(group);arcs.push({group,time:.18})
 }
 function update(dt){
  for(let i=arcs.length-1;i>=0;i--){
   const arc=arcs[i];arc.time-=dt;
   if(arc.time<=0){sc.remove(arc.group);arc.group.dispose?.();arcs.splice(i,1)}
  }
 }
 function chain(b,first){
  if(b.T.t!=='arc'||!first)return;
  const source=b.source,seen=new Set([first,source]);
  let pos=b.m.position.clone();
  for(const amount of [16,9]){
   let next=null,dist=8*8,end=null;
   const consider=(target,q)=>{
    if(seen.has(target))return;
    const d=(q.x-pos.x)**2+(q.y+1-pos.y)**2+(q.z-pos.z)**2;
    if(d>=dist)return;
    const aim=new V(q.x,q.y+1,q.z);
    if(!GameSpace.clear(pos,aim)||Survival.intercept(pos,aim,true))return;
    next=target;end=aim;dist=d
   };
   if(source&&!riding&&!Battle.watching&&hp>0)consider(pl,pl.position);
   for(const o of competitors)if(o.alive&&o.active)consider(o,o.g.position);
   if(!next)break;
   flash(pos,end);seen.add(next);
   if(next===pl)hurt(amount,false,pos,source,b.T.t);
   else hitBot(next,amount,source||'player',b.T.t);
   pos=end
  }
 }
 // Wait for swept collisions to accept the entire 12 m segment before
 // adding the two children. All three leave the same position next frame.
 function fork(b,list){
  b.forked=true;b.v.setLength(b.forkSpeed);b.forkSpeed=0;
  const p=b.m.position;
  const right=new V().crossVectors(b.v,Math.abs(b.v.y)>.98*b.v.length()?Z:Y).normalize().multiplyScalar(b.v.length()*.087);
  for(const sign of [-1,1]){
   const child={...b,v:b.v.clone().addScaledVector(right,sign),m:b.m.clone()};
   // A wing can bend toward one exposed opponent on its own side.
   // Acquire once at the fork. Every later step still intersects solid cover.
   let best=.898;
   const axis=child.v.clone().normalize(),rel=new V();
   function acquire(actor,q){
    rel.set(q.x,q.y+1.18,q.z).sub(p);const d=rel.length();
    if(d>22||d<1||rel.dot(right)*sign<.15)return;
    const score=axis.dot(rel.normalize())-.0025*d;
    if(score<=best)return;
    const dest=new V(q.x,q.y+1.18,q.z);
    if(GameSpace.clear(p,dest)&&!Survival.intercept(p,dest)){best=score;child.lock=actor}
   }
   if(b.source&&!riding&&!Battle.watching&&hp>0)acquire(pl,pl.position);
   for(const a of competitors)if(a!==b.source&&a.active&&a.alive)acquire(a,a.g.position);
   child.m.scale.setScalar(.76);aim(child);sc.add(child.m);list.push(child)
  }
  ShotFX.sound('fork',p);ShotFX.ring(p,b.v.clone().normalize(),b.T.c,1.4,.28);
  b.m.scale.setScalar(.82);burst(p.x,p.y,p.z,b.T.c,4)
 }
 function before(b,dt){
  if(b._done||!dt||b.range==null)return;
  const p=b.m.position,axis=b.axis||b.v,t=b.T.t;
  const speed=axis.length(),step=speed*dt;
  if(t==='split'&&!b.forked&&b.range+step>=12){
   b.forkSpeed=speed;b.v.setLength((12-b.range)/dt);b.range=12;return
  }
  if(b.lock&&b.range<33){
   const q=b.lock===pl?pl.position:b.lock.g.position;
   const to=new V(q.x,q.y+1.18,q.z).sub(p).normalize();
   if(b.v.dot(to)>speed*.61){b.v.lerp(to.multiplyScalar(speed),1-Math.exp(-dt*14)).setLength(speed);aim(b)}
   else b.lock=null
  }
  b.range+=step;
  if(b.drift){
   // The centre stays on the reticle. Six petals open, focus and disperse.
   const u=b.range/b.focus,r=u<1?Math.sin(Math.PI*u)**2:Math.min(4,(u-1)*.81);
   b.v.copy(b.axis).addScaledVector(b.drift,(r-b.radius)/dt);b.radius=r;aim(b)
  }
 }
 return {mesh,setup,before,fork,chain,update}
})();
