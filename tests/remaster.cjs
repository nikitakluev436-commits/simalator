// Run with Node from any directory. All movement and loot procedures come from the shipped game.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../three.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),html=read('index.html');
const cut=(s,t)=>{const i=html.indexOf(s),j=html.indexOf(t,i+1);assert(i>=0&&j>i,s);return html.slice(i,j)};
const noop=()=>{},ctx=vm.createContext({
 THREE:T,performance,H:()=>1,sc:new T.Scene(),pl:new T.Group(),cam:new T.PerspectiveCamera(),BOX:[],COL:[],console,
 Travel:{interact:noop,contact:()=>false},Battle:{},Pilot:{},paused:false,build:false,riding:false,glide:false,skyd:false,vy:0,playerRespawning:false,
 zip:null,inCan:null,ads:false,jb:0,hvx:0,hvz:0,shake:0,yaw:0,swing:0,safe:new T.Vector3(),chests:[],chestClear:()=>true,
 Trails:{distance:()=>100},HarborWorld:{bridgeY:()=>-10},Grove:{fell:()=>true},LootFeed:{item:noop},SoundSlots:{once:noop,world:noop},WorldAudio:{play:noop},MeteorFX:{reduced:false},
 Fleet:{driver:()=>({limbs:[],root:new T.Group()})},sm:(a,b,x)=>T.MathUtils.smoothstep(x,a,b),k:{},$:(id)=>({style:{}}),say:noop,updInv:noop,snd:noop,clearTimeout,setTimeout,
 M:color=>new T.MeshBasicMaterial({color}),mkGun:()=>new T.Group(),add(g,m,x,y,z,p){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o},
 document:{createElement:()=>({style:{},children:[{},{}],addEventListener:noop,getContext:()=>({createRadialGradient:()=>({addColorStop:noop}),fillRect:noop})}),body:{append:noop,appendChild:noop}},addEventListener:noop,
});
ctx.window=ctx;const run=s=>vm.runInContext(s,ctx),load=f=>run(read(f));
load('frontier.js');load('game-space.js');load('field-loot.js');
run(cut('const PLAT=[],floorCells','const TG=')+cut('const IT={blaster:', 'function updInv()')+
 cut('let reloadTimer=', 'function startRL()')+html.split('\n').find(s=>s.startsWith('function selSlot('))+
 '\nlet nl=null,RL=null,AMMO={light:0,shells:0,heavy:0,rockets:0},MAG=[0,3,14,1,0,0],pick=null,palm=null;'+cut('function spawnLoot(', 'function openShop('));
