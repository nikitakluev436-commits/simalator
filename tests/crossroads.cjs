// Run with node tests/crossroads.cjs. Exercises the production geometry, collision
// and traversal routines using a synthetic plateau, with drawing calls stubbed.
const fs=require('node:fs'),vm=require('node:vm'),T=require('../three.js'),assert=require('node:assert');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),html=read('index.html'),noop=()=>{},pl=new T.Group();
const context=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,key)=>o[key]||noop});
const ctx=vm.createContext({THREE:T,performance,window:{},document:{createElement:()=>({getContext:()=>context})},
 Trails:{distance:()=>20},BOX:[],COL:[],STRUCTURE_CHEST_SPOTS:[],PADS:[],pl,sc:new T.Scene()}),run=x=>vm.runInContext(x,ctx);
for(const m of ['frontier','instance-bounds','town-kit','districts','crossroads'])run(read(m+'.js'));
run(`Crossroads.nameSites();const grid=new Float32Array(801*541).fill(21);Crossroads.grade(grid,800,540,3);
function H(x,z){
 const u=(1200+x)/3,v=(810+z)/3,k=(u|0)+(v|0)*801,a=u%1,b=v%1,g=grid;
 return a+b<=1?g[k]*(1-a-b)+g[k+1]*a+g[k+801]*b:g[k+802]*(a+b-1)+g[k+1]*(1-b)+g[k+801]*(1-a)
}`+html.slice(html.indexOf('const PLAT=[]'),html.indexOf('const TG='))+html.slice(html.indexOf('function chestClear('),html.indexOf('function placeLootSpot(')));
run('Crossroads.build();'+read('scenery.js')+';const Travel={contact:()=>false,stopSlide(){}},BOT_NAV={},PaneStub=0;let hvx=0,hvz=0,coy=0,jb=0,vy=0,zip=null,zt=0,walk=0;function say(){}function snd(){}function burst(){}function botHearGunshot(){}const WorldAudio={play(){}},cam=new THREE.PerspectiveCamera();');
const {sites,action,board,jump,ride,step,reset,view}=run('Crossroads'), {walk,floor}=run('Scenery'),p=pl.position,near=run('FrontierWorld.boxNear');
const n=ctx.BOX.length,land=run('H'),ground=run('Hs');
let errors=[],steps=0;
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
 if(s.kind==='bank'){
  const b=s.gate.back;
  assert(near(x,z-8.57).includes(b)&&b[5]===95);
  run('Districts').damage(b,130,p,false);
  run('FrontierWorld').detachBox(b);
  assert(!near(x,z-8.57).includes(b))
 }
 if(s.underground){
  for(const a of [-1,1]){testWalk(0,a*22,0,a*7,-5.4);testWalk(0,a*7,-5.4,a*22,0)}
 }
 if(s.kind==='ruin')for(const a of [-1,1])testWalk(a*15,-.5,0,-15.5,6.8);
 if(s.kind==='dock')for(const a of [-1,1])testWalk(a*18,8,0,-6,6.4);
 for(const h of run('Districts.buildings').filter(h=>Math.abs(h.x-x)<22&&Math.abs(h.z-z)<22)){
  const u=h.x-x,v=h.z-z;
  testWalk(u,v+10,0,v,0);
  for(let a=0;a<h.levels;a++){
   testWalk(u+5.6,v+5,a*5,v-5,a*5+5);testWalk(u+5.6,v-5,a*5+5,v+5,a*5)
  }
 }
 if(s.gate){
  const g=s.gate;
  for(const pad of g.pads)for(let i=0;i<180;i++)step(p.copy(pad.pos),1/60,true);
  assert(g.open&&!ctx.BOX.includes(g.box)&&!near(g.at.x,g.at.z).includes(g.box)&&!g.group.visible);
  if(g.ritual){
   const m=new T.Matrix4();g.facade.getMatrixAt(g.slot,m);assert.equal(m.determinant(),0)
  }
  testWalk(0,3,g.at.y-y,-6,g.at.y-y)
 }
 for(const r of s.rails)for(const fps of [30,60,144]){
  p.copy(r.a);step(p,1,false);assert.strictEqual(action(p),r);
  ctx.R=r;run('zip=R;zt=0');board();
  for(let i=0;i<fps*5&&run('!!zip');i++)ride(1/fps);
  if(p.distanceTo(r.b)>.04)errors.push([s.name,'track',r.dir,fps]);
 }
}
reset();reset();run('Districts.reset();Districts.reset()');assert.equal(n,ctx.BOX.length);
for(const s of sites.filter(q=>q.kind==='bank'))assert(near(s.x,s.z-8.57).includes(s.gate.back)&&s.gate.back[5]===95);
console.log(steps,'traversals, errors',errors.length,JSON.stringify(errors.slice(0,22)));

assert.deepStrictEqual(errors,[]);
assert.strictEqual(sites.length,18);
assert.strictEqual(sites.flatMap(s=>s.rails).length,36);
const spots=ctx.STRUCTURE_CHEST_SPOTS,clear=run('chestClear');
assert.strictEqual(spots.length,585);
for(const [x,z,y] of spots){
 assert(clear(x,z,y),'blocked chest at '+[x,z,y]);
 assert(Math.abs(y-ground(x,z,y))<.02,'unsupported chest at '+[x,z,y])
}
const camera=run('cam');camera.fov=60;
for(const s of sites){
 for(const [d,near,far] of [[0,true,false],[260,false,true],[900,false,false],[30,true,false]]){
  camera.position.set(s.x+d,s.y+10,s.z);view(camera);
  assert.strictEqual(s.root.visible,near);assert.strictEqual(s.far.visible,far)
 }
 assert.strictEqual(s.far.children.length,1);
 assert(s.far.children[0].instanceBounds)
}
for(const s of sites.filter(s=>s.gate?.ritual)){
 const g=s.gate,m=new T.Matrix4();g.facade.getMatrixAt(g.slot,m);assert(m.determinant()>0)
}
const tri=sites.reduce((n,s)=>n+s.far.children[0].count*12,0);assert(tri<=42144);
const D=run('Districts'),FW=run('FrontierWorld'),wall=ctx.BOX.find(q=>q.chunk?.window);
const pane=wall.chunk.window,parts=wall.chunk.parts.concat(pane.chunk.parts);
const matrix=([m,i])=>{const temp=new T.Matrix4();m.getMatrixAt(i,temp);return temp};
const initial=parts.map(matrix);
assert(parts.some(([m])=>sites.some(s=>s.far===m.parent)));
camera.position.set(10000,0,0);
D.damage(wall,1000,p,false);
for(const q of wall.chunk.cols)FW.detachBox(q);
assert(parts.every(v=>matrix(v).determinant()===0));D.reset();
assert(parts.every((v,i)=>matrix(v).equals(initial[i])));
assert.equal(n,ctx.BOX.length);
console.log(spots.length,'chests, 108 rail rides,',tri,'distant triangles, destruction and reset OK');
