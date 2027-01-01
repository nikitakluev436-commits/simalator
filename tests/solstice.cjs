// Run with node tests/solstice.cjs, using the exact Three.js bundled in the game.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),T=require('../three.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=read('index.html'),scripts=[];
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(m[1].includes('text/plain'))continue;
 const file=m[1].match(/src="(.+?\.js)"/)?.[1];
 const source=file?read(file):m[2];
 new vm.Script(source,{filename:file||'inline'});scripts.push(source)
}
new vm.Script(scripts.join(';\n')); // Also catch duplicate top-level bindings.
const sc=new T.Scene(),dl=new T.DirectionalLight(),cam=new T.PerspectiveCamera(),V=T.Vector3,noop=()=>{};
sc.add(dl,new T.HemisphereLight());sc.background=new T.Color();sc.fog=new T.Fog(0,10,500);
const ctx=vm.createContext({THREE:T,sc,dl,cam,TSMeridian:{calm:false},
 H:(x,z)=>10+x*.09,Hs:(x,z)=>10+x*.09,DrawRanges:{air:0,eye:{value:new V()}},FrameMeter:{distance:1.5,testing:false},
 FrontierWorld:{boxNear:()=>[]},Trails:{distance:()=>12},Crossroads:{reserved:()=>false},DesertWorld:{contains:()=>false},
 document:{hidden:false,createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop:noop}),fillRect:noop})})},
 IT:{t:{r:1}},INV:[],RC:[0,0x91ac31],nl:null,GameSpace:{clear:()=>true},LOOT:[],competitors:[]});
