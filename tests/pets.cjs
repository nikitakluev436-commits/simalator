// Run from the game root with node tests/pets.cjs. Simulated at fixed timesteps.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const T=require('../three.js'),read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const boxes=[],p=new T.Group(),sc=new T.Scene();
const ctx=vm.createContext({THREE:T,sc,pl:p,cam:new T.PerspectiveCamera(),hp:100,vy:0,
 playerRespawning:false,riding:false,inCan:false,paused:false,skyd:false,glide:false,zip:false,
 Travel:{contact:()=>false},Battle:{},Pilot:{},Mayhem:{},nearChests:()=>[],
 FrontierWorld:{boxNear:()=>boxes,circleNear:()=>[]},Hs:()=>0,Spectacle:{islandContact(){}},Rally:{collide(){}}});
const exec=src=>vm.runInContext(src,ctx);
const scenery=read('scenery.js');
exec(scenery.slice(scenery.indexOf(' function walk(p,x0,z0){'),scenery.indexOf(' function headroom(p,dt){'))+';const Scenery={walk,floor}');
const C=exec(read('companion3d.js')+';Companion3D'),P=exec(read('pet-trail.js')+';PetTrail');
const ids=[8,9,10,11,56,57,58,43],items=ids.map((id,i)=>({id,v:i===7?2:i}));
let pet,body;
const tick=(n=1,dt=1/60,dance=false)=>{for(let j=0;j<n;j++)P.tick(dt,dance)};
const spawn=(start=items[3])=>{
 p.position.set(0,0,0);p.rotation.set(0,0,0);P.reset(start);
 assert.equal(sc.children.length,1);pet=sc.children[0];body=pet.children[2];tick(45)
};
for(const [i,item] of items.entries()){
 const path='assets/pets/'+item.id+'.webp';
 assert.ok(fs.statSync(__dirname+'/../'+path).size>3000);
 for(const lite of [true,false]){
  const model=C.create(item,lite);assert.equal(model.v,i);
  let calls=0,tris=0;
  model.root.traverse(m=>{
   if(!m.geometry)return;
   calls++;tris+=m.geometry.index.count/3;
   for(const k of ['position','normal','color'])assert(m.geometry.attributes[k].array.every(Number.isFinite))
  });
  if(lite){assert(calls<=20);assert(tris<12000)}
  assert(tris>3300);
  for(let k=0;k<50;k++){
   model.pose(k*.04,k*.33,1,k<10?1:0,k>25?1:0,0,.9,.3);model.root.updateMatrixWorld();
   model.root.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)))
  }
 }
 spawn(item);assert(pet.visible);
 const coat=body.getObjectByName('coat');
 P.chest(new T.Vector3(0,0,2));tick(13);
 assert(body.position.y>.19);assert(pet.children[1].visible);tick(109);assert(!pet.children[1].visible);
 P.chest(p.position,true);tick(13);assert(body.position.y>.3);tick(108);assert(pet.children[1].visible);
 P.enemy(new T.Vector3(0,0,10));tick(40);
 assert(!pet.children[1].visible);assert(pet.position.z<-.68);assert(coat.scale.y<.84);
 P.enemy(new T.Vector3(10,0,0));tick(48);assert(pet.position.x<-.68);
 P.enemy(new T.Vector3(-10,0,0));tick(52);assert(pet.position.x>.68,'switch to opposite cover');
 tick(190);assert(coat.scale.y>.98);
 P.shot();tick(54);assert(pet.position.z<-.68);tick(152);
 ctx.paused=true;let a=pet.position.clone();p.position.x+=2;tick(60);assert(pet.position.equals(a));ctx.paused=false;
 ctx.glide=true;tick();assert(!pet.visible);ctx.glide=false;tick(12);assert(pet.visible);
 ctx.riding=true;tick();assert(!pet.visible);ctx.riding=false;tick(12);assert(pet.visible)
}
for(const rate of [30,60,120]){
 spawn();let worst=0;
 for(let i=0;i<rate*4;i++){
  p.position.z+=9/rate;p.position.y=i<rate?Math.sin(i/rate*Math.PI)*1.7:0;tick(1,1/rate);
  assert.equal(pet.position.y,0);worst=Math.max(worst,Math.hypot(pet.position.x,p.position.z-pet.position.z))
 }
 assert(worst<1.8,'lag '+worst);assert(pet.position.x>.6);
}
ctx.Hs=()=>-2;ctx.Travel.swim=true;spawn();tick(30);assert(!pet.children[0].visible);assert.equal(pet.position.y,-.12);
ctx.Hs=()=>0;ctx.Travel.swim=false;
for(let i=0;i<8;i++)boxes.push(Object.assign([-1.5,1.5,1+i*.55,1+(i+1)*.55,0,1,0,0,.32*(i+1)],{stair:true}));
boxes.push([-2,2,5.4,12,0,1,0,2.28,2.56]);
spawn();
for(let i=0;i<170;i++){
 const z=p.position.z+=.05;p.position.y=Math.max(0,Math.min(8,Math.ceil((z-.84)/.55)))*.32;
 const prev=pet.position.y;tick();assert(Math.abs(pet.position.y-prev)<.34,'step height');
}
assert.equal(pet.position.y,2.56,'landing');
boxes.splice(0,boxes.length,[.43,6,2,4,0,1,0,0,4]);
spawn();
for(let i=0;i<190;i++){
 if(i<90)p.position.z+=.06;
 else {p.position.x+=.06;p.rotation.y=Math.PI/2}
 const prev=pet.position.clone();tick();
 const {x,z}=pet.position;
 assert(x<=.0901||x>=6.339||z<=1.661||z>=4.339,'wall clipping');
 assert(prev.distanceTo(pet.position)<.4,'lost trail at corner')
}
tick(60);assert(p.position.distanceTo(pet.position)<1.65);
boxes.splice(0,boxes.length,[-6,.45,-6,6,0,1,0,3,3.25]);
p.position.set(-2,3.25,0);p.rotation.set(0,0,0);P.reset(items[2]);tick(60);
for(let i=0;i<45;i++){p.position.x+=.045;tick()}
tick(90);assert.equal(pet.position.y,3.25,'stay on roof');
P.reset(null);tick();assert.equal(sc.children.length,0);
console.log('PASS · 8 rigs and portraits, footsteps, combat, chests, inclines, corners, swimming, pause, respawn, 30/60/120 Hz');
