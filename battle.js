// Match rules, the storm and non-damaging shield supplies.
const Battle=(()=>{
 const waits=[42,35,29,24,19,15,12,9],dur=[65,57,49,42,35,29,23,18],radii=[850,540,330,185,90,32,8,0];
 let phase=0,clock=0,timer=0,shrinking=false,ended=false,damageClock=0,wall=null,hud=null,result=null;
 let center={x:0,z:0},from={x:0,z:0,r:1250},to={x:0,z:0,r:1250},radius=1250,targets=[];
 let watching=false,target=null,bar,transition=null,resultTimer=0;
 function ui(){
  if(hud)return;
  hud=document.createElement('div');hud.id='stormHud';document.body.append(hud);
  result=document.createElement('div');result.id='matchResult';result.className='hide';
  result.innerHTML='<div class="result-rays" aria-hidden="true"></div><div class="result-confetti" aria-hidden="true"></div><main class="result-panel"><section class="result-hero"><div class="result-hero-top"><div class="result-kicker"></div><div class="result-badge" aria-hidden="true"></div></div><div class="result-rank"><h1></h1><span class="result-place-label"></span></div><div class="result-hero-foot"><span class="result-stamp">ТОКЕН · ОСТРОВ</span><span class="result-hero-note">ИТОГ МАТЧА</span></div></section><section class="result-report" aria-label="Итоги матча"><header class="result-report-head"><span>ТВОЯ ВЫСАДКА</span><h2>Результаты матча</h2></header><div class="result-stats"></div><div class="result-extra"><span>Время на острове</span><b></b><small></small></div></section><div class="result-actions"><button class="result-chart" hidden>Маршрут</button><button class="result-watch">Наблюдать</button><button class="result-replay">Новый матч</button><button class="result-port">В порт</button></div></main>';
  const confetti=result.querySelector('.result-confetti');
  for(let i=0;i<60;i++){
   const p=document.createElement('i');
   p.style.cssText='--x:'+((i*37.7)%100)+'%;--delay:'+((i*0.073)%2.3)+'s;--duration:'+(2.8+(i%7)*.25)+'s;--drift:'+((i%2?1:-1)*(30+i%6*18))+'px;--color:'+['#ffdc66','#fff3aa','#62e7ef','#f88bd3'][i%4];
   confetti.append(p)
  }
  document.body.append(result);
  transition=document.createElement('div');transition.id='eliminationScene';transition.className='hide';
  transition.setAttribute('aria-live','polite');
  transition.innerHTML='<div class="elim-vignette"></div><div class="elim-flare"></div><div class="elim-ring"></div><div class="elim-orb"><i></i><i></i><i></i><i></i></div><div class="elim-caption"><small>МАТЧ ОКОНЧЕН</small><strong>ПОРАЖЕНИЕ</strong><span></span></div>';
  const actions=document.createElement('div');actions.className='curtainActions';
  actions.innerHTML='<button>Новый матч</button><button>В порт</button>';
  transition.append(actions);document.body.append(transition);
  for(const [i,selector] of ['.result-replay','.result-port'].entries())actions.children[i].onclick=()=>{
   if(!ended||transition.classList.contains('hide'))return;
   Curtain.cancel();transition.classList.add('hide');document.body.classList.remove('elimination-active');
   Finale.summary(result);result.querySelector(selector).click()
  };
  bar=document.createElement('div');bar.id='watchBar';bar.hidden=true;
  bar.innerHTML='<button aria-label="Предыдущий">◀</button><span></span><button aria-label="Следующий">▶</button><button>Итоги</button>';document.body.append(bar);
  bar.children[0].onclick=()=>follow(-1);bar.children[2].onclick=()=>follow(1);bar.children[3].onclick=()=>stopWatch(false);
  result.querySelector('.result-watch').onclick=()=>{
   if(watching||!ended)return;
   watching=true;paused=ended=riding=false;pl.visible=false;bar.hidden=hud.hidden=false;wall.visible=true;hide();
   document.body.classList.add('observing');AtlasMenu.close();
   for(const b of competitors){b.cachedThreat=null;if(b.targetMemory?.kind==='player')b.targetMemory=null;b.think=0}
   cam.fov=60;cam.updateProjectionMatrix();
   follow(1)
  };
  result.querySelector('.result-replay').onclick=()=>{if(Plunder.d.unseen)return Finale.port();queueRace(gameMode,()=>start(gameMode))};
  result.querySelector('.result-port').onclick=()=>Finale.port();
 }
 function clearWatch(){
  watching=false;target=null;bar.hidden=true;document.body.classList.remove('observing')
 }
 function stopWatch(final){
  if(final){
   const last=competitors.find(b=>b.alive);
   result.querySelector('.result-kicker').textContent=last?'ПОБЕДИЛ '+BOT_LABELS[last.id-1]:'ШТОРМ ЗАВЕРШИЛ МАТЧ';
   result.querySelector('.result-watch').hidden=true
  }
  Caldera.hide();clearWatch();ended=paused=true;hud.hidden=true;wall.visible=false;Finale.summary(result)
 }
 function follow(dir){
  const active=competitors.filter(b=>b.alive&&b.active);
  if(!active.length){const b=competitors.find(b=>b.alive);if(!b)return stopWatch(true);beginBotDrop(b);active.push(b)}
  const i=active.indexOf(target);target=active[i<0?0:(i+dir+active.length)%active.length]
 }
 function spectateFrame(dt,n){
  if(!target?.alive)follow(1);if(!watching)return;
  step(dt);if(!watching)return;
  if(BUS?.on){
   BUS.t+=dt*38;BUS.p.copy(BUS.a).addScaledVector(BUS.d,BUS.t);BUS.p.y=240;
   BUS.g.position.copy(BUS.p);BUS.prop.rotation.z+=dt*9;
   if(BUS.t>BUS.len+120)BUS.on=false;BUS.g.visible=BUS.on&&BUS.p.distanceToSquared(target.g.position)<50000
  }
  updateCompetitors(dt);updateBotShots(dt);
  if(!target.alive)follow(1);if(!watching)return;
  for(const f of FOES)f.g.visible=!f.dead&&f.g.position.distanceToSquared(target.g.position)<28900;
  const p=BotMotion.position(target),a=target.g.rotation.y,d=target.car?11:6;
  const x=p.x-Math.sin(a)*d,z=p.z-Math.cos(a)*d;
  cam.position.set(x,Math.max(H(x,z)+.5,p.y+3.4),z);const eye=p.clone();eye.y+=1.2;cam.lookAt(eye);Districts.cameraAvoid(cam,eye);
  const caption=BOT_LABELS[target.id-1]+' · '+Math.ceil(target.hp)+' ♥ · Соперники '+MatchDisplay.count(competitors.filter(b=>b.alive).length);
  if(bar.children[1].textContent!==caption)bar.children[1].textContent=caption;
  Travel.transit(dt,p);for(const c of Rally.cars)c.visible=c.position.distanceToSquared(p)<44100;
  DrawRanges.update(cam);
  for(const [m,b] of sectors)m.visible=b.distanceToPoint(cam.position)<(window.gameQuality?.()==="high"?2250:DrawRanges.sectors);
  Districts.tick(cam);FrontierWorld.tick(cam,dt);if(typeof Crossroads!=="undefined")Crossroads.view(cam);Meadow.tick(cam.position);LivingColor.tick(cam.position,dt);HarborWorld.tick(cam.position);streamChests(cam,dt);
  FieldLoot.step(p,dt,n,false);
  dl.position.set(p.x+30,p.y+60,p.z+20);dl.target.position.copy(p);
  sky.position.copy(cam.position);WorldAudio.update();BotMotion.render(()=>{Solstice.contact(cam,null,Rally.cars,competitors);ren.render(sc,cam)})
 }
 function plan(){
  let x=0,z=0,r=1250;targets=[];
  for(const next of radii){
   let u=x,v=z;
   for(let i=0;i<120;i++){
    const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*(r-next)*.75,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;
    if(H(xx,zz)>2&&Math.abs(xx)<1150&&Math.abs(zz)<760){u=xx;v=zz;break}
   }
   targets.push({x:u,z:v,r:next});x=u;z=v;r=next
  }
 }
 // The field follows the true circle. Alpha compositing keeps clouds, loot
 // beams and ship silhouettes legible through both sides of the cylinder.
 function makeWall(){
  if(wall)return;
  const T=THREE;
  const m=new T.ShaderMaterial({
   uniforms:{phaseTime:{value:0},stormRadius:{value:radius},nightLight:Solstice.night},
   transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:`varying vec3 surf;
    varying vec2 tex;
    void main(){
     surf=(modelMatrix*vec4(position,1.)).xyz;tex=uv;
     gl_Position=projectionMatrix*viewMatrix*vec4(surf,1.);
    }`,
   fragmentShader:`varying vec3 surf;
    varying vec2 tex;
    uniform float phaseTime,stormRadius,nightLight;
    void main(){
     float t=phaseTime;
     vec2 st=surf.xz;
     float d=length(cameraPosition-surf);
     float fade=smoothstep(14.,140.,d);
     float wave=sin(dot(st,vec2(.039,-.061))+t*.42)+.62*cos(st.y*.081+t*.52);
     float height=surf.y;
     float veil=1.-smoothstep(83.,178.,height+12.*wave);
     float top=1.-smoothstep(130.,182.,height);
     float lower=1.-smoothstep(2.,48.,height);
     float highWave=sin(height*.23+.6*wave-t*1.65);
     float curve=abs(height-3.2-wave*.77);
     float strip=1.-smoothstep(.16,.88,curve);
     float a=tex.x*6.2831853;
     float field=sin(a*13.+t*.36)+.57*sin(a*21.-t*.52+height*.046);
     float polar=smoothstep(.02,1.53,field+.23*wave);
     float pulse=smoothstep(.94,1.,highWave);
     float bands=max(8.,stormRadius*.57);
     float u=tex.x*floor(bands)+height*.053+.135*t;
     vec2 marks2=abs(fract(vec2(u,u+tex.x))-.5);
     marks2=1.-smoothstep(vec2(.016),vec2(.046),marks2);
     float marks=mix(marks2.x,marks2.y,smoothstep(.19,.81,fract(bands)))*(1.-fade);
     float range=1.-smoothstep(380.,1160.,d);
     vec3 indigo=mix(vec3(.295,.22,.745),vec3(.39,.25,.85),nightLight);
     vec3 ice=vec3(.22,.81,1.);
     vec3 c=mix(indigo,ice,.12+.42*polar+.25*lower);
     c=mix(c,vec3(.9,.93,1.),min(1.,.76*strip+.63*marks+.19*pulse));
     float alpha=veil*(.143+.109*polar+.074*lower+.052*pulse)+.41*strip+.14*marks;
     alpha*=top*mix(.24,1.,range)*mix(.56,1.,smoothstep(1.,12.,stormRadius));
     gl_FragColor=vec4(c,alpha);
    }`
  });
  wall=new T.Mesh(new T.CylinderGeometry(1,1,1,192,1,true),m);wall.renderOrder=3;sc.add(wall)
 }
 function reset(){
  KillLog.reset();Caldera.reset();ui();clearWatch();ended=false;phase=0;clock=timer=damageClock=0;shrinking=false;radius=1250;center={x:0,z:0};
  from={x:0,z:0,r:1250};to={...from};plan();hide();Survival.reset();makeWall();
  wall.visible=gameMode==='competition';hud.hidden=gameMode!=='competition';paintWall()
 }
 function paintWall(){
  if(!wall)return;wall.position.set(center.x,72,center.z);wall.scale.set(Math.max(.01,radius),220,Math.max(.01,radius));
  wall.material.uniforms.stormRadius.value=radius;
  wall.material.uniforms.phaseTime.value=window.TSMeridian?.calm?0:clock
 }
 function hide(){globalThis.Curtain?.cancel();Finale.clear();clearTimeout(resultTimer);document.body.classList.remove('elimination-active');if(transition)transition.classList.add('hide');if(result)result.classList.add('hide')}
 function leave(){KillLog.reset();Caldera.reset();PrizeShow.cancel();TokenBeacon.clear();found=false;Spectacle.clear();window.MatchMusic?.port();SoundSlots.stop();WorldAudio.clear();if(bar)clearWatch();AtlasMenu.close();Travel.reset();hide();if(hud)hud.hidden=true;if(wall)wall.visible=false;ended=true}
 function outside(x,z,margin=0){return Math.hypot(x-center.x,z-center.z)>radius-margin}
 function step(dt){
  if(ended||paused)return;Survival.step(dt);Tides2.step(dt,watching?target.g.position:pl.position);if(!watching)Logbook.tick(dt);
  if(gameMode!=='competition')return;
  clock+=dt;timer+=dt;
  if(phase<radii.length){
   if(!shrinking&&timer>=waits[phase]){
    timer=0;shrinking=true;from={...center,r:radius};to=targets[phase]
   }else if(shrinking){
    const t=Math.min(1,timer/dur[phase]);center.x=from.x+(to.x-from.x)*t;center.z=from.z+(to.z-from.z)*t;radius=from.r+(to.r-from.r)*t;
    if(t>=1){phase++;timer=0;shrinking=false}
   }
  }
  Caldera.tick(dt,{...center,r:radius},targets[phase]||center);if(ended)return;
  paintWall();
  const left=phase<radii.length?Math.max(0,(shrinking?dur[phase]:waits[phase])-timer):0;
  const mm=Math.floor(Math.ceil(left)/60),ss=String(Math.ceil(left)%60).padStart(2,'0'),danger=watching?outside(target.g.position.x,target.g.position.z):outside(pl.position.x,pl.position.z);
  const zoneText=(danger?'Вне зоны':phase>=radii.length?'Финал':shrinking?'Сужение':'До сужения')+'  '+mm+':'+ss;
  if(hud.textContent!==zoneText)hud.textContent=zoneText;
  hud.classList.toggle('danger',danger);
  damageClock+=dt;
  if(damageClock>=1){
   damageClock-=1;const d=[1,1,2,2,3,4,6,10,15][Math.min(phase,8)];
   if(danger&&!riding&&!watching)hurt(d,true);
   for(const b of competitors)if(b.alive&&b.active&&b.state!=='dropping'&&outside(b.g.position.x,b.g.position.z))hitBot(b,d,'storm')
  }
  if(watching){if(competitors.filter(b=>b.alive).length<=1)stopWatch(true);return}
  if(!ended&&competitors.length&&competitors.every(b=>!b.alive)&&Mayhem.finalMoment())finish(true)
 }
 function driveBot(b,dt){
  if(gameMode==='competition'&&Caldera.evade(b,dt))return true;
  return gameMode==='competition'&&Crew.storm(b,dt,{...center,r:radius},targets[phase]||{...center,r:radius},phase<radii.length?Math.max(0,(shrinking?0:waits[phase])+dur[phase]-timer):0)
 }
 function map(ctx,tc){
  if(gameMode!=='competition'||ended)return;
  Caldera.map(ctx,tc);
  const next=targets[phase];
  if(next){
   const [a,b]=tc(next.x,next.z),[c]=tc(next.x+next.r,next.z),[,d]=tc(next.x,next.z+next.r);
   ctx.save();ctx.strokeStyle='#fffee2';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();
   ctx.ellipse(a,b,Math.abs(c-a),Math.abs(d-b),0,0,Math.PI*2);ctx.stroke();
   if(Math.hypot(pl.position.x-next.x,pl.position.z-next.z)>next.r){
    ctx.beginPath();ctx.moveTo(...tc(pl.position.x,pl.position.z));ctx.lineTo(a,b);ctx.stroke()
   }
   ctx.restore()
  }
  const [x,y]=tc(center.x,center.z),[u]=tc(center.x+radius,center.z),[,v]=tc(center.x,center.z+radius);
  ctx.save();ctx.strokeStyle='#b3a2ff';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(x,y,Math.abs(u-x),Math.abs(v-y),0,0,Math.PI*2);ctx.stroke();ctx.restore()
 }
 function finish(won,voluntary=false){
  globalThis.Elixirs?.reset();globalThis.DanceRadio?.stop();
  PrizeShow.cancel();TokenBeacon.clear();found=false;
  if(ended||watching)return;Caldera.hide();Spectacle.clear();AtlasMenu.close();ended=true;paused=true;window.MatchMusic?.reset();try{document.exitPointerLock?.()}catch{}
  ui();const alive=competitors.filter(b=>b.alive).length,place=won?1:MatchDisplay.place(alive+1);
  const awards=Logbook.complete(place);
  const trip=result.querySelector('.result-chart'),row=Logbook.data.history[0];
  trip.hidden=gameMode!=='competition'||!VoyageLog.valid(row?.route);trip.onclick=()=>VoyageLog.show(row);
  if(voluntary){hud.hidden=true;if(wall)wall.visible=false;Finale.port();return}
  result.querySelector('.result-extra b').textContent=Math.floor(Logbook.seconds/60)+' мин '+Math.floor(Logbook.seconds%60)+' с';
  result.querySelector('.result-extra small').textContent=awards?'Новые награды · '+awards:'';
  result.querySelector('.result-watch').hidden=won||alive<2||gameMode!=='competition';
  result.classList.toggle('victory',won);
  result.dataset.place=gameMode==='competition'&&place<=3?String(place):'other';
  result.querySelector('.result-kicker').textContent=won?'КОРОЛЕВСКАЯ ПОБЕДА':gameMode==='competition'&&place<=3?'ПОПАДАНИЕ В ТОП-3':'ПОРАЖЕНИЕ';
  result.querySelector('.result-badge').textContent=gameMode==='competition'&&place<=3?String(place):'✦';
  result.querySelector('.result-panel h1').textContent=gameMode==='competition'?'#'+place:'—';
  result.querySelector('.result-place-label').textContent=gameMode==='competition'?'МЕСТО':'МАТЧ ЗАВЕРШЁН';
  result.querySelector('.result-stats').innerHTML='<span><i aria-hidden="true">⚔</i><small>Устранено</small><b>'+botKills+'</b></span><span><i aria-hidden="true">▣</i><small>Сундуки</small><b>'+opened+'</b></span><span><i aria-hidden="true">◉</i><small>Монеты</small><b>'+Logbook.earned+'</b></span>';
  hud.hidden=true;if(wall)wall.visible=false;
  transition.querySelector('span').textContent=gameMode==='competition'?'МЕСТО  #'+place:'';
  if(won){Finale.rank(1,result);return}
  SoundSlots.once('eliminated',.73);transition.classList.remove('hide');document.body.classList.add('elimination-active');
  const shortcuts=transition.querySelector('.curtainActions');
  shortcuts.children[0].hidden=Plunder.d.unseen>0;
  shortcuts.children[1].textContent=Plunder.d.unseen?'К ограблению':'В порт';
  Curtain.play(()=>{
   transition.classList.add('hide');document.body.classList.remove('elimination-active');
   if(gameMode==='competition'&&place<=3)Finale.rank(place,result);else Finale.summary(result)
  })
 }
 return {spectateFrame,get watching(){return watching},get nextZone(){return targets[phase]||{...center,r:radius}},reset,step,driveBot,map,finish,hide,leave,outside,get ended(){return ended},get zone(){return {...center,r:radius,phase}}}
})();

