// Island events and arcade activities.
const Mayhem=(()=>{
 const T=THREE,V=T.Vector3, group=new T.Group(), bosses=[],fx=[],rides=[];
 const colors=[0x61eaff,0xffc956,0xc979ff,0xff725e];
 let finalAt=0,hot=[],clock=0,event=null,ride=null,ui,notice,weather=0,streak=0,lastKills=0,lastKillTime=0;
 const mats=new Map();
 function mesh(parent,geo,c,x,y,z,opacity=1){
  const key=c+'|'+opacity;if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({color:c,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1}));
  const m=new T.Mesh(geo,mats.get(key));m.position.set(x,y,z);parent.add(m);return m
 }
 const box=new T.BoxGeometry(1,1,1),ball=new T.IcosahedronGeometry(1,1),ring=new T.TorusGeometry(1,.075,8,36),cone=new T.ConeGeometry(1,1,9);
 function block(p,c,x,y,z,a,b,d){const m=mesh(p,box,c,x,y,z);m.scale.set(a,b,d);return m}
 function orb(p,c,x,y,z,a,b,d){const m=mesh(p,ball,c,x,y,z);m.scale.set(a,b,d);return m}
 function circle(p,c,r,y){const m=mesh(p,ring,c,0,y,0);m.rotation.x=Math.PI/2;m.scale.setScalar(r);return m}
 function puff(p,c,n=18){for(let i=0;i<n;i++){const m=mesh(group,ball,colors[i%4],p.x,p.y+1,p.z);m.scale.setScalar(.12+Math.random()*.22);fx.push({m,v:new V((Math.random()-.5)*9,2+Math.random()*8,(Math.random()-.5)*9),t:0,life:1})}}
 function land(x,z){return Math.max(Hs(x,z),-.5)}
 function spot(near=false){
  for(let i=0;i<100;i++){const p=pl.position,x=near?p.x+(Math.random()-.5)*140:(Math.random()-.5)*2200,z=near?p.z+(Math.random()-.5)*140:(Math.random()-.5)*1450,y=land(x,z);
   if(y>1&&!botPointBlocked(x,z,y)&&!Battle.outside(x,z,12))return new V(x,y,z)
  }return new V(0,land(0,0),0)
 }
 function sayBig(s){if(!notice){notice=document.createElement('div');notice.id='mayhemNotice';document.body.append(notice)}notice.textContent=s;notice.classList.remove('show');void notice.offsetWidth;notice.classList.add('show')}
 function setupUI(){
  if(ui)return;ui=document.createElement('div');ui.id='mayhemBar';document.body.append(ui);
 }
 let interactButton;
 function refresh(){
  setupUI();ui.innerHTML='';
  const b=interactButton=document.createElement('button');b.id='mayhemInteract';b.textContent=ride?'F · Сойти':'F · Взаимодействовать';b.hidden=!canInteract();b.onclick=interact;ui.append(b)
 }
 function addRide(kind,p){
  const g=new T.Group();group.add(g);g.position.copy(p);const c=kind==='Мотоцикл'?0xff654d:0x4ce4ff;
  block(g,c,0,.55,0,.84,.34,2.5);block(g,0x253351,0,.84,-.32,.7,.22,1.12);
  if(kind==='Доска'){circle(g,0x63eaff,.7,.13)}
  else for(const z of [-.92,.92])for(const x of ([0])){
   const w=mesh(g,new T.CylinderGeometry(.43,.43,.28,12),0x273047,x,.4,z);w.rotation.z=Math.PI/2
  }
  block(g,0xf8dd91,0,1.12,.62,1.1,.12,.12);
  rides.push({g,kind,speed:0,yaw:0,owner:null,vy:0})
 }
 const bossNames=['Механический магнат','Капитан флота','Каменный страж','Ледяной великан','Песчаный червь'];
 function addBoss(p,i){
  const g=new T.Group();g.position.copy(p);group.add(g);const c=colors[i%4];
  orb(g,c,0,2,0,2.1,2.6,1.7);
  if(i===0){for(let j=0;j<8;j++){const a=j*Math.PI/4;block(g,0x78c7e2,Math.cos(a)*1.8,3,Math.sin(a)*1.8,.4,1,.4)}}
  if(i===1){block(g,0x512f64,0,4.15,0,3.6,.38,2.8);block(g,0xffdf83,0,4.55,0,1.3,.45,1.3)}
  if(i===2){for(let j=0;j<4;j++)block(g,0x927a61,(j-1.5)*.8,3.6,0,.65,.8,2.2)}
  if(i===3){for(let j=0;j<6;j++){const a=j*1.05;mesh(g,cone,0xadf5ff,Math.cos(a)*1.6,3.9,Math.sin(a)*1.6)}}
  if(i===4){for(let j=0;j<5;j++){orb(g,0xd19353,0,1.2,-1.5-j*.8,1.4-j*.18,1.3-j*.16,1.25-j*.13)}}
  for(const x of [-2.1,2.1]){orb(g,0x526a89,x,1.7,0,.85,1.65,.85);orb(g,0xffda73,x,3,0,.85,.7,.85)}
  mesh(g,cone,0xffdc77,0,4.7,0);circle(g,0xffdf85,2.5,.15);
  bosses.push({g,hp:100,name:bossNames[i],pulse:0});
 }
 function reset(){
  for(const g of group.children)if(g.userData.pad){const i=PADS.indexOf(g.userData.pad);if(i>=0)PADS.splice(i,1)}
  group.clear();if(!group.parent)sc.add(group);
  bosses.length=fx.length=rides.length=hot.length=0;
  finalAt=0;document.body.classList.remove("mayhemFinal");clock=0;event=ride=null;
  weather=streak=lastKills=lastKillTime=0;
  ui?.remove();ui=null;notice?.remove();notice=null;
  if(gameMode!=='competition')return;
  const sites=[[804,34],[810,163],[-488,-575],[480,-529],[836,452]];
  sites.forEach(([x,z],i)=>{const p=new V(x,land(x,z),z);addBoss(p,i)});
  for(const [x,z] of [[804,34],[810,163],[-488,-575],[836,452]]){
   const p=new V(x,land(x,z),z);hot.push(p);
  }
  for(const p of hot){
   const g=new T.Group();g.position.copy(p);group.add(g);
   const ramp=block(g,0x5e83bd,0,.65,0,5,.42,7);ramp.rotation.x=-.25;
   for(let j=0;j<4;j++)block(g,0xffcf5b,0,.55+j*.23,-2.6+j*1.6,4.4,.08,.28);
   PADS.push([p.x,p.z,p.y+1.3,38]);g.userData.pad=PADS.at(-1)
  }
  for(let i=0;i<8;i++)addRide(i%2?'Доска':'Мотоцикл',spot());
  refresh()
 }
 function nearRide(r){
  const p=pl.position,q=r.g.position;
  return !r.owner&&Math.abs(p.y-q.y)<1.8&&p.distanceToSquared(q)<25&&FieldLoot.line(p,q.x,q.y,q.z)
 }
 function canInteract(){
  if(paused||riding||zip||inCan||glide||skyd||Pilot.active||Travel.mount||Travel.climbing||Battle.ended||Battle.watching||gameMode!=='competition')return false;
  return !!ride||rides.some(nearRide)||
   bosses.some(b=>b.hp>0&&b.g.position.distanceTo(pl.position)<6)||
   (event?.kind==='ship'&&event.g.position.distanceTo(pl.position)<14)
 }
 function interact(){
  if(!canInteract())return;
  if(ride){pl.visible=true;ride.owner=null;ride=null;refresh();return}
  if(event?.kind==='ship'&&event.g.position.distanceTo(pl.position)<14){pl.position.copy(event.g.position);pl.position.y+=10;vy=0;skyd=0;reward(pl.position);sayBig('На борту!');return}
  let nearest=null,dist=5;
  for(const r of rides){const d=r.g.position.distanceTo(pl.position);if(d<dist&&nearRide(r)){nearest=r;dist=d}}
  if(nearest){if(build)toggleBuild();selSlot(0);Travel.stopSlide();vy=hvx=hvz=jb=0;ride=nearest;ride.owner='player';pl.visible=false;refresh();return}
  for(const b of bosses)if(b.hp>0&&b.g.position.distanceTo(pl.position)<6){bossHit(b);return}
  sayBig('Подойди к транспорту или боссу')
 }
 function reward(p){
  const c=sharedChest();c.g.position.copy(p);c.g.position.x+=2;c.open=false;c.t=0;c.rare=true;c.gold=true;c.inScene=false;
  chests.push(c);indexChest(c);
 }
 function bossHit(b){
  b.hp=Math.max(0,b.hp-20);puff(b.g.position,0xffd65d,10);
  sayBig(b.name+' · '+b.hp+'%');
  if(!b.hp){b.g.visible=false;reward(b.g.position);sayBig(b.name+' · Сундук ждёт тебя!')}
 }
 function makeEvent(kind,p=spot(true)){
  const mapped=({vortex:'tornado',gold:'supply'})[kind]||kind;
  if(['disco','tornado','meteor','supply','ice'].includes(mapped))return Spectacle.trigger(mapped,p,true);
  if(kind==='ship')return Tides2.trigger('ghost');
  if(kind!=='storm')return false;
  Tides2.trigger('storm');
  if(event){group.remove(event.g);event=null}
  const g=new T.Group();group.add(g);g.position.copy(p);event={kind,g,p:p.clone(),age:0,hit:0};
   for(let j=0;j<14;j++){const a=j*2.4;orb(g,colors[j%4],Math.cos(a)*5,2+j*.4,Math.sin(a)*5,.28,.28,.28)}
  sayBig('Гроза!')
 }
 function tick(dt){
  if(gameMode!=='competition'||paused||Battle.ended||Battle.watching)return;
  clock+=dt;
  const action=interactButton;
  if(action){
   const hide=!canInteract(),label=ride?'F · Сойти':'F · Взаимодействовать';
   if(action.hidden!==hide)action.hidden=hide;
   if(action.textContent!==label)action.textContent=label
  }
  if(ride)pl.visible=false;
  for(const b of bosses)if(b.hp>0){b.g.rotation.y+=dt*.15;b.pulse+=dt;
   if(b.pulse>7&&b.g.position.distanceTo(pl.position)<9){b.pulse=0;vy=7; pPulse(b.g.position)}
  }
  if(event){
   const e=event;e.age+=dt;const g=e.g,p=e.p;
   if(e.kind==='storm'&&Math.random()<dt*.2){puff(pl.position,0xa6dbff,4);shake=Math.max(shake,.12)}
   if(e.age>35){group.remove(g);event=null}
  }
  if(botKills>lastKills){streak=clock-lastKillTime<25?streak+botKills-lastKills:botKills-lastKills;lastKillTime=clock;lastKills=botKills;sayBig('Серия устранений ×'+streak)}
  const alive=competitors.filter(b=>b.alive).length+1;
  for(const n of [50,25,10,5])if(alive<=n&&!(weather&(1<<n%16))){weather|=1<<n%16;sayBig('Осталось '+MatchDisplay.count(alive-1)+' соперников')}
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;f.m.position.addScaledVector(f.v,dt);f.v.y-=13*dt;f.m.scale.setScalar(.22*Math.max(0,1-f.t/f.life));if(f.t>=f.life){group.remove(f.m);fx.splice(i,1)}}
 }
 function bot(b,dt){
  if(!b.active||!b.alive||b.car)return false;
  if(b.chaosRide){
   const r=b.chaosRide,p=r.g.position,t=Battle.nextZone;
   if(b.recentDamage>.3||b.rideTime>18||Math.hypot(p.x-t.x,p.z-t.z)<12){
    r.owner=null;b.chaosRide=null;b.g.position.copy(p);b.g.position.y=land(p.x,p.z);b.goal=null;return false
   }
   const a=Math.atan2(t.x-p.x,t.z-p.z),d=Math.atan2(Math.sin(a-r.yaw),Math.cos(a-r.yaw));
   r.yaw+=Math.max(-dt*3,Math.min(dt*3,d));
   const x=p.x+Math.sin(r.yaw)*24*dt,z=p.z+Math.cos(r.yaw)*24*dt,y=land(x,z);
   if(botPointBlocked(x,z,y)||Math.abs(y-p.y)>1.7){r.owner=null;b.chaosRide=null;b.goal=null;return false}
   p.set(x,y,z);r.g.rotation.y=r.yaw;b.g.position.copy(p);b.g.rotation.y=r.yaw;b.rideTime+=dt;return true
  }
  if(b.hasBlaster&&b.id%7===0&&competitionClock>(b.rideAt||0)&&!b.recentDamage){
   b.rideAt=competitionClock+20;
   const r=rides.find(r=>!r.owner&&r.g.position.distanceToSquared(b.g.position)<16);
   if(r){r.owner=b.id;b.chaosRide=r;b.rideTime=0;botReleaseGoal(b);return true}
  }
  const p=b.g.position;
  const targetEvent=Spectacle.target;
  if(targetEvent&&['supply','meteor'].includes(targetEvent.kind)&&targetEvent.age<22){
   const d=p.distanceTo(targetEvent.p);
   if(d<95&&d>5&&!(b.recentDamage>0)&&(!b.eventGoal||b.eventGoal!==targetEvent.id)){
    b.eventGoal=targetEvent.id;botSetGoal(b,targetEvent.p.x+Math.sin(b.id*2.4)*4,targetEvent.p.z+Math.cos(b.id*2.4)*4,null,true);
   }
   if(b.eventGoal===targetEvent.id&&b.goal&&!b.goalFailed&&d>5&&d<95&&!b.recentDamage){
    botMove(b,dt,6.4);if(!b.airborne)botPlay(b,'Run_swordRight');return true
   }
  }
  if(!b.hasBlaster&&competitionClock>25&&b.id%5===0&&!b.goal){
   const p0=hot[b.id%hot.length];if(p0&&p.distanceTo(p0)>28&&Math.random()<dt*.2)botSetGoal(b,p0.x,p0.z,null,true)
  }
  return false
 }
 function hit(){
  if(gameMode!=='competition')return false;
  const p=pl.position,dx=Math.sin(pl.rotation.y),dz=Math.cos(pl.rotation.y);
  const b=bosses.find(q=>q.hp>0&&q.g.position.distanceTo(p)<5.8&&
    (q.g.position.x-p.x)*dx+(q.g.position.z-p.z)*dz>-.3);
  if(!b)return false;bossHit(b);return true
 }
 function map(ctx,tc,big){
  ctx.save();ctx.fillStyle='#ffce58';ctx.strokeStyle='#5b2689';ctx.lineWidth=2;
  for(const p of hot){const [x,y]=tc(p.x,p.z);ctx.beginPath();ctx.arc(x,y,big?5:3,0,Math.PI*2);ctx.fill();ctx.stroke()}
  if(event){const [x,y]=tc(event.p.x,event.p.z);ctx.fillStyle='#ff55b5';ctx.beginPath();ctx.arc(x,y,big?7:4,0,Math.PI*2);ctx.fill();ctx.stroke()}
  ctx.restore()
 }
 function finalMoment(){
  if(!finalAt){finalAt=performance.now();document.body.classList.add('mayhemFinal');return false}
  if(performance.now()-finalAt<1200)return false;
  document.body.classList.remove('mayhemFinal');return true
 }
 function pPulse(p){puff(p,0xff9955,8)}
 function moveRide(r,dt,dx,dz,fast){
  const p=r.g.position,gas=Math.min(1,Math.hypot(dx,dz));
  if(gas>.05){const target=Math.atan2(dx,dz),d=Math.atan2(Math.sin(target-r.yaw),Math.cos(target-r.yaw));r.yaw+=Math.max(-dt*4,Math.min(dt*4,d))}
  const max=(r.kind==='Доска'?32:r.kind==='Мотоцикл'?44:34)*(fast?1.45:1);
  r.speed+=((gas*max)-r.speed)*Math.min(1,dt*3);
  const steps=Math.max(1,Math.ceil(r.speed*dt/.35));
  for(let i=0;i<steps;i++){
   const x=p.x+Math.sin(r.yaw)*r.speed*dt/steps,z=p.z+Math.cos(r.yaw)*r.speed*dt/steps,y=Rally.roadY(x,z,p.y);
   if(y-p.y>1.3||!Rally.pass(x,z,Math.max(p.y,y),r.yaw,null,null,.49,1.24)){
    // Horizontal contact must not suspend a falling rider.
    r.speed=0;
    const step=dt*(steps-i)/steps;r.vy-=22*step;p.y+=r.vy*step;
    const ground=Rally.roadY(p.x,p.z,p.y);if(p.y<=ground){p.y=ground;r.vy=0}
    break
   }
   p.x=x;p.z=z;
   if(PADS.some(([u,v,h])=>Math.hypot(x-u,z-v)<2.4&&Math.abs(p.y-h)<2.4)&&r.vy<=0)r.vy=18;
   if(r.vy||p.y>y+.1){p.y+=r.vy*dt/steps;r.vy-=22*dt/steps;if(p.y<=y){p.y=y;r.vy=0;puff(p,0xffdb81,5)}}
   else p.y=y
  }
  r.g.rotation.y=r.yaw;
  r.g.rotation.z=r.vy>0?Math.sin(clock*9)*.13:0
 }
 function drive(dt,dx,dz){
  if(!ride)return false;
  const r=ride;moveRide(r,dt,dx,dz,!!(k.ShiftLeft||k.ShiftRight));
  const p=r.g.position;pl.position.copy(p);pl.position.y+=1;return true
 }
 function camera(){if(!ride)return;const p=pl.position,a=ride.yaw;cam.position.set(p.x-Math.sin(a)*7,p.y+3.5,p.z-Math.cos(a)*7);cam.lookAt(p.x,p.y+.6,p.z)}
 return {reset,tick,bot,hit,map,finalMoment,get slow(){return !!finalAt&&performance.now()-finalAt<1200},trigger:makeEvent,drive,camera,interact,canInteract,get riding(){return !!ride}}
})();