ctx.window=ctx;
const run=src=>vm.runInContext(src,ctx);
const S=run(read('solstice.js')+';Solstice'),sky=new T.Mesh(new T.SphereGeometry(),new T.ShaderMaterial({uniforms:{hor:{value:new T.Color()}}}));
S.prepare(sky,sc);const un=sky.material.uniforms;
assert.equal(un.isleSky.value.image.data.length,256*256*4);
for(const h of [0,1,2,3,3.99]){
 S.update(h*85,.016,h,false,false,un);
 assert.equal(un.isleNight.value,h===2?1:0);
 if(h===3.99)assert(un.dusk.value<.001);else assert.equal(un.dusk.value,h===1||h===3?1:0);
 assert(sc.fog.near<sc.fog.far)
}
S.signal(1,.8);S.update(1,.2,.22,false,false,un);assert(un.isleHeat.value>.5&&un.isleSquall.value>.2);
S.update(0,0,0,false,false,un);assert.equal(un.isleHeat.value+un.isleSquall.value,0);
ctx.TSMeridian.calm=true;S.update(2,.016,.2,true,false,un);assert.equal(S.clock.value,0);ctx.TSMeridian.calm=false;
const actor=new T.Group();actor.position.y=10;S.contact(cam,actor,[],[]);
const shade=sc.getObjectByName('Solstice · contact');assert.equal(shade.count,1);
assert(shade.instanceMatrix.array[1]>0);actor.position.y+=3;S.contact(cam,actor,[],[]);assert(!shade.visible);
const grass=run(read('living-color.js')+';LivingColor');
const j=sc.children.length;grass.build();grass.tick(new V(0,11,0),.02);
const plants=sc.children.slice(j);assert.equal(plants.length,3);
for(const q of plants.slice(0,2)){
 assert(q.count>0);assert(q.instanceColor.array[0]>0);assert(q.instanceColor.count>=q.count);
 assert(q.instanceMatrix.array.subarray(0,q.count*16).every(Number.isFinite))
}
const version=plants[0].instanceMatrix.version;grass.tick(new V(2,11,3),.02);
assert.equal(plants[0].instanceMatrix.version,version);grass.tick(new V(0,240,0),.02);assert(plants.every(q=>!q.visible));
grass.tick(new V(0,11,0),.02);assert(plants[0].visible);
ctx.TSMeridian.flora=false;grass.tick(new V(0,11,0),.02);assert(plants.every(q=>!q.visible));
ctx.TSMeridian.flora=true;grass.tick(new V(0,11,0),.02);assert(plants[0].visible);
const shots=run(read('shot-fx.js')+';ShotFX'),fireBase=sc.children.length;
const start=new V(0,10,0),up=new V(0,1,0);
for(const t of 'blaster pulse rotor snip bounce petal split disc nova rock arc volt shot'.split(' ')){
 shots.flare(start,up,{t,c:0xff8953});shots.tick(.016);
 assert(sc.children[fireBase].count>0,t);shots.tick(Infinity)
}
for(let i=0;i<700;i++){shots.flare(start,up,{t:'bounce',c:0x34d8ff});shots.wake(start,0,1,50,.03)}
shots.tick(.016);
assert.equal(sc.children.length-fireBase,2);
for(const o of sc.children.slice(fireBase)){
 assert.equal(o.count,o.instanceMatrix.count);assert(o.instanceColor.array[1]>0);assert(o.instanceMatrix.array.every(Number.isFinite))
}
shots.tick(Infinity);assert(sc.children.slice(fireBase).every(q=>q.count===0&&!q.visible));
const loot=run(read('field-loot.js')+';FieldLoot');
const g=new T.Group(),mark=loot.marker('t');g.add(new T.Group(),mark.pad);
const drop={x:0,y:0,z:0,k:1,t:'t',g,mark};ctx.LOOT.push(drop);
assert.equal(loot.step(new V(),.02,1,true),drop);
const a=mark.edge.geometry.attributes.position;
for(let i=0;i<a.count;i+=3){
 const p=new V().fromBufferAttribute(a,i),q=new V().fromBufferAttribute(a,i+1),r=new V().fromBufferAttribute(a,i+2);
 assert(q.sub(p).cross(r.sub(p)).z>0,'front faces of the loot cursor')
}
const look=read('fleet.js').match(/const rivalLook=.*?;/)[0],sculpt=read('sculpt.js');
run(sculpt.slice(sculpt.indexOf('const profiles='),sculpt.indexOf('// Seamless woven'))+look+'const Fleet={rivalLook}, CaptainStudio={outfit:i=>profiles[i]};');
const proxy=run(html.slice(html.indexOf('const botViewDir='),html.indexOf('function makeBot(i)'))+';makeBotProxy');
const motion=run(read('bot-motion.js')+';BotMotion');
for(let id=1;id<=150;id++){
 const b={id,g:new T.Group(),active:true,alive:true,hasBlaster:id%2===0};
 proxy(b);ctx.competitors.push(b)
}
assert.equal(new Set(ctx.competitors.map(b=>b.proxy.children[0].geometry)).size,6);
motion.frame(1/60);motion.render(noop);
for(const b of ctx.competitors){assert.equal(b.proxyGear.visible,b.hasBlaster);assert.equal(b.proxyLimbs.length,4)}
const quality=read('upgrade.js'),vals=[];
Object.assign(ctx,{devicePixelRatio:1,innerWidth:1280,innerHeight:720,matchMedia:()=>({matches:false}),rs:noop,ren:{setPixelRatio:q=>vals.push(q)},addEventListener:noop});
const adapt=run(quality.slice(quality.indexOf('const Q={pr:'),quality.indexOf('/* ---------- 2.'))+';adaptQuality');
assert.equal(vals[0],1);
ctx.FrameMeter.testing=true;for(let i=0;i<420;i++)adapt(.04);assert.equal(vals.length,1);
ctx.FrameMeter.testing=false;for(let i=0;i<500;i++)adapt(.04);
assert(Math.abs(vals.at(-1)-.7)<1e-6);for(let i=0;i<3100;i++)adapt(.016);assert.equal(vals.at(-1),1);
console.log(scripts.length,'scripts, day/night, VFX reset, contact, indexed grass, loot, 13 shot types, 150 rivals and dynamic resolution OK');
