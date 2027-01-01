// A single non-combatant, independent of the captain's pose and hit box.
// The trail is a short queue of real footprints. It doubles as a route through
// narrow doors and stairways, so pursuit never requires a navmesh scan.
const PetTrail=(()=>{
 const T=THREE,V=T.Vector3,{sin,cos,atan2,hypot,abs,min,max,PI}=Math;
 const sat=x=>max(0,min(1,x)),ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
 const turn=(a,b,k,dt)=>ease(a,a+atan2(sin(b-a),cos(b-a)),k,dt);
 const carrier=new T.Group(),shadow=new T.Mesh(new T.CircleGeometry(1,22),
  new T.MeshBasicMaterial({color:0x100d2e,transparent:true,opacity:.24,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 carrier.name='Companion · trail';shadow.name='paw-shadow';shadow.rotation.x=-PI/2;carrier.add(shadow);
 const feet=carrier.position,test=new V(),goal=new V(),prev=new V(),last=new V(),loot=new V(),threat=new V();
 const pace=[8.45,6.2,5.6,7.25,6.45,7.55,6.55,5.8];
 const history=Array.from({length:64},()=>new V());
 let heading=0,drive=0,pet,at=0,n=0,t=0,stride=0,speed=0,run=0,stand=0,panic=0,cover=0,alarm=0,party=0,token=false,vyPet=0,stuck=0,swim=0,fade=0,dance=0;
 const cheer=new T.Group();carrier.add(cheer);
 const heart=new T.Shape();heart.moveTo(0,-.94);heart.bezierCurveTo(-2, .37,-.67,1.55,0,.62);heart.bezierCurveTo(.67,1.55,2,.37,0,-.94);
 const glitz=new T.OctahedronGeometry(1),pink=new T.MeshBasicMaterial({color:0xff427e}),yellow=new T.MeshBasicMaterial({color:0xffd02a}),spark=new T.MeshBasicMaterial({color:0xfff7b7});
 for(let i=0;i<10;i++){
  const m=new T.Mesh(i?glitz:new T.ShapeGeometry(heart),i?(i%2?yellow:spark):pink);
  m.material.side=T.DoubleSide;cheer.add(m)
 }
 carrier.visible=cheer.visible=false;
 const ripple=new T.Mesh(new T.RingGeometry(.94,1,40),new T.MeshBasicMaterial({color:0xc2ffff,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide}));
 ripple.rotation.x=-PI/2;ripple.visible=false;carrier.add(ripple);
 let meal=null;
 function feed(){
  const id=INV[sel];
  if(meal||paused||!pet||!carrier.visible||!IT[id]?.fish||!MAG[sel]||Battle.ended||Battle.watching||build||riding||Travel.mount||glide||skyd||hp<=0)return;
  if(feet.distanceTo(pl.position)>5){say('Подожди питомца');return}
  const fish=FieldGear.model(id),from=pl.position.clone();from.y+=1.2;
  fish.position.copy(from);fish.scale.setScalar(.46);sc.add(fish);meal={fish,from,age:0};
  if(--MAG[sel]<=0){INV[sel]=null;selSlot(0)}else updInv()
 }
 function finishMeal(){if(meal)sc.remove(meal.fish);meal=null}
 function reset(item){
  finishMeal();ripple.visible=false;
  if(carrier.parent)carrier.parent.remove(carrier);
  if(pet)carrier.remove(pet.root);
  pet=item?Companion3D.create(item,true):null;
  if(pet){carrier.add(pet.root);sc.add(carrier)}
  carrier.visible=cheer.visible=false;
  at=n=t=stride=speed=run=stand=panic=cover=alarm=party=vyPet=stuck=swim=fade=dance=0
 }
 function chest(q,rare=false){
  if(!pet||!q)return;
  loot.copy(q);party=.001;token=rare;
 }
 function enemy(q){
  if(!pet||!Number.isFinite(q?.x)||!Number.isFinite(q?.z))return;
  threat.copy(q);alarm=1.7;panic=2.35
 }
 function shot(){if(pet)panic=max(panic,1.9)}
 const mark=i=>history[(at+i)&63];
 function push(p){
  if(n===64){at=(at+1)&63;n--}
  mark(n++).copy(p);last.copy(p)
 }
 function floor(p){
  if(Travel.swim&&Hs(p.x,p.z,p.y)<-.5)return -.12;
  const h=Scenery.floor(p);
  return h<-.12?-.12:h
 }
 // Use the level at the pet's feet. Sampling the highest roof at x,z would
 // strand it above the player. The same collision solver handles steps,
 // building pieces, trees, boats and rocks without modifying player velocity.
 function resolve(p,x,z){
  Scenery.walk(p,x,z);const u=p.x,v=p.z;
  Spectacle.islandContact(p);Rally.collide(p);
  for(const o of nearChests(p.x,p.z,1.1)){
   const q=o.g.position;if(p.y>q.y+.52||p.y+.7<q.y)continue;
   const a=p.x-q.x,b=p.z-q.z,d=a*a+b*b;
   if(d<.70){const f=.838/Math.sqrt(d||1);p.x=q.x+(d?a*f:.838);p.z=q.z+b*f}
  }
  if(u!==p.x||v!==p.z)Scenery.walk(p,u,v)
 }
 function place(p){
  // Reach the spawn point from the player side of obstacles.
  const angle=pl.rotation.y;
  for(let i=0;i<9;i++){
   const a=angle+2.34+i*2.39996,r=i===8?.34:1.09;
   test.set(p.x+sin(a)*r,p.y,p.z+cos(a)*r);resolve(test,p.x,p.z);
   const h=floor(test);
   if(abs(h-p.y)>.91||hypot(test.x-p.x,test.z-p.z)<.58)continue;
   feet.set(test.x,h,test.z);break
  }
  if(!Number.isFinite(feet.x)||feet.distanceToSquared(p)>4||abs(feet.y-p.y)>.95){
   feet.copy(p);feet.y=floor(p)
  }
  heading=angle;at=n=stand=stuck=run=speed=vyPet=fade=drive=0;prev.copy(p);push(p);
  carrier.visible=true;pet.root.rotation.set(0,angle,0);pet.root.position.set(0,0,0)
 }
 function showCheer(hop){
  cheer.visible=party>0;
  if(!party)return;
  const f=party/(token?2.52:1.82),a=sat(f*7)*sat((1-f)*5);
  cheer.position.set(0,pet.height*.94+hop+.14,0);
  cheer.quaternion.copy(cam.quaternion);
  for(let i=0;i<10;i++){
   const m=cheer.children[i],q=i*2.4+f*1.51;
   if(!i){
    m.material=token?yellow:pink;
    m.position.y=.11*f+.027*sin(f*15);m.scale.setScalar((token?.139:.103)*a*(1+.09*sin(f*23)));m.rotation.z=.12*sin(f*14)
   }else{
    const u=(f*1.7+i*.27)%1,s=a*sin(PI*u)*.046*(token?1.36:1);
    m.position.set(cos(q)*(.17+.26*u),sin(q)*.2-.15+u*.21,.006);
    m.rotation.z=q;m.scale.set(.42*s,s,.45*s)
   }
  }
 }
 function tick(dt,dancing=false){
  if(!pet)return;
  const p=pl.position,here=pet.root;
  if(Battle.ended||Battle.watching||playerRespawning||!pl.visible||hp<=0||riding||Pilot.active||Mayhem.riding||Travel.mount||inCan||skyd||glide||zip){
   finishMeal();carrier.visible=cheer.visible=false;party=panic=alarm=0;return
  }
  if(paused||dt<=0)return;
  dt=min(dt,.08);t+=dt;
  if(!carrier.visible||p.distanceToSquared(prev)>100||feet.distanceToSquared(p)>240||stuck>1.26){
   if(!Travel.swim&&(p.y-floor(p)>1.4||Travel.climbing)){carrier.visible=false;return}
   feet.copy(p);place(p)
  }
  fade=min(1,fade+dt*6);carrier.scale.setScalar(.94*(.15+.85*fade));
  const displacement=hypot(p.x-prev.x,p.z-prev.z);
  stand=displacement<.58*dt?stand+dt:0;
  if(!stand)heading=turn(heading,atan2(p.x-prev.x,p.z-prev.z),14,dt);
  drive=ease(drive,min(15,displacement/dt),12,dt);
  prev.copy(p);
  if(hypot(p.x-last.x,p.z-last.z)>.246||abs(p.y-last.y)>.34)push(p);
  panic=max(0,panic-dt);alarm=max(0,alarm-dt);
  cover=ease(cover,panic?1:0,panic?13:5,dt);
  dance=ease(dance,dancing&&!panic?1:0,8,dt);
  if(party&&(party>=(token?2.52:1.82)||panic))party=0;
  if(party)party+=dt;
  const dist=hypot(feet.x-p.x,feet.z-p.z),forward=pl.rotation.y;
  let fx=sin(forward),fz=cos(forward);
  if(alarm>0){
   const d=hypot(threat.x-p.x,threat.z-p.z);
   if(d>.01){fx=(threat.x-p.x)/d;fz=(threat.z-p.z)/d}
  }
  while(n>1&&hypot(mark(0).x-feet.x,mark(0).z-feet.z)<.38){at=(at+1)&63;n--}
  // In the open run just off the heels. Drop marks once we've passed
  // them sideways. On a blocked turn keep the original trail instead.
  const mx=sin(heading),mz=cos(heading);
  if(dist<1.7&&stuck<.05&&drive>1){
   while(n>2){
    const q=mark(0),a=feet.x-q.x,b=feet.z-q.z;
    if(a*mx+b*mz<-.13||a*a+b*b>1.64)break;
    at=(at+1)&63;n--
   }
  }
  const path=n>1&&(dist>1.88||n>=9||stuck>.17);
  if(path){
   goal.copy(mark(0));
   // Within one stride of an old mark, steer through the corner.
   if(n>1&&hypot(goal.x-feet.x,goal.z-feet.z)<.44)goal.lerp(mark(1),.65)
  }else if(panic){
   goal.set(p.x-fx*.95+fz*.22,p.y,p.z-fz*.95-fx*.22)
  }else if(stand>.27||dancing||party){
   const side=party?1.23:dancing?1.27:1.02,back=dancing?-.21:.52;
   goal.set(p.x+fz*side-fx*back,p.y,p.z-fx*side-fz*back)
  }else if(drive>.25||dist>1.05){
   const back=.73-min(.98,drive*.115);
   goal.set(p.x-mx*back+mz*.82,p.y,p.z-mz*back-mx*.82)
  }else goal.copy(feet);
  // If cover changes sides, follow an arc. Projecting a straight approach
  // out of the captain's radius can otherwise leave the pet stuck in front.
  if(!path&&dist<1.55&&dist>.02&&(panic||stand>.27)&&abs(feet.y-p.y)<.8){
   const a=atan2(feet.x-p.x,feet.z-p.z),b=atan2(goal.x-p.x,goal.z-p.z);
   const diff=atan2(sin(b-a),cos(b-a));
   if(abs(diff)>1.12){
    const ang=a+(diff<0?-.93:.93);
    goal.set(p.x+.93*sin(ang),p.y,p.z+.93*cos(ang))
   }
  }
  const x0=feet.x,z0=feet.z,y0=feet.y;
  const dx=goal.x-x0,dz=goal.z-z0,d=hypot(dx,dz);
  const want=path?min(20,max(5,(n-2)*1.55,dist*5.3)):min(max(10,drive*1.35),max(0,d-.035)*(panic?11:8.5));
  speed=ease(speed,want,16,dt);
  if(d>.03&&speed>.04){
   const k=min(1,speed*dt/d);
   feet.x+=dx*k;feet.z+=dz*k;
   // Stay clear of the captain, especially when changing sides under fire.
   const px=feet.x-p.x,pz=feet.z-p.z,r=hypot(px,pz);
   if(r<.68&&r>.001&&abs(p.y-feet.y)<.73){feet.x=p.x+px*.68/r;feet.z=p.z+pz*.68/r}
  }
  resolve(feet,x0,z0);
  let h=floor(feet);
  // On a roof, do not walk over the ledge just to stand at the usual offset.
  if(h<y0-.85&&p.y>=y0-.28&&abs(vy)<.2&&vyPet===0&&dist<1.95){
   feet.set(x0,y0,z0);h=floor(feet)
  }
  if(h<feet.y-.17||vyPet<0){vyPet-=24*dt;feet.y+=vyPet*dt}
  if(feet.y<=h||vyPet===0){feet.y=h;vyPet=0}
  const moved=hypot(feet.x-x0,feet.z-z0);
  if((moved<dt*.52&&dist>1.75)||abs(p.y-feet.y)>2.4&&abs(vy)<.15)stuck+=dt;
  else stuck=max(0,stuck-dt*2);
  if(stand>.55&&dist<1.9&&abs(p.y-feet.y)<.78){at=n=0;push(p)}
  swim=ease(swim,h<=-.115?1:0,11,dt);
  run=ease(run,sat(moved/dt*.31),16,dt);
  stride=(stride+min(moved*pace[pet.v],dt*23)+swim*dt*9)%(PI*2);
  const to=party?loot:p;
  let look=moved>dt*.7?atan2(feet.x-x0,feet.z-z0):panic?atan2(fx,fz):dancing?forward:atan2(to.x-feet.x,to.z-feet.z);
  if(!party&&!panic&&!dancing&&stand>2.4&&stand%7>4.2)look=forward+.43*sin(t*.95);
  const bend=atan2(sin(look-here.rotation.y),cos(look-here.rotation.y));
  here.rotation.y=turn(here.rotation.y,look,11,dt);
  here.rotation.z=ease(here.rotation.z,-.17*run*sin(bend)+.078*(party?sin(party*14):0)+.032*run*cos(stride),13,dt);
  const slope=moved>.01?Math.max(-.28,min(.28,(feet.y-y0)/moved)):0;
  here.rotation.x=ease(here.rotation.x,-slope,7,dt);
  const glee=party?sat((1.82-party+(token?.7:0))*3):0;
  const b=party/.46%1,hop=party&&party<(token?1.38:.92)?4*b*(1-b)*(token?.34:.249)*(1-.78*swim):0;
  const squash=(1-swim)*((party&&party<(token?1.38:.92)?.117*Math.cos(2*PI*b):0)+.041*run*cos(2*stride));
  here.position.y=hop+swim*(.021+.032*sin(t*5))+.018*run*(1-cos(2*stride));
  carrier.scale.y*=1-squash;carrier.scale.x*=1+.46*squash;carrier.scale.z*=1+.46*squash;
  pet.pose(t,stride,run,glee,cover,swim,(stand>.4||party?1:0)*(1-cover),dance);
  shadow.visible=swim<.05&&feet.y-h<.064;shadow.position.y=.023;shadow.scale.set(.293-.32*hop,.24-.27*hop,1);
  ripple.visible=swim>.1;
  if(ripple.visible){const f=t*1.55%1;ripple.position.y=.15;ripple.scale.setScalar(.28+.46*f);ripple.material.opacity=swim*.64*(1-f);here.rotation.z+=.009*sin(t*9)}
  if(meal){
   meal.age+=dt;const u=sat(meal.age/.58),arc=sin(u*PI),fish=meal.fish;
   fish.position.lerpVectors(meal.from,feet,u);fish.position.y+=arc*.94+u*.52;
   fish.rotation.z=arc*.52+u*PI*2;fish.scale.setScalar(.46*(1-sat((u-.8)*5)));
   here.rotation.y=turn(here.rotation.y,atan2(p.x-feet.x,p.z-feet.z),20,dt);
   here.position.y+=.19*sin(PI*sat((u-.55)*1.55));
   if(u===1){finishMeal();chest(p);snd('pickup',.45);say('♥  Питомец доволен!')}
  }
  showCheer(hop)
 }
 const snack=document.createElement('button');snack.id='feedPet';snack.textContent='H  ·  Угостить питомца';snack.hidden=true;document.body.append(snack);
 snack.onpointerdown=e=>e.stopPropagation();snack.onclick=feed;
 addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyH'&&!snack.hidden)feed()});
 setInterval(()=>{snack.hidden=!(pet&&carrier.visible&&!paused&&!Battle.ended&&!Battle.watching&&!build&&IT[INV[sel]]?.fish&&document.getElementById('start').classList.contains('hide'))},120);
 return {reset,tick,enemy,chest,shot}
})();
