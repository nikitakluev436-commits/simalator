(()=>{'use strict';
const T=THREE,$=id=>document.getElementById(id);
const cats=['Капитан','Рюкзак','Питомец','Дельтаплан','Скины оружия','След','Стройка','Танец','Эффекты сундука','Кирка'];
const titles=['Алый юнга','Призрачный капитан','Лорд глубин','Золотой призрак','Сундук юнги','Панцирь','Кракен','Солнечный компас','Полундра','Капля','Чернильце','Рыжик','Алый парус','Скат','Ночные крылья','Феникс','Магма','Лёд','Аметист','Золотой прилив','Искры','Морская пена','Звездопад','Дублоны','Красное дерево','Ледяной форт','Аметист','Янтарь','Салют','Танец моряка','Хохот','Триумф','Вспышка','Брызги','Конфетти','Золотой дождь','Клешня','Ледяной осколок','Лезвие луны','Скипетр'];
const levels=[0,20,16,28,4,24,36,32,12,1,5,17,21,29,8,25,33,37,13,2,6,18,22,30,10,26,34,14,38,3,9,7,11,27,31,35,15,19,23,39];
const tokenItems=[['Золото капитана',9,3,1],['Пески времени',4,3,2],['Лазурь',3,1,3],['Дух лагуны',2,2,5],['Корсар бездны',0,1,10],['Владыка моря',0,3,20]];
const list=titles.map((name,id)=>({name,id,cat:id>>2,v:id%4,l:levels.indexOf(id)+1}));
for(const [name,cat,v,w] of tokenItems)list.push({name,cat,v,w,id:list.length});
const trophies=list.slice(40);
for(const [name,cat] of [['Герб призрака',1],['Солнечный шлейф',5],['Сияние короны',8]])list.push({name,id:list.length,l:30,cat,v:3});
// New store entries never change the original pass or trophy indices.
for(const [name,cat,v,rank] of [
 ['Изумрудный корсар',0,0,2],['Огненный страж',0,3,3],['Сердце оазиса',1,4,2],['Рубиновые крылья',1,5,3],
 ['Полярная сова',3,6,3],['Бархатный мотылёк',3,7,2],['Нефритовый дракон',3,8,3],
 ['Акси',2,4,2],['Ириска',2,5,1],['Дракоша Мята',2,6,3],
 ['Северный фонтан',8,4,2],['Сердечный сюрприз',8,5,2],['Волны рифа',4,4,1],['Малиновый джем',4,5,1],
 ['Морское стекло',6,4,2],['Леденцовый форт',6,5,2],['Изумрудная орбита',5,4,1],['Розовый метеор',5,5,2],
 ['Буря',9,4,2],['Разлом',9,5,2],['Волна',7,5,1],['Звёздный шаг',7,6,2]
])list.push({name,id:list.length,cat,v,rank});
// Append only. Keep pass levels, presets, ids and purchases intact.
for(const [name,v,rank,starter=false] of [
 ['Шаффл',4,0,true],['Робот',7,0,true],['Диско',8,0,true],['Лунный ход',9,2],
 ['Кик-степ',10,1],['Фламенко',11,3],['Вприсядку',12,1],['Бой с тенью',13,2],
 ['Пируэт',14,2],['Рейв',15,3]
])list.push({name,id:list.length,cat:7,v,rank,starter});
// The pass and existing purchase IDs are permanent. Each tool now has one identity.
const tools=[9,1,10,15,13,14,0,2,3,4,5,6,7,8,11,12];
for(const [v,i] of tools.entries()){
 let o=list.find(a=>a.cat===9&&a.v===v);
 if(!o){o={id:list.length,cat:9,v,rank:i===0?0:i%3};list.push(o)}
 o.tool=i;o.name=PICKS[i].n;o.starter=i===0
}
// Old trophy #40 shared the final pass model. Keep old loadouts and
// owners, resolve that ID to the same ability as the canonical Helios.
Object.assign(list[40],{tool:15,name:PICKS[15].n});
const pickItem=i=>list.find(o=>o.tool===i);
const slots=Array(10).fill(-1);
try{const old=JSON.parse(localStorage.getItem('fleet.v1'));slots.forEach((_,i)=>{if(list[old?.[i]]?.cat===i)slots[i]=old[i]})}catch{}
const owned=o=>o&&(o.starter||(o.cat===9&&(OWN[o.tool]||o.tool===15&&(islandStats.wins>=1||window.Plunder?.owns(40))))||window.Plunder?.owns(o.id)||(o.w?islandStats.wins>=o.w:hasGear(o.l)));
const current=c=>window.Plunder?.rental(c)|| (owned(list[slots[c]])?list[slots[c]]:null);
if(slots[9]===40)slots[9]=39;
if(!list[slots[9]])slots[9]=pickItem(OWN[pi]?pi:0).id;
function syncPick(){
 const o=pickItem(current(9)?.tool??0);slots[9]=o.id;
 pi=o.tool;
 if(palm){swing=0;hitDone=1;setPick(pi);updInv()}
}
const variant=c=>current(c)?.v??-1;
const captainArt={0:'scarlet',1:'phantom',2:'depths',3:'gold',44:'abyss',45:'sovereign'};
const portraitFile=name=>`<img class="skinPortrait" src="assets/captains/${name}.webp" alt="" decoding="async">`;
const icon=o=>{
 if(o?.cat===1)return '<img class="skinPortrait wingPortrait" src="assets/gear/bag'+o.id+'.webp" alt="">';
 if(o?.cat===8)return '<img class="skinPortrait" src="assets/wings/burst'+o.id+'.webp" alt="">';
 if(o?.cat===3)return '<img class="skinPortrait wingPortrait" src="assets/wings/'+(o.id===42?4:o.v)+'.webp" alt="" decoding="async">';
 if(o?.cat===6)return '<img class="skinPortrait" alt="" src="assets/finish/'+o.v+'.webp">';
 if(o?.cat===5||o?.kind==='wake')return '<img class="skinPortrait" alt="" src="assets/wings/ribbon'+o.id+'.webp">';
 if(o?.cat===9)return toolIcon(o.tool??tools[o.v]);
 if(o?.cat===7)return DanceDeck.art(o);
 if(o?.cat===2)return '<img class="skinPortrait" src="assets/pets/'+o.id+'.webp" alt="" decoding="async">';
 if(!o)return portraitFile('captain');
 if(o.cat===4)return '<img class="skinPortrait" src="assets/forge/style'+o.v+'.webp" alt="">';

 if(o.cat===0&&captainArt[o.id])return portraitFile(captainArt[o.id]);
 if(o.id>=49&&o.id<=64){const n=o.id-49;return '<i class="tile treasureTile" style="--tx:'+n%4+';--ty:'+Math.floor(n/4)+'"></i>'}
 if(o.id>=67&&o.id<=68)return toolIcon(o.id-54);
 if(o.id>=65){const n=({65:5,66:6,69:12,70:15})[o.id];return '<i class="tile styles" style="filter:hue-rotate('+(o.id%2?90:235)+'deg);--tx:'+n%4+';--ty:'+Math.floor(n/4)+'"></i>'}

 const j=o.cat*4+o.v;
 if(j>=36)return toolIcon([9,1,10,15,13,14][o.v]);

 return `<i class="tile ${j<16?'pirates':'styles'}" style="--tx:${j%4};--ty:${Math.floor(j%16/4)}"></i>`
};
const gold=0xffb527,dark=0x14142e,white=0xfff4d8,colors=[0xf03623,0x1aebee,0xa351ff,0xffb211,0x10efb0,0xff439e],deep=[0x731631,0x08507a,0x432179,0x77320e,0x07464c,0x881259];
const geo={},mats={};
function group(p,x=0,y=0,z=0){const a=new T.Group();a.position.set(x,y,z);p?.add(a);return a}
function part(p,k,c,x,y,z,w,h,d,r=0){
 const g=geo[k]??=(k==='s'?new T.SphereGeometry(.5,14,10):k==='b'?new T.BoxGeometry():k==='d'?new T.OctahedronGeometry(.5):k==='c'?new T.CylinderGeometry(.5,.43,1,12):k==='t'?new T.TorusGeometry(.42,.075,6,20):new T.ConeGeometry(.5,1,9));
 const m=new T.Mesh(g,c.isMaterial?c:(mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.65})));
 m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.z=r;p.add(m);return m
}
function pal(v){return v<0?[0x1e758e,0x0e2543,0xf89d69]:[colors[v],deep[v],[0xc57549,0x50cfd9,0xae60be,0x392445][v]]}
// The same sculpted rig is used in the wardrobe, on the island and in vehicles.
function captain(outfit){return sculpt(outfit,{game:true})}
const outfit=()=>slots.map((_,i)=>current(i)),item=l=>list[levels[l-1]];
function wrap(g,o){PrismPaint.weapon(g,o)}
function sail(w,o,i,copy=false,detail=false){
 const variant=o?.id===42?4:o?.v??(islandStats.wins>=3?4:5);
 Aero.style(w,i,variant,detail);w.rotation.set(0,0,0)
}
let actor,hand,last=0,gate=false,cool=0;
function begin(){
 window.Elixirs?.reset();
 if(actor){pl.remove(actor.root);actor.dispose()}
 actor=captain(outfit());actor.root.scale.setScalar(.94);pl.add(actor.root);
 hand=group(actor.limbs[0].fore,0,-.255,0);palm=hand;hand.scale.setScalar(37);hand.rotation.y=-Math.PI/2;
 pi=current(9)?.tool??0;setPick(pi);[WL,WR].forEach((w,i)=>sail(w,current(3),i,false,true));
 PetTrail.reset(current(2));DanceDeck.reset();$('dance').hidden=false;
 if(islandStats.wins>=7){
 if(!gate){
 gate=true;PLAT.push([-10,10,-380,-360,3]);part(sc,'b',0x935641,0,0,-370,20,5.7,20);part(sc,'b',0xb87c4a,0,2.9,-370,20,.2,20);
 for(let i=0;i<14;i++){
 const a=i*2.4,x=12*Math.cos(a),z=-370+12*Math.sin(a);
 part(sc,'d',i%2?0x4a4565:0x795261,x,0,z,5,5+i%5,5,a)
 }
 for(const x of [-6,6]){
 part(sc,'c',0x602d20,x,5,-363,.48,4,.48);
 for(let i=0;i<5;i++){const a=i*1.257;part(sc,'s',i%2?0x117a4b:0x23ad58,x+Math.cos(a),7,-363+Math.sin(a),3,.45,1).rotation.y=-a}
 }
 for(const x of [-8,8])for(const z of [-378,-362]){part(sc,'c',dark,x,5,z,1,4,1);part(sc,'d',gold,x,7,z,2,2,2)}
 for(const [x,z] of [[0,0],[0,-370]])part(sc,'t',0x39ffec,x,Hs(x,z)+1.6,z,4,4,3)
 }
 for(const x of [-5,5]){const c=mkChest();c.g.position.set(x,3,-375);const item={...c,open:false,t:0,inScene:false};chests.push(item);indexChest(item)}
 }
}
// Place a fresh weapon using the current wrist pose even when the player
// fires in the exact frame of the inventory change. The ray stays independent.
const barrelQ=new T.Quaternion(),barrelAxis=new T.Vector3(1,0,0);
function pointGun(direction){
 if(!actor||!gun?.visible||!hand||gun.parent!==hand)return;
 if(direction&&!glide&&!skyd&&!Travel.climbing&&!Travel.swim)actor.holdGun();
 hand.getWorldQuaternion(QA);
 const dy=direction?direction.y:cam.getWorldDirection(barrelAxis.set(0,0,-1)).y;
 const angle=-Math.asin(Math.max(-.99,Math.min(.99,dy)));
 gun.quaternion.copy(QA.invert()).multiply(pl.quaternion).multiply(barrelQ.setFromAxisAngle(barrelAxis.set(1,0,0),angle)).multiply(GQ);
 if(RL){
  const k2=Math.sin(Math.min(1,RL.t/RL.d)*Math.PI);
  gun.quaternion.multiply(QR.setFromEuler(ER.set(k2*.8,0,k2*.7)))
 }
}
let gait=0,lastMotion=0,lean=0,pivotLean=0,prevYaw=0;
function tick(movement=0){
 Aero.time(performance.now()*.001);
 if(!actor)return;
 if(KN)KN.scene.visible=false;fb.visible=false;
 const t=performance.now()/1000,P=pl.position;
 const snap=t-lastMotion>.14||paused;
 const dt=Math.min(.08,t-lastMotion);lastMotion=t;
 const turn=Math.atan2(Math.sin(pl.rotation.y-prevYaw),Math.cos(pl.rotation.y-prevYaw));prevYaw=pl.rotation.y;
 pivotLean+=((snap?0:Math.max(-1,Math.min(1,turn/(dt*3+.001))))-pivotLean)*(1-Math.exp(-dt*9));
 const target=paused||riding||glide||skyd||Travel.mount||Travel.slide||Rally.active||Mayhem.riding?0:Travel.swim?Math.min(1,movement):Math.min(1,Footing.speed/7.5);
 gait+=(target-gait)*(1-Math.exp(-dt*(target>gait?19:14)));
 const side=(k.KeyD?1:0)-(k.KeyA?1:0);
 lean+=((target&&gun&&gun.visible?side*.085:0)-lean)*(1-Math.exp(-dt*12));
 const step=DanceDeck.match(movement);
 hand.visible=step<0;PetTrail.tick(dt,step>=0);
 actor.pose(t,gait,step,glide||skyd,!!gun&&gun.visible,Math.abs(vy)>1,Travel.swim?null:Footing.phase);
 actor.root.rotation.x=0;actor.root.rotation.z=lean;actor.root.position.y=0;
 if(skyd&&!glide){
  let a=diveAge,spread=sm(.34,.9,a),fold=fallPoseBlend||0;
  actor.root.rotation.x=sm(.08,.83,a)*Math.PI*2+spread*(1.14+.05*Math.sin(t*4))*(1-fold);
  actor.root.rotation.z=.11*Math.sin(t*3)*spread;
  actor.root.position.y=.78*(1-Math.cos(actor.root.rotation.x));
  actor.head.rotation.x=-.38*spread;
  for(const {leg,shin,arm,fore,k} of actor.limbs){
   arm.rotation.set((-.84+spread*.56)*(1-fold)-2.5*fold,0,k*(.44+1.28*spread+.09*Math.sin(t*5))*(1-fold));
   fore.rotation.x=(-1.05+.83*spread)*(1-fold)-.14*fold;
   leg.rotation.set((-1.1+spread*(1.03+k*.19))*(1-fold)+(-.46-.29*k)*fold,0,k*.29*spread*(1-fold));
   shin.rotation.x=(1.48-spread*(.9+.12*Math.cos(t*6+k)))*(1-fold)+(.66-.19*k)*fold
  }
 }else if(glide){
  actor.root.rotation.x=-.10*Math.sin(Math.PI*gt);
  actor.root.rotation.z=(GlideFlight.current?.bank||0)*.34;
  for(const {leg,shin,k} of actor.limbs){leg.rotation.x+=.18+.11*Math.sin(t*3+k);shin.rotation.x+=.12}
  if(gt>.20)actor.grip(GL,Math.min(1,(gt-.20)/.48))
 }
 
 if(step<0&&!skyd&&!glide&&!riding&&!Travel.mount&&!Travel.swim&&!Travel.climbing&&!Travel.slide&&!swing&&!zip&&!inCan){
  const degree=pivotLean*gait*(ads?.18:1);
  actor.root.rotation.z-=.089*degree;
  actor.head.rotation.y+=.16*degree;
  actor.head.rotation.z+=.055*degree;
  if(!gun?.visible)actor.body.rotation.y+=.093*degree
 }
 Travel.pose(actor,t);if(typeof Breakers!=="undefined")Breakers.actor(actor,dt,step);FieldGear.pose(actor);Regalia.hero(actor,t);Logbook.aura(actor,t);
 if(pick&&pick.parent!==hand)hand.add(pick);
 if(pick?.visible&&hand.visible&&!riding&&!glide&&!skyd&&!Travel.swim&&!Travel.mount&&!Travel.climbing&&!build&&!zip){
  Forge.pose(actor,pick,swing>0?1-swing/PICKS[pi].sw:-1,gait,t)
 }
 if(gun?.visible&&IT[INV[sel]]?.pack){
  const rotor=gun.getObjectByName('turbine');if(rotor)rotor.rotation.x+=dt*(1+spinHeat*32)
 }
 if(gun){if(gun.parent!==hand)hand.add(gun);if(!gun.userData.fieldGear){wrap(gun,current(4));pointGun()}}
 window.Elixirs?.pose(actor,dt,step);
 if(gate&&!paused&&!riding&&t>cool&&Math.abs(P.x)<1.45&&Math.abs(P.y-Hs(P.x,P.z))<2){
 const home=Math.abs(P.z)<1.3;if(home||Math.abs(P.z+370)<1.3){const z=home?-367:3;P.set(0,Hs(0,z),z);cool=t+2;say(home?'Риф короля · войди в кольцо для возврата':'Храм')}
 }
}
const overlay=document.createElement('div');overlay.id='ward';overlay.hidden=true;document.body.append(overlay);
function saveSlots(){syncPick();try{localStorage.setItem('fleet.v1',JSON.stringify(slots))}catch{}}
function royal(){if(!hasGear(30))return;for(const i of [3,46,47,48])slots[list[i].cat]=i;saveSlots();view=null}
function equip(o){if(!owned(o)||o.cat===9&&current(9)?.tool===o.tool)return;slots[o.cat]=current(o.cat)===o?-1:o.id;saveSlots();view=null;window.refreshBay?.()}
let rig,view,stage,cam2,model,trial,yaw2=0,drag=null;
const previews={};
function prepareStudio(){
 if(!stage){
 const r=new T.WebGLRenderer({alpha:true,antialias:true}),s=new T.Scene(),c=new T.OrthographicCamera(-1.65,1.65,1.65,-1.65,.1,10),l=new T.DirectionalLight(0xffedd6,.85);
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.96;c.position.z=5;l.position.set(2,3,6);s.add(l,new T.HemisphereLight(0xffffff,0xb6d4ff,.83));preview3D={s,r,c};
 stage=new T.Scene();stage.add(l.clone(),new T.HemisphereLight(0xfffaff,0xb1cfff,.63));stage.children[0].intensity=.95;stage.children[1].intensity=.58;const rim=new T.DirectionalLight(0xffd591,.88);rim.position.set(-3,4,-4);stage.add(rim);
 const fill=new T.DirectionalLight(0xa7eaff,.36);fill.position.set(-3,1,4);stage.add(fill);
 const key=stage.children[0];key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.5,far:18});
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00015;key.shadow.normalBias=.012;
 // Soft studio panels create readable reflections on gold and polished surfaces.
 const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;
 const ctx=envCanvas.getContext('2d'),bg=ctx.createLinearGradient(0,0,0,256);
 bg.addColorStop(0,'#acc9eb');bg.addColorStop(.48,'#71839a');bg.addColorStop(.54,'#344359');bg.addColorStop(1,'#182033');
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,256);
 for(const [x,y,w,h,col] of [[78,28,70,105,'#fff0d1'],[300,42,38,85,'#d8f6ff'],[410,58,65,28,'#ffffff']]){
  ctx.shadowBlur=14;ctx.shadowColor=col;ctx.fillStyle=col;ctx.fillRect(x,y,w,h)
 }
 const env=new T.CanvasTexture(envCanvas);env.mapping=T.EquirectangularReflectionMapping;env.encoding=T.sRGBEncoding;
 const pmrem=new T.PMREMGenerator(r);stage.environment=pmrem.fromEquirectangular(env).texture;env.dispose();pmrem.dispose();cam2=c.clone()
 }
 return {renderer:preview3D.r,environment:stage.environment}
}
function createExhibit(o,cinema=false,standalone=false){
 let rig=null,yaw2,model=group(),ribbon=null,trailRoot=model;
 const a=outfit();if(o?.cat!=null)a[o.cat]=o;if(o?.id===3)for(const i of [46,47,48])a[list[i].cat]=list[i];
 if(standalone){
  for(const i of [1,2,9])if(i!==o?.cat)a[i]=null
 }
 const k=o?.cat;rig=null;yaw2=o==null?-.038:k===1?Math.PI:k===2?-.85:k===3?-.11:-.43;
 if(cinema&&k===1){
  const bag=group(model);Artisan.backpack(bag,o.v,o.id);bag.scale.setScalar(2.48);bag.position.z=-.31;yaw2=-.32
 }else if(k===2){
  const animal=Companion3D.create(o),pet=animal.root;
  const scale=Math.min(1.76/animal.height,.955/animal.span);
  const pivot=group(model);pivot.add(pet);pivot.scale.setScalar(scale);
  pivot.position.y=-animal.height*scale*.49;
  // The studio light and the moving contact shadow share one pedestal for
  // the locker, the offer cards and the reveal after a successful heist.
  const paint=(col,rough=.58)=>mats['stand'+col]??=new T.MeshStandardMaterial({color:new T.Color(col).convertSRGBToLinear(),roughness:rough});
  const plate=geo.petPlate??=new T.CylinderGeometry(.50,.49,1,56);
  function disk(col,r,y,h){
   const disk=new T.Mesh(plate,paint(col));disk.scale.set(r,h,r);disk.position.y=y;pivot.add(disk)
  }
  disk(0x22215e,.94,-.069,.081);disk(0xffb629,.958,-.039,.025);
  disk(0x235a99,.935,-.018,.022);disk(0x337ac1,.853,-.005,.011);
  const spot=new T.Mesh(geo.petSpot??=new T.CircleGeometry(1,40),
   mats.petSpot??=new T.MeshBasicMaterial({color:0x0b1448,transparent:true,opacity:.42,depthWrite:false}));
  spot.rotation.x=-Math.PI/2;spot.position.y=.003;pivot.add(spot);
  yaw2=-.32;
  let glad=-1;
  rig={root:pivot,pet,dispose(){},react(t){glad=t},pose(t){
   const f=t-glad,j=glad>=0&&f>=0&&f<1.24?Math.min(1,(1.24-f)*3):0;
   pet.position.y=j&&f<.86?.123*Math.abs(Math.sin(f*Math.PI/.43)):0;
   spot.scale.set(.27-pet.position.y*.63,.235-pet.position.y*.48,1);
   animal.pose(t,0,0,j,0,0,.69)
  }};
 }else if(o?.kind==='wake'){
  const auto=Regalia.vehicle(Plunder.item(100+o.v*10)).clone();
  auto.scale.setScalar(.255);auto.position.set(0,-.24,.65);auto.rotation.set(.105,0,0);
  model.add(auto);trailRoot=auto;yaw2=-1.12;
 }else if(['car','boat','bus'].includes(o?.kind)){const vehicle=Regalia.vehicle(o);model.add(standalone?vehicle.clone():vehicle);yaw2=-.75}
 else if([3,4,6,9].includes(k)){
 if(!previews[o.id]){
 const g=group();
 if(k===3){
  const m=GL.clone(true);m.remove(m.getObjectByName("glider-slipstream"));m.visible=true;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.setScalar(1);
  [0,1].forEach(i=>sail(m.children[i],o,i,true,true));m.rotation.y=Math.PI;g.add(m);g.rotation.x=o.v===0?.74:.94
 }
 if(k===4){
  const m=mkGun(IT.pulse);m.scale.setScalar(1);wrap(m,o);
  // The preview never fires or reloads. Do not serialize live mesh/texture references when cloning the banner.
  delete m.userData.mg;delete m.userData.fl;g.add(m);g.rotation.z=-.35
 }
 if(k===6)['wood','stone','metal','concrete'].forEach((kind,i)=>part(g,'b',BuildFinish.get(kind,o),i%2-.5,.5-(i>>1),0,.978,.978,.19));
 if(k===9){g.add(toolShape(o.tool??tools[o.v],true));g.rotation.z=.95}
 const b=new T.Box3().setFromObject(g),s=(k===3?2.32:2.15)/Math.max(...b.getSize(new T.Vector3()).toArray());g.scale.setScalar(s);g.position.copy(b.getCenter(new T.Vector3())).multiplyScalar(-s);previews[o.id]=g
 }
 model.add(standalone?previews[o.id].clone(true):previews[o.id])
 }else{
 rig=sculpt(a);model.add(rig.root);rig.root.position.y=-.978;
 rig.root.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=k!==9}});
 if(k===8||o?.id===3)for(let i=0;i<14;i++)part(model,'d',i%2?colors[o.v]:o.id>=46?0x41ffee:white,0,0,0,.12,.18,.12)
 }
 if(o?.kind==='wake'||k===5){
  ribbon=standalone?LightTrails.strip():LightTrails.preview;
  trailRoot.add(ribbon.mesh)
 }
 return {model,rig,yaw2,ribbon}
}
function preview(o,cinema=false){
 prepareStudio();trial=o;rig?.dispose();if(model)stage.remove(model);
 ({model,rig,yaw2}=createExhibit(o,cinema));stage.add(model);

}
let quality=1,frames=0,slow=0,stamp=0,freeze=false,sw=0,sh=0,zoom=1,lastMove=0,homeYaw=0;function draw(ms){
 Aero.time(ms*.001);
 requestAnimationFrame(draw);if(!$('shop').classList.contains('hide'))return;
 const shot=window.Raid?.frame;
 if(shot){
  const box=shot.box;if(!box?.clientWidth||!box.clientHeight)return;
  if(view!==box){view=box;preview(Plunder.item(shot.id),true);box.replaceChildren(preview3D.r.domElement)}
  const {r}=preview3D,w=box.clientWidth,h=box.clientHeight,a=w/h,t=Math.max(0,(ms-shot.start)*.001),k=trial?.cat;
  const factor=Math.min(devicePixelRatio,2,1800/Math.max(w,h));
  if(r.domElement.width!==Math.floor(w*factor)||r.domElement.height!==Math.floor(h*factor))r.setSize(Math.floor(w*factor),Math.floor(h*factor),false);
  const f=Math.min(1,t/.62),ease=(1-f)**3,s=(trial?.kind==='wake'?Math.max(.88,1.5/a):Math.max(1.25,1.3/a))*(1+.4*ease);
  Object.assign(cam2,{left:-s*a,right:s*a,top:s,bottom:-s});cam2.position.y=0;cam2.updateProjectionMatrix();
  model.rotation.set(0,yaw2+.46*Math.sin(3*t-.6)-ease*1.7,0);
  model.position.y=.065*Math.sin(5*t);
  if(k===2){rig.pose(t);model.rotation.x=.125}
  else rig?.pose(t,0,k===7?trial.v:-1);
  if(k===3){
   const glider=previews[trial.id].children[0],fold=ease*1.45+.14*Math.sin(7*t);
   glider.children[0].rotation.z=-fold;glider.children[1].rotation.z=fold;
   model.rotation.z=.32*Math.sin(t*4);model.rotation.x=-.27+.36*Math.sin(t*3)
  }
  if(k===9)model.rotation.z=-ease*4+.13*Math.sin(6*t);
  if(k===6)model.children[0].children.forEach((m,i)=>{m.position.y=.5-(i>>1)+Math.max(0,1-t*2.5+i*.2)**3});
  if(k===5||trial?.kind==='wake')LightTrails.preview.demo(trial,t,rig);
  if(k===8)model.children.slice(1).forEach((m,i)=>{const q=(t+i/14)%1;m.position.set(.86*Math.cos(i*4+3*t),2.25*q-1,.82*Math.sin(i*4+3*t))});
  r.toneMappingExposure=k===3?.62:1.05;r.render(stage,cam2);return
 }
 if(window.Raid?.busy)return;
 if(window.Showcase?.render(ms,prepareStudio,createExhibit))return;
 // A hidden port has no viewport. Reading its offsetWidth during a match
 // can force synchronous layout right after the HUD has been updated.
 if(document.hidden||overlay.hidden&&$('start').classList.contains('hide'))return;
 const box=overlay.hidden?$('hero'):$('tryOn');if(!box||!box.offsetWidth||!box.offsetHeight||overlay.hidden&&(!$('start').offsetWidth||$('modes')?.open||$('lobbyInfo')?.offsetWidth||$('matchQueue')||$('seasonPanel')?.offsetWidth))return;
 if(view!==box||(!trial&&overlay.hidden&&view.dataset.tool!=pi)){view=box;box.dataset.tool=pi;preview(overlay.hidden?null:(list[+box.dataset.id]||Plunder.item(+box.dataset.id)));homeYaw=yaw2;zoom=1}
 const r=preview3D.r,cv=r.domElement;
 const elapsed=ms-stamp;
 if(cv.parentNode!==box||box.clientWidth!==sw||box.clientHeight!==sh){stamp=0;sw=box.clientWidth;sh=box.clientHeight}
 if(stamp&&elapsed<1500&&!(freeze&&drag===null&&ms-lastMove>2300)){slow=elapsed>100?Math.min(5,slow+1):Math.max(0,slow-1);
 if(++frames%24===0){if(elapsed>29)quality=Math.max(.65,quality-.12);else if(elapsed<19)quality=Math.min(1,quality+.06)}}
 freeze=slow>=4||matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(freeze&&trial?.cat!==2&&!DanceDeck.active&&!rig?.dancing&&trial?.kind!=='wake'&&trial?.kind!=='style'&&!window.Plunder?.look('style')&&trial?.cat!==3&&stamp&&drag===null&&ms-lastMove>2300&&trial?.cat!==7&&trial?.cat!==8&&trial?.cat!==5){
 if(zoom===1&&yaw2===homeYaw)return;zoom=1;yaw2=homeYaw
 }
 if(!drag&&stamp&&ms-stamp<1000/60-1)return;
 stamp=last=ms;
 if(cv.parentNode!==box){box.replaceChildren(cv);let startX,startY,distance=0;const pts=new Map();
 box.onpointerdown=e=>{pts.set(e.pointerId,e);startX=drag=e.clientX;startY=e.clientY;box.setPointerCapture(e.pointerId)};
 box.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,e);lastMove=msNow();if(pts.size===2){const [u,v]=pts.values(),d=Math.hypot(u.clientX-v.clientX,u.clientY-v.clientY);if(distance)scale(d/distance);distance=d;startX=-999}else if(drag!==null){yaw2+=(e.clientX-drag)*.018;drag=e.clientX}};
 function msNow(){return performance.now()}
 function scale(k){lastMove=msNow();zoom=Math.max(.88,Math.min(1.7,zoom*k))}
 box.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))};
 box.onpointerup=e=>{lastMove=msNow();if(Math.hypot(e.clientX-startX,e.clientY-startY)<8)rig?.react(msNow()/1000)};
 box.onlostpointercapture=e=>{pts.delete(e.pointerId);drag=null;distance=0}}
 if(drag===null&&ms-lastMove>3300){yaw2+=Math.atan2(Math.sin(homeYaw-yaw2),Math.cos(homeYaw-yaw2))*.105;zoom+=(1-zoom)*.11}
 const w=box.clientWidth,h=box.clientHeight,s=trial?.cat===9?Math.min(1.6,2048/Math.max(w,h)):quality*Math.min(devicePixelRatio,2,1800/Math.max(w,h)),a=w/h,d=(trial?.kind==='wake'?Math.max(.86,1.5/a):Math.max(1.30,(rig?.pet?1.02:rig ? .95 : 1.22)/a))/zoom;
 if(cv.width!==Math.floor(w*s)||cv.height!==Math.floor(h*s))r.setSize(Math.floor(w*s),Math.floor(h*s),false);
 Object.assign(cam2,{left:-d*a,right:d*a,top:d,bottom:-d});cam2.position.y=trial?.kind==='wake'?0:(zoom-1)*.74;cam2.updateProjectionMatrix();
 if(trial?.cat===6)model.children[0].children.forEach((m,i)=>m.position.y=.5-(i>>1));
 const t=ms/1000,step=trial?.cat===7?trial.v:overlay.hidden?DanceDeck.port():-1;
 model.rotation.y=yaw2+(overlay.hidden?.048:.19)*Math.sin(t*1.4);if(trial?.cat===2)model.rotation.x=.133;
 if(!overlay.hidden)window.DanceRadio?.trial(step);
 rig?.pose(t,0,step);if(rig&&overlay.hidden)window.Logbook?.aura(rig,t);
 if(trial?.kind==='wake'||trial?.cat===5)LightTrails.preview.demo(trial,t,rig);
 if(rig&&trial?.cat!==5)model.children.slice(1).forEach((m,i)=>{const f=(t+i/14)%1;m.position.set(Math.cos(i*4+t)*.78,2.2*(trial.cat===5?f:1-f)-1,Math.sin(i*4+t)*.78)});
 if(trial?.cat===3){
 const f=Math.min(1,Math.max(0,(ms-(+box.dataset.started||0))/490));
 const w=previews[trial.id].children[0];w.children[0].rotation.z=-1.45*(1-f)**3;w.children[1].rotation.z=1.45*(1-f)**3;
 w.rotation.x=.075*Math.sin(t*2)
 }
 if(trial?.cat!==2)window.Regalia?.hero(rig,t,trial);
 r.toneMappingExposure=trial?.cat===3?.56:.96;
 r.render(stage,cam2)
}
const use=['Облик героя в порту и на острове','Виден за спиной капитана','Бежит за тобой и радуется сундукам','Раскрывается при спуске','Один скин для всего твоего оружия','Виден в свободном падении и полёте','Отделка стен, полов и лестниц','Зажми B в порту или в матче, чтобы выбрать танец','Эффект при открытии сундука','Свойство действует, пока кирка в руках'];
function wardrobe(o=current(0)||list[0],path=false){
 if(window.Market)return Market.open(path?'tokens':'locker',o.id);
 overlay.hidden=false;
 const ws=islandStats.wins,active=current(o.cat)===o;
 const entries=path?[...trophies,{w:7,name:'Риф короля',id:57},{w:15,name:'Закат в порту',id:58}].sort((a,b)=>a.w-b.w):list.filter(j=>j.cat===o.cat);
 const label=j=>j.w?'Жетоны · '+j.w:'Уровень '+j.l;
 overlay.innerHTML='<header><b>'+(path?'Путь капитана · '+ws+' жет.':'Гардероб · '+list.filter(owned).length+' / '+list.length)+'</b><button id="backDeck">Назад ×</button></header>'+
 (path?'': '<nav>'+cats.map((s,i)=>'<button data-c="'+i+'" class="'+(i===o.cat?'chosen':'')+'">'+s+'</button>').join('')+'</nav>')+
 '<section><div class="stock">'+entries.map(j=>'<button data-j="'+j.id+'" class="'+(j.id===o.id?'chosen':'')+'">'+(j.id>=57?portArt(j.id===57?5:10):icon(j))+'<b>'+j.name+'</b><small>'+(current(j.cat)?.id===j.id?'✓ Надето':owned(j)?'✓ Открыто':label(j))+'</small></button>').join('')+'</div><article>'+
 (o.id>=57?'<div class="sceneArt"></div>':'<div id="tryOn" data-id="'+o.id+'"></div>')+'<b>'+o.name+'</b><small>'+(o.id===57?'Бирюзовый портал в центре храма ведёт к двум сундукам':o.id===58?'Фон порта меняется автоматически':use[o.cat])+'</small>'+
 (o.w===1?'<small>Также открывает четыре кирки и порталы</small>':o.w===5?'<small>Вместе с кораблём «Флагман»</small>':'')+
 '<button id="wear" '+(!owned(o)||o.id>=57?'disabled':'')+'>'+(!owned(o)?label(o):o.id>=57?'Активно':active?'Снять':'Надеть')+'</button></article></section>';
 $('backDeck').onclick=()=>{overlay.hidden=true;view=null;window.seasonRefresh?.()};
 overlay.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>wardrobe(current(+b.dataset.c)||list[4*b.dataset.c]));
 overlay.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{const y=overlay.querySelector('.stock').scrollTop;wardrobe(entries.find(j=>j.id==b.dataset.j),path);overlay.querySelector('.stock').scrollTop=y});
 $('wear').onclick=()=>{equip(o);wardrobe(o,path)};
 overlay.querySelector('nav .chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function vault(done){
 document.exitPointerLock?.();const room=document.createElement('div');room.id='vault';document.body.append(room);
 room.innerHTML='<h1>Сокровищница открыта</h1><p>Забери все три сокровища</p><section>'+['50 монет','100 XP','50 монет'].map((n,i)=>'<button>'+portArt(i===1?11:0)+n+'</button>').join('')+'</section><button id="leaveVault">Забрать всё и выйти</button>';
 const prizes=[...room.querySelectorAll('section button')];
 prizes.forEach((b,i)=>b.onclick=()=>{if(b.disabled)return;b.disabled=true;i===1?seasonAward(100,'vault'):window.__addCoins(50);b.textContent='✓';if(prizes.every(p=>p.disabled))$('leaveVault').textContent='К итогам'});
 $('leaveVault').onclick=()=>{prizes.forEach(p=>p.click());room.remove();done();const n=[...trophies,{w:7,name:'Риф короля'},{w:15,name:'Закат в порту'}].sort((a,b)=>a.w-b.w).find(o=>!owned(o));$('wt').textContent='Найдено жетонов — '+islandStats.wins+' · Сундуки — '+opened+' · Кошелёк — '+coins+(n?' · '+n.name+' за '+n.w+' жет.':' · Все облики капитана открыты!')}
}
const rivalLook=i=>[0,1,2,3,44,45,2,1,0,3][i%10];
function rival(b){
 const i=b.id-1,a=Array(10).fill(null);a[0]=list[rivalLook(i)];a[1]=list[4+i%4];
 b.tool=(i*7+2)%16;b.rig=captain(a);b.model=b.rig.root;b.model.scale.setScalar(.86);b.g.add(b.model);
 b.palm=group(b.rig.limbs[0].fore,0,-.255,0);b.palm.scale.setScalar(37);b.palm.rotation.y=-Math.PI/2;
 b.wingStyle=list[12+i%4];
 b.canopy.remove(b.canopy.getObjectByName("glider-slipstream"));rivalWings(b,false)
}
function rivalWings(b,detail){
 b.canopy.children.slice(0,2).forEach((w,j)=>sail(w,b.wingStyle,j,true,detail))
}
window.Fleet={pointGun,rivalLook,pickItem,syncPick,prepareStudio,list,slots,overlay,use,get trailLimbs(){return actor?.limbs},apply(ids){
 for(let i=0;i<slots.length;i++){const o=list[ids[i]];slots[i]=o?.cat===i&&owned(o)?o.id:-1}
 saveSlots();view=null;window.refreshBay?.()
},refreshPaint(){if(trial?.cat===6)stamp=0},invalidate(){view=null},rivalWings,driver:()=>captain([current(0)]),rival,trophy:i=>trophies[i],royal,begin,tick,wardrobe,item,icon,equip,current,cats,owned,vault,toolIndex:i=>i,wall:kind=>current(6)?BuildFinish.get(kind,current(6)):null,fx:p=>{if(current(8)){
 const v=variant(8);
 if(v===4)for(let k=-1;k<2;k++)burst(p.x+k*.38,p.y+1.2-.5*Math.abs(k),p.z,k?0x47ffbf:0xffef92,11);
 else if(v===5)for(let k=0;k<14;k++){let a=k*Math.PI/7;burst(p.x+.56*Math.sin(a)**3,p.y+1+.43*Math.cos(a)-.17*Math.cos(2*a)-.09*Math.cos(3*a),p.z,0xff4092,2)}
 else burst(p.x,p.y+.6,p.z,current(8).id===48?0x41ffee:colors[v],19)
}}};
document.body.insertAdjacentHTML('beforeend','<button type="button" hidden id="dance">Танцы</button>');
addEventListener('keydown',e=>{if(!overlay.hidden&&e.key==='Escape')window.Market?.close()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',DanceDeck.setup,{once:true});
else queueMicrotask(DanceDeck.setup);
requestAnimationFrame(draw)
})();
