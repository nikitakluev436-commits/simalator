(()=>{'use strict';
// Meridian / Token Simulator. Vectors use world X/Z and the camera basis.
// Navigation has no authority to open a chest or grant any item.
const MeridianChart=(()=>{
 const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const available=c=>c&&!c.open&&(!c.door||c.door.clear)&&!c.fxLocked&&c.g?.position&&Number.isFinite(c.g.position.y);
 const get=c=>c.g.position;
 function track(){
  let selected=null,next=0,time=0,signalUntil=0,turn=0,alert=0,note='',count=0,fetch=0,broke=false,arrived=false;
  const taken=new WeakSet(),pins=[],choices=[],recent=new Map();
  const out={active:false,pins};
  function setNote(msg,ttl){note=msg;alert=time+ttl}
  function collect(c){
   if(!c||taken.has(c))return;
   taken.add(c);count++;
   if(c===selected)selected=null;
   if(count%3===0){signalUntil=time+14;setNote('Обзор окрестностей',2.2)}
   else setNote('Сундук открыт',1.05);
   next=0;arrived=false
  }
  function skip(){
   if(!selected)return;
   recent.set(selected,time+10);selected=null;next=0;arrived=false
  }
  function rank(p,front,zone,source){
   choices.length=0;fetch++;
   for(const [c,end] of recent)if(end<time||!available(c))recent.delete(c);
   for(const c of source){
    if(!available(c))continue;
    const pt=get(c),dy=Math.abs(pt.y-p.y),dx=pt.x-p.x,dz=pt.z-p.z,d=Math.hypot(dx,dz);
    if(d>210||dy>27||!Number.isFinite(d))continue;
    const angle=(dx*front.x+dz*front.z)/Math.max(.01,d);
    const beyond=zone?.r>0?Math.max(0,horizontal(pt,zone)-zone.r+2):0;
    const cost=d+dy*3.45+Math.min(11,d*.36)*(1-angle)+Math.min(144,beyond*1.8)+(recent.has(c)?480:0);
    choices.push({c,cost})
   }
   choices.sort((a,b)=>a.cost-b.cost);
   // Stick to the current target unless the alternative is clearly better.
   const best=choices[0],prior=choices.find(x=>x.c===selected);
   const keep=prior&&prior.cost<best.cost*1.35+6;
   const leader=keep?prior.c:best?.c??null;
   if(leader!==selected)arrived=false;
   selected=leader;pins.length=0;
   if(leader)pins.push(leader);
   for(const x of choices){
    if(pins.length===3)break;
    if(pins.some(c=>c===x.c||horizontal(get(c),get(x.c))<3.2))continue;
    pins.push(x.c)
   }
   next=time+(selected ? .36 : .87)
  }
  function wait(dt){time+=dt}
  function step(dt,p,front,zone,query,advanced=false){
   if(!advanced)wait(dt);
   const stolen=selected&&!available(selected);
   if(stolen){broke=true;next=0;selected=null}
   if(time>=next){
    rank(p,front,zone,query());
    if(broke){setNote(selected?'Новый ориентир':'Метка погасла',1.25);broke=false}
   }
   out.found=false;out.frame=time;out.count=count;out.fetch=fetch;
   out.note=alert>time?note:'';out.scan=clamp((signalUntil-time)/14,0,1);
   out.target=selected;out.active=!!selected;
   if(!selected)return out;
   const pt=get(selected),dx=pt.x-p.x,dz=pt.z-p.z,d=Math.hypot(dx,dz);
   const a=Math.atan2(dz*front.x-dx*front.z,dx*front.x+dz*front.z);
   if(d>.15)turn=wrap(turn+wrap(a-turn)*(1-Math.exp(-dt*15)));
   const high=pt.y-p.y;
   out.height=high;out.distance=d;out.turn=turn;
   out.caution=zone?.r>0&&horizontal(pt,zone)>zone.r;
   out.close=d<3.25&&Math.abs(high)<1.8;
   if(out.close&&!arrived){arrived=true;out.found=true}
   return out
  }
  return {step,collect,skip,wait,rescan(){next=0}}
 }
 // Preserve the target of a held interaction only while still physically valid.
 function retained(best,old,progress,p,maxDistance,clear){
  if(!old||old===best||!available(old)||!(progress>0))return best;
  const q=get(old);
  return Math.abs(q.y-p.y)<1.85&&horizontal(p,q)<maxDistance&&clear(p,q.x,q.y,q.z)?old:best
 }
 function draw(ctx,s,w,h,animate=true){
  const c=ctx,t=animate?s.frame:0,ink='#081f37',cream='#fff8df',gold='#ffcc57',aqua='#67f3d1';
  const scale=Math.min(w/296,h/90);
  c.save();c.scale(scale,scale);
  function capsule(x,y,width,height,r,fill){
   c.beginPath();c.roundRect(x,y,width,height,r);c.fillStyle=fill;c.fill()
  }
  function circle(x,y,r,fill){
   c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()
  }
  function text(msg,x,y,size,fill,max=184){
   c.fillStyle=fill;c.font=size+'px Deck, Arial, "DejaVu Sans", sans-serif';c.fillText(msg,x,y,max)
  }
  function path(points,fill){
   c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fillStyle=fill;c.fill()
  }
  const accent=s.manual?aqua:s.caution?'#ff976b':s.scan?aqua:gold;
  capsule(21,10,271,73,20,'#05182cbf');capsule(21,6,271,73,20,'#427385');
  capsule(20,7.5,270,70,19,'#0c2a41');
  circle(44,46,42,'#071a2f');circle(44,42,41,'#bc7730');circle(44,41,40,gold);
  circle(44,41,37,'#863e25');circle(44,41,35.6,ink);
  c.save();c.translate(44,41);
  for(let i=0;i<32;i++){c.rotate(TAU/32);c.fillStyle=i%4?'#387886':'#fff1a3';c.fillRect(-.86,-32,1.72,i%4?2.4:4.6)}
  if(s.scan){
   c.beginPath();c.arc(0,0,33,-Math.PI/2,TAU*s.scan-Math.PI/2);
   c.lineWidth=2.7;c.strokeStyle=aqua;c.stroke()
  }
  if(s.close){
   capsule(-17,-12,34,25,5,'#e99234');capsule(-17,-9,34,4,2,gold);capsule(-18,-2,36,5,1,'#812c19');
   for(const off of [-13,9])capsule(off,-12,4,25,1,'#ffdd75');
   capsule(-5,-3,10,10,2,cream);circle(0,1,1.7,ink)
  }else{
   c.rotate(s.turn);
   path([-9,6,0,24,9,6,0,-6],'#439aa4');
   path([-11,8,0,-28,11,8,0,2],accent);
   path([0,-28,10,8,0,2],s.scan?'#399897':'#e89131');
   circle(0,0,5.2,ink);circle(0,0,2.95,cream)
  }
  c.restore();
  const label=s.note||(!s.active?'Осмотрись вокруг':s.caution?'За границей зоны':s.close?'Сундук рядом':s.height>2?'Этажом выше':s.height< -2?'Этажом ниже':s.scan?'Обзор окрестностей':'К сундуку');
  text(label,96,32,15,accent);
  const distance=Math.max(1,Math.round(s.distance));
  const msg=s.active?s.close?'Здесь':distance+' м'+(s.height>2?' ↑':s.height< -2?' ↓':''):'Поиск';
  text(msg,95,64,28,cream,102);
  if(s.manual){path([254,40,265,51,254,62,243,51],aqua);circle(254,51,4,ink)}
  else for(let i=0;i<3;i++){
   const active=s.scan&&s.count%3===0||i<s.count%3;
   const y=53-(active&&animate?1.4*Math.sin(t*4-i):0),x=215+i*24;
   path([x,y-10,x+9,y,x,y+10,x-9,y],active?accent:'#386079');
   path([x,y-6,x+5,y,x,y+6,x-5,y],active?cream:ink)
  }
  c.restore()
 }
 return {track,retained,draw,available}
})();
// Small, non-blocking shoreline and hillside cover. No decoration is indexed
// as a resource. The seeded generator never advances loot or opponent RNG.
const MeridianMeadow=(()=>{
 const cell=21;
 function terrainY(x,z){
  // Read the same two triangles as the 3 m centre terrain. Near its border
  // and on the outer islands the terrain sampler provides the fallback.
  if(typeof TG!=='undefined'&&TG.parameters?.widthSegments===360&&TG.parameters.heightSegments===240&&Math.abs(x)<539&&Math.abs(z)<359){
   const u=(x+540)/3,v=(z+360)/3,i=Math.floor(u),j=Math.floor(v),a=j*361+i;
   const tx=u-i,tz=v-j,arr=TG.attributes.position.array;
   const y=k=>arr[k*3+1];
   if(tx+tz<=1)return y(a)*(1-tx-tz)+tx*y(a+1)+tz*y(a+361);
   return y(a+362)*(tx+tz-1)+(1-tx)*y(a+361)+(1-tz)*y(a+1)
  }
  return H(x,z)
 }
 const palettes=[
  [0x1a6961,0x419653,0x87bc5c,0xdee986,0xffc353,0xffede3,0xff7656],
  [0x257f71,0x609b54,0xd2b769,0xf4d97e,0xff805d,0xffffff,0xffbe30],
  [0x285775,0x43788a,0x96c4bb,0xe4efd8,0x7ae4df,0xffdf82,0xffffff]
 ];
 function patch(ix,iz,level,obstacle){
  let seed=(Math.imul(ix,13983391)^Math.imul(iz,8100103)^0x6cc85e)>>>0;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const xyz=[],ink=[],lift=[];
  function vertex(x,y,z,h,tone){
   xyz.push(x,y,z);lift.push(h);
   ink.push(tone>>16,(tone>>8)&255,tone&255)
  }
  function leaf(x,y,z,a,rise,w,lean,base,tip){
   const sn=Math.sin(a),cs=Math.cos(a);
   vertex(x-sn*w,y,z+cs*w,0,base);
   vertex(x+sn*w,y,z-cs*w,0,base);
   vertex(x+lean*cs,y+rise,z+lean*sn,rise,tip)
  }
  for(let k=0;k<23;k++){
   const x=(ix+.09+.82*rnd())*cell,z=(iz+.09+.82*rnd())*cell,y=level(x,z);
   if(!Number.isFinite(y)||y<.45||y>86)continue;
   const slope=Math.hypot(level(x+1,z)-level(x-1,z),level(x,z+1)-level(x,z-1))*.5;
   if(slope<.046||slope>.49||obstacle(x,z,y))continue;
   const col=palettes[y>38||z< -420?2:y<3.5||z>399&&x<480||x>252&&z<280?1:0],bright=col[4+Math.floor(3*rnd())],scale=.65+.49*rnd();
   for(let j=0;j<6;j++){
    const a=rnd()*6.283,r=rnd()*1.56,px=x+r*Math.cos(a),pz=z+r*Math.sin(a),py=level(px,pz);
    if(!Number.isFinite(py)||py<.3||Math.abs(py-y)>1.16)continue;
    const h=(.26+rnd()*.32)*scale;
    for(let i=0;i<6;i++)leaf(px,py-.052,pz,a+i*2.4,h*(.49+.58*rnd()),.046+h*.063,.03+rnd()*.28,col[+(i%3===0)],col[i%4===0?3:2]);
    if((j===0||j===2)&&k%3===0){
     const top=py+h*.99;
     leaf(px,py-.04,pz,a,h*1.12,.035,.02,col[0],col[2]);
     for(let i=0;i<5;i++)leaf(px,top,pz,a+i*1.257,.034,.073,.14,col[4],bright)
    }
   }
  }
  return {xyz,ink,lift}
 }
 function create(T,scene){
  const tiles=new Map(),time={value:0},material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  material.onBeforeCompile=s=>{
   s.uniforms.meridianTime=time;
   s.vertexShader='uniform float meridianTime;\nattribute float heightOnStem;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed = position;
    float distM = distance(position, cameraPosition);
    float leafM = smoothstep(1.35, 2.45, distM) * (1.0 - smoothstep(23.0, 38.0, distM));
    transformed.y -= (heightOnStem+.77)*(1.0-leafM);
    transformed.x += heightOnStem*leafM*(.14*sin(position.x*.72+position.z*.39+meridianTime*1.63)+.065*sin(position.z*.82+meridianTime*3.1));
    transformed.z += .05*heightOnStem*leafM*sin(meridianTime+position.x*.31);
   `)
  };
  material.customProgramCacheKey=()=> 'meridian-grass-1';
  let next=0,px=NaN,pz=NaN,pending=[],elapsed=0;
  function obstruct(x,z,y){
   if(typeof Trails!=='undefined'&&Trails.distance(x,z)<8.1)return true;
   if(typeof Hs==='function'&&Hs(x,z)>y+.28)return true;
   if(typeof FrontierWorld!=='undefined'){
    for(const w of FrontierWorld.boxNear(x,z))if(!w.inactive&&x>w[0]-2&&x<w[1]+2&&z>w[2]-2&&z<w[3]+2)return true
   }
   if(typeof Districts!=='undefined')for(const h of Districts.buildings){
    if(Math.abs(h.x-x)<h.w*.5+3&&Math.abs(h.z-z)<h.d*.5+3)return true
   }
   return false
  }
  function remove(k,m){if(m){scene.remove(m);m.geometry.dispose()}tiles.delete(k)}
  function clear(){for(const [id,m] of tiles)remove(id,m);pending=[];px=pz=NaN}
  function step(dt,p,still){
   elapsed+=dt;if(!still)time.value+=dt;
   if(elapsed<next)return;
   next=elapsed+.072;
   if(p.y-terrainY(p.x,p.z)>32){if(tiles.size)clear();return}
   const x=Math.floor(p.x/cell),z=Math.floor(p.z/cell);
   if(px!==x||pz!==z){
    px=x;pz=z;pending=[];const needed=new Set();
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     const a=x+i,b=z+j,id=a+','+b;needed.add(id);
     if(!tiles.has(id))pending.push({a,b,id,d:i*i+j*j})
    }
    for(const [id,m] of tiles)if(!needed.has(id))remove(id,m);
    pending.sort((a,b)=>b.d-a.d)
   }
   if(!pending.length)return;
   const {id,a,b}=pending.pop(),chunk=patch(a,b,terrainY,obstruct);
   if(!chunk.xyz.length){tiles.set(id,null);return}
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(chunk.xyz,3));
   geo.setAttribute('color',new T.Uint8BufferAttribute(chunk.ink,3,true));
   geo.setAttribute('heightOnStem',new T.Float32BufferAttribute(chunk.lift,1));
   geo.computeBoundingSphere();geo.boundingSphere.radius+=1;
   const m=new T.Mesh(geo,material);m.name='Meridian / grass';m.matrixAutoUpdate=false;
   scene.add(m);tiles.set(id,m)
  }
  return {clear,step,dispose(){clear();material.dispose()}}
 }
 return {create,patch,terrainY}
})();
// Damage is accumulated for each consecutive volley. Neither enemy health nor
// enemy positions are sampled after a hit: there is no tracking through walls.
const MeridianCombat=(()=>{
 let root,opts,lights=[],t=0,serial=0,next=0;
 function boot(prefs){
  opts=prefs;root=document.createElement('div');root.id='mer-combat';root.hidden=true;
  root.setAttribute('aria-hidden','true');document.body.appendChild(root);
  for(let i=0;i<5;i++){
   const el=document.createElement('div');el.hidden=true;root.appendChild(el);
   lights.push({el,expires:-1})
  }
 }
 function hide(){if(root&&!root.hidden)root.hidden=true}
 function reset(){hide();t=serial=0;for(const l of lights){l.expires=-1;l.id=null;l.el.hidden=true}}
 function hit(b,raw){
  if(!opts?.combat||!Number.isFinite(raw)||raw<=0||!b?.g||!b.hp||b.hp<=0)return;
  const armor=Math.max(0,b.shield||0),amount=Math.min(raw,b.hp+armor);
  let l=lights.find(o=>o.id===b&&t-o.stamp<.37);
  if(!l){
   l=lights.find(o=>o.expires<t)||lights.reduce((a,b)=>a.expires<b.expires?a:b);
   l.id=b;l.total=0;l.broken=false;l.born=t;l.index=serial++
  }
  l.stamp=t;l.expires=t+.8;l.total+=amount;if(!l.broken&&armor>0&&armor<=raw){l.broken=true;Windward.cue('break')}
  const down=amount>=b.hp+armor;
  l.pos=b.g.position.clone();l.pos.y+=2.18;
  l.el.dataset.kind=down?'out':l.broken?'break':armor?'shield':'hit';
  l.el.textContent=(down?'✦ ':l.broken?'◇ ':'')+Math.max(1,Math.round(l.total));
  l.el.hidden=false;root.hidden=false;next=0
 }
 function tick(dt,p,block){
  t+=dt;if(!root)return;
  if(block||!opts.combat){hide();return}
  if(root.hidden||t<next)return;
  next=t+(opts.calm?.07:.024);
  const W=innerWidth,H=innerHeight,used=[];
  for(const l of lights){
   if(l.expires<=t){l.el.hidden=true;l.id=null;continue}
   const v=l.pos.clone().project(cam);
   if(v.z< -1||v.z>1||Math.abs(v.x)>.95||Math.abs(v.y)>.95){l.el.hidden=true;continue}
   l.el.hidden=false;
   let x=(1+v.x)*W/2,y=(1-v.y)*H/2-14;
   if(Math.abs(x-W/2)<60&&Math.abs(y-H/2)<49)x+=x>=W/2?63:-63;
   const life=Math.min(1,(t-l.born)*2),kick=opts.calm?0:Math.max(0,1-(t-l.stamp)*6);
   if(!opts.calm)y-=26*life*(2-life);
   for(let pass=0;pass<4&&used.some(a=>Math.abs(a.x-x)<68&&Math.abs(a.y-y)<28);pass++)y-=29;
   used.push({x,y});
   l.el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%) scale('+(1+kick*.24)+')';
   l.el.style.opacity=Math.min(1,(l.expires-t)*4)
  }
  if(!used.length)hide()
 }
 return {boot,reset,tick,hit,hide,get visible(){return root&&!root.hidden}}
})();
const Meridian=(()=>{
 const C=MeridianChart;
 const key='prettigames.meridian.1',shortcut='KeyN',keyboard=shortcut?shortcut.slice(3):'';
 const prefs={effects:true,compass:true,combat:true,sound:true,flora:true,calm:!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches};
 try{const source=JSON.parse(localStorage.getItem(key)||'{}');for(const k in prefs)if(typeof source[k]==='boolean')prefs[k]=source[k]}catch{}
 let route=C.track(),time=0,nextPaint=0,lastNote='',meadow=null,broken=false;
 let active=false,info=null,button=null,stage=null,needle=null,readout=null,dialog=null,marked=[],root=null;
 const aspect={x:0,z:-1},gates=[false,false,false],tweens=[],watch={until:0,hp:null};
 const id=k=>document.getElementById(k);
 const crash=e=>{broken=true;console.warn('[Meridian] overlay disabled',e);hide();try{meadow?.clear()}catch{}};
 function store(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
 function hide(){active=false;if(root&&!root.hidden)root.hidden=true}
 function reset(){
  try{route=C.track();hide();time=nextPaint=0;info=null;lastNote='';watch.until=0;watch.hp=null;meadow?.clear();MeridianCombat.reset();Windward.reset()}catch(e){crash(e)}
 }
 function opened(c){if(!broken)try{route.collect(c);nextPaint=0}catch(e){crash(e)}}
 function prefer(best,old,progress,p){
  if(broken||!old||old===best)return best;
  try{return C.retained(best,old,progress,p,searchReach(),(q,x,y,z)=>FieldLoot.line(q,x,y,z))}catch{return best}
 }
 function ammo(){
  // Keep the item buttons and their handlers. Rebuild through the original game
  // if the current UI uses a different structure or the player switched slots.
  try{
   const slot=id('inv')?.children[sel],gun=IT[INV[sel]],meter=id('ammo');
   const count=slot?.querySelector('b'),stock=slot?.querySelector('em'),small=meter?.querySelector('small'),first=meter?.firstChild;
   if(!gun?.am||slot.dataset.name!==gun.n||!slot.classList.contains('on')||!count||!stock||!small||first?.nodeType!==3)return false;
   if(Number(stock.textContent)!==reserve(gun,sel))return false;
   Windward.paint(slot.querySelector('.mer-mag'),sel,gun);count.textContent=String(MAG[sel]);first.nodeValue=MAG[sel]+' ';return true
  }catch{return false}
 }
 function clickSound(side,clear){
  if(!prefs.sound||window.mutedFX||document.hidden||typeof ac!=='function')return;
  window.Resonance?.play('ping',clear?.42:.285,{pan:side,rate:clear?1.15:.87})
 }
 function skip(){
  if(SeaChart.pinned){SeaChart.clear();nextPaint=0;return}
  if(!active||!info?.active||paused||!prefs.compass)return;
  route.skip();nextPaint=0;clickSound(0,false)
 }
 function make(tag,parent,cls){
  const x=document.createElement(tag);if(cls)x.className=cls;parent.appendChild(x);return x
 }
 function init(){
  if(root)return;
  root=make('div',document.body);root.id='mer-hud';root.hidden=true;
  button=make('button',root);button.id='mer-needle';button.type='button';button.tabIndex=-1;
  button.setAttribute('aria-label','Выбрать другой сундук');button.title='Другой сундук'+(keyboard?' · '+keyboard:'');
  needle=make('canvas',button);needle.width=592;needle.height=180;readout=needle.getContext('2d');
  for(let i=0;i<3;i++){
   const m=make('div',root,'mer-pin');m.hidden=true;
   m.innerHTML='<svg viewBox="0 0 24 20" fill="#ffcf56"><path d="M2 8V6Q2 2 6 2H18Q22 2 22 6V8ZM2 10H10V13H14V10H22V18H2Z"/><path stroke="#794414" stroke-width="2" d="M7 2V18 M17 2V18"/></svg><span></span>';
   marked.push(m);tweens.push({x:0,y:0,id:null})
  }
  button.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();skip()});
  button.addEventListener('click',e=>e.stopPropagation());
  document.addEventListener('keydown',e=>{
   if(!shortcut||e.code!==shortcut||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.target?.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName))return;
   if((active&&prefs.compass||SeaChart.pinned)&&!paused){e.preventDefault();skip()}
  });
  addEventListener('resize',place,{passive:true});
  place()
 }
 function place(){
  if(!button)return;
  const w=innerWidth,h=innerHeight,map=id('mm')?.getBoundingClientRect(),slots=id('inv')?.getBoundingClientRect();
  const compact=w<820||h<535;
  let width=compact?Math.min(175,.41*w):Math.min(260,.18*w+24);
  let x=w/2,bottom=Math.max(37,h*.095);
  // The bottom dock sits between the vitals and the two slot rows.
  if(slots?.width>0&&slots.left<x+width*.52&&slots.bottom>h-bottom-width*.32){
   x=Math.min(x,slots.left-width*.53-14);
   if(x<Math.max(220,.25*w)+width*.52){x=w/2;bottom=Math.max(bottom,h-slots.top+8)}
  }
  if(compact||bottom>h*.34){
   x=map?.width>0?Math.max(width*.55,map.left+map.width/2):width*.55;
   bottom=h-(map?.bottom||h*.3)-width*.31-(compact?9:44);
   if(bottom<h*.34){bottom=h*.13;x=w/2}
  }
  if(compact){
   if(w>h){width=Math.min(174,w*.24);x=w*.49;bottom=h*.22}
   else{width=Math.min(196,w*.5);x=w*.5;bottom=h*.33}
  }
  button.style.width=Math.round(width)+'px';button.style.left=Math.round(x)+'px';button.style.bottom=Math.round(bottom)+'px';
  button.style.pointerEvents=typeof touchUI!=='undefined'&&touchUI?'auto':'none'
 }
 function openPrefs(){
  if(!dialog){
   dialog=make('dialog',document.body);dialog.id='mer-pref';
   dialog.innerHTML='<h2>Штурман</h2><p>Стрелка показывает направление к сундуку. После трёх открытий на 14 секунд появятся метки ещё двух целей. '+(keyboard?'Для смены цели нажми '+keyboard+'. ':'')+'На сенсорном экране коснись компаса. Открой карту клавишей M и поставь свою метку. Клавиша N снимает её.</p>';
   const brief=make('div',dialog);brief.id='mer-brief';
   const icon=make('canvas',brief);icon.width=592;icon.height=180;
   C.draw(icon.getContext('2d'),{active:true,distance:26,height:2.5,turn:.58,frame:0,count:2},592,180,false);
   make('span',brief).innerHTML='Ищи жетон<small>Ромбы показывают, сколько сундуков ты уже открыл из трёх.</small>';
   for(const [k,label] of Object.entries({compass:'Компас и ориентиры',sound:'Звук компаса',effects:'Шаги, подкат и щит',combat:'Урон и разбитый щит',flora:'Трава и цветы на склонах',calm:'Меньше движения'})){
    const b=make('button',dialog);const caption=make('span',b);caption.textContent=label;
    const value=make('b',b);
    function sync(){b.setAttribute('aria-pressed',String(prefs[k]));value.textContent=prefs[k]?'Вкл':'Выкл'}
    sync();b.onclick=()=>{prefs[k]=!prefs[k];sync();store();if(!prefs.flora)meadow?.clear();document.body.classList.toggle('mer-calm',prefs.calm)}
   }
   const done=make('button',dialog);done.textContent='Готово';done.onclick=()=>dialog.close();
   dialog.addEventListener('keydown',e=>e.stopPropagation())
  }
  if(!dialog.open)dialog.showModal()
 }
 function drawPins(s,dt){
  const width=innerWidth,height=innerHeight,fit=width<760?1:s.scan?3:1;
  let point=stage||(stage=new THREE.Vector3());
  for(let j=0;j<3;j++){
   const c=s.pins[j],el=marked[j],t=tweens[j];gates[j]=false;
   if(j>=fit||!C.available(c)||s.close||Math.abs(s.turn)>2.42&&j===0){el.hidden=true;continue}
   const q=c.g.position,d=Math.hypot(q.x-pl.position.x,q.z-pl.position.z);
   if((d<3.3&&Math.abs(q.y-pl.position.y)<2)||d>210){el.hidden=true;continue}
   point.copy(q);point.y+=1.9;point.project(cam);
   if(point.z< -1||point.z>1||Math.abs(point.x)>.83||point.y>.62||point.y<-.51){el.hidden=true;continue}
   const x=(.5+point.x*.5)*width,y=(.5-point.y*.5)*height;
   if(Math.abs(x-width/2)<69&&Math.abs(y-height/2)<53){el.hidden=true;continue}
   let clash=false;for(let k=0;k<j;k++)if(gates[k]&&Math.abs(x-tweens[k].x)<95&&Math.abs(y-tweens[k].y)<48)clash=true;
   if(clash){el.hidden=true;continue}
   const k=el.hidden||t.id!==c||prefs.calm?1:1-Math.exp(-dt*30);
   t.id=c;t.x+=(x-t.x)*k;t.y+=(y-t.y)*k;gates[j]=true;
   const label=Math.round(d)+' м'+(q.y-pl.position.y>2?' ↑':q.y-pl.position.y< -2?' ↓':'');
   if(el.lastChild.textContent!==label)el.lastChild.textContent=label;
   el.style.transform='translate('+Math.round(t.x)+'px,'+Math.round(t.y)+'px) translate(-50%,-100%)';el.hidden=false
  }
 }
 function frame(dt,p){
  if(broken)return;
  try{
   if(!root)init();
   const big=id('mm').classList.contains('big');
   if(paused||!Number.isFinite(dt)||dt<=0||Battle.ended||Battle.watching){hide();MeridianCombat.hide();return}
   route.wait(dt);Windward.tick(dt,p);MeridianCombat.tick(dt,p,big||riding||PrizeShow.active||playerRespawning);
   if(big||riding&&!SeaChart.pinned){hide();return}
   time+=dt;
   if(prefs.flora&&!riding){
    try{meadow??=MeridianMeadow.create(THREE,sc);meadow.step(dt,p,prefs.calm)}catch(e){
     prefs.flora=false;meadow?.clear();console.warn('[Meridian] meadow disabled',e)
    }
   }
   if(watch.hp!==null&&hp<watch.hp)watch.until=time+2.6;watch.hp=hp;
   if(ads||lmb&&sel)watch.until=Math.max(watch.until,time+1.2);
   const target=Spectacle.target;
   if((!SeaChart.pinned&&(!prefs.compass||zip||glide||skyd||Pilot.active||Travel.mount||Mayhem.riding))||watch.until>time||build||
      playerRespawning||PrizeShow.active||TokenBeacon.active||inCan||
      (target?.kind==='tornado'&&['lift','hover','race'].includes(target.phase))){hide();return}
   const mat=cam.matrixWorld.elements,len=Math.hypot(mat[8],mat[10]);
   if(len>.02){aspect.x=-mat[8]/len;aspect.z=-mat[10]/len}
   const manual=SeaChart.manual(p,aspect,dt);
   if(SeaChart.land())say('Ты на месте');
   if(!manual&&(riding||glide||skyd||!prefs.compass)){hide();return}
   button.classList.toggle('manual',!!manual);
   const s=info=manual||route.step(dt,p,aspect,gameMode==='competition'?Battle.nextZone:null,()=>nearChests(p.x,p.z,210),true);
   if(!manual&&s.active&&s.close&&near!==s.target)s.close=false;
   if(!s.active&&!s.note){hide();return}
   if(!active){place();nextPaint=0;root.hidden=false;active=true}
   if((s.found&&s.close&&s.frame>1)||s.note==='Обзор окрестностей'&&s.note!==lastNote)try{clickSound(Math.sin(s.turn),!s.found)}catch{}
   lastNote=s.note;
   if(time>=nextPaint){
    readout.clearRect(0,0,needle.width,needle.height);C.draw(readout,s,needle.width,needle.height,!prefs.calm);
    nextPaint=time+(prefs.calm?.093:.033)
   }
   drawPins(s,dt)
  }catch(e){crash(e)}
 }
 function before(){
  try{if((active||MeridianCombat.visible)&&(paused||Battle.ended||Battle.watching||!id('start')?.classList.contains('hide')||document.hidden)){hide();MeridianCombat.hide()}}catch{}
 }
 function boot(){
  try{
   init();MeridianCombat.boot(prefs);document.body.classList.toggle('mer-calm',prefs.calm);
   document.addEventListener('visibilitychange',before)
  }catch(e){crash(e)}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
 return {opened,reset,prefer,ammo,frame,before,settings:openPrefs,
  hit:MeridianCombat.hit,focus:()=>active&&info?.target&&!info.target.open?info.target.g.position:null,
  get acoustics(){return prefs.effects},get calm(){return prefs.calm},get flora(){return prefs.flora},get options(){return {...prefs}}}
})();

window.TSMeridian=Meridian;})();
