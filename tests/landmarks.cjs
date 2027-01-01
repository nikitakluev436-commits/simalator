// Run with node tests/landmarks.cjs. Exercises the production geometry, collision
// and traversal routines using a synthetic plateau, with drawing calls stubbed.
const fs=require('node:fs'),vm=require('node:vm'),T=require('../three.js'),assert=require('node:assert');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),html=read('index.html'),noop=()=>{},pl=new T.Group();
const context=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,key)=>o[key]||noop});
const ctx=vm.createContext({THREE:T,performance,window:{},document:{createElement:()=>({getContext:()=>context})},
 Trails:{distance:()=>20},BOX:[],COL:[],STRUCTURE_CHEST_SPOTS:[],PADS:[],pl,sc:new T.Scene()}),run=x=>vm.runInContext(x,ctx);
for(const m of ['frontier','instance-bounds','town-kit','districts','crossroads','landmarks','canopy'])run(read(m+'.js'));
run(`Crossroads.nameSites();const grid=new Float32Array(801*541).fill(21);Crossroads.grade(grid,800,540,3);Landmarks.grade(grid,800,540,3);
function H(x,z){
 const u=(1200+x)/3,v=(810+z)/3,k=(u|0)+(v|0)*801,a=u%1,b=v%1,g=grid;
 return a+b<=1?g[k]*(1-a-b)+g[k+1]*a+g[k+801]*b:g[k+802]*(a+b-1)+g[k+1]*(1-b)+g[k+801]*(1-a)
}`+html.slice(html.indexOf('const PLAT=[]'),html.indexOf('const TG='))+html.slice(html.indexOf('function chestClear('),html.indexOf('function placeLootSpot(')));
run('Crossroads.build();'+read('scenery.js')+';const Travel={contact:()=>false,stopSlide(){}},BOT_NAV={},PaneStub=0;let hvx=0,hvz=0,coy=0,jb=0,vy=0,zip=null,zt=0,walk=0;function say(){}function snd(){}function burst(){}function botHearGunshot(){}const WorldAudio={play(){}},cam=new THREE.PerspectiveCamera();');
const {action,board,jump,ride,step,reset,view}=run('Crossroads'), {walk,floor}=run('Scenery'),p=pl.position,near=run('FrontierWorld.boxNear');
const n=ctx.BOX.length,land=run('H'),ground=run('Hs');
const lm=run('Landmarks'),sites=lm.sites;let errors=[],steps=0;
for(const s of sites){
 const {x,y,z}=s;
 function testWalk(xx,zz,yy,endZ,endY){
  p.set(x+xx,y+yy,z+zz);
  let dy=0,sign=Math.sign(endZ-zz);
  for(let i=0;i<Math.abs(endZ-zz)*10;i++){
   const last=p.z;p.z+=.1*sign;walk(p,p.x,last);
   const fl=floor(p);dy-=22/6400;p.y+=dy;
   if(p.y<fl||p.y-fl<.45&&dy<=0){p.y=fl;dy=0}
   if(Math.abs(p.z-last)<.0001)break;
  }
  steps++;
  if(Math.abs(p.z-z-endZ)>.17||Math.abs(p.y-y-endY)>.21)errors.push([s.name,[xx,zz,yy,endZ,endY],p.toArray().map((a,i)=>+(a-[x,y,z][i]).toFixed(2))]);
 }
 for(const [u,v,y,t,h] of s.checks){
  const dir=Math.sign(t-v);
  testWalk(u,v-dir*.73,y,t+dir*.72,h);
  testWalk(u,t+dir*.72,h,v-dir*.73,y)
 }
 for(const h of run('Districts.buildings').filter(h=>Math.abs(h.x-x)<s.w/2&&Math.abs(h.z-z)<s.d/2)){
  const u=h.x-x,v=h.z-z;
  testWalk(u,v+10,0,v,0);
  for(let a=0;a<h.levels;a++){
   testWalk(u+5.6,v+5,a*5,v-5,a*5+5);testWalk(u+5.6,v-5,a*5+5,v+5,a*5)
  }
 }
 for(const r of s.rails)for(const fps of [30,60,144]){
  p.copy(r.a);step(p,1,false);assert.strictEqual(action(p),r);
  ctx.R=r;run('zip=R;zt=0');board();
  for(let i=0;i<fps*6&&run('!!zip');i++)ride(1/fps);
  if(p.distanceTo(r.b)>.04)errors.push([s.name,'track',r.dir,fps,p.toArray().map((a,i)=>+(a-[x,y,z][i]).toFixed(2))]);
 }
 for(const [u,v,h] of s.spots){
  if(!run('chestClear')(u,v,h)||Math.abs(ground(u,v,h)-h)>.03)errors.push([s.name,'chest',u-x,v-z,h-y]);
 }
}
console.log(steps,'walks',sites.flatMap(s=>s.rails).length,'rails',sites.flatMap(s=>s.spots).length,'chests');
console.log('errors',errors.length,JSON.stringify(errors.filter(a=>a[1]!=='track'||a[3]===60).slice(0,40)));
assert.deepStrictEqual(errors,[]);
// Play objectives with the real line of sight and solid surfaces. Travel and audio
// effects are isolated here so this test needs neither a device nor a WebGL context.
run(read('game-space.js')+';'+read('field-loot.js')+';Travel.interact=()=>{};const safe=new THREE.Vector3();let hp=50,woodTest=0;function addMat(k,n){if(k==="wood")woodTest+=n}function updHP(){};let pitch,yaw=0,prog,near,nl,fallPoseBlend,glideFolded,skyd,diveAge;function closeGlide(){}function nearChests(){return []}');
ctx.document.getElementById=()=>null;
let hops=0,buttons=0,opened=0;
for(const s of sites){
 assert(lm.land(s),'unreachable '+s.name);
 const acts=s.order?s.order.map(j=>s.goals[j]).concat(s.actions.filter(a=>!a.objective)):s.actions;
 for(const a of acts){
  buttons++;
  p.copy(a.p);p.z+=.31;
  walk(p,p.x,p.z);
  if(p.distanceTo(a.p)>1.7||lm.action(p)!==a||Math.abs(p.y-ground(p.x,p.z,p.y))>.29)errors.push([s.name,a.text,'interact',p.distanceTo(a.p),p.y-ground(p.x,p.z,p.y)]);
  if(a.type==='target'){
   const x=a.p.x,y=a.p.y+1.88,z=a.p.z-1.04;
   const hit=run('GameSpace').contact(new T.Vector3(x,y,z+.75),new T.Vector3(x,y,z-.5));
   assert(hit&&hit.q.landmarkTarget===a);lm.strike(a)
  }else lm.use(a,p);
  if(a.type==='lift'){assert(run('zip?.cab'),s.name+' '+a.text);for(let n=0;n<220&&run('!!zip');n++)run('Canopy.ride(1/60)');assert(p.distanceTo(a.down?a.lower:a.upper)<.06)}
  if(a.type==='warp'){
   hops++;assert(lm.here(p)===a.dest,'arrival '+s.name+' '+a.text)
  }
  for(let i=0;i<61;i++)lm.step(p,1/60,true)
 }
 if(s.gate){
  opened++;
  for(let i=0;i<300;i++)lm.step(p,1/60,true);
  if(!s.gate.clear||ctx.BOX.includes(s.gate.q)||s.gate.m.visible)errors.push([s.name,'gate']);
  p.copy(s.prize);
  for(let j=0;j<38;j++){const z=p.z;p.z-=.1;walk(p,p.x,z)}
  if(p.z>s.prize.z-3)errors.push([s.name,'blocked door',p.z-s.prize.z]);
  if(s.rocket)assert(s.rocket.clear&&!s.rocket.m.visible)
 }
}
lm.reset();lm.reset();
assert.equal(ctx.BOX.length,n);
assert(sites.every(s=>s.goals.every(a=>!a.done)&&(!s.gate||!s.gate.open&&s.gate.m.visible&&ctx.BOX.includes(s.gate.q))));
console.log(buttons,'interactions',hops,'links',opened,'vaults',JSON.stringify(errors.slice(0,12)));
assert.deepStrictEqual(errors,[]);
// Check the map tabs as well as the doors, radar pulse and round restart.
const testHud={hidden:true,firstElementChild:{},lastElementChild:{}},minimap={classList:{contains:()=>true,remove:noop}};
ctx.document.getElementById=id=>id==='districtTask'?testHud:null;
ctx.document.createElement=()=>({children:[],style:{},setAttribute(k,v){this[k]=v},append(b){this.children.push(b)}});
let root;ctx.document.body={append:b=>{root=b}};
ctx.DesertWorld={sites:[]};ctx.Regions={areas:Array.from({length:8},(_,i)=>['base'+i])};
ctx.$=()=>minimap;
run("const Battle={ended:false,watching:false},Pilot={},Rally={},Mayhem={},touchUI=true;let gameMode='sandbox',paused=false,riding=false,inCan=null;"+read('launch2.js').slice(read('launch2.js').indexOf('const AtlasMenu=')));
const tabs=root.children[0].children;
for(const [i,count] of [16,6,24,72].entries()){
 tabs[i].onclick();assert.equal(root.children.slice(1).filter(el=>!el.hidden).length,count)
}
const first=sites[0],a=first.goals[0];p.copy(a.p);
lm.step(p,.5,true);assert.equal(testHud.hidden,false);
assert(testHud.firstElementChild.textContent.includes('0 / 2'));
lm.use(a,p);lm.step(p,.7,true);
assert(testHud.firstElementChild.textContent.includes('1 / 2'));
assert(first.gate.spots.every(q=>lm.locked(q)));
p.copy(first.goals[1].p);lm.use(first.goals[1],p);lm.step(p,1.3,true);assert(first.gate.open);
lm.reset();assert(ctx.BOX.length===n&&first.rocket.m.position.y===first.y&&first.rocket.m.visible&&first.gate.m.visible);
assert(!first.goals.some(a=>a.done));
const shot=sites[5].goals[2];p.copy(shot.p);lm.use(shot,p);assert(!shot.done);
ctx.SeaChart={detail:true};ctx.islandLabel=noop;
for(const big of [true,false])lm.map(context,Object.assign((x,z)=>[x,z],{outside:()=>false}),big,p);
for(const s of sites){
 const tc=run('cam');tc.position.set(s.x,s.y+2,s.z+4);view(tc);assert(s.root.visible&&!s.far.visible);
 tc.position.z+=270;view(tc);assert(!s.root.visible&&s.far.visible);
 tc.position.z+=610;view(tc);assert(!s.root.visible&&!s.far.visible);
 for(const group of [s.root,s.far])group.traverse(m=>{
  if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite));
  if(m.geometry)assert(m.geometry.attributes.position.array.every(Number.isFinite))
 })
}
console.log('Map filters, floor transitions, objective UI and interrupted launch reset OK');

