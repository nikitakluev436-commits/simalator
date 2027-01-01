// Resonance · shared game audio. No new AudioContext per scene, no gameplay RNG.
window.Resonance=(()=>{
 'use strict';
 const local=location.protocol==='file:',clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const guns=['blaster','pulse','rotor','bounce','split','arc','disc','nova','petal','volt','shot','snip','rock'];
 const aliases={shot:'shotgun',snip:'sniper',rock:'rocket',launch:'launch_pad',land:'land_hard',build_wall:'build',
  car_enter:'car_door',car_exit:'car_door',car_hit_bush:'bush_break',break:'shield_break',leap:'mantle',dash:'slide',token_found:'found'};
 const tune={blaster:.78,pulse:.46,rotor:.4,snip:.82,shot:.82,arc:.81,rock:.82,disc:.62,petal:.8,nova:.64,bounce:.72,split:.68,volt:.58,
  near_miss:.31,fork:.36,spring:.44,charge:.28,catch:.44,glass:.83,ui:.35,hurt:.54,enemy_hit:.55,slide:.44,equip:.46,empty:.53,
  mantle:.42,swing:.36,eliminated:1.22,car_crash:.8,shield_break:.77,explosion:.81,match_found:1.06,chest_open:1,glider_open:1};
 const delays={hit_earth:106,hit_water:126,hit_wood:75,hit_metal:76,shield_tap:97,near_miss:230,spring:65,enemy_hit:60,enemy_die:90,hurt:135,shield_break:145,glass:68,ui:42,coin:100,charge:92,catch:85,fork:80,explosion:85,car_crash:160,pickaxe_hit:75,slide:220,mantle:205,thunder:1400,animal:520,water_enter:400,water_exit:300};
 const ambience=new Set(['tornado_loop','ice_loop','forest','rain','surf','glider_wind_loop','boat_wake_loop','swim_loop','hover_loop','lava_loop']);
 const urgent=new Set(['eliminated','enemy_die','hurt','shield_break','place_1','place_2','place_3','found','chest_open','match_found']);
 const voices=new Set(),beds=new Map(),stamp=new Map(),buffers=new Map(),pending=new Map(),bad=new Set();
 const preference={shots:82,fx:86,air:68};
 try{const data=JSON.parse(localStorage.getItem('harbor.resonance.v1'));for(const k in preference)if(Number.isFinite(data?.[k]))preference[k]=clamp(data[k],0,100)}catch{}
 const levels={},maxBytes=39*1024*1024;
 let ctx,out,comp,bytes=0,bank=null,resolveBank,epoch=0,spaceEpoch=0,serial=0,unlocking=false;
 let duck=-1,lastSpace=-1,budget=0,previous=0,view=null,nextPass=0;
 const localReady=new Promise(r=>resolveBank=r);
 function install(b){bank=b;resolveBank()}
 function key(n){return aliases[n]||n}
 function init(){
  if(ctx)return ctx;
  try{
   const c=ac();if(!c||!c.createBufferSource||!c.decodeAudioData)return null;
   out=c.createGain();out.gain.value=.9*(window.sfxLevel??.65);
   if(c.createDynamicsCompressor){
    comp=c.createDynamicsCompressor();comp.threshold.value=-11;comp.knee.value=8;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18;
    out.connect(comp);comp.connect(c.destination)
   }else out.connect(c.destination);
   for(const group of Object.keys(preference)){
    const g=c.createGain();levels[group]=g;g.gain.value=preference[group]*.01;g.connect(out)
   }
   ctx=c;return c
  }catch{return null}
 }
 function unlock(){
  if(window.mutedFX||document.hidden)return;
  const c=init();if(!c)return;
  if(c.state==='suspended'||c.state==='interrupted')c.resume()?.catch(()=>{});
  if(!unlocking){unlocking=true;warm()}
 }
 function unpack(s){
  const bin=atob(s),v=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)v[i]=bin.charCodeAt(i);
  return v.buffer
 }
 async function read(n){
  const c=init();if(!c)return null;
  let data;
  if(local){await localReady;if(!bank?.[n])throw Error('missing offline audio');data=unpack(bank[n])}
  else{
   const r=await fetch('sfx/'+n+'.mp3');if(!r.ok)throw Error('missing MP3');
   data=await r.arrayBuffer()
  }
  const b=await c.decodeAudioData(data);
  const size=b.length*b.numberOfChannels*4;
  while(bytes+size>maxBytes&&buffers.size){
   const id=buffers.keys().next().value,old=buffers.get(id);
   buffers.delete(id);bytes-=old.length*old.numberOfChannels*4
  }
  bytes+=size;buffers.set(n,b);return b
 }
 function load(n){
  if(buffers.has(n)){
   const b=buffers.get(n);buffers.delete(n);buffers.set(n,b);return Promise.resolve(b)
  }
  if(bad.has(n))return Promise.resolve(null);
  if(!pending.has(n)){
   const task=read(n).catch(()=>{
    bad.add(n);
    if(!local)setTimeout(()=>bad.delete(n),12000);
    return null
   }).finally(()=>pending.delete(n));pending.set(n,task)
  }
  return pending.get(n)
 }
 let warming;
 function warm(){
  if(warming)return warming;
  if(window.mutedFX||!init())return Promise.resolve([]);
  const queue=['ui','dive','match_found','glider_wind_loop','glider_open','land_hard','chest_open','pickup','swing','pickaxe_hit','jump','hurt','enemy_hit','enemy_die','eliminated','shield_break','equip','reload','seat','explosion',...guns.map(key)];
  for(const s of ['earth','board','road','sand','snow','water'])for(let j=0;j<3;j++)queue.push(s+j);
  const fetchNext=async()=>{while(queue.length)await load(queue.shift())};
  return warming=Promise.all([fetchNext(),fetchNext(),fetchNext()])
 }
 function drop(v,fade=.024){
  if(v.dead)return;
  v.dead=true;voices.delete(v);if(beds.get(v.name)===v)beds.delete(v.name);
  const t=ctx.currentTime;
  try{v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,Math.max(.002,fade*.24));v.src.stop(t+fade)}catch{}
 }
 function stop(){
  epoch++;spaceEpoch++;stamp.clear();previous=nextPass=0;budget=0;lastSpace=-1;view=null;
  for(const v of voices)drop(v,.016);
  for(const v of beds.values())if(v.src)drop(v,.022);
  beds.clear();nearby.clear()
 }
 function clearSpace(){spaceEpoch++;for(const v of voices)if(v.pos)drop(v)}
 function make(b,name,group,opts){
  const src=ctx.createBufferSource(),g=ctx.createGain(),nodes=[src,g];src.buffer=b;
  let end=src,pan=null,f=null;
  if(opts.pos){
   f=ctx.createBiquadFilter();nodes.push(f);
   f.type='lowpass';f.Q.value=-2;f.channelCountMode='explicit';f.channelCount=1;
   end.connect(f);end=f
  }
  if((opts.pos||opts.pan)&&ctx.createStereoPanner){
   pan=ctx.createStereoPanner();pan.pan.value=clamp(opts.pan||0,-1,1);nodes.push(pan);end.connect(pan);end=pan
  }
  end.connect(g);g.connect(levels[group]);
  const v={name,src,g,pan,f,group,dead:false};
  src.onended=()=>{voices.delete(v);if(beds.get(name)===v)beds.delete(name);for(const n of nodes)n.disconnect()};
  return v
 }
 function locate(v,m,first){
  if(!m.gain){drop(v);return}
  const t=ctx.currentTime;
  if(budget>0&&m.d>2.6&&m.d<43&&t>=v.nextCheck){
   budget--;v.nextCheck=t+.21;
   try{v.block=WorldAudio.blocked(v.pos)}catch{v.block=false}
  }
  const set=(param,k)=>{if(first)param.value=k;else param.setTargetAtTime(k,t,.032)};
  if(v.pan)set(v.pan.pan,m.pan);
  set(v.f.frequency,v.block?Math.min(1650,m.hz):m.hz);
  set(v.g.gain,v.vol*m.gain*(v.block?.46:1))
 }
 function spatial(){
  if(!ctx||ctx.currentTime-lastSpace<.033)return;
  lastSpace=ctx.currentTime;budget=3;
  for(const v of voices)if(v.pos)locate(v,WorldAudio.mix(v.range,v.pos),false)
 }
 function room(weight,remote){
  let count=0,weak=null;
  for(const v of voices){
   if(v.pos)count++;
   if((!remote||v.pos)&&(!weak||weak.weight>v.weight))weak=v
  }
  if(voices.size<24&&(!remote||count<12))return true;
  if(!weak||weak.weight>weight)return false;
  drop(weak,.014);return true
 }
 function play(raw,vol=.7,opt={}){
  if(window.mutedFX||document.hidden||!(vol>0))return;
  const name=key(raw),group=opt.group||(guns.includes(raw)?'shots':['thunder','surfacing','supply_drop','meteor_hit','meteor_fall','ice_crack'].includes(raw)?'air':'fx');
  if(!preference[group])return;
  if(name==='jump'||name==='land_hard'||name==='slide'||name==='splash'||name==='water_enter'||name==='water_exit'||name==='mantle')vol*=.63;
  const p=opt.pos,range=opt.range||name;
  const m=p?WorldAudio.mix(range,p):null;
  const pos=m?.gain?{x:p.x,y:p.y??0,z:p.z}:null;
  if(m&&m.gain*vol<.004||!init())return;
  const now=performance.now(),id=epoch,world=spaceEpoch;
  const bucket=(pos?'world:':'self:')+name;
  const minGap=delays[name]??(pos?32:guns.includes(raw)?12:49);
  const last=stamp.get(bucket);
  if(last&&now-last.time<minGap&&(!pos||m.gain<last.gain*1.75)&&!opt.preview&&name!=='bell')return;
  if(!opt.preview)stamp.set(bucket,{time:now,gain:m?.gain||1});
  const jitter=opt.fixed||name==='chest_open'||name==='glider_open'?1:1+([0,.023,-.017,.011,-.024,.016,-.007][serial++%7]);
  function start(b){
   if(epoch!==id||pos&&world!==spaceEpoch||document.hidden||window.mutedFX||!preference[group])return;
   if(!b){opt.fallback?.();return}
   if(!opt.preview&&!urgent.has(name)&&performance.now()-now>(group==='shots'?230:700))return;
   if(opt.preview&&opt.preview!==previewSerial)return;
   const gain=clamp(vol*(tune[raw]??.78),0,1.1),weight=(opt.preview?6:urgent.has(name)?4:pos?0:group==='shots'?2:1)+gain*(m?.gain??1);
   if(!room(weight,!!pos))return;
   const v=make(b,name,group,opt);
   Object.assign(v,{weight,pos,range,vol:gain,block:false,nextCheck:0,preview:!!opt.preview});
   if(pos)locate(v,m,true);else v.g.gain.value=gain;
   v.src.playbackRate.value=clamp((opt.rate||1)*jitter,.36,3.7);
   voices.add(v);
   v.src.start(ctx.currentTime+(opt.delay||0))
  }
  if(buffers.has(name)){
   const b=buffers.get(name);buffers.delete(name);buffers.set(name,b);start(b)
  }else load(name).then(start)
 }
 function loop(raw,on,vol,rate=1){
  const name=key(raw),group=ambience.has(name)?'air':'fx',v=beds.get(name);
  if(!on||!(vol>.001)||window.mutedFX||document.hidden||!preference[group]){
   if(v?.src)drop(v,.24);else if(v)beds.delete(name);
   return
  }
  if(v){
   if(!v.src){v.vol=vol;v.rate=rate;return}
   if(Math.abs(v.vol-vol)>.002){v.g.gain.setTargetAtTime(vol,ctx.currentTime,.15);v.vol=vol}
   if(Math.abs(v.rate-rate)>.008){v.src.playbackRate.setTargetAtTime(rate,ctx.currentTime,.08);v.rate=rate}
   return
  }
  if(bad.has(name)||!init())return;
  const task={vol,rate};beds.set(name,task);
  load(name).then(b=>{
   if(beds.get(name)!==task)return;
   if(!b||window.mutedFX||document.hidden||!preference[group]){beds.delete(name);return}
   const node=make(b,name,group,{});beds.set(name,node);
   node.vol=task.vol;node.rate=task.rate;node.g.gain.value=0;
   node.g.gain.setTargetAtTime(task.vol,ctx.currentTime,.12);
   node.src.loop=true;node.src.playbackRate.value=task.rate;node.src.start()
  })
 }
 const nearby=new Map(),stride={};
 function step(type,pan=0,scale=1,pos=null){
  if(!window.TSMeridian?.acoustics)return;
  if(['earth','board','sand','snow','road','water'].includes(type)){
   const lane=(pos?'world':'player')+type,j=stride[lane]=((stride[lane]??-1)+1)%3;
   return play(type+j,(pos?.158:type==='water'?.072:type==='earth'?.104:.07)*scale,{pan,pos,range:'foot'})
  }
  play(type,.68*scale,{pan})
 }
 function footsteps(p){
  for(const [b,q] of nearby)if(!b.active||!b.alive||b.car||!b.g||b.g.position.distanceToSquared(p)>289)nearby.delete(b);
  for(const b of competitors){
   if(!b.active||!b.alive||b.state==='dropping'||b.car||!b.g)continue;
   const v=b.g.position;if(v.distanceToSquared(p)>256)continue;
   let q=nearby.get(b);
   if(!q){nearby.set(b,{x:v.x,z:v.z,d:0});continue}
   const delta=Math.hypot(v.x-q.x,v.z-q.z);q.x=v.x;q.z=v.z;
   if(delta>3.5){q.d=0;continue}
   q.d+=delta;
   if(q.d>2.2){
    q.d=0;
    const h=H(v.x,v.z);
    if(v.y-h>12)continue;
    const surface=v.y<-.02?'water':v.y-h>.5?'board':Trails.distance(v.x,v.z)<5.9?'road':h>39||v.z< -436?'snow':h<2.2||v.z>398?'sand':'earth';
    step(surface,0,1,v)
   }
  }
 }
 let nextBed=0,nextWalk=0,hover=0,rev=.83;
 function tick(live){
  if(document.hidden||window.mutedFX){if(voices.size||beds.size||pending.size)stop();return}
  const time=performance.now();
  if(ctx){
   const focus=.37+.63*clamp(window.rewardDucking??1);
   const mix=focus*(window.sfxLevel??.65);if(duck!==mix){duck=mix;out.gain.setTargetAtTime(.9*mix,ctx.currentTime,.04)}
  }
  if(!live){
   if(previous){for(const [n] of beds)loop(n,false);nearby.clear();previous=nextBed=nextWalk=hover=0;view=null}
   return
  }
  const p=pl.position;
  if(!previous||time>=nextBed){
   previous=1;nextBed=time+225;
   const sky=!!(glide||riding||skyd||Pilot.active);
   const inside=!sky&&Spectacle.sheltered(p);
   const h=sky?0:H(p.x,p.z),wet=Travel.swim||Travel.mount?.type==='boat';
   let shore=wet?1:0;
   if(!sky&&!wet&&h<11){
    const low=Math.min(h,H(p.x+13,p.z),H(p.x-13,p.z),H(p.x,p.z+13),H(p.x,p.z-13));
    shore=clamp((3-low)/5)
   }
   const storm=Tides2.weather==='storm',wild=clamp((37-h)/10)*clamp((400-p.z)/45)*clamp((p.z+455)/55);
   const dry=sky?0:inside?.24:1;
   loop('surf',shore>0,.089*shore*dry);
   loop('forest',!wet,.059*wild*dry*(1-shore)*(storm?.16:1));
   loop('rain',storm,(sky?.045:inside?.055:.124));
   view={inside,shore,storm};
  }
  if(time>=nextWalk){
   nextWalk=time+86;
   if(!riding&&!skyd&&!glide&&!Rally.active&&!Pilot.active&&gameMode==='competition'&&window.TSMeridian?.acoustics)footsteps(p);
   else nearby.clear()
  }
  loop('hover_loop',hover>.001||Pilot.active,Math.min(.17,Math.max(hover,Pilot.active?.098:0)),rev);hover=0;
 }
 function pass(q,p){
  if(q.audiblePass||window.mutedFX||Battle.watching||Battle.ended)return;
  const v=pl.position,dx=p.x-v.x,dy=p.y-v.y-1.4,dz=p.z-v.z;
  if(Math.abs(dx)>3||Math.abs(dz)>3||Math.abs(dy)>2.3)return;
  const l=dx*dx+dy*dy+dz*dz;
  if(l<1.23||l>9||dx*q.v.x+dy*q.v.y+dz*q.v.z<0)return;
  q.audiblePass=true;
  const now=performance.now();if(now<nextPass)return;
  nextPass=now+65;
  if(!WorldAudio.blocked(p))play('near_miss',.53,{pos:p})
 }
 function hum(level,rate){if(level>hover){hover=level;rev=clamp(rate,.53,1.76)}}
 function set(group,value){
  if(!(group in preference)||!Number.isFinite(value))return;
  preference[group]=clamp(value,0,100);
  if(ctx)levels[group].gain.setTargetAtTime(preference[group]*.01,ctx.currentTime,.025);
  try{localStorage.setItem('harbor.resonance.v1',JSON.stringify(preference))}catch{}
 }
 let previewSerial=0;
 function cancelPreview(){previewSerial++;for(const v of voices)if(v.preview)drop(v,.032)}
 function preview(raw){
  cancelPreview();unlock();
  const opt={preview:previewSerial,group:ambience.has(raw)?'air':guns.includes(raw)?'shots':'fx',fixed:true};
  const repeat=raw==='pulse'?3:raw==='rotor'?7:1;
  for(let i=0;i<repeat;i++)play(raw,ambience.has(raw)?.3:.8,{...opt,delay:i*.09,rate:raw==='rotor'?.85+.055*i:1})
  if(raw==='bounce')for(let i=0;i<3;i++)play('spring',.45,{...opt,delay:.24+i*.19,rate:.86+.14*i,pan:i%2?.53:-.53});
  if(raw==='split')play('fork',.48,{...opt,delay:.18});
  if(raw==='disc'){
   play('catch',.34,{...opt,delay:.27});
   play('return_disc',.54,{...opt,delay:.55})
  }
  if(raw==='nova'){play('charge',.51,{...opt,delay:.27});play('collapse',.48,{...opt,delay:1})}
 }
 function panel(el){
  const host=el.querySelector('#resonance-controls');if(!host)return;
  const names={shots:'Оружие',fx:'Эффекты',air:'Окружение'};
  for(const k in names){
   const label=document.createElement('label');
   label.innerHTML='<span>'+names[k]+'</span><input type="range" min="0" max="100" value="'+preference[k]+'"><output>'+preference[k]+'%</output>';
   const slider=label.querySelector('input');slider.oninput=()=>{set(k,+slider.value);label.querySelector('output').textContent=slider.value+'%'};
   host.appendChild(label)
  }
  const line=document.createElement('div'),select=document.createElement('select'),btn=document.createElement('button');
  select.setAttribute('aria-label','Выбери звук для прослушивания');
  const list={};for(const k of guns)list[k]=IT[k].n;
  Object.assign(list,{reload:'Перезарядка',shield_break:'Разбитый щит',eliminated:'Выбывание',chest_open:'Сундук',water_enter:'Прыжок в воду',glider_open:'Дельтаплан',car_boost:'Ускорение',surf:'Прибой',forest:'Лес',rain:'Дождь'});
  for(const k in list)select.add(new Option(list[k],k));
  btn.type='button';btn.id='sound-test';btn.textContent='▶  Слушать';
  btn.onclick=()=>{
   if(window.mutedFX){btn.textContent='Включи звуки';return}
   const selected=select.value,group=ambience.has(selected)?'air':guns.includes(selected)?'shots':'fx';
   btn.textContent=preference[group]?'▶  Слушать':'Громкость 0%';
   preview(selected)
  };
  select.onchange=()=>{btn.textContent='▶  Слушать';cancelPreview()};
  line.append(select,btn);host.append(line);
  function close(e){
   if(host.isConnected&&host.contains(e.target)&&e.key!=='Escape')return;
   cancelPreview();
   if(host.isConnected&&el.contains(e.target)&&e.key!=='Escape')return;
   for(const evt of ['pointerdown','keydown'])document.removeEventListener(evt,close,true)
  }
  for(const evt of ['pointerdown','keydown'])document.addEventListener(evt,close,true)
 }
 function shot(t,pos=null,rate=1,level=1){play(t,(pos?.7:.8)*level,{pos,rate,group:'shots'})}
 function effects(key,p,pitch){
  play(key,key==='collapse'?.86:.57,{pos:p,rate:pitch,group:'shots'})
 }
 for(const ev of ['pointerdown','keydown','touchend'])document.addEventListener(ev,unlock,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(!window.Intermission?.held&&ctx?.state==='suspended')ctx.resume()?.catch(()=>{})});
 window.addEventListener('pagehide',stop);
 if(local){
  const script=document.createElement('script');script.src='sfx/offline.js';
  script.onerror=()=>install({});document.head.appendChild(script)
 }
 return {play,install,step,shot,effects,stop,clearSpace,spatial,tick,loop,pass,hum,warm,unlock,set,panel,preview,cancelPreview,
  get ambient(){return preference.air*.01},get fx(){return preference.fx*.01},
  stats(){return {voices:voices.size,world:[...voices].filter(v=>v.pos).length,loops:[...beds.keys()],bad:[...bad],pending:pending.size,bytes,view}}}
})();