const Survival=(()=>{
 let shield=0,fx=[],hud=null;
 const T=THREE;
 function release(g){
  sc.remove(g);if(g.userData.sharedVial)return;const geos=new Set(),mats=new Set();
  g.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)});
  for(const g of geos)g.dispose();for(const m of mats)m.dispose()
 }
 function reset(){shield=0;for(const f of fx)release(f.g);fx=[];updateHud()}
 function updateHud(){
  paintVital(true,shield)
 }
 function absorb(d){const used=Math.min(shield,d);shield-=used;updateHud();return d-used}
 function grant(n){shield=Math.min(100,shield+n);updateHud()}
 function model(g,t){
  if(globalThis.Elixirs)return Elixirs.model(g,t);
  const mat=new T.MeshStandardMaterial({color:0x40d9f2,emissive:0x07394a,roughness:.28,metalness:.16}),gold=new T.MeshStandardMaterial({color:0xffcc63,roughness:.3,metalness:.3});
  const add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
  if(t==='shield'){
   const vial=add(new T.SphereGeometry(.36,16,12),mat,0,0,0);vial.scale.y=1.28;
   add(new T.CylinderGeometry(.15,.19,.27,12),mat,0,.38,0);add(new T.CylinderGeometry(.18,.18,.12,12),gold,0,.54,0)
  }else{
   add(new T.IcosahedronGeometry(.38,1),mat,0,0,0);
   const ring=add(new T.TorusGeometry(.39,.055,6,20),gold,0,0,0);ring.rotation.x=Math.PI/2;
   add(new T.OctahedronGeometry(.13),gold,0,.41,0)
  }
 }
 function consume(t,ready=false){
  if(t==='shield'){
   if(shield>=100){say('Щит полный');return}
   if(!ready&&globalThis.Elixirs)return Elixirs.begin(t,()=>consume(t,true));
   const gain=Math.min(50,100-shield);if(!ready)SoundSlots.once("shield_drink");grant(gain);const p=pl.position;burst(p.x,p.y+1,p.z,0x49deff,16);say('Щит +'+gain)
  }else{
   const g=new T.Group();model(g,'ward');const p=pl.position.clone();p.y+=1.3;g.position.copy(p);sc.add(g);
   const dir=new T.Vector3();cam.getWorldDirection(dir);const end=p.clone().addScaledVector(dir,2.45);
   end.y=Math.max(Hs(end.x,end.z,pl.position.y+1)+.2,end.y-1.4);
   SoundSlots.once('shield_throw');fx.push({g,start:p,end,t:0,kind:'flight'});say('Сфера щита')
  }
  INV[sel]=null;selSlot(0)
 }
 const radius=4.65;
 function dome(p){
  const g=new T.Group();g.position.copy(p);
  const level=Scenery.floor(p);
  g.position.y=level>p.y-2.8&&level<p.y+.55?level+.035:p.y;
  const mat=new T.MeshBasicMaterial({color:0x53e9ff,wireframe:true,transparent:true,opacity:.26,depthWrite:false});
  const shell=new T.MeshBasicMaterial({color:0x238ef7,transparent:true,opacity:.077,depthWrite:false,side:T.DoubleSide});
  const domeGeo=new T.SphereGeometry(radius,28,12,0,Math.PI*2,0,Math.PI/2);
  g.add(new T.Mesh(domeGeo,shell),new T.Mesh(domeGeo,mat));
  const rim=new T.Mesh(new T.TorusGeometry(radius,.061,6,48),new T.MeshBasicMaterial({color:0x64fff6}));
  rim.rotation.x=Math.PI/2;g.add(rim);sc.add(g);
  SoundSlots.world('shield_dome',p,.76);fx.push({g,t:0,kind:'dome',mat,shell,flash:0});
  if(pl.position.distanceTo(g.position)<radius)grant(35);
  say('Щит на 9 секунд · блокирует огонь в обе стороны')
 }
 // A continuous intersection, including segments with both endpoints outside.
 function intercept(a,b,flash=false){
  if(!fx.length)return false;
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,aa=x*x+y*y+z*z;
  if(aa<1e-12)return false;
  let first=Infinity,which=null;
  for(const f of fx){
   if(f.kind!=='dome')continue;
   const c=f.g.position,dx=a.x-c.x,dy=a.y-c.y,dz=a.z-c.z;
   const dot=dx*x+dy*y+dz*z,cc=dx*dx+dy*dy+dz*dz-radius*radius;
   const delta=dot*dot-aa*cc;if(delta<0)continue;
   const rt=Math.sqrt(delta),t=(cc<0?-dot+rt:-dot-rt)/aa;
   if(t>=0&&t<=1&&t<first&&dy+t*y>=-.08){first=t;which=f}
  }
  if(flash&&which){
   if(which.flash<.4)WorldAudio.play('shield_tap',{x:a.x+first*x,y:a.y+first*y,z:a.z+first*z},.52);
   if(which.flash<.4)burst(a.x+first*x,a.y+first*y,a.z+first*z,0x70f9ff,5);
   which.flash=1
  }
  return !!which
 }
 function step(dt){
  for(let i=fx.length-1;i>=0;i--){
   const f=fx[i];f.t+=dt;
   if(f.kind==='flight'){
    const a=Math.min(1,f.t/.55),last=f.g.position.clone();
    f.g.position.lerpVectors(f.start,f.end,a);f.g.position.y+=Math.sin(a*Math.PI)*1.3;f.g.rotation.z+=dt*9;
    const hit=GameSpace.contact(last,f.g.position);
    if(a>=1||hit){
     const landing=hit?last.lerp(f.g.position,Math.max(0,hit.t-.09)/hit.len):f.end;
     release(f.g);fx.splice(i,1);dome(landing)
    }
   }else{
    f.flash=Math.max(0,f.flash-dt*4);
    const fade=Math.min(1,(9-f.t)*2);
    f.mat.opacity=(.24+.48*f.flash)*fade;f.shell.opacity=(.065+.14*f.flash)*fade;
    if(f.t>=9){release(f.g);fx.splice(i,1)}
   }
  }
 }
 return {reset,model,consume,step,intercept,absorb,grant,get shield(){return shield}}
})();
