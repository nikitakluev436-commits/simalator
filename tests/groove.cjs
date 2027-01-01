const T=require('../three.js'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),read=n=>fs.readFileSync(__dirname+'/../'+n,'utf8');
let now=0,played=[],cues=0,done=0;
const noop=()=>{},ctx=vm.createContext({THREE:T,window:null,performance:{now:()=>now},document:{getElementById:()=>null,hidden:false,addEventListener:noop,createElement:()=>({getContext:()=>({createImageData:()=>({data:new Uint8Array(256*256*4)}),putImageData:noop})})},Audio:class{
 constructor(){played.push(this);this.currentTime=0;this.readyState=4}
 play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}load(){} removeAttribute(){}
},INV:[null,'shield'],sel:1,glide:false,riding:false,skyd:false,zip:false,build:false,paused:false,Pilot:{},Battle:{},Travel:{},SoundSlots:{once:()=>cues++},DanceDeck:{stop:noop},GameSpace:{clear:()=>true},Survival:{intercept:()=>false},competitors:[],FOES:[]});ctx.window=ctx;
const run=s=>vm.runInContext(s,ctx);
for(const n of ['rhythm','captain-lite','sculpt','elixirs','aim-view'])run(read(n+'.js'));
const radio=ctx.DanceRadio;
for(let i=0;i<16;i++){
 radio.start(i,'port');for(let f=0;f<20;f++){now+=20;radio.tick(22)}
 assert.equal(played.at(-1).src,'sfx/dances/'+i+'.mp3');assert(fs.statSync(__dirname+'/../'+played.at(-1).src).size>120000);
 assert(played.at(-1).volume>0);assert.equal(played.filter(a=>!a.paused).length,1)
}
radio.stop();for(let n=0;n<50;n++){now+=24;radio.tick(22)}
assert(played.every(a=>a.paused)&&radio.background>.99);
radio.trial(2);now+=300;radio.tick(22);assert.equal(radio.phase(2,-1),-1);
const aim=run('AimView'),g=new T.Group();ctx.competitors=[{g,active:true,alive:true}];
function fire(x,t='blaster',blocked=false){
 g.position.set(x,0,-36);
 const a={direction:new T.Vector3(0,0,-1),origin:new T.Vector3(0,1,0),blocked};aim.assist(a,{t});return a.direction.x
}
assert(fire(1.09)>0&&fire(1.09)<.0091);assert.equal(fire(2),0);assert.equal(fire(.1),0);assert.equal(fire(.94,'bounce'),0);assert.equal(fire(1,'pulse',true),0);
ctx.GameSpace.clear=()=>false;assert.equal(fire(1),0);ctx.GameSpace.clear=()=>true;ctx.Survival.intercept=()=>true;assert.equal(fire(1),0);
const h=read('upgrade.js'),seg=h.slice(h.indexOf('const _hurt=hurt;'),h.indexOf('const _hitBot=hitBot;'));
let received;Object.assign(ctx,{hp:100,IT:{blaster:{am:'light'}},hurt:d=>received=d,playerRespawning:false});
run(seg);
ctx.hurt(22,false,null,{g},'blaster');assert.equal(received,20);
ctx.hurt(22,true,null,{g},'blaster');assert.equal(received,22);
ctx.hurt(22,false,null,null,'blaster');assert.equal(received,22);
const e=ctx.Elixirs;
for(const t of ['wind','shield','ward']){
 const obj=e.model(new T.Group(),t);let count=0;
 obj.traverse(o=>{if(o.isMesh){assert(Number.isFinite(o.geometry.boundingSphere.radius));count++}});assert.equal(count,2)
}
for(const id of [0,1,2,3,44,45,49,50]){
 const rig=run('sculpt([{id:'+id+'}],{game:true})');
 for(const t of ['wind','shield']){
  ctx.INV[1]=t;ctx.sel=1;
  e.begin(t,()=>done++);
  for(let j=0;j<80;j++){
   rig.pose(j/60);e.pose(rig,1/60,-1);rig.root.updateMatrixWorld(true);
   assert(rig.limbs[0].fore.matrixWorld.elements.every(Number.isFinite))
  }
  assert(!e.drinking)
 }
 rig.dispose()
}
// Fire between two pose updates, right after switching from the pickaxe.
{
 const fleet=read('fleet.js');
 const actor=run('sculpt([{id:0}],{game:true})'),pl=new T.Group(),hand=new T.Group(),gun=new T.Group(),tip=new T.Group();
 pl.add(actor.root);actor.root.scale.setScalar(.86);actor.limbs[0].fore.add(hand);
 hand.position.set(0,-.255,0);hand.rotation.y=-Math.PI/2;hand.scale.setScalar(37);hand.add(gun);
 gun.add(tip);tip.position.x=1.85;gun.scale.setScalar(.01);
 Object.assign(ctx,{actor,hand,pl,gun,T,QA:new T.Quaternion(),GQ:new T.Quaternion().setFromEuler(new T.Euler(0,-Math.PI/2,0)),RL:null});
 const point=run(fleet.slice(fleet.indexOf('const barrelQ='),fleet.indexOf('let gait='))+';pointGun');
 for(const pitch of [-.54,0,.45]){
  actor.pose(4.4,.5,-1,false,false);gun.rotation.y=Math.PI;pl.rotation.y=2.57;
  const n=new T.Vector3(0,Math.sin(pitch),Math.cos(pitch)).applyQuaternion(pl.quaternion);point(n);
  const muzzle=tip.getWorldPosition(new T.Vector3()),wrist=hand.getWorldPosition(new T.Vector3());
  assert(wrist.y>.85&&muzzle.y>.54);
  assert(muzzle.sub(wrist).normalize().dot(n)>.99999)
 }
 actor.dispose()
}
// Cloning an object with a half turn may return Euler angles (-pi,0,-pi).
// Verify the decorated face stays outside the coat across gait changes.
for(const [id,v] of [[4,0],[5,1],[6,2],[7,3],[46,3],[51,4],[52,5]]){
 const rig=run('sculpt([{id:0},{id:'+id+',v:'+v+'}],{game:true})');
 const bag=rig.root.getObjectByName('satchel');
 for(let j=0;j<75;j++){
  rig.pose(j/50,j/75,-1,j>60,false);
  assert(new T.Vector3(0,0,1).applyQuaternion(bag.quaternion).z<-.98)
 }
 bag.traverse(m=>{if(m.geometry)assert(m.geometry.attributes.position.array.every(Number.isFinite))});
 rig.dispose()
}
assert.equal(done,16);assert.equal(cues,16);
e.begin('shield',()=>done++);e.cancel();assert(!e.drinking);
console.log('Groove: 16 tracks, fading, preview, cover and assistance bounds, two mesh batches per prop, 8 drinking rigs OK');
