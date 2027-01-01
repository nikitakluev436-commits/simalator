// Distinct procedural models and compact world interactions for throwable gear,
// traps, and shore fishing. Geometry is cached and shared between loot instances.
const FieldGear=(()=>{
 const T=THREE,V=T.Vector3,models=new Map(),projectiles=[],clouds=[],traps=[],hauls=[];
 const palette={navy:0x14233d,steel:0x9bb5ca,dark:0x1b2636,gold:0xffca54,cream:0xfff1ce,red:0xf24446,cyan:0x43e5f0,blue:0x2781e5,pink:0xff5ab5,lime:0x9ded64};
 const mat=(c,m=.28,r=.35,e=0)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,emissive:e,emissiveIntensity:e?0.28:0});
 const shared={};
 function material(c,m,r,e){const k=[c,m,r,e].join(':');return shared[k]||(shared[k]=mat(c,m,r,e))}
 function add(g,geo,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,rz=0){const o=new T.Mesh(geo,material(c));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.z=rz;g.add(o);return o}
 function torus(g,c,x,y,z,rad=.32,tube=.045,rx=0,ry=0,rz=0){const o=add(g,new T.TorusGeometry(rad,tube,8,28),c,x,y,z);o.rotation.set(rx,ry,rz);return o}
 function ribbedCan(g,body,accent){
  add(g,new T.CylinderGeometry(.25,.28,.68,16,1),body,0,0,0);
  add(g,new T.CylinderGeometry(.27,.27,.09,16),accent,0,.35,0);
  add(g,new T.CylinderGeometry(.27,.27,.09,16),accent,0,-.35,0);
  for(let i=0;i<10;i++){const a=i*Math.PI/5;add(g,new T.BoxGeometry(.06,.48,.06),accent,Math.sin(a)*.258,0,Math.cos(a)*.258).rotation.y=a}
  add(g,new T.CylinderGeometry(.1,.1,.12,12),palette.dark,0,.44,0);
  torus(g,palette.gold,0,.49,0,.18,.035,Math.PI/2);
 }
 function model(type){
  if(models.has(type))return models.get(type).clone(true);
  const g=new T.Group();g.name='Field gear '+type;
  if(type==='frag'){
   ribbedCan(g,0x536f43,0x9fbe70);add(g,new T.SphereGeometry(.17,14,10),palette.red,0,-.14,0,1,.64,1);add(g,new T.BoxGeometry(.36,.07,.11),palette.steel,0,.55,0);add(g,new T.TorusGeometry(.1,.025,8,18),palette.gold,.27,.51,0,1,1,1);
   const pin=add(g,new T.TorusGeometry(.085,.024,8,18),palette.steel,.35,.43,0);pin.rotation.y=Math.PI/2;
  }else if(type==='smoke'){
   ribbedCan(g,0x1f7483,0x7bf6e9);add(g,new T.CylinderGeometry(.12,.12,.18,14),palette.cream,0,.51,0);add(g,new T.ConeGeometry(.17,.14,12),palette.cyan,0,.66,0);
   for(let i=0;i<3;i++)add(g,new T.BoxGeometry(.08,.2,.05),palette.cream,0,.08,(i-1)*.11);
   torus(g,palette.cyan,0,-.43,0,.16,.035);
  }else if(type==='sticky'){
   add(g,new T.CylinderGeometry(.31,.31,.2,20),0x28435c,0,0,0);add(g,new T.CylinderGeometry(.24,.24,.12,20),0x344b63,0,.15,0);
   add(g,new T.SphereGeometry(.18,16,12),palette.cyan,0,.25,0,1,.65,1);add(g,new T.SphereGeometry(.11,14,10),palette.red,0,.3,0);
   for(let i=0;i<4;i++){const a=i*Math.PI/2;add(g,new T.CylinderGeometry(.075,.075,.12,12),palette.dark,Math.sin(a)*.32,-.03,Math.cos(a)*.32);torus(g,palette.steel,Math.sin(a)*.32,-.1,Math.cos(a)*.32,.1,.03,Math.PI/2)}
   for(let i=0;i<8;i++){const a=i*Math.PI/4;add(g,new T.BoxGeometry(.035,.1,.035),palette.gold,Math.sin(a)*.23,.1,Math.cos(a)*.23).rotation.y=a}
  }else if(type==='dance'){
   add(g,new T.SphereGeometry(.34,22,16),0x343b62,0,.02,0,1,1,1);torus(g,palette.steel,0,.02,0,.38,.045,Math.PI/2);torus(g,palette.gold,0,.02,0,.39,.028,0,Math.PI/2);
   for(let i=0;i<8;i++){const a=i*Math.PI/4,c=[palette.pink,palette.cyan,palette.gold,palette.lime][i%4];add(g,new T.SphereGeometry(.105,12,9),c,Math.sin(a)*.28,Math.cos(a)*.28,0);}
   add(g,new T.ConeGeometry(.12,.22,7),palette.gold,0,.52,0);add(g,new T.ConeGeometry(.12,.22,7),palette.pink,0,-.49,0).rotation.x=Math.PI;
  }else if(type==='snare'){
   add(g,new T.CylinderGeometry(.47,.51,.12,8),0x28374a,0,0,0);add(g,new T.CylinderGeometry(.34,.34,.08,8),palette.red,0,.09,0);add(g,new T.BoxGeometry(.37,.035,.37),palette.gold,0,.15,0);
   for(let s of [-1,1])for(let a of [-1,1]){const jaw=add(g,new T.ConeGeometry(.1,.48,5),palette.steel,s*.29,.34,a*.29);jaw.rotation.x=a*.35;jaw.rotation.z=s*.45;}
   for(let i=0;i<4;i++){const a=i*Math.PI/2;add(g,new T.CylinderGeometry(.035,.035,.13,8),palette.cyan,Math.sin(a)*.39,.15,Math.cos(a)*.39)}
   torus(g,palette.gold,0,.22,0,.24,.025);
  }else if(type==='rod'){
   add(g,new T.CylinderGeometry(.055,.085,.45,12),0x67442f,0,-.18,0,1,1,1,.16);
   const curve=new T.CatmullRomCurve3([new V(0,0,0),new V(.06,.34,0),new V(.12,.72,0),new V(.07,1.12,0)]);
   g.add(new T.Mesh(new T.TubeGeometry(curve,18,.026,7,false),material(0x7c4f2c,.55,.27)));
   for(let i=0;i<4;i++){const y=.28+i*.2;torus(g,palette.gold,.065+(i%2)*.02,y,0,.055,.012,Math.PI/2);}
   add(g,new T.CylinderGeometry(.16,.16,.09,16),0x22354e,.16,-.02,0,1,1,1,Math.PI/2);add(g,new T.TorusGeometry(.12,.025,8,18),palette.cyan,.16,-.02,.055,1,1,1,Math.PI/2);
   add(g,new T.CylinderGeometry(.045,.045,.18,10),palette.gold,.16,-.02,0,1,1,1,Math.PI/2);
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;add(g,new T.BoxGeometry(.08,.025,.025),palette.cream,.16+Math.cos(a)*.08,-.02+Math.sin(a)*.08,.07).rotation.z=a}
  }else if(['fish','tuna','sunfin'].includes(type)){
   add(g,new T.SphereGeometry(.32,20,14),type==='fish'?0xf6a83c:type==='tuna'?0x258fee:0xff4297,0,.08,0,1.2,.8,.64);
   add(g,new T.ConeGeometry(.21,.42,5),0xff6847,-.44,.08,0,1,1,1,-Math.PI/2);
   add(g,new T.ConeGeometry(.14,.25,5),0xffd15e,.02,.37,0);add(g,new T.ConeGeometry(.12,.2,5),0xe87546,.04,-.25,0).rotation.z=Math.PI;
   for(const s of [-1,1]){add(g,new T.SphereGeometry(.055,12,10),0xffffff,.24,.16,s*.22);add(g,new T.SphereGeometry(.027,10,8),0x16263d,.27,.16,s*.26);}
   for(let i=0;i<3;i++)add(g,new T.SphereGeometry(.035,8,6),0xffdc8a,.01-i*.11,.1,.274);
   add(g,new T.TorusGeometry(.075,.018,6,14),0x7f402e,.32,-.01,0,1,1,1,Math.PI/2);
  }
  if(type==='tuna')g.scale.x=1.28;
  if(type==='sunfin')for(let i=-1;i<=1;i++)add(g,new T.ConeGeometry(.09,.24,6),palette.gold,i*.14,.36,0);
  if(['frag','smoke','sticky','dance'].includes(type)){
   const tint={frag:0xffb122,smoke:0x95ffff,sticky:0x21ecff,dance:0xff64fa}[type];
   const sticky=type==='sticky';
   for(const side of [-1,1])torus(g,tint,0,side*(sticky?.075:.23),0,sticky?.313:type==='dance'?.26:.255,.022,Math.PI/2);
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5,r=sticky?.30:type==='dance'?.337:.26;
    const m=add(g,new T.BoxGeometry(.083,sticky?.05:type==='frag'?.25:.105,.047),j%2?tint:palette.cream,Math.sin(a)*r,0,Math.cos(a)*r);
    m.rotation.y=a
   }
   if(!sticky&&type!=='dance')torus(g,palette.gold,-.14,.58,.08,.115,.026)
  }
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  models.set(type,g);return g.clone(true)
 }
 function held(type){const g=model(type);g.scale.setScalar(.018);g.rotation.set(.94,0,.38);g.position.set(0,0,0);g.userData.fieldGear=true;return g}
 function pulse(x,y,z,color,r=1.2){
  const g=new T.Group();g.position.set(x,y,z);const m=new T.MeshBasicMaterial({color,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});
  const ring=new T.Mesh(new T.TorusGeometry(.6,.035,7,32),m);ring.rotation.x=Math.PI/2;ring.position.copy(g.position);sc.add(ring);return {g:ring,m,t:0,d:.55,r}
 }
 const flashes=[];
 function pop(x,y,z,color,scale=1){
  flashes.push(pulse(x,y,z,color,scale));
  for(let i=0;i<10;i++){
   const q=new T.Mesh(new T.SphereGeometry(.045+Math.random()*.045,7,5),new T.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false}));
   q.position.set(x,y,z);sc.add(q);const a=Math.random()*Math.PI*2,b=(Math.random()-.5)*1.1;
   flashes.push({g:q,m:q.material,t:0,d:.32+Math.random()*.25,r:1,v:new V(Math.cos(a)*(.8+Math.random()*2),Math.sin(b)*(.7+Math.random()*1.7),Math.sin(a)*(.8+Math.random()*2))})
  }
 }
 function removeLootSlot(slot){
  MAG[slot]=Math.max(0,(MAG[slot]||0)-1);
  if(!MAG[slot]){INV[slot]=null;if(sel===slot)selSlot(0);else updInv()}else updInv()
 }
 function inWater(x,z){return H(x,z)<-.26}
 let cast=null,cooldown=0;
 let lineGeo=null,lineMesh=null,bobber=null;
 function init(){if(lineMesh)return;lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));lineMesh=new T.Line(lineGeo,new T.LineBasicMaterial({color:0xe6f8ff,transparent:true,opacity:.78}));lineMesh.frustumCulled=false;lineMesh.visible=false;sc.add(lineMesh);bobber=new T.Group();add(bobber,new T.SphereGeometry(.13,14,10),0xf5f5ed,0,0,0,1,1,.65);add(bobber,new T.SphereGeometry(.13,14,10),palette.red,0,.085,0,1,.48,1);torus(bobber,palette.gold,0,0,0,.14,.014,Math.PI/2);bobber.visible=false;sc.add(bobber)}
 function castRod(){
  init();
  const origin=pl.position.clone();origin.y+=1.5;const dir=cam.getWorldDirection(new V());
  if(dir.y>-.06){say('Наклони камеру к воде');return true}
  const distance=-origin.y/dir.y;if(distance<2||distance>50){say('Подойди ближе к воде');return true}
  const x=origin.x+dir.x*distance,z=origin.z+dir.z*distance;
  if(!inWater(x,z)){say('Наведи поплавок на воду');return true}
  cast={x,z,t:0,bite:2.6+Math.random()*2.2,window:0,flight:.38,age:0,origin:origin.clone()};bobber.visible=true;bobber.position.copy(origin);lineMesh.visible=true;say('Заброс! Жди, пока поплавок дрогнет');return true
 }
 function catchFish(){
  if(!cast)return;const roll=Math.random(),kind=roll<.55?'fish':roll<.87?'tuna':'sunfin',x=cast.x,z=cast.z,fish=model(kind),from=bobber.position.clone(),to=pl.position.clone();to.y+=1.35;fish.scale.setScalar(.23);fish.position.copy(from);sc.add(fish);hauls.push({g:fish,from,to,t:0,d:.62});cast=null;bobber.visible=false;lineMesh.visible=false;
  const slot=INV.findIndex((v,i)=>i>0&&v===kind&&MAG[i]<IT[kind].stack);
  if(slot>0&&MAG[slot]<IT[kind].stack){MAG[slot]++;updInv();LootFeed.item(kind,1);say(IT[kind].n+' × '+MAG[slot])}
  else{
   const empty=INV.indexOf(null);if(empty>0){INV[empty]=kind;MAG[empty]=1;selSlot(empty);LootFeed.item(kind,1);say(IT[kind].n+' · +'+IT[kind].heal+' HP')}
   else{const sx=pl.position.x+Math.sin(pl.rotation.y)*1.5,sz=pl.position.z+Math.cos(pl.rotation.y)*1.5,sy=Hs(sx,sz,pl.position.y),l=spawnLoot(kind,sx,sz,pl.position.x,pl.position.z,0,1,sy);if(l){l.hold=0;say('🐟 Улов выпал рядом — освободи слот и подбери его')}else say('Нет свободного слота для улова')}
  }
  pop(x,.25,z,0x52e7ff,1);snd('catch',.7)
 }
 function fishUse(){
  if(Travel.mount||Rally.active||Mayhem.riding||glide||skyd||riding||Pilot.active){say('Лови рыбу с берега');return true}
  if(!cast)return castRod();
  if(cast.window>0){catchFish();return true}
  say('Поплавок ещё не клюнул');return true
 }
 function makeTrap(x,z,y){
  if(traps.length>=10){const old=traps.shift();sc.remove(old.g);old.ring.geometry.dispose();old.ring.material.dispose()}
  const g=model('snare');g.position.set(x,y+.04,z);g.scale.setScalar(1.2);g.rotation.y=pl.rotation.y;sc.add(g);
  const ring=new T.Mesh(new T.TorusGeometry(.68,.035,7,32),new T.MeshBasicMaterial({color:0x43e5f0,transparent:true,opacity:0,depthWrite:false}));ring.rotation.x=Math.PI/2;ring.position.y=.13;g.add(ring);
  traps.push({g,ring,x,z,y,age:0,life:45,owner:'player',armed:false,spent:false});
 }
 function deployTrap(){
  const a=pl.rotation.y,x=pl.position.x+Math.sin(a)*2.05,z=pl.position.z+Math.cos(a)*2.05,y=Hs(x,z,pl.position.y);
  if(Math.abs(y-pl.position.y)>.85||inWater(x,z)||!GameSpace.clear(new V(pl.position.x,pl.position.y+.5,pl.position.z),new V(x,y+.2,z))){say('Найди ровное место рядом');return true}
  makeTrap(x,z,y);removeLootSlot(sel);WorldAudio.play('spring',new V(x,y,z),.5);say('Ловушка установлена · активируется через секунду');return true
 }
 let halo,arc, motion=null,dots,marker,refresh=0;
 const h=1/60;
 function launch(type){
  const p=pl.position.clone();p.y+=1.55;
  const v=cam.getWorldDirection(new V()).multiplyScalar(type==='sticky'?34:31);
  v.y+=7;
  return {type,p,v,fuse:3.5,stuck:false,bounces:0,acc:0}
 }
 function advance(q){
  q.fuse-=h;if(q.stuck)return;
  const prev=q.p.clone();q.v.y-=21*h;q.p.addScaledVector(q.v,h);
  const hit=GameSpace.contact(prev,q.p),floor=H(q.p.x,q.p.z)+.1;
  if(!hit&&q.p.y>floor)return;
  if(hit&&!hit.terrain)q.p.lerpVectors(prev,q.p.clone(),Math.max(0,(hit.t-.08)/hit.len));
  else q.p.y=floor;
  const top=hit?.q?.[8],flat=!hit||hit.terrain||Math.abs(q.p.y-top)<.15;
  if(flat&&q.type!=='sticky'&&!q.bounces&&q.v.y< -3){
   q.bounces++;q.v.multiplyScalar(.33);q.v.y*=-.8;return
  }
  q.stuck=true;q.fuse=Math.min(q.fuse,q.type==='sticky'?1.15:.36)
 }
 function guide(type,dt){
  if(!type){if(dots)dots.visible=arc.visible=marker.visible=false;refresh=0;return}
  refresh-=dt;if(refresh>0)return;refresh=.04;
  if(!dots){
   dots=new T.InstancedMesh(new T.SphereGeometry(.085,8,6),new T.MeshBasicMaterial({color:0xd2ffff}),110);
   dots.frustumCulled=false;
   marker=new T.Mesh(new T.TorusGeometry(.63,.064,6,36),new T.MeshBasicMaterial({color:0xffdc47}));
   halo=new T.Mesh(new T.RingGeometry(.68,.79,48),new T.MeshBasicMaterial({transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide}));
   marker.add(halo);
   const path=new T.BufferGeometry();path.setAttribute('position',new T.BufferAttribute(new Float32Array(213*3),3));
   arc=new T.Line(path,new T.LineBasicMaterial({transparent:true,depthWrite:false,opacity:.8}));arc.frustumCulled=false;
   sc.add(dots,marker,arc)
  }
  const q=launch(type),matrix=new T.Matrix4();let count=0,len=0;
  const pos=arc.geometry.attributes.position,t=performance.now()*.005;
  arc.material.color.setHex(IT[type].c);halo.material.color.copy(arc.material.color);halo.scale.setScalar(1.12+.12*Math.sin(t));halo.material.opacity=.55+.25*Math.cos(t);
  pos.setXYZ(len++,q.p.x,q.p.y,q.p.z);
  for(let i=0;i<210&&!q.stuck;i++){
   advance(q);
   pos.setXYZ(len++,q.p.x,q.p.y,q.p.z);
   if(i%2===0){const k=.73+.64*Math.pow(Math.max(0,Math.cos(i*.34-t*2)),4);dots.setMatrixAt(count++,matrix.makeScale(k,k,k).setPosition(q.p))}
  }
  arc.visible=true;pos.needsUpdate=true;arc.geometry.setDrawRange(0,len);dots.count=count;dots.instanceMatrix.needsUpdate=true;dots.visible=marker.visible=true;
  marker.position.copy(q.p);marker.quaternion.copy(cam.quaternion);
  if(q.p.y<H(q.p.x,q.p.z)+.3)marker.rotation.set(Math.PI/2,0,0)
 }
 function throwGear(type,slot){
  if(!cooldown&&!motion&&MAG[slot]>0)motion={type,slot,t:0,released:false};
  return true
 }
 function pose(actor){
  if(!motion)return;
  const t=motion.t,smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  const wind=smooth(t/.13),snap=smooth((t-.13)/.12),w=wind*(1-smooth((t-.25)/.24));
  const [a,b]=actor.limbs;
  a.arm.rotation.x+=(.93-3.05*snap-a.arm.rotation.x)*w;
  a.arm.rotation.z+=(-.95+.7*snap)*w;
  a.fore.rotation.x+=(-1.84+1.66*snap-a.fore.rotation.x)*w;
  b.arm.rotation.x-=.72*w;actor.body.rotation.y+=(.48-.86*snap)*w
 }
 function updateThrow(dt){
  const type=INV[sel],ok=!build&&!glide&&!skyd&&!riding&&!Travel.mount&&!Rally.active&&!Battle.ended&&!Battle.watching&&IT[type]?.throwable;
  if(motion){
   const m=motion;m.t+=dt;
   if(!m.released&&(!ok||sel!==m.slot||type!==m.type||!MAG[sel]))motion=null;
   else if(!m.released&&m.t>=.22){
    m.released=true;const q=launch(type);q.g=model(type);q.g.position.copy(q.p);q.g.scale.setScalar(.62);sc.add(q.g);
    projectiles.push(q);cooldown=.38;removeLootSlot(m.slot);WorldAudio.play('charge',q.p,.42)
   }else if(m.t>=.49)motion=null
  }
  guide(ok&&!motion?.released?type:null,dt)
 }
 function smokeAt(p){
  const group=new T.Group();group.position.copy(p);const m=new T.MeshStandardMaterial({color:0x9fbac7,transparent:true,opacity:.0,roughness:1,depthWrite:false});
  const geo=new T.SphereGeometry(1,12,9);
  for(let i=0;i<7;i++){const s=new T.Mesh(geo,m);const a=i*2.399; s.position.set(Math.cos(a)*.85,(i%3)*.28,Math.sin(a)*.85);s.scale.set(1.55+(i%2)*.32,1.7+(i%3)*.24,1.55+(i%2)*.32);group.add(s)}
  sc.add(group);clouds.push({g:group,m,geo,t:0,d:8.5,x:p.x,y:p.y,z:p.z,r:4.3});if(clouds.length>4){const old=clouds.shift();sc.remove(old.g);old.m.dispose();old.geo.dispose()}pop(p.x,p.y,p.z,0x9dfaff,.9)
 }
 function danceAt(p){
  const q=p.clone();pop(q.x,q.y,q.z,0xff55db,1.5);pop(q.x,q.y+.2,q.z,0x39eaff,1.15);
  for(const b of competitors){if(!b.alive||b.active===false||b.knock||b.car||b.state==="dropping"||b.g.position.distanceToSquared(q)>8.5*8.5)continue;const eye=b.g.position.clone();eye.y+=1.1;if(!GameSpace.clear(q,eye))continue;if(!(b.danceUntil>competitionClock)){b.danceBase=b.g.rotation.y;b.danceSeed=Math.random()*6.28}
   b.danceUntil=competitionClock+2.5}
  if(Math.hypot(pl.position.x-q.x,pl.position.z-q.z)<7.7&&Math.abs(pl.position.y-q.y)<4){window.WindwardHUD?.cue('dance');say('Дискограната!');}
 }
 function damageAt(p,r,damage,type){
  WorldAudio.play('explosion',p,.73);pop(p.x,p.y,p.z,type==='sticky'?0x6af4ff:0xffb24f,1.5);
  const apply=(target,hit)=>{const d=target.distanceTo(p);if(d>=r)return;const point=target.clone();if(!GameSpace.clear(p,point))return;const amount=Math.max(6,Math.round(damage*(1-d/r)*.72+damage*.28));hit(amount)};
  for(const b of competitors)if(b.alive){const q=b.g.position.clone();q.y+=1.1;apply(q,d=>hitBot(b,d,'player',type))}
  for(const f of FOES)if(!f.dead){const q=f.g.position.clone();q.y+=1;apply(q,d=>hitFoe(f,d))}
  const q=pl.position.clone();q.y+=.8;apply(q,d=>hurt(d,false,'Взрыв'));
  Scenery.area(p.x,p.z,r,damage,p);shake=Math.max(shake,.2)
 }
 function detonate(q){
  const p=q.p.clone();sc.remove(q.g);
  for(let j=0;j<2;j++){
   const f=pulse(p.x,p.y+.17,p.z,IT[q.type].c,2.6+j);f.d=.33+j*.18;f.g.rotation.x+=j?.38:-.23;flashes.push(f)
  }const i=projectiles.indexOf(q);if(i>=0)projectiles.splice(i,1);
  if(q.type==='smoke')smokeAt(p);
  else if(q.type==='dance')danceAt(p);
  else if(q.type==='sticky')damageAt(p,4.35,48,'sticky');
  else damageAt(p,5.1,54,'frag');
 }
 function use(type,slot){
  const item=IT[type];if(!item)return false;
  if(item.fishing)return fishUse();
  if(item.deployable)return deployTrap();
  if(item.throwable)return throwGear(type,slot);
  return false
 }
 function step(dt){
  init();updateThrow(dt);
  cooldown=Math.max(0,cooldown-dt);
  if(cast&&(!IT[INV[sel]]?.fishing||Travel.mount||Rally.active||build)){cast=null;lineMesh.visible=bobber.visible=false}
  if(cast){
   cast.t+=dt;bobber.position.y=.12+Math.sin(cast.t*2.6)*.035;
   const at=pl.position.clone();at.y+=1.25;const arr=lineGeo.attributes.position;arr.setXYZ(0,at.x,at.y,at.z);arr.setXYZ(1,bobber.position.x,bobber.position.y,bobber.position.z);arr.needsUpdate=true;lineGeo.computeBoundingSphere();
   if(cast.flight>0){cast.flight=Math.max(0,cast.flight-dt);const f=1-cast.flight/.38;bobber.position.set(cast.origin.x+(cast.x-cast.origin.x)*f,cast.origin.y+(.12-cast.origin.y)*f+Math.sin(f*Math.PI)*1.35,cast.origin.z+(cast.z-cast.origin.z)*f);if(!cast.flight){bobber.position.set(cast.x,.12,cast.z);pop(cast.x,.13,cast.z,0x73edff,.5);WorldAudio.play('water_enter',bobber.position,.35)}}
   else if(cast.window>0){cast.window-=dt;bobber.position.y=.12+Math.sin(cast.t*4)*.035;if(Math.random()<dt*6)pop(cast.x,.15,cast.z,0x74f4ff,.35);if(cast.window<=0){cast=null;bobber.visible=false;lineMesh.visible=false;say('Упустил поклёвку. Забрось ещё раз')}}
   else{if(cast.t>=cast.bite){cast.window=1.75;bobber.position.y=.01;snd('catch',.44);say('КЛЮЁТ! Нажми ЛКМ или F')}}
  }
  if(gun?.userData?.fieldGear){gun.rotation.x=.94-(cast?.flight>0?Math.sin((.38-cast.flight)/.38*Math.PI)*.68:0)}
  for(let i=projectiles.length-1;i>=0;i--){const q=projectiles[i];q.acc+=dt;
   while(q.acc>=h&&q.fuse>0){advance(q);q.acc-=h}
   q.g.position.copy(q.p);if(!q.stuck){q.g.rotation.x+=dt*4.8;q.g.rotation.z+=dt*3.1}
   if(q.fuse<=0)detonate(q)
  }
  for(let i=clouds.length-1;i>=0;i--){const c=clouds[i];c.t+=dt;const f=c.t/c.d;c.m.opacity=f<.28?f/.28*.16:f>.78?(1-f)/.22*.16:.16;c.g.scale.setScalar(.8+Math.min(1.2,c.t*.22));if(c.t>=c.d){sc.remove(c.g);c.m.dispose();c.geo.dispose();clouds.splice(i,1)}}
  for(let i=traps.length-1;i>=0;i--){const t=traps[i];t.age+=dt;t.life-=dt;t.armed=t.age>.9&&!t.spent;t.ring.material.opacity=t.armed?.47+.18*Math.sin(t.age*7):0;
   if(t.armed){for(const b of competitors)if(b.alive&&Math.hypot(b.g.position.x-t.x,b.g.position.z-t.z)<1.48&&Math.abs(b.g.position.y-t.y)<2){t.spent=true;t.triggeredAt=t.age;t.armed=false;t.g.scale.y=.65;b.trapUntil=competitionClock+1.15;hitBot(b,34,'player','snare');pop(t.x,t.y+.4,t.z,0x55e7ff,1);WorldAudio.play('spring',t.g.position,.65);break}}
   if(t.life<=0||t.spent&&t.age>t.triggeredAt+.5){sc.remove(t.g);t.ring.geometry.dispose();t.ring.material.dispose();traps.splice(i,1)}
  }
  for(let i=hauls.length-1;i>=0;i--){const h=hauls[i];h.t+=dt;const u=Math.min(1,h.t/h.d);h.g.position.lerpVectors(h.from,h.to,u);h.g.position.y+=Math.sin(u*Math.PI)*1.15;h.g.rotation.z+=dt*8;h.g.rotation.y+=dt*5;if(u>=1){sc.remove(h.g);hauls.splice(i,1)}}
  for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.t+=dt;const u=Math.min(1,f.t/f.d);if(f.g.isMesh&&f.v)f.g.position.addScaledVector(f.v,dt);if(f.g.isMesh&&f.g.geometry.type==='TorusGeometry'){f.g.scale.setScalar(1+u*f.r*2);f.m.opacity=.8*(1-u)}else if(f.g.isMesh)f.m.opacity=1-u;if(u>=1){sc.remove(f.g);f.g.geometry.dispose();f.m.dispose();flashes.splice(i,1)}}
 }
 // Bot cover checks pass plain points, while shots use THREE.Vector3.
 function blocks(a,b){
  if(!clouds.length)return false;
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,len2=x*x+y*y+z*z;
  for(const c of clouds){
   const p=c.g.position,dx=p.x-a.x,dy=p.y-a.y,dz=p.z-a.z;
   const u=len2?Math.max(0,Math.min(1,(dx*x+dy*y+dz*z)/len2)):0;
   if((dx-x*u)**2+(dy-y*u)**2+(dz-z*u)**2<c.r*c.r)return true
  }
  return false
 }
 function reset(){
  if(typeof competitors!=="undefined")for(const b of competitors)if(b.danceUntil){b.danceUntil=0;b.danceSeed=0}
  motion=null;guide(null,0);for(const q of projectiles)sc.remove(q.g);projectiles.length=0;for(const c of clouds){sc.remove(c.g);c.m.dispose();c.geo.dispose()}clouds.length=0;for(const t of traps){sc.remove(t.g);t.ring.geometry.dispose();t.ring.material.dispose()}traps.length=0;for(const h of hauls)sc.remove(h.g);hauls.length=0;for(const f of flashes){sc.remove(f.g);f.g.geometry.dispose();f.m.dispose()}flashes.length=0;cast=null;if(lineMesh)lineMesh.visible=bobber.visible=false;cooldown=0}
 return {model,held,use,step,blocks,reset,pose};
})();
