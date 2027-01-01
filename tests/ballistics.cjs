// Run with node tests/ballistics.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),T=require('../three.js');
const V=T.Vector3,scene=new T.Scene(),hits=[],pl=new T.Group(),competitors=[];
const world={THREE:T,sc:scene,burst(){},H(){return 0},pl,competitors,hitBot:(x,d)=>hits.push([x.id,d]),GameSpace:{clear:()=>true},Survival:{intercept:()=>false}};
const walls=[],posts=[];
Object.assign(world,{window:{mutedFX:true},document:{hidden:false},FOES:[],H:()=>-5,
 FrontierWorld:{boxNear:()=>walls,circleNear:()=>posts,along:(_p,_d,_l,isPost)=>isPost?posts:walls},
 BOX:walls,dmgWall(){},rivalsAlongStep:()=>competitors});
const load=file=>fs.readFileSync(__dirname+'/../'+file+'.js','utf8');
const [S,E,FX,space]=vm.runInNewContext(['shot-fx','game-space','echo-flight','ballistics'].map(load).join('\n')+';[ShotCraft,EchoFlight,ShotFX,GameSpace]',world);
function shot(t,i,ads){
 const item={t,c:0x7fffd4,sp:t==='bounce'?31:60,dmg:11};
 const b=S.setup({T:item,m:S.mesh(item),v:new V(0,0,60),t:2},i,ads);
 b.m.position.y=1.22;return b
}
for(const ads of [false,true]){
 const path=Array.from({length:7},(_,i)=>shot('petal',i,ads));
 const focus=ads?29:21;
 for(let j=1;j<=focus*2;j++){
  for(const b of path){S.before(b,1/120);b.m.position.addScaledVector(b.v,1/120)}
  if(j===focus){
   const locations=new Set(path.map(b=>b.m.position.toArray().map(x=>x.toFixed(2)).join(',')));
   assert.equal(locations.size,7);assert(Math.abs(Math.abs(path[1].m.position.x)-(ads?1.08:2.65))<1e-6)
  }
 }
 for(const b of path)assert(b.m.position.distanceTo(new V(0,1.22,focus))<1e-6)
}
for(const fps of [24,30,60,75,143]){
 const dt=1/fps,b=shot('split'),list=[b];
 for(let j=0;j<fps;j++){
  S.before(b,dt);b.m.position.addScaledVector(b.v,dt);
  if(b.forkSpeed){assert(Math.abs(b.m.position.z-12)<1e-6);S.fork(b,list)}
 }
 assert.equal(list.length,3);assert.equal(list[1].v.x,-list[2].v.x);
 for(const child of list.slice(1)){assert.equal(child.forked,true);assert(Math.abs(child.m.position.z-12)<1e-6);scene.remove(child.m)}
 const disc=shot('disc');let max=0,live=true;
 for(let j=0;j<fps*2&&live;j++){
  live=E.step(disc,dt);max=Math.max(max,disc.m.position.z)
 }
 assert(Math.abs(max-25)<1e-6);assert(disc.leg);assert(!live);
 world.H=()=>0;
 const balls=Array.from({length:7},(_,i)=>shot('bounce',i));
 assert.equal(new Set(balls.map(b=>b.v.x)).size,7);
 assert.equal(balls[0].v.x,0);
 for(let i=1;i<balls.length;i++){
  const v=balls[i].v;
  assert(Math.abs(v.x/v.z)>=.008-1e-8&&Math.abs(v.x/v.z)<=.032+1e-8);
  assert(shot('bounce',i,true).v.x*balls[i].v.x>0);
  assert(Math.abs(shot('bounce',i,true).v.x)/31<=.032*.52);
  if(i>1)assert(balls[i-1].v.x*v.x<0)
 }
 for(const b of balls){
  let live=true,contactFrames=0;
  for(let i=0;i<fps*10&&live;i++){
   const p=b.m.position.clone(),rest=b.rest;
   live=E.step(b,dt);if(rest){assert.equal(p.distanceTo(b.m.position),0);contactFrames++}
  }
  assert(contactFrames>=fps*.49);assert.equal(b.reflections,5);assert.equal(b.leg,5);assert(!live)
 }
 world.H=()=>-5;FX.tick(Infinity)
}
const wall=[-10,10,2,2.1,0,0,0,-4,5];walls.push(wall);
const b=shot('bounce',0);
for(let i=0;i<6;i++)assert(E.step(b,1/60));
assert(b.rest&&b.v.length()===0);const stop=b.m.position.clone();
for(let i=0;i<9;i++)E.step(b,1/60);
assert(b.v.z<0&&b.m.position.z<stop.z);walls.length=0;
for(const x of [0,4,10,12]){
 const g=new T.Group();g.position.x=x;competitors.push({id:x,g,alive:true,active:true})
}
const lightning=shot('arc');
S.chain(lightning,competitors[0]);assert.deepEqual(hits,[[4,16],[10,9]]);assert.equal(scene.children.length,2);
S.update(.25);assert.equal(scene.children.length,0);hits.length=0;
const originalClear=space.clear;space.clear=()=>false;S.chain(lightning,competitors[0]);assert.equal(hits.length,0);
space.clear=originalClear;world.Survival.intercept=()=>true;S.chain(lightning,competitors[0]);assert.equal(hits.length,0);
world.GameSpace=space;world.Survival.intercept=()=>false;
competitors.forEach((a,i)=>a.g.position.set(0,0,3+i*3));
const launch=t=>{const b=shot(t,0);b.originFX.copy(b.m.position);b.T.dmg=30;return b};
const volley=launch('bounce');for(let i=0;i<30;i++)assert(E.step(volley,1/60));
assert.deepEqual(hits.map(h=>h[0]),[0,4,10,12]);hits.length=0;
assert(!E.step(launch('volt'),1/60));assert.deepEqual(hits,[[0,30],[4,25],[10,19]]);hits.length=0;
assert(!E.step(launch('arc'),1/60));assert.deepEqual(hits,[[4,16],[10,9],[0,30]]);hits.length=0;
walls.push(wall);
for(const t of ['arc','volt','nova','disc']){
 const b=launch(t);for(let i=0;i<240&&E.step(b,1/60);i++){}
 assert.equal(hits.length,0,t+' hit through a wall')
}
walls.length=0;
const back=launch('disc');for(let i=0;i<240&&E.step(back,1/60);i++){}
assert.deepEqual(hits.map(h=>h[0]),[0,4,10,12,12,10,4,0]);hits.length=0;
const blast=launch('nova');
for(let i=0;i<35;i++)assert(E.step(blast,1/60));
assert.equal(hits.length,0);assert(blast.fuse>0);
for(let i=0;i<60&&E.step(blast,1/60);i++){}
assert.deepEqual(hits.map(h=>h[0]),[0,4]);hits.length=0;
world.Survival.intercept=(a,b)=>a.z<=1&&b.z>=1;
for(const t of ['arc','volt','nova','disc','bounce']){
 const b=launch(t);for(let i=0;i<240&&E.step(b,1/60);i++){}
 assert.equal(hits.length,0,t+' hit through a shield')
}
FX.tick(.016);
for(const x of scene.children)if(x.isInstancedMesh&&x.visible&&x.instanceColor){
 assert(x.instanceColor.count>=x.count);assert(x.instanceColor.array.some(c=>c>.1))
}
FX.tick(Infinity);S.update(Infinity);assert(!scene.children.some(x=>x.visible));
console.log('Echo: five rebounds + contacts at five frame rates, petals, split, return hits, lightning chain, rail piercing, delayed nova, cover, dome and cleanup passed');