// Each stadium can exchange exactly one goal for a target. Duplicate shots do not
// finish the quest. Reset works in the middle of a kick and halfway up a shutter.
for(const fps of [30,60,144]){
 const arena=sites.find(s=>s.kind==='arena'),kick=arena.game.kick;
 lm.reset();p.copy(kick.p);run('yaw=Math.PI');
 for(let n=0;n<2;n++){
  lm.use(kick,p);
  for(let j=0;j<fps*3;j++)lm.step(p,1/fps,true);
  assert.equal(arena.goals.filter(q=>q.done).length,1);
  assert(!kick.done&&p.distanceTo(kick.p)<.01)
 }
 lm.strike(arena.goals[1]);lm.strike(arena.goals[2]);lm.step(p,.42,true);
 assert(arena.gate.m.scale.y<1&&arena.gate.m.scale.y>0);lm.reset();assert.equal(arena.gate.m.scale.y,1)
}
console.log('Stadium ball, one-goal limit and retracting gate OK');

const extension=sites.filter(s=>s.wild);
assert.equal(extension.length,16);
assert.equal(extension.flatMap(s=>s.spots).length,242);
const doors=extension.filter(s=>s.gate);
assert.equal(doors.length,4);
const liftPads=extension.flatMap(s=>s.actions).filter(a=>a.type==='lift');
assert.equal(liftPads.length,38);
for(const hz of [20,30,144]){
 lm.reset();
 for(const a of liftPads){
  p.copy(a.p);lm.use(a,p);assert(run('zip?.cab'));
  for(let n=0;n<4*hz&&run('!!zip');n++)run('Canopy.ride(1/'+hz+')');
  assert(!run('zip'));assert(!a.platform.visible);
  assert(p.distanceTo(a.down?a.lower:a.upper)<.06);
  lm.step(p,.45,true)
 }
}
const snacks=extension.flatMap(s=>s.actions).filter(a=>a.type==='snack');
const saw=extension.flatMap(s=>s.actions).find(a=>a.type==='saw');
lm.reset();run('hp=100;woodTest=0');
p.copy(snacks[0].p);lm.use(snacks[0],p);assert(!snacks[0].done);
lm.step(p,.6,true);run('hp=92');lm.use(snacks[0],p);assert.equal(run('hp'),100);
p.copy(saw.p);lm.step(p,1,true);lm.use(saw,p);lm.step(p,.6,true);lm.use(saw,p);
assert.equal(run('woodTest'),40);lm.reset();assert(!saw.done&&!snacks[0].done);
console.log('Canopy: 16 sites, 242 chests, 19 return lifts, full HP, supply limits and reset OK');
