const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),T=require('../three.js');
const ctx=vm.createContext({THREE:T,sc:new T.Scene(),window:{addEventListener(){}},document:{addEventListener(){}},GameSpace:{contact:()=>({t:.2})}});
const run=s=>vm.runInContext(s,ctx);
for(const name of ['stride','intermission','aim-view'])run(fs.readFileSync(name+'.js','utf8'));
const F=run('Footing'),lock=run('LockLight'),I=ctx.window.Intermission;
for(const hz of [20,30,60,120]){
 let y=0,v=7.5,t=0,peak=0,phase=0;
 for(let i=0;i<hz;i++){
  const g=F.gravity(v,1/hz,false);v=g.v;y+=g.dy;t+=1/hz;
  peak=Math.max(y,peak);assert(Math.abs(y-(7.5*t-11*t*t))<1e-9);
  F.advance(13.5/hz,1/hz,true,false);phase+=F.phase
 }
 assert(Math.abs(phase-15)<1e-8);assert(Math.abs(peak-1.2784)<.008)
}
F.begin();assert.equal(F.phase,0);assert(F.rank(1.4,0,-1.4,0)<F.rank(1,0,1,0));
F.advance(.675,.05,true,false);
for(let i=0;i<60;i++)F.lens(1/60,0,true,true,0,false);
assert(F.view.fov>3.9);assert.equal(F.lens(.05,0,true,true,1,false).fov,0);
assert.equal(F.lens(.05,200,false,false,0,false).distance,5.2);
const c={g:new T.Group()};
for(let i=0;i<300;i++)lock.step(c,.5,.02,false);
assert.equal(ctx.sc.children.length,1);assert.equal(ctx.sc.children[0].children[1].geometry.drawRange.count,192);
c.open=true;lock.step(c,1,.02,false);assert(!ctx.sc.children[0].visible);
let calls=0;const audio={muted:false};I.watch(()=>[audio]);I.bind(()=>null,()=>calls++);
I.set('sdk',true);I.set('ad',true);I.set('sdk',false);assert(I.held&&audio.muted);I.set('ad',false);assert(!I.held&&!audio.muted);assert.equal(calls,1);
const view={body:new T.Vector3(),origin:new T.Vector3(1,0,0),visual:new T.Vector3()},flash=new T.Vector3(0,0,-1);
run('AimView').guard(view,flash);assert(view.blocked&&view.visual.z===-1&&!flash.length()&&!view.origin.length());
const pool=run('ChestGround'),eye=new T.Vector3();
pool.tick(Array(500).fill(c),eye);assert.equal(ctx.sc.children[1].count,128);
pool.tick([c],eye.set(50,0,0));assert(!ctx.sc.children[1].visible);
pool.tick([c],eye.set(0,0,0));assert.equal(ctx.sc.children.length,2);
const gear=fs.readFileSync('field-gear.js','utf8').replace('return {model,held','return {danceAt,model,held');
const rivals=Array.from({length:6},()=>({g:new T.Group(),alive:true,active:true}));
rivals[1].car=true;rivals[2].state='dropping';rivals[3].knock=true;rivals[4].active=false;rivals[5].g.position.x=5;
Object.assign(ctx,{competitors:rivals,competitionClock:1,pl:{position:new T.Vector3(20,0,0)},H:()=>0});
ctx.GameSpace.clear=(a,b)=>b.x<4;
const kit=run(gear+';FieldGear');kit.danceAt(new T.Vector3(0,.5,0));
assert.equal(rivals[0].danceUntil,3.5);assert(!rivals.slice(1).some(b=>b.danceUntil));
const seed=rivals[0].danceSeed;ctx.competitionClock=3;
kit.danceAt(new T.Vector3(0,.5,0));assert.equal(rivals[0].danceUntil,5.5);assert.equal(seed,rivals[0].danceSeed);
kit.reset();assert.equal(rivals[0].danceUntil,0);
const walls=[[0,3,0,3,0,5,0,2,2.2]];
Object.assign(ctx,{Hs:()=>0,vy:6,FrontierWorld:{boxNear:()=>walls,circleNear:()=>[]}});
const sceneCode=fs.readFileSync('scenery.js','utf8');
const solid=run('(()=>{'+sceneCode.slice(sceneCode.indexOf('function floor(p)'),sceneCode.indexOf('function cover(x'))+';return {floor,headroom}})()');
const p=new T.Vector3(1,2.2,1);
assert.equal(solid.floor(p),2.2);walls[0].inactive=true;assert.equal(solid.floor(p),0);
p.y=.1;solid.headroom(p,.05);assert.equal(ctx.vy,6);walls[0].inactive=false;solid.headroom(p,.05);assert.equal(ctx.vy,0);
