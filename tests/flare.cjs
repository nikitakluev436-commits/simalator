// Headless regression checks. Run with node tests/flare.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('../three.js');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),noop=()=>{},el=()=>({style:{},dataset:{},classList:{toggle:noop}});
const sounds=new Set(),landings=[],q={x:500,z:73,r:76};
const ctx=vm.createContext({THREE:T,sc:new T.Scene(),pl:new T.Group(),cam:new T.PerspectiveCamera(),VOLC:44,shake:0,window:null,mutedFX:false,
 H:()=>5,Hs:()=>5,botPointBlocked:()=>false,competitors:[],riding:false,Battle:{},WorldAudio:{play:noop},hurt:noop,
 burst:(x,y,z)=>landings.push(new T.Vector3(x,5,z)),GameSpace:{blastNear:()=>true,contact:()=>null},document:{createElement:el,body:{append:noop}},
 SoundSlots:{once:n=>sounds.add(n),world:n=>sounds.add(n)},Scenery:{floor:()=>5},say:noop,paintVital:noop,INV:[null,'ward'],sel:1,selSlot:noop});
ctx.window=ctx;const run=s=>vm.runInContext(s,ctx);
const cal=run(read('caldera.js')+';Caldera');
ctx.pl.position.set(1,5,1);
for(let i=0;i<163;i++)cal.tick(.1,q,q);
assert(landings.length===1);
const hit=landings[0];ctx.pl.position.copy(hit);
assert(cal.hot(hit));assert(cal.heat>0);assert(!cal.hot(hit.clone().add(new T.Vector3(0,1.8,0))));
assert(!cal.hot(hit.clone().add(new T.Vector3(5,0,0))));
for(let i=0;i<95;i++)cal.tick(.1,q,q);
assert(!cal.hot(hit));
for(let i=0;i<300;i++)cal.tick(.1,q,q);
assert.equal(landings.length,7);assert.equal(ctx.sc.children.length,0);
for(const key of ['vent_rumble','eruption','magma_fly','magma_hit','magma_steam','lava_loop']){
 if(key!=='lava_loop')assert(sounds.has(key));
 assert(fs.statSync(__dirname+'/../sfx/'+key+'.mp3').size>15000)
}
const sv=run(read('battle.js').slice(read('battle.js').indexOf('const Survival='))+';Survival');
sv.consume('ward');sv.step(.56);assert.equal(sv.shield,35);
const a=hit.clone(),b=hit.clone(),c=hit.clone();a.y+=1;b.y+=1;c.y+=1;b.x+=12;c.x-=12;
assert(sv.intercept(a,b)&&sv.intercept(b,a)&&sv.intercept(b,c));
assert(!sv.intercept(a,a.clone().add(new T.Vector3(-.4,0,0))));
sv.step(8.95);assert(sv.intercept(a,b));sv.step(.06);assert(!sv.intercept(a,b));assert.equal(ctx.sc.children.length,0);
console.log('Flare OK · 7 impacts, pool damage at ground level only, cooldown, 6 sounds, 9s bidirectional dome, release');
