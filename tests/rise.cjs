const T=require('../three.js'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),read=n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8');
let now=0,raf,done=0,frames=0;
const noop=()=>{},ctx=vm.createContext({THREE:T,window:null,performance:{now:()=>now},document:{createElement:()=>({getContext:()=>({createImageData:()=>({data:new Uint8Array(256*256*4)}),putImageData:noop})})},toolShape:()=>new T.Group(),Forge:{idle:noop},
 GameSpace:{first:(o,d,len)=>len},requestAnimationFrame:f=>{raf=f},cancelAnimationFrame:()=>{raf=null},clearSight:noop,restoreSight:noop,ring:noop,
 sc:new T.Scene(),pl:new T.Group(),cam:new T.PerspectiveCamera(64,1,.1,100),ren:{render:(scene,camera)=>{camera.updateMatrixWorld();scene.updateMatrixWorld();assert(camera.matrixWorld.elements.every(Number.isFinite));frames++}},
 BOT_ABDUCTIONS:[],RiseShip:{make:()=>({root:new T.Group(),spin:new T.Group(),tilt:new T.Group(),beam:new T.Group(),core:new T.Group(),bm:{uniforms:{a:{},t:{}}}}),dispose:noop}});
ctx.window=ctx;const run=s=>vm.runInContext(s,ctx);
for(const n of ['portrait3d','tailor3d','captain-lite','sculpt','curtain','aero'])run(read(n));
for(const id of [-1,0,1,2,3,44,45,49,50]){
 const rig=run('sculpt([{id:'+id+'}])'),coin=rig.root.getObjectByName('coin');
 rig.react(1);let top=0,prior;
 for(let j=0;j<=130;j++){
  rig.pose(1+j/60);assert(coin.position.toArray().every(Number.isFinite));
  if(coin.visible){assert(rig.root.getObjectByName('pick').visible);if(prior)assert(prior.distanceTo(coin.position)<.095);prior=coin.position.clone();top=Math.max(top,coin.position.y)}
 }
 assert(top>2&&top<2.23&&!coin.visible);
 rig.root.updateMatrixWorld();rig.root.traverse(o=>{if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite))});
 rig.dispose()
}
ctx.Fleet={driver:()=>run('sculpt([{id:44}],{game:true})')};ctx.cam.position.set(0,2.5,4.2);
const b={g:new T.Group(),rig:ctx.Fleet.driver()};b.model=b.rig.root;b.g.add(b.model);ctx.sc.add(b.g);
ctx.startBotAbduction(b);ctx.BOT_ABDUCTIONS.push({b});
for(let j=0;j<30;j++)ctx.updateBotAbductions(1/60);
assert(b.model.rotation.x>1.3);ctx.Curtain.play(()=>done++);
for(let j=0;j<175&&raf;j++){now+=1000/60;const r=raf;raf=null;r(now)}
assert.equal(done,1);assert(frames>150);assert(!b.g.visible&&ctx.pl.visible);assert.equal(ctx.BOT_ABDUCTIONS.length,0);assert.equal(ctx.sc.children.length,1);
ctx.Curtain.play(noop);ctx.Curtain.cancel();assert(!raf&&ctx.pl.visible&&ctx.sc.children.length===1);
for(let v=0;v<9;v++){
 const w=new T.Group();run('Aero').style(w,1,v,true);w.traverse(o=>{if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite))})
}
console.log('Rise OK · 9 portraits, toss & catch, 9 canopies, knockout, timeline and cancellation')