const kit=run('FieldLoot'),F=run('FrontierWorld'),items=run('LOOT'),pos=ctx.pl.position;
run("PLAT.push(...[1,6,11,16].map(y=>[-5,5,-5,5,y]));INV=[0,'shot','blaster','rock','med','band'];sel=1;");
for(const y of [1,6,11]){
 pos.set(0,y,0);run("RL={s:1,t:.37,item:'shot'};spawnLoot('snip',1,0,1,0,2,undefined,pl.position.y)");
 const before=items[0];assert.equal(before.y,y);assert.equal(kit.step(pos,.016,420,true),before);
 assert(ctx.pickLoot(before));assert.equal(run('RL'),null);assert.equal(run('INV[1]'),'snip');assert.equal(run('MAG[1]'),2);
 assert(!ctx.pickLoot(before));assert.equal(items.length,1);assert.equal(items[0].t,'shot');assert.equal(items[0].mg,3);
 for(let i=0;i<20;i++)kit.step(pos,.02,i*20,true);
 assert.equal(items[0].y,y);assert(items[0].mark.pad.visible);
 assert.equal(items[0].mark.pad.material.blending,T.NormalBlending);
 assert(ctx.pickLoot(items[0]));assert.equal(run('MAG[1]'),3);
 assert.equal(items.length,1);kit.remove(items[0])
}
pos.set(0,6,0);const ammo=y=>ctx.spawnLoot('a_light',1,0,1,0,undefined,9,y);
const upper=ammo(11),same=ammo(6);
ctx.BOX.push([.45,.55,-1,1,null,0,0,6,9]);F.invalidate();
kit.step(pos,.016,0,true);assert.equal(items.length,2);assert(!ctx.pickLoot(same));
const intoWall=kit.place(1.3,0,0,0,6);assert(intoWall.x<.45);
ctx.BOX.length=0;F.invalidate();kit.step(pos,.016,0,true);
assert.equal(run('AMMO.light'),9);assert.equal(items[0],upper);
run('removeFloor(2)');assert.equal(upper.y,6);assert(upper.fall>0);
for(let j=0;j<60;j++)kit.step(pos,.02,j*20,true);
assert.equal(items.length,0);assert.equal(run('AMMO.light'),18);
console.log('Swap, magazine, reload, missing support, ring, blocked and multi-storey pickup OK');
load('vista.js');load('artisan.js');load('crash-fx.js');load('prism-paint.js');load('rally.js');ctx.mergeRally=noop;
const R=run('Rally');run('PLAT.length=0;indexedFloors=0;floorCells.clear()');
const create=()=>{R.reset();ctx.BOX.length=0;F.invalidate();pos.set(0,1,0);const c=R.preview(0xf47712);c.position.copy(pos);ctx.sc.add(c);R.cars.push(c);return c};
let c=create();pos.x=3.3;ctx.BOX.push([1.7,1.9,-4,4,null,0,0,1,7]);R.tick(.016);assert(!R.canInteract());
ctx.BOX.length=0;F.invalidate();R.tick(.016);assert(R.canInteract());R.action();assert(R.active);
ctx.k.KeyW=1;const frame=()=>{R.drive(.016,0,0);R.tick(.016);R.unoccupied(.016)};
for(let i=0;i<70;i++)frame();let z=c.position.z;
ctx.BOX.push([-3,3,z+6,z+7,null,0,0,1,1.25]);
for(let i=0;i<40;i++)frame();assert(c.position.z>z+10);
const wall=c.position.z+10;ctx.BOX.push([-5,5,wall,wall+.5,null,0,0,1,9]);
for(let i=0;i<45;i++)frame();assert(c.position.z<wall-2);assert(c.userData.wear>0);
ctx.k.KeyW=0;ctx.k.KeyS=1;for(let i=0;i<50;i++)frame();assert(c.position.z<wall-5);
c=create();ctx.k.KeyS=0;ctx.k.KeyW=1;c.rotation.y=.135;
R.tick(.016);R.action();ctx.BOX.push([3,3.5,-8,150,null,0,0,1,7]);
for(let i=0;i<98;i++)frame();assert(c.position.x<2);assert(c.position.z>14);assert(R.speed>12);
console.log('Boarding through walls blocked, curb, stopping, reverse and glancing impact OK');
// Focus loss should cancel every held action, including touch and queued jumps.
run("let drag={},lmb=1,adsIn=1,bS=1,bJ=1,eP=1,prog=1;const jup=()=>{};"+cut('function releaseControls()', "addEventListener('blur',releaseControls)"));
run("k.KeyW=1;k.KeyE=1;jb=.15;releaseControls()");
assert(run('!drag&&[k.KeyW,k.KeyE,jb,lmb,adsIn,bS,bJ,eP,prog].every(v=>v===0)'));
pos.set(0,1,0);ctx.BOX.length=0;F.invalidate();
for(let i=0;i<4;i++){
 const old=ammo(1);assert(kit.nearby(pos,4).includes(old));
 ctx.nl=old;kit.reset();assert.equal(kit.nearby(pos,4).length,0);
 assert.equal(items.length,0);assert(!old.g.parent);assert.equal(run('nl'),null);
}
console.log('Focus loss and four loot resets OK');
