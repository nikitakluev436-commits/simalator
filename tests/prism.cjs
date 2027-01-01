// Run with node tests/prism.cjs. No WebGL context or external dependencies.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),T=require('../three.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const noop=()=>{},html=read('index.html');
const ctx=vm.createContext({THREE:T,window:null,clearTimeout:noop,setTimeout:noop,reloadTimer:0,document:{addEventListener:noop},addEventListener:noop,
 touchUI:false,zip:null,inCan:false,build:false,glide:false,RL:null,riding:false,paused:false,playerRespawning:false,
 Pilot:{},Mayhem:{},Travel:{},Battle:{},MAG:[0,27],AMMO:{light:0},updInv:noop,shots:0});
ctx.window=ctx;
const run=s=>vm.runInContext(s,ctx);
run(read('instance-bounds.js')+'\n'+read('frame-meter.js'));
const D=run("DrawRanges"),meter=run("FrameMeter");
assert.equal(meter.distance,1.5);
const material=D.shade(new T.MeshLambertMaterial(),'trees',30,3);
const shader={vertexShader:'#include <project_vertex>',fragmentShader:'#include <fog_fragment>',uniforms:{}};
material.onBeforeCompile(shader);
assert.match(shader.vertexShader,/instanceMatrix\[3\]\.xz-islandEye\.xz/);
for(const pos of [[760,6,40],[-940,18,38],[30,240,-610]]){
 D.update({position:new T.Vector3(...pos)});
 assert.deepEqual(shader.uniforms.islandEye.value.toArray(),pos);
 assert.equal(shader.uniforms.horizonEdge.value.z,D.trees-3)
}
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>0&&j>i);return html.slice(i,j)};
run(cut('const IT={blaster:','function updInv()')+cut('function useItem()','function rayBox('));
run("function shoot(){shots++} INV[1]='pulse';sel=1;useItem();advanceVolley(.085)");
assert.equal(ctx.shots,1);run('advanceVolley(.01)');assert.equal(ctx.shots,2);
run('paused=true;advanceVolley(9)');assert.equal(ctx.shots,2);
run('paused=false;advanceVolley(.15)');assert.equal(ctx.shots,3);assert.equal(ctx.MAG[1],24);
for(const guard of ['RL','build','glide','riding','playerRespawning','Pilot.active','Travel.mount','Battle.ended']){
 run('cool=0;MAG[1]=9;useItem();'+guard+'=true;advanceVolley(.21);'+guard+'=false;advanceVolley(.21)');
 assert.equal(ctx.MAG[1],8,guard)
}
run('cool=0;MAG[1]=8;useItem();sel=0;advanceVolley(.3);sel=1;advanceVolley(.3)');
assert.equal(ctx.MAG[1],7);
for(let n=1;n<=3;n++){
 ctx.MAG[1]=n;run('cool=0;useItem();advanceVolley(.4)');assert.equal(ctx.MAG[1],0)
}
const pick=run('('+html.match(/function chestWeapon\(.*?\}\s*\n/)[0]+')');
const ids=Array.from({length:1000},(_,j)=>pick((j+.5)/1000));
const keys=run('stockKeys');assert.equal(keys.length,13);
for(const key of keys)assert(Math.abs(ids.filter(t=>t===key).length-1000/keys.length)<1);
const bag=run('personalDrops'),other=run('worldDrops');let prev;
for(let n=0;n<200;n++){
 const s=new Set();
 for(let i=0;i<keys.length;i++){
  other.draw();other.draw();const item=bag.draw();assert.notEqual(item,prev);prev=item;s.add(item)
 }
 assert.equal(s.size,keys.length)
}
run("INV[1]='rotor';MAG[1]=30;BELT[1]=150;cool=0;AMMO.light=999");
for(let mag=0;mag<6;mag++){
 run("for(let i=0;i<30;i++){cool=0;useItem()}");
 assert.equal(ctx.MAG[1],0);run("loadMagazine(IT.rotor,1)");
 assert.equal(ctx.MAG[1],mag===5?0:30)
}
assert.equal(run("BELT[1]"),0);assert.equal(ctx.AMMO.light,999);
assert(!read('spectacle.js').includes("'rift'"));
assert(!/Квадроцикл|addItem\(|chaosItem|Digit7/.test(read('mayhem.js')));
console.log('Camera-relative horizon, burst cadence and interruptions, weapon pool and event removal OK');

for(const hz of [15,30,60,144]){
 const times=[];let t=0;
 ctx.shoot=(_,idx=0,offset=0)=>{assert.equal(idx,times.length);times.push(t+offset)};
 run("INV[1]='bounce';MAG[1]=1;AMMO.light=0;cool=0;useItem()");
 assert.equal(times.length,1);
 for(let i=0;i<hz;i++){t=i/hz;ctx.dt=1/hz;run('advanceVolley(dt)')}
 assert.equal(times.length,7);assert.equal(ctx.MAG[1],0);
 times.forEach((v,i)=>assert(Math.abs(v-i*.052)<1e-6));
 times.length=0;
 run("MAG[1]=9;cool=0;useItem();advanceVolley(.06);sel=0;advanceVolley(.3);sel=1;advanceVolley(.3)");
 assert.equal(times.length,2);assert.equal(ctx.MAG[1],8)
}

run(cut('function startRL()', 'function mkGun('));
ctx.shots=0;ctx.shoot=()=>ctx.shots++;ctx.snd=noop;
run("MAG[1]=1;AMMO.light=18;cool=0;useItem();advanceVolley(.30);startRL()");
assert.equal(ctx.shots,6);assert(!ctx.RL);
run('advanceVolley(.015)');assert.equal(ctx.shots,7);assert(ctx.RL);
console.log('Seven successive shots, one cartridge, pause, switching and last-round reload OK');
