const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const noop=()=>{},all={},keyHandlers=new Set(),q=[];
let html,raf,finish=0;
function element(){
 return {attrs:{},style:{},classList:{add:noop,remove:noop},setAttribute(k,v){this.attrs[k]=v},
 querySelector(sel){return all[sel.slice(1)]??=element()},appendChild(o){q.push(o)},remove(){this.gone=true},
 set innerHTML(mark){if(mark.includes('viewBox'))html=mark}}
}
const env={THREE:require('../three.js'),Audio:class {constructor(){this.paused=true;env.track=this}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}},
document:{createElement:element,createElementNS:element,body:{appendChild:noop},addEventListener:noop,removeEventListener:noop},
paused:false,Battle:{},window:null,performance:{now:()=>0},requestAnimationFrame:cb=>{raf=cb;return 1},cancelAnimationFrame:noop,
addEventListener:(k,f)=>keyHandlers.add(f),removeEventListener:(k,f)=>keyHandlers.delete(f)};
env.window=env; const S=vm.runInNewContext(fs.readFileSync(__dirname+'/../reveal.js','utf-8')+';PrizeShow',env);
const attr=o=>Object.entries(o.attrs).map(([a,b])=>a+'="'+String(b).replaceAll('NaN','BAD')+'"').join(' ');
S.play(()=>finish++,true);assert(!env.track.muted);
raf(1670);assert(env.rewardDucking<.1);
raf(2350);assert(+all['pr-rose'].attrs.opacity>.9);
raf(3130);assert.equal(+all['pr-laurels'].attrs.opacity,1);
assert(!S.choosing);raf(3280);assert(S.choosing);
raf(5750);assert(S.active&&env.rewardDucking===1);
assert.equal(+all['pr-token'].attrs.opacity,1);
env.mutedFX=true;S.sync();assert(env.track.muted);env.mutedFX=false;S.sync();
for(const f of keyHandlers)f({code:'Space',preventDefault:noop,stopImmediatePropagation:noop});
assert(!S.active);assert.equal(finish,1);assert(!env.track.paused);
S.play(()=>finish++);raf(4700);assert(!S.active&&finish===2&&env.rewardDucking===1);
S.play();S.cancel();assert(env.track.paused&&!S.active);
const bay=fs.readFileSync(__dirname+'/../bay.js','utf8'),section=bay.slice(bay.indexOf('let music=read('),bay.indexOf('function suspend()'));
for(const level of [undefined,0,22,67,100]){
 const c={Audio:env.Audio,window:{},read:k=>k==='matchVolume'?level:'1'};
 const [a,b]=vm.runInNewContext(section+';applyMusicVolume();tracks',c);
 const expected=(level??22)*.004;
 assert(Math.abs(a.volume-expected)<1e-8);assert.equal(b.volume,0);
 c.window.rewardDucking=.08;vm.runInNewContext('applyMusicVolume()',c);assert(Math.abs(a.volume-expected*.08)<1e-8);
 a.duration=120;a.currentTime=115.75;c.window.rewardDucking=1;
 vm.runInNewContext('crossing=true;applyMusicVolume()',c);
 assert(Math.abs(Math.hypot(a.volume,b.volume)-expected)<1e-8)
}
console.log('Echo: reveal, pause-free choice, preserved audio tail, replay, mute, default and saved music levels, crossfade OK')
