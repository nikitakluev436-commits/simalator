// Audio routing + timing checks with a deterministic Web Audio graph spy.
// Pass real asset bytes through both the network and file:// loading paths.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=k=>fs.readFileSync(__dirname+'/../'+k,'utf8'),T=require('../three.js');
const flush=()=>new Promise(r=>setImmediate(r)),noop=()=>{};
const bank=new Map();
vm.runInNewContext(read('sfx/offline.js'),{window:{Resonance:{install(d){for(const [k,b] of Object.entries(d)){
 const raw=Buffer.from(b,'base64');assert(raw.equals(fs.readFileSync(__dirname+'/../sfx/'+k+'.mp3')),k);bank.set(k,raw)
}}}}});
const items=read('index.html'),start=items.indexOf('const IT='),end=items.indexOf('// A rotor carries',start);
const guns=vm.runInNewContext(items.slice(start,end)+';Object.keys(IT).filter(k=>IT[k].am)');
assert.equal(guns.length,13);
const aliases={snip:'sniper',rock:'rocket',shot:'shotgun'};
const path=k=>aliases[k]||k;
for(const name of guns)assert(bank.has(path(name)),name);
assert.equal(new Set(guns.map(k=>bank.get(path(k)).toString('base64'))).size,13);
const param=()=>({value:0,setTargetAtTime(v){assert(Number.isFinite(v));this.value=v},cancelScheduledValues:noop});
function node(){return {connect(q){this.next=q;return q},disconnect(){this.next=null}}}
async function run(local){
 const sources=[],store={},requests=[],events={},filters=[],pans=[],keys=new Map();
 for(const [k,b] of bank)keys.set(b.toString('base64'),k);
 let now=1000,block=false,checks=0;
 const ac={state:'running',currentTime:1,createBufferSource(){
  const src={...node(),playbackRate:param(),start(at=0){this.at=at;assert(this.buffer);sources.push(this)},stop(){this.stopped=true;this.onended?.()}};
  return src
 },createGain:()=>({...node(),gain:param()}),createBiquadFilter(){const f={...node(),frequency:param(),Q:param()};filters.push(f);return f},
 createStereoPanner(){const p={...node(),pan:param()};pans.push(p);return p},destination:node(),
 createDynamicsCompressor(){return {...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}},
 async decodeAudioData(arr){const id=keys.get(Buffer.from(arr).toString('base64'));assert(id);return {id,length:48000,numberOfChannels:2}}};
 const p=new T.Group(),cam=new T.PerspectiveCamera();
 const env={console,THREE:T,ac:()=>ac,pl:p,cam,document:{hidden:false,addEventListener(n,cb){events[n]=cb},head:{appendChild(e){assert.equal(e.src,'sfx/offline.js')}},
  createElement:()=>({}),getElementById:()=>({classList:{contains:()=>true}})},addEventListener:noop,location:{protocol:local?'file:':'https:'},
  window:null,performance:{now:()=>now},atob,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},
  fetch:async(url)=>{requests.push(url);assert(!local);const b=bank.get(url.slice(4,-4));return {ok:!!b,arrayBuffer:async()=>b}},
  GameSpace:{clear(){checks++;return !block}},H:()=>4,Trails:{distance:()=>19},Battle:{},Rally:{speed:0},Pilot:{},Travel:{boatSpeed:0},
  Spectacle:{sheltered:()=>false},Tides2:{weather:''},TSMeridian:{acoustics:true},competitors:[],gameMode:'competition',
  paused:false,skyd:false,glide:false,zip:false,riding:false,hvx:0,hvz:0,vy:0,k:{},jx:0,jz:0};
 env.window=env;vm.createContext(env);
 const ev=s=>vm.runInContext(s,env);
 ev(read('spatial.js')+read('resonance.js')+read('sound-slots.js'));
 if(local)ev(read('sfx/offline.js'));
 const r=env.Resonance,wa=ev('WorldAudio'),slots=ev('SoundSlots');
 const advance=n=>{now+=n;ac.currentTime+=n/1000;wa.update()};
 await r.warm();assert(!r.stats().bad.length);
 // Trigger live gameplay handlers, not only calls on the mixer.
 Object.assign(env,{sc:new T.Scene(),BUL:[],BOT_SHOTS:[],ads:false,spinHeat:.35,gun:null,bloom:0,pitch:0,
  UP:new T.Vector3(0,1,0),PetTrail:{shot:noop,enemy:noop},Survival:{intercept:()=>false},shake:0,
  botLineClear:()=>true,botShotAssets:()=>({}),getPlayerProjectileAssets:()=>({tpl:new T.Group()})});
 env.GameSpace.contact=()=>null;
 ev(items.slice(start,end)+read('shot-fx.js')+read('echo-flight.js')+read('ballistics.js')+read('aim-view.js')+
    items.slice(items.indexOf('function botFire(b,threat)'),items.indexOf('function updateBotHud()')));
 const kit=ev('IT'),bot={alive:true,active:true,aimTarget:'player',g:new T.Group(),activeSlot:1,hasBlaster:true,mag:[0,10],ammo:{},inv:[0,'pulse']};
 bot.g.position.set(0,0,-4);
 const unique=[];
 for(const k of guns){
  r.stop();advance(300);
  const old=env.BUL.length;
  const dmg=kit[k].dmg;env.shoot(kit[k]);assert.equal(kit[k].dmg,dmg);assert(env.BUL.at(-1).T.dmg>dmg);assert.equal(env.BUL.length-old,kit[k].pel||1);
  assert.equal(sources.at(-1).buffer.id,path(k));assert.equal(r.stats().voices,1);
  bot.shotCd=0;bot.burstPause=0;bot.inv[1]=k;bot.mag[1]=20;
  env.botFire(bot,{kind:'player',visible:true,d:4});assert.equal(bot.mag[1],19);assert.equal(env.BOT_SHOTS.at(-1).T.dmg,dmg);
  assert.equal(sources.at(-1).buffer.id,path(k));assert.equal(r.stats().world,1);
  if(k==='bounce'){
   const old=env.BOT_SHOTS.length;env.advanceBotSalvos(.05);assert.equal(env.BOT_SHOTS.length,old);
   env.advanceBotSalvos(.28);assert.equal(env.BOT_SHOTS.length,old+6);assert.equal(bot.mag[1],19)
  }
  unique.push(k)
 }
 assert.equal(unique.length,13);
 r.stop();advance(250);env.GameSpace.contact=()=>null;
 for(const k of guns){
  r.shot(k);assert.equal(sources.at(-1).buffer.id,path(k));advance(175)
 }
 r.stop();assert.equal(r.stats().voices,0);advance(99);
 const q=new T.Vector3(3,1.35,0);r.shot('split',q);assert.equal(sources.at(-1).buffer.id,'split');
 assert(pans.at(-1).pan.value>.9);
 const filter=filters.at(-1);assert(filter.frequency.value>10000);
 cam.rotation.y=Math.PI;advance(50);assert(pans.at(-1).pan.value<-.9);
 block=true;advance(275);assert(filter.frequency.value<1900);block=false;
 assert(wa.mix('chest_open',q).gain>wa.mix('chest_open',q.clone().multiplyScalar(4)).gain);
 assert.equal(wa.mix('chest_open',new T.Vector3(23,0,0)).gain,0);
 const count=sources.length;
 for(let i=0;i<150;i++)r.shot(guns[i%13],new T.Vector3(110+i,0,0));
 assert.equal(sources.length,count);
 const before=checks;
 for(let i=0;i<150;i++)r.shot(guns[i%13],new T.Vector3(8-i%11,1,1+i%3));
 assert(r.stats().world<=12);assert(checks-before<=3);
 r.play('eliminated');assert.equal(sources.at(-1).buffer.id,'eliminated');
 assert(r.stats().voices<=24);
 r.stop();r.preview('rotor');assert.equal(r.stats().voices,7);r.cancelPreview();assert.equal(r.stats().voices,0);
 r.set('shots',0);r.shot('nova');assert.equal(r.stats().voices,0);
 assert.equal(JSON.parse(store['harbor.resonance.v1']).shots,0);r.set('shots',82);
 env.Travel.swim=true;env.k.KeyW=true;slots.tick();await flush();
 assert(r.stats().loops.includes('swim_loop')&&r.stats().loops.includes('surf'));
 env.Travel.swim=false;env.Travel.mount={type:'boat'};env.Travel.boatSpeed=40;advance(300);slots.tick();await flush();
 assert(r.stats().loops.includes('boat_wake_loop')&&r.stats().loops.includes('boat_engine_loop'));assert(!r.stats().loops.includes('swim_loop'));
 env.Travel.mount=null;env.Rally.active=true;env.Rally.speed=40;env.Rally.wet=.45;env.Tides2.weather='storm';
 advance(300);slots.tick();await flush();assert(r.stats().loops.includes('rain')&&r.stats().loops.includes('car_engine_loop'));
 env.Rally.active=false;env.glide=true;advance(300);slots.tick();await flush();assert(r.stats().loops.includes('glider_wind_loop'));
 env.paused=true;slots.tick();assert.equal(r.stats().loops.length,0);
 env.paused=false;env.glide=false;env.competitors=[{active:true,alive:true,g:new T.Group()}];advance(150);slots.tick();
 env.competitors[0].g.position.x=2.55;advance(170);slots.tick();await flush();assert(sources.some(v=>/^earth/.test(v.buffer.id)&&!v.stopped));
 slots.once('boat_enter');slots.stop();await flush();assert.equal(r.stats().voices,0);
 r.play('hurt');env.document.hidden=true;events.visibilitychange();assert.equal(r.stats().voices,0);
 env.document.hidden=false;env.mutedFX=true;slots.tick();r.play('eliminated');assert.equal(r.stats().voices,0);
 env.mutedFX=false;slots.tick();slots.stop();await flush();assert.equal(r.stats().loops.length,0);
 // Preview controls should all work without starting a match or spending ammunition.
 const tags=[];
 env.Option=class{constructor(title,key){this.title=title;this.key=key}};
 const element=tag=>{
  const inputs={input:{},output:{}};
  const obj={tag,children:[],querySelector:t=>inputs[t],appendChild(n){this.children.push(n)},append(...a){this.children.push(...a)},setAttribute:noop,add(x){this.children.push(x)}};
  tags.push(obj);return obj
 };
 env.document.createElement=element;
 const host=element('host');r.panel({querySelector:id=>id==='#resonance-controls'?host:null});
 assert.equal(host.children.length,4);
 const [select,btn]=host.children[3].children;assert.equal(select.children.length,23);
 for(const id of select.children.map(o=>o.key)){
  select.value=id;select.onchange();btn.onclick();await flush();
  assert(sources.some(v=>!v.stopped&&v.buffer.id===path(id)),id);
  if(id==='bounce')assert.equal(sources.filter(v=>!v.stopped&&v.buffer.id==='spring').length,3);
  r.cancelPreview();assert.equal(r.stats().voices,0)
 }
 const slider=host.children[0].querySelector('input');slider.value='0';slider.oninput();
 assert.equal(JSON.parse(store['harbor.resonance.v1']).shots,0);
 const countMuted=sources.length;r.shot('rotor');assert.equal(sources.length,countMuted);
 slider.value='80';slider.oninput();r.shot('rotor');assert.equal(sources.length,countMuted+1);
 r.stop();advance(300);
 const passStart=checks;
 for(let i=0;i<150;i++)r.pass({v:new T.Vector3(0,0,5)},new T.Vector3(1.4,1.4,.3));
 await flush();assert(checks-passStart<=1);assert.equal(sources.at(-1).buffer.id,'near_miss');
 r.stop();
 assert(!r.stats().bad.length);assert.equal(local,requests.length===0);
 console.log(local?'Offline':'Web',bank.size,'verified MP3s, 13 guns, 150 opponents, cover, yaw, footsteps, vehicle loops, visibility, mute, stale callbacks OK')
}
(async()=>{await run(true);await run(false)})().catch(e=>{console.error(e);process.exitCode=1});
