// Both teams use the same projectiles, surfaces, shields and limits.
// A projectile has a single owner, including during contact and return.
const EchoFlight=(()=>{
 const T=THREE,V=T.Vector3,Y=new V(0,1,0),Z=new V(0,0,1);
 const FX=ShotFX,cache=new Map(),types=new Set(['bounce','arc','volt','disc','nova']);
 const stepTo=new V(),normal=new V(),toward=new V(),targetPos=new V();
 const tangentX=new V(),tangentY=new V(),sparkIn=new V(),sparkOut=new V();
 const squeeze=.103,fuse=.73,radius=5.6;
 function model(t){
  if(!types.has(t.t))return null;
  let g=cache.get(t.t);if(g)return g.clone();
  g=new T.Group();cache.set(t.t,g);
  const bright=new T.MeshBasicMaterial({color:new T.Color(t.c).convertSRGBToLinear()}),pale=new T.MeshBasicMaterial({color:0xfffbe0});
  const add=(geo,mat)=>{const m=new T.Mesh(geo,mat);g.add(m);return m};
  if(t.t==='bounce'){
   const coat=new T.MeshPhongMaterial({color:0x03ae6b,emissive:0x015d31,shininess:80,specular:0xffffff});
   add(new T.SphereGeometry(.204,13,9),coat);
   add(new T.TorusGeometry(.202,.033,5,16),bright).rotation.x=1.52;
   add(new T.TorusGeometry(.202,.014,4,16),pale).rotation.y=.87
  }else if(t.t==='disc'){
   add(new T.TorusGeometry(.397,.052,5,25),bright);
   const blades=new T.Group();g.add(blades);
   const fin=new T.OctahedronGeometry(.119);
   for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3,m=new T.Mesh(fin,pale);
    m.position.set(.19*Math.cos(a),.19*Math.sin(a),0);m.rotation.z=a-.43;
    m.scale.set(2.05,.68,.48);blades.add(m)
   }
  }else if(t.t==='nova'){
   add(new T.IcosahedronGeometry(.295,1),new T.MeshBasicMaterial({color:0x260d4d}));
   for(let i=0;i<3;i++){
    const m=add(new T.TorusGeometry(.37+i*.069,.027,5,33),i===1?pale:bright);
    m.rotation.set(i*.96,1.2*i,0)
   }
   add(new T.OctahedronGeometry(.128),pale).position.y=.43
  }else add(new T.OctahedronGeometry(.096),bright);
  return g.clone()
 }
 function start(b,index,focus){
  const kind=b.T.t;
  b.echo=kind;b.seen=new Map();b.clock=0;b.leg=0;b.distance=0;b.originFX=b.m.position.clone();
  b.t=kind==='bounce'?18:kind==='nova'?4:2;
  if(kind==='bounce'){
   // Centre first, then alternate sides with a little jitter in camera space.
   const d=b.v.normalize(),right=new V().crossVectors(d,Math.abs(d.y)>.98?Z:Y).normalize();
   const up=new V().crossVectors(right,d),scale=focus?.52:1;
   if(index)d.addScaledVector(right,(index%2?-1:1)*(.008+.024*Math.random())*scale);
   d.addScaledVector(up,.081+(index?(Math.random()-.5)*.018*scale:0));
   d.setLength(b.T.sp);b.reflections=0;b.rest=0;b.normal=new V();b.rebound=new V()
  }
  if(kind==='disc'||kind==='nova')b.v.setLength(b.T.sp);
  return b
 }
 function surface(b,hit,p){
  const q=hit.q,n=b.normal,v=b.v;
  n.set(0,0,0);
  if(hit.terrain){
   const {x,z}=p;
   n.set(H(x-.15,z)-H(x+.15,z),.3,H(x,z-.15)-H(x,z+.15)).normalize()
  }else if(hit.column){
   const c=hit.column;
   if(Math.abs(p.y-c.hi)<.025&&v.y<0)n.y=1;
   else if(Math.abs(p.y-c.lo)<.025&&v.y>0)n.y=-1;
   else n.set(p.x-c[0],0,p.z-c[1]).normalize()
  }else if(q){
   const dx=Math.min(Math.abs(p.x-q[0]),Math.abs(p.x-q[1])),dz=Math.min(Math.abs(p.z-q[2]),Math.abs(p.z-q[3]));
   const dy=Math.min(Math.abs(p.y-q[7]),Math.abs(p.y-q[8]));
   if(q.surface&&p.y>q[7]+.02&&dx>.014&&dz>.014)n.set(q.surface(p.x-.06)-q.surface(p.x+.06),.12,0).normalize();
   else if(dx<=dy&&dx<=dz)n.x=-Math.sign(v.x);
   else if(dy<=dz)n.y=-Math.sign(v.y);else n.z=-Math.sign(v.z)
  }
  if(!n.lengthSq())n.copy(v).normalize().negate();
  if(n.dot(v)>0)n.negate();
  if(hit.terrain)p.y=Math.max(p.y,H(p.x,p.z)+.03);
  b.reflections++;
  b.rebound.copy(v).reflect(n).multiplyScalar(.79);
  const speed=b.rebound.dot(n),spring=n.y>.5?Math.max(3.1,6.3-b.reflections*.58):5.7;
  if(speed<spring)b.rebound.addScaledVector(n,spring-speed);
  // The mesh compresses locally. Its collision position stays outside the face.
  p.addScaledVector(n,.124);b.v.set(0,0,0);b.rest=squeeze;
  b.m.quaternion.setFromUnitVectors(Y,n);
  FX.ring(p,n,b.T.c,.66,.21,.11);
  if(!b.source&&!window.TSMeridian?.calm){
   const x=tangentX.crossVectors(n,Math.abs(n.y)>.95?Z:Y).normalize(),y=tangentY.crossVectors(x,n);
   const a=sparkIn,d=sparkOut;
   for(let i=0;i<5;i++){
    const u=i*Math.PI*.4+b.reflections*.68;
    d.copy(x).multiplyScalar(Math.cos(u)).addScaledVector(y,Math.sin(u));
    a.copy(p).addScaledVector(d,.25);d.multiplyScalar(.59).add(p).addScaledVector(n,.18);
    FX.line(a,d,i===b.reflections-1?0xffef91:b.T.c,.032,.19)
   }
  }
  FX.sound('spring',p,.81+b.reflections*.105);
  return true
 }
 function resume(b,dt){
  b.rest=Math.max(0,b.rest-dt);
  const u=1-b.rest/squeeze,k=Math.sin(Math.PI*u);
  b.m.scale.set(1+.52*k,1-.53*k,1+.52*k);
  if(b.rest===0){
   b.v.copy(b.rebound);b.leg++;b.m.scale.setScalar(1);
   if(b.reflections===5)b.fade=.17
  }
 }
 function teamTargets(b,cb){
  if(b.source&&!riding&&!Battle.watching&&hp>0)cb(pl,pl.position);
  for(const a of competitors)if(a!==b.source&&a.alive&&a.active)cb(a,a.g.position);
  for(const f of FOES)if(!f.dead)cb(f,f.g.position)
 }
 function damage(b,a,d){
  if(a===pl)hurt(d,false,b.origin||b.originFX,b.source,b.T.t);
  else if(a.g&&a.alive!=null)hitBot(a,d,b.source||'player',b.T.t);
  else if(b.source)botDamageVillageUnit(a,d);
  else hitFoe(a,d)
 }
 function touch(b,a,q){
  const p=b.m.position;
  if(Math.abs(p.x-q.x)>1.13||Math.abs(p.z-q.z)>1.13||p.y<q.y+.08||p.y>q.y+2.53)return false;
  const hit=b.seen.get(a),r=b.echo==='bounce'?1.04:b.echo==='disc'?1.13:.97;
  if(hit&&(hit.leg===b.leg||b.clock-hit.t<.23&&b.echo==='bounce'))return false;
  if((p.x-q.x)**2+(p.z-q.z)**2>r*r)return false;
  targetPos.set(q.x,Math.max(q.y+.5,p.y),q.z);
  return GameSpace.clear(p,targetPos)&&!Survival.intercept(p,targetPos)
 }
 function nearby(b,list){
  if(b.source&&!riding&&!Battle.watching&&hp>0&&touch(b,pl,pl.position))return pl;
  for(const a of list)if(a!==b.source&&a.active&&a.alive&&touch(b,a,a.g.position))return a;
  for(const f of FOES)if(!f.dead&&touch(b,f,f.g.position))return f;
  return null
 }
 function plant(b){
  b.fuse=fuse;b.v.set(0,0,0);const p=b.m.position;
  b.m.quaternion.identity();FX.sound('charge',p);FX.ring(p,Y,0xfd9bff,radius,fuse*.48);
  FX.ring(p,Y,0xb973ff,.24,fuse,radius)
 }
 function nova(b,dt){
  const p=b.m.position;b.fuse-=dt;
  const u=Math.max(0,b.fuse/fuse);
  b.m.scale.setScalar(.75+1.5*u+.16*Math.cos(u*31));
  b.m.rotation.set(u*6.1,u*7.8,u*4.2);
  for(let j=0;j<3;j++){
   const m=b.m.children[1+j];m.rotation.z+=dt*(j+1)*1.7;
   m.scale.setScalar(1+.28*Math.sin(u*18+j))
  }
  if(b.fuse>0){
   if(Math.floor((b.fuse+dt)*18)!==Math.floor(b.fuse*18)){
    const a=b.fuse*49;
    stepTo.set(Math.cos(a)*2.2*u,Math.sin(a*1.41)*u,Math.sin(a)*2.2*u).add(p);
    FX.line(stepTo,p,0xf49cff,.052,.15)
   }
   return true
  }
  teamTargets(b,(a,q)=>{
   if(!GameSpace.blastNear(p,q,radius))return;
   const d=Math.hypot(q.x-p.x,q.y+1.05-p.y,q.z-p.z);
   damage(b,a,Math.round(b.T.dmg*(1-.68*Math.min(1,d/radius))))
  });
  burst(p.x,p.y,p.z,0xfcb8ff,16);FX.sound('collapse',p);
  FX.ring(p,Y,0xffccff,radius,.36);FX.ring(p,Z,0xc163ff,radius*.81,.34);
  FX.ring(p,normal.set(.7,.7,0).normalize(),0xfaeeff,radius*.76,.25);
  for(let i=0;i<16;i++){
   const a=i*2.4;stepTo.set(Math.sin(a),Math.cos(41*i),Math.cos(a)).setLength(2.8+i%3).add(p);
   FX.line(p,stepTo,i%2?0xffc7ff:0xa441ff,.069,.31)
  }
  return false
 }
 function launchRay(b){
  const p=b.m.position,dir=b.v.normalize(),volt=b.echo==='volt',limit=volt?87:69;
  const d=GameSpace.first(p,dir,limit),hits=[];
  // Resolve the nearest dome and clip the beam to its actual intersection.
  stepTo.copy(p).addScaledVector(dir,d);
  let end=d;
  if(Survival.intercept(p,stepTo,true)){
   let lo=0,hi=d;
   for(let j=0;j<13;j++){
    const mid=(lo+hi)/2;stepTo.copy(p).addScaledVector(dir,mid);
    if(Survival.intercept(p,stepTo))hi=mid;else lo=mid
   }
   end=lo
  }
  teamTargets(b,(a,q)=>{
   toward.set(q.x,q.y+1.22,q.z).sub(p);
   const along=toward.dot(dir);
   if(along<-.18||along>end+.1)return;
   const at=p.clone().addScaledVector(dir,Math.max(0,along));
   if((at.x-q.x)**2+(at.z-q.z)**2>.99||at.y<q.y+.09||at.y>q.y+2.52)return;
   if(!GameSpace.clear(at,targetPos.set(q.x,at.y,q.z))||Survival.intercept(at,targetPos))return;
   hits.push({a,at,along})
  });
  hits.sort((a,b)=>a.along-b.along);
  const max=volt?3:1;
  if(!b.source&&window.echoProbe){
   // Boss geometry is procedural rather than part of the scenery grid.
   for(let t=.18;t<Math.min(end,hits[max-1]?.along??end);t+=.52){
    stepTo.copy(b.originFX).addScaledVector(dir,t);
    if(window.echoProbe(stepTo,b.T.dmg)){end=t;break}
   }
  }
  for(let j=0;j<Math.min(max,hits.length);j++){
   const {a,at,along}=hits[j];if(along>end)break;
   if(!volt){p.copy(at);ShotCraft.chain(b,a)}
   damage(b,a,Math.round(b.T.dmg*(1-.18*j)));FX.ring(at,dir,b.T.c,.82,.23);
   if(j===max-1)end=along
  }
  p.copy(b.originFX).addScaledVector(dir,Math.max(0,end));
  const from=b.flash||b.originFX;
  if(volt){
   FX.line(from,p,b.T.c,.116,.119);FX.line(from,p,0xfaffcf,.046,.2);
   for(let j=3;j<Math.min(end,38);j+=4.8)FX.ring(stepTo.copy(b.originFX).addScaledVector(dir,j),dir,b.T.c,.52,.17,.09)
  }else FX.bolt(from,p,b.T.c);
  if(end<limit-.001&&end===d&&d>0){
   const h=GameSpace.contact(toward.copy(p).addScaledVector(dir,-.06),stepTo.copy(p).addScaledVector(dir,.06));
   if(!b.source&&h?.q){const j=BOX.indexOf(h.q);if(j>=0)dmgWall(j,b.T.dmg,p)}
   FX.ring(p,dir,b.T.c,.8,.22)
  }
  return false
 }
 function step(b,dt){
  if(b._done)return false;
  if(b.firstDelay){dt-=b.firstDelay;b.firstDelay=0}
  if(dt<=0)return true;
  b.t-=dt;b.clock+=dt;if(b.t<=0)return false;
  if(b.echo==='arc'||b.echo==='volt')return launchRay(b);
  const p=b.m.position,v=b.v,ball=b.echo==='bounce',disc=b.echo==='disc';
  if(ball&&b.rest>0){resume(b,dt);return true}
  if(ball&&b.fade!=null){
   b.fade-=dt;
   if(b.fade<=0){FX.ring(p,b.normal,0xeaffbc,.78,.17);return false}
   b.m.scale.setScalar(b.fade/.17)
  }
  if(b.fuse!=null)return nova(b,dt);
  if(disc){
   if(b.distance>=25-.00001&&!b.leg){
    b.leg=1;FX.ring(p,Y,b.T.c,1.15,.28);FX.sound('catch',p)
   }
   if(b.leg){
    toward.copy((b.source?.g||pl).position).sub(p);toward.y+=1.22;
    if(toward.length()<=.65+dt*b.T.sp*1.34){FX.sound('return_disc',p);return false}
    v.copy(toward).setLength(b.T.sp*1.34)
   }else dt=Math.min(dt,(25-b.distance)/v.length());
   b.m.rotation.set(1.21+.24*Math.sin(b.clock*12),.1,b.clock*16)
  }else if(!ball){
   dt=Math.min(dt,Math.max(0,34-b.distance)/v.length());b.m.rotation.y+=dt*9
  }else b.m.rotateY(dt*13);
  const from=p.clone(),parts=Math.max(1,Math.ceil((v.length()+18*dt)*dt/.34)),h=dt/parts;
  const list=rivalsAlongStep(p,v,dt,1.15);
  for(let step=0;step<parts;step++){
   stepTo.copy(p).addScaledVector(v,h);
   if(ball){stepTo.y-=8*h*h;v.y-=16*h}
   if(Survival.intercept(p,stepTo,true))return false;
   const hit=GameSpace.contact(p,stepTo);
   if(hit){
    p.lerp(stepTo,Math.max(0,(hit.t-.002)/hit.len));
    if(hit.q?.pane){
     const j=BOX.indexOf(hit.q);if(j>=0)dmgWall(j,b.T.dmg,p);
     if(!ball)return false;
     p.copy(stepTo);continue
    }
    if(ball){
     if(b.fade!=null)return false;
     if(!b.source&&hit.q?.landmarkTarget)Landmarks.strike(hit.q.landmarkTarget);
     return surface(b,hit,p)
    }
    if(!disc){plant(b);return true}
    if(!b.source&&hit.q){const j=BOX.indexOf(hit.q);if(j>=0)dmgWall(j,b.T.dmg,p)}
    return false
   }
   p.copy(stepTo);
   if(!b.source&&window.echoProbe?.(p,b.T.dmg))return false;
   const a=nearby(b,list);
   if(a){
    if(!ball&&!disc){plant(b);return true}
    const earlier=b.seen.get(a);
    if(!ball||!earlier||earlier.count<2)damage(b,a,Math.round(b.T.dmg*(ball&&earlier ? .62 : 1)));
    b.seen.set(a,{leg:b.leg,t:b.clock,count:(earlier?.count||0)+1})
   }
  }
  b.distance+=from.distanceTo(p);
  if(!ball&&!disc&&b.distance>=33.9999)plant(b);
  if(!b.source||p.distanceToSquared(pl.position)<3600){
   FX.line(from,p,b.T.c,ball?.074:disc?.11:.123,ball?.14:.18);
   if(ball&&!b.source)FX.line(from,p,0xdffff0,.036,.079)
  }
  return true
 }
 return {model,start,step,has:t=>types.has(t)}
})();
