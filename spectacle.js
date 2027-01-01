// Island performances. Geometry and effects are shared where possible and released after each event.
const Spectacle=(()=>{
 const T=THREE,V=T.Vector3,root=new T.Group(),textures={},owned=new Set();
 const names={disco:'Диско-арена',tornado:'Торнадо',meteor:'Падение метеорита',supply:'Воздушная поставка',ice:'Ледяное поле'};
 const hues=[0x53eaff,0xff65c9,0xffcf55,0x9a83ff,0x6effa7];
 const loader=new T.TextureLoader(), shared=new Map(), V0=new V(), V1=new V();
 const eventFrustum=new T.Frustum(),eventProjection=new T.Matrix4(),eventBounds=new T.Sphere();
 let serial=0,iceX=0,iceZ=0,windX=0,windZ=0,current=null,clock=0,next=7,sequence=0,ui=null,toast=null,toastUntil=0,dancing=false;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const addOwned=o=>(owned.add(o),o);
 // A radial fallback also works when local browser security prevents loading image files.
 function fallback(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const f=g.createRadialGradient(64,64,1,64,64,63);f.addColorStop(0,'#fff');f.addColorStop(.25,'#ffffff78');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,128,128);
  const t=new T.CanvasTexture(c);if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;return t
 }
 const glow=fallback();
 function texture(name){
  if(!textures[name]){
   const t=loader.load('spectacle_assets/'+name+'.png',()=>{},undefined,()=>{});
   t.wrapS=t.wrapT=T.RepeatWrapping;if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;
   textures[name]=t
  }return textures[name]
 }
 function material(kind,color,opacity=1,map=null){
  const key=[kind,color,opacity,map||''].join('|');if(shared.has(key))return shared.get(key);
  const opts={color:new T.Color(color).convertSRGBToLinear(),transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1};
  if(map)opts.map=map==='glow'?glow:texture(map);
  let m;
  if(kind==='lit')m=new T.MeshPhongMaterial({...opts,shininess:55,specular:0x777777,emissive:opts.color,emissiveIntensity:.13,emissiveMap:opts.map||null});
  else m=new T.MeshBasicMaterial({...opts,...(kind==='light'?{blending:T.NormalBlending,depthWrite:false,transparent:true}:{})});
  shared.set(key,m);return m
 }
 function mesh(parent,geo,mat,x=0,y=0,z=0,own=false){
  if(own)addOwned(geo);const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 function group(parent){const g=new T.Group();parent.add(g);return g}
 const sphere=new T.SphereGeometry(1,22,14),rock=new T.IcosahedronGeometry(1,2),tile=new T.PlaneGeometry(1,1);
 const ring=new T.TorusGeometry(1,.028,7,72),cone=new T.CylinderGeometry(1,.06,1,32,1,true);
 const pebble=new T.IcosahedronGeometry(1,0), dummy=new T.Object3D();
 function halo(g,col,x,y,z,size,map=null){
  const m=new T.Sprite(new T.SpriteMaterial({map:map?texture(map):glow,color:new T.Color(col).convertSRGBToLinear(),transparent:true,blending:T.NormalBlending,depthWrite:false,opacity:.48}));
  addOwned(m.material);g.add(m);m.position.set(x,y,z);m.scale.set(size,size,1);return m
 }
 function circle(g,col,r,y,alpha=.7){
  const m=mesh(g,ring,material('light',col,alpha),0,y,0);
  m.rotation.x=Math.PI/2;m.scale.setScalar(r);return m
 }
 function decal(g,p,r,N=64,R=10){
  const pos=[],uv=[],idx=[];
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,d=r*j/R,x=Math.cos(a)*d,z=Math.sin(a)*d;
   pos.push(x,Hs(p.x+x,p.z+z)-p.y+.20,z);uv.push(.5+x/(r*2),.5+z/(r*2));
   if(j<R&&i<N){const k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return mesh(g,geo,material('light',0xffffff,.85,'event_sigil'),0,0,0,true)
 }
 function sparks(g,count,mat){
  const m=new T.InstancedMesh(pebble,mat,count);m.frustumCulled=false;g.add(m);
  const seeds=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  return {m,seeds}
 }
 function instance(batch,fn){
  for(let i=0;i<batch.seeds.length;i++){
   const s=batch.seeds[i];dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
   fn(dummy,s,i);dummy.updateMatrix();batch.m.setMatrixAt(i,dummy.matrix)
  }batch.m.instanceMatrix.needsUpdate=true
 }
 function pulseRing(g,col,r,y){const m=circle(g,col,r,y,.8);return m}
 const TAU=Math.PI*2, arc=TAU/5;
 const chord=[329.63,392,440,493.88,587.33];
 function bell(n,delay=0,oct=1){
  window.Resonance?.play('bell',.62,{delay,rate:chord[n]/440*oct,fixed:true})
 }
 function badge(parent,text,col,x,y,z,size){
  const cv=document.createElement('canvas');cv.width=cv.height=192;
  const c=cv.getContext('2d');c.beginPath();c.arc(96,96,85,0,TAU);
  c.fillStyle='#09163e';c.fill();c.lineWidth=11;c.strokeStyle='#'+col.toString(16).padStart(6,'0');c.stroke();
  c.fillStyle='#fff';c.font='900 94px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(text,96,92);
  const tex=addOwned(new T.CanvasTexture(cv));tex.encoding=T.sRGBEncoding;
  const m=new T.Sprite(addOwned(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false})));
  m.position.set(x,y,z);m.scale.set(size,size,1);parent.add(m);return m
 }
 function stash(x,y,z,rare){
  const c=sharedChest();c.g.position.set(x,y,z);c.open=false;c.t=0;c.gold=c.rare=!!rare;c.inScene=false;
  chests.push(c);indexChest(c);burst(x,y+1,z,rare?0xffc132:0x63ffee,13);return c
 }
 function banner(e,title,detail,kind=''){
  const id=title+'|'+detail+kind;if(e.banner===id)return;e.banner=id;
  ui.className='trialBanner '+kind;
  ui.innerHTML='<strong>'+title+'</strong><span>'+detail+'</span>'
 }
 function sector(g,a,b,r0,r1,y,mat){
  const v=[],ix=[];
  for(let j=0;j<=24;j++){
   const t=a+(b-a)*j/24,n=j*2;
   for(const r of [r0,r1])v.push(r*Math.cos(t),y,r*Math.sin(t));
   if(j)ix.push(n-2,n-1,n,n,n-1,n+1)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);
  return mesh(g,geo,mat,0,0,0,true)
 }
 function extend(e){
  const previous=e.tune[e.tune.length-1];
  const i=Math.floor(Math.random()*(previous==null?5:4));
  e.tune.push(i>=previous?i+1:i)
 }
 function disco(g,e){
  e.pads=[];e.tune=[];for(let i=0;i<3;i++)extend(e);
  e.phase='idle';e.index=0;e.round=1;e.timer=0;e.duration=39;
  e.axis=Math.atan2(e.p.z-pl.position.z,e.p.x-pl.position.x);
  let level=e.p.y;
  for(let i=0;i<36;i++)for(const r of [2.6,5,7.1])level=Math.max(level,ground(e.p.x+r*Math.cos(i*TAU/36),e.p.z+r*Math.sin(i*TAU/36)));
  g.position.y=e.level=level+.13;
  mesh(g,new T.CylinderGeometry(7.25,7.48,2.2,64),material('lit',0x1c174a),0,-1.1,0,true);
  circle(g,0xa2eeff,7.25,-.05);circle(g,0xf76dff,1.93,.04);
  sector(g,0,TAU,0,1.9,.028,material('basic',0x222b69));
  const center=badge(g,'♫',0xffcf55,0,1.85,0,1.6);e.sign=center;
  for(let i=0;i<5;i++){
   const a=e.axis+arc*i,x=Math.cos(a),z=Math.sin(a),col=hues[i],l=a-arc*.48,h=a+arc*.48;
   const mat=addOwned(material('basic',col).clone()),base=mat.color.clone();
   const tile=sector(g,l,h,2.1,6.92,.052,mat);
   for(const [u,v] of [[2.06,2.22],[6.8,7.02]])sector(g,l,h,u,v,.076,material('basic',col));
   const note=badge(g,''+(i+1),col,5.75*x,.95,5.75*z,1.46),glow=halo(g,col,4.75*x,.62,4.75*z,5.4);
   e.pads.push({a,tile,mat,base,note,glow,pulse:0});
   for(let j=-2;j<=2;j++){
    const b=a+j*.159;
    const dot=mesh(g,pebble,material('basic',col),7.12*Math.cos(b),.16,7.12*Math.sin(b));dot.scale.set(.115,.19,.115)
   }
  }
  e.spark=sparks(g,55,material('light',0xfff5ae,.88));
  e.cursor=group(g);circle(e.cursor,0xffffff,.54,.19,.95);circle(e.cursor,0xffe462,.72,.17,.72);
  e.cursor.visible=false;
  const shaft=addOwned(new T.CylinderGeometry(1.15,.22,5.3,12,1,true));
  for(const p of e.pads){
   const m=addOwned(material('light',hues[e.pads.indexOf(p)],.19).clone());
   p.beam=mesh(g,shaft,m,6.42*Math.cos(p.a),2.72,6.42*Math.sin(p.a))
  }
 }
 function replay(e,wait){
  e.phase='listen';e.armed=false;e.timer=wait;e.index=0;e.active=-1;e.lastHint=''
 }
 function tap(e,i){
  const p=e.pads[i];p.pulse=1;bell(i);e.active=i;
  burst(e.p.x+Math.cos(p.a)*4.5,e.level+.28,e.p.z+Math.sin(p.a)*4.5,hues[i],8)
 }
 // A sector can only be committed by a real jump followed by a ground contact.
 function jump(){
  const e=current;
  if(e?.kind==='disco'&&e.phase==='play')e.armed=Math.hypot(pl.position.x-e.p.x,pl.position.z-e.p.z)<8.5
 }
 function land(){
  const e=current;if(e?.kind!=='disco'||!e.armed)return;
  e.armed=false;if(e.phase!=='play')return;
  const p=pl.position,x=p.x-e.p.x,z=p.z-e.p.z,r=Math.hypot(x,z);
  if(Math.abs(p.y-e.level)>.25||r<2.14||r>7.02)return;
  const f=(Math.atan2(z,x)-e.axis)/arc,i=Math.round(f);
  if(Math.abs(f-i)>.45){e.lastHint='Чуть ближе к середине сектора';return}
  const n=(i%5+5)%5;
  if(e.tune[e.index]!==n){
   e.phase='retry';e.timer=1.05;e.pads[n].pulse=.42;bell(0,0,.5);return
  }
  tap(e,n);e.index++;e.lastHint='';
  if(e.index!==e.tune.length)return;
  e.phase=e.round===4?'win':'bonus';e.timer=e.round===4?5:2.2;
  const count=e.round===4?4:e.round;
  for(let j=0;j<count;j++){
   const a=e.axis+(e.round*2.5+j)*TAU/10,r=9.8+(j%2)*1.2;
   for(let k=0;k<32;k++){
    const b=a+.2*k,x=e.p.x+Math.cos(b)*r,z=e.p.z+Math.sin(b)*r,y=ground(x,z);
    if(y<.5||botPointBlocked(x,z,y)||nearChests(x,z,3).some(c=>c.g.position.distanceToSquared(new V(x,y,z))<6))continue;
    stash(x,y,z,e.round>=3);break
   }
  }
  [0,2,4].forEach((n,j)=>bell(n,.14*j,1.5));
  if(e.phase==='win'){
   e.duration=e.age+5;
   for(const p of e.pads)burst(e.p.x+6*Math.cos(p.a),e.level+2.6,e.p.z+6*Math.sin(p.a),hues[e.pads.indexOf(p)],15)
  }
 }
 function danceTick(e,dt,distance){
  const t=e.age;const inside=distance<7.32&&Math.abs(pl.position.y-e.level)<3;
  if(e.phase==='idle'&&inside){replay(e,.68);e.duration=t+120;toast.hidden=true}
  if(!inside&&distance>11&&e.phase!=='idle'&&e.phase!=='win'&&e.phase!=='bonus'){
   e.phase='idle';e.armed=false;e.duration=Math.min(e.duration,t+21)
  }
  if(e.phase==='idle'){
   banner(e,'Диско-арена · '+Math.round(distance)+' м','Войди в круг и запомни мелодию')
  }else{
   e.timer-=dt;
   if(e.timer<=0){
    if(e.phase==='bonus'){e.round++;extend(e);replay(e,.65)}
    else if(e.phase==='retry')replay(e,.3);
    else if(e.phase==='listen'){
     if(e.index<e.tune.length){tap(e,e.tune[e.index++]);e.timer=.82-.04*e.round}
     else{e.phase='play';e.index=0;e.active=-1}
    }
   }
   const tune=e.tune.map((i,j)=>j<e.index?'<b style="--note:#'+hues[i].toString(16).padStart(6,'0')+'">'+(i+1)+'</b>':'<b>•</b>').join('');
   const subtitle=e.phase==='retry'?'Послушай ещё раз':e.phase==='bonus'?'Есть! Сундуки за кругом':e.phase==='win'?'Финал! Забирай сокровища':e.phase==='listen'?'Запомни ноты':e.lastHint||'Повтори прыжками';
   banner(e,subtitle+' · '+e.round+'/4',e.phase==='retry'||e.phase==='win'||e.phase==='bonus'?'Награды остаются на карте':tune,'music')
  }
  e.cursor.visible=false;
  if(inside&&e.phase==='play'){
   const x=pl.position.x-e.p.x,z=pl.position.z-e.p.z,a=(Math.atan2(z,x)-e.axis)/arc;
   e.cursor.visible=distance>=2.14&&distance<=7.02&&Math.abs(a-Math.round(a))<=.45;
   e.cursor.position.set(x,0,z)
  }
  e.sign.visible=e.phase==='idle';e.sign.position.y=2+.2*Math.sin(t*3);
  for(const [i,p] of e.pads.entries()){
   p.pulse=Math.max(0,p.pulse-dt*1.65);
   const f=e.phase==='win'?.7+.3*Math.cos(t*9+i):smooth(p.pulse*1.45);
   p.mat.color.copy(p.base).multiplyScalar(.43+f*.6).lerp(V0Color,f*.48);
   p.tile.position.y=.035*f;
   p.beam.visible=f>.01;p.beam.material.opacity=.26*f;
   p.beam.scale.y=.36+.64*f;p.beam.position.y=2.65*p.beam.scale.y+.15;
   p.note.position.y=.96+f*.78+.08*Math.sin(3*t+i);p.note.scale.x=p.note.scale.y=1.48+.75*f;
   p.glow.material.opacity=.12+f*.8
  }
  instance(e.spark,(o,s)=>{
   const a=s[0]*TAU+t*.4,h=(s[1]+t*.39)%1,r=7.25-.62*h;
   o.position.set(r*Math.cos(a),.24+h*(e.phase==='win'?6:1.5),r*Math.sin(a));o.scale.setScalar((1-h)*.115)
  })
 }
 const V0Color=new T.Color(0xffffff);

 // Open-ended funnel. Twisted bands narrow and fade out before their tips.
 function stream(g,j){
  const v=[],colors=[],ix=[];
  for(let i=0;i<=80;i++){
   const f=i/80,a=f*TAU*(1.25+.12*(j%4))+j*2.4,r=1.68+14*f*f+j%3*.61+Math.sin(f*11+j*.17)*.94;
   const width=(.65+f*2.76)*Math.sin(Math.PI*f)**.45;
   for(const s of [-1,1]){
    v.push(Math.cos(a)*(r+s*width*.44),f*(65.45+(j%3)*.25)+s*width,Math.sin(a)*(r+s*width*.44));
    colors.push(.38+.59*f,.54+.39*Math.sin(f*4),1)
   }
   const k=i*2;if(i)ix.push(k-2,k-1,k,k-1,k+1,k)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(ix);
  const mat=addOwned(new T.MeshBasicMaterial({color:j%4===0?0xb199ff:j%2?0x4ceaff:0xe2faff,vertexColors:true,transparent:true,opacity:j%3?.44:.72,side:T.DoubleSide,depthWrite:false}));
  return mesh(g,geo,mat,0,0,0,true)
 }
 // Inside a building or under a solid overhang the wind never gets a grip.
 function sheltered(q){
  for(const wall of FrontierWorld.boxNear(q.x,q.z)){
   if(wall.inactive||wall.chunk&&wall[5]<=0||q.x<wall[0]||q.x>wall[1]||q.z<wall[2]||q.z>wall[3])continue;
   if(wall[7]>q.y+.65&&wall[7]<q.y+24)return true
  }
  for(const house of Districts.buildings){
   if(Math.abs(q.x-house.x)<house.w*.5+.08&&Math.abs(q.z-house.z)<house.d*.5+.08&&q.y>=house.y-1.2&&q.y<house.y+house.levels*5.15-.08)return true
  }
  return false
 }
 // Wind crests are open tapered ribbons, never a cap above the camera.
 function highWind(g,e){
  const crest=e.crest=group(g);
  crest.visible=false;
  for(let j=0;j<7;j++){
   const v=[],idx=[],color=[];
   for(let i=0;i<=36;i++){
    const u=i/36,a=j*2.4+u*(2.9-.16*(j%4)),d=2.35+1.26*j+.97*Math.cos(u*3+j),w=Math.sin(Math.PI*u)**.83*(.09+j*.029);
    for(const side of [-1,1]){
     const r=d+w*side;
     v.push(Math.sin(a)*r,-.36*j+u*1.33+side*w*.87,Math.cos(a)*r);
     color.push(.12+u*.87,.65+.33*u,1)
    }
    const k=2*i;if(i)idx.push(k-2,k-1,k,k-1,k+1,k)
   }
   const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
   mesh(crest,geo,addOwned(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.79-j*.049,side:T.DoubleSide,depthWrite:false})),0,0,0,true)
  }
  e.motes=sparks(crest,78,material('light',0xbcffff,.93));
  addOwned(e.motes.m)
 }
 function animateWind(e,t){
  const raised=e.launchTime!=null?smooth((t-e.launchTime)/2.47):0;
  const life=smooth((e.duration-t)/1.6),height=raised?1+raised*((e.top-e.p.y-.6)/66-1):1;
  e.swirl.scale.set(life,height*(.3+.7*life),life);
  const c=e.crest,show=life*smooth((raised-.74)/.26);
  c.visible=show>.001;
  if(!c.visible)return;
  c.scale.setScalar(show);c.position.y=e.top-e.p.y-1.95+.27*Math.sin((t-(e.appear||t))*2.3);
  for(let j=0;j<7;j++)c.children[j].rotation.y=-t*(2.48-.17*j);
  instance(e.motes,(o,s,i)=>{
   const f=(s[0]+t*(.32+.12*s[2]))%1,a=i*2.4-t*(1.42+s[1]),r=1.65+8*s[3]+1.3*f;
   o.position.set(Math.sin(a)*r,-3.9+6*f,Math.cos(a)*r);
   o.rotation.set(0,a,-.28);const w=.048*Math.sin(f*Math.PI);o.scale.set(w*(2+11*s[1]),w,w)
  })
 }
 function tornado(g,e){
  highWind(g,e);
  e.phase='draw';e.duration=43;e.swirl=group(g);e.bands=[];
  for(let i=0;i<10;i++)e.bands.push(stream(e.swirl,i));
  e.grit=sparks(e.swirl,110,material('lit',0x677bb4));
  e.spray=sparks(e.swirl,65,material('light',0xa6fbff,.86));
  halo(e.swirl,0x6df6ff,0,3,0,13);halo(e.swirl,0x4e88ff,0,18,0,21);
  e.surge=sparks(e.swirl,64,material('light',0xffeca7,.96));
  e.inner=halo(e.swirl,0x9cfaff,0,8,0,14);
  // Flattened two-sided leaves follow a wide spiral into the foot of the vortex.
  // The funnel has no lid. Fade the inner core as the camera enters it.
  const leaf=addOwned(new T.OctahedronGeometry(1)),count=105;
  const brush=addOwned(new T.MeshBasicMaterial({side:T.DoubleSide}));
  e.leaves=addOwned(new T.InstancedMesh(leaf,brush,count));e.leaves.frustumCulled=false;
  const tone=new T.Color();
  for(let j=0;j<count;j++)e.leaves.setColorAt(j,tone.setHex([0x45db92,0xffb341,0xff7e40,0x167761,0xfcda52,0xafef68][j%6]).convertSRGBToLinear());
  e.swirl.add(e.leaves);
  const shell=addOwned(new T.CylinderGeometry(1,1,1,32,23,true)),v=shell.attributes.position;
  for(let i=0;i<v.count;i++){
   const f=v.getY(i)+.5,r=1.6+13.75*f*f+.35*Math.sin(f*18);
   v.setXYZ(i,v.getX(i)*r+.84*Math.sin(f*7),f*65,v.getZ(i)*r)
  }
  const skin=addOwned(new T.ShaderMaterial({
   uniforms:{clock:{value:0},alpha:{value:1}},transparent:true,side:T.DoubleSide,depthWrite:false,
   vertexShader:'varying vec2 st; void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 st;uniform float clock,alpha;void main(){
    float h=st.y,p=(st.x*6.2831853+clock*1.8)-h*14.1;
    float a=sin(p*4.+h*6.)+.46*sin(p*11.-h*9.-clock*1.7)+.18*sin(p*23.);
    vec3 col=mix(vec3(.18,.23,.55),vec3(.41,.87,1.),smoothstep(-.75,1.4,a));
    float k=smoothstep(0.,.087,h)*(1.-smoothstep(.76,1.,h));
    gl_FragColor=vec4(col,k*alpha*(.32+.124*a));
   }`
  }));
  e.veil=mesh(e.swirl,shell,skin);e.veil.renderOrder=1;
  for(const fx of [e.grit,e.spray,e.surge])addOwned(fx.m);
  e.precise=0;e.combo=0;e.retries=0;e.axis=0;e.rings=[];e.passed=0;e.last=pl.position.clone()
 }
 function launch(e){
  e.phase='lift';e.duration=e.age+38;e.launchTime=e.age;e.liftFrom=pl.position.clone();diveAge=99;
  if(glide)closeGlide();
  skyd=1;vy=0;glideFolded=true;fallPoseBlend=0;hvx=hvz=windX=windZ=0;
  const zone=Battle.nextZone,dx=zone.x-e.p.x,dz=zone.z-e.p.z;
  e.axis=Math.hypot(dx,dz)>26?Math.atan2(dx,dz):yaw+Math.PI;
  const fx=Math.sin(e.axis),fz=Math.cos(e.axis);
  e.fx=fx;e.fz=fz;e.top=Math.max(e.p.y+102,116);
  // Keep all gate planes distinct near the bounds and angle the course inwards.
  const border=Math.min(Math.abs(fx)<1e-5?Infinity:(Math.sign(fx)*1154-e.p.x)/fx,Math.abs(fz)<1e-5?Infinity:(Math.sign(fz)*756-e.p.z)/fz);
  const gap=clamp(Math.min((Math.hypot(dx,dz)+.62*zone.r-48)/8,(border-49)/8),21,42);
  const hand=e.id%2?-1:1,seed=e.id%3;
  for(let i=0;i<8;i++){
   const along=gap*(i+1),offset=hand*[[0,7,16,7,-7,-16,-10,0],[0,-5,-12,1,14,19,7,-2],[0,4,-7,-17,-7,7,15,4]][seed][i]*(gap/42);
   const pos=new V(e.p.x+along*fx+offset*fz,0,e.p.z+along*fz-offset*fx);
   pos.x=clamp(pos.x,-1160,1160);pos.z=clamp(pos.z,-766,766);
   const drop=along*.10+[2,-1.6,2.6,4,.1,-2.1,2.4,.5][i];
   e.top=Math.max(e.top,ground(pos.x,pos.z)+drop+32);
   e.rings.push({pos,drop,rx:[1.34,1.04,.91,1.22,.84,1.07,.95,1.28][i],ry:[1.12,.89,1.03,.82,1.20,1,.94,1.1][i]})
  }
  e.finish=e.rings[7].pos.clone().add(new V(45*fx,0,45*fz));
  e.top=Math.max(e.top,ground(e.finish.x,e.finish.z)+e.rings[7].drop+45);
  e.finish.y=e.top-e.rings[7].drop-10;
  e.gates=group(e.g);
  for(const [i,r] of e.rings.entries()){
   r.pos.y=e.top-r.drop+1;
   r.g=group(e.gates);r.g.position.copy(r.pos).sub(e.p);r.g.rotation.y=e.axis;
   const rim=mesh(r.g,ring,material('light',0x45dfff,.82));rim.scale.setScalar(9.25);r.rim=rim;
   const haloRing=mesh(r.g,ring,material('light',0x47e5ff,.26));haloRing.scale.setScalar(9.85);
   const core=mesh(r.g,ring,material('basic',0xfff8bf));core.scale.setScalar(8.68);
   r.mark=badge(r.g,''+(i+1),0xffd452,0,11,0,3.95);
   r.iris=mesh(r.g,ring,material('light',0xffeb77,.72));r.iris.scale.setScalar(4.75);
   const rail=mesh(r.g,ring,material('lit',0x255484));rail.scale.set(9.61,9.61,17);
   const sleeve=mesh(r.g,ring,material('lit',0xffb43b));sleeve.scale.set(9.18,9.18,10);sleeve.position.z=-.52;
   core.position.z=-.56;rim.position.z=-.88;
   r.ticks=group(r.g);r.ticks.position.z=-.97;
   r.guide=group(r.g);
   for(let i=0;i<3;i++)for(const s of [-1,1]){
    const v=mesh(r.guide,pebble,material('basic',i===0?0xfffcad:0x85faff),s*1.16,-3.34,-2.2-i*3.1);
    v.scale.set(1.67,.19,.32);v.rotation.y=s*.62
   }
   for(let j=0;j<8;j++){
    const a=j*TAU/8,m=mesh(r.ticks,pebble,material('basic',j%2?0xffffff:0xffe84e),9.58*Math.cos(a),9.58*Math.sin(a),0);
    m.scale.set(.97,.46,.47);m.rotation.z=a
   }
  }
  e.path=sparks(e.gates,48,material('light',0x82faff,.94));
  e.shock=mesh(e.gates,ring,material('light',0xffffff,.88));e.shock.visible=false;
  e.gates.visible=false;
  SoundSlots.once('launch_pad',.75);toast.hidden=true;
  burst(pl.position.x,pl.position.y+1,pl.position.z,0x54ebff,28)
 }
 function deploy(e){
  const q=pl.position;
  q.set(e.p.x,e.top,e.p.z);vy=hvx=hvz=windX=windZ=0;skyd=0;glideFolded=false;yaw=Math.atan2(-e.fx,-e.fz);pitch=.17;
  if(glide)closeGlide();openGlide();
  Object.assign(GlideFlight.current,{speed:0,x:e.fx,z:e.fz,view:e.axis,vertical:0,vx:0,vz:0});
  e.phase='hover';e.appear=e.age;e.start=Infinity;e.last.copy(q);e.duration=Infinity;e.gates.visible=true;e.armed=false;bell(4)
 }
 function retire(e){
  ui.hidden=true;e.gates.visible=false;e.phase='lost';e.duration=e.age+1.6;
  windX=windZ=0
 }
 // Baked speckled turf, stone inlays and a compass mosaic occupy one draw.
 function skyGarden(island){
  const c=document.createElement('canvas');c.width=c.height=768;const ctx=c.getContext('2d');
  ctx.fillStyle='#4db38a';ctx.fillRect(0,0,768,768);
  for(let j=0;j<11000;j++){
   const x=(j*713.11)%768,z=(j*32.71)%768;
   ctx.fillStyle=['#b4ee6c66','#40834b44','#1e573c30','#9dd75244','#efed7366'][j%5];
   ctx.beginPath();ctx.ellipse(x,z,1+(j%6),2+(j%9),j,0,TAU);ctx.fill()
  }
  ctx.translate(384,384);
  for(const radius of [71,156,292,365]){
   for(let i=0;i<40;i++){
    const a=i*TAU/40;ctx.beginPath();ctx.arc(0,0,radius,a,a+.15);
    ctx.lineWidth=radius===292?25:11;ctx.strokeStyle=['#dbbc72','#f2ce82','#cd9b60','#f9db8d'][i%4];ctx.stroke()
   }
  }
  for(let j=0;j<16;j++){
   ctx.rotate(TAU/16);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(18,40);ctx.lineTo(0,j%2?113:84);ctx.lineTo(-18,40);
   ctx.closePath();ctx.fillStyle=j%2?'#18425a':'#ffd45c';ctx.fill()
  }
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
  const m=new T.MeshLambertMaterial({map:tex});
  island.geo.push(m,tex);island.turf=m;
  const geo=new T.ConeGeometry(.15,1,5),clumps=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),360);
  island.trees.add(clumps);island.geo.push(geo,clumps.material,clumps);clumps.frustumCulled=false;
  for(let i=0;i<360;i++){
   const a=2.39996*i,d=12.28+2.36*(.5+.49*Math.sin(i*57)),h=.29+.56*Math.cos(i*35)**2;
   dummy.position.set(d*Math.sin(a),.39*h,d*Math.cos(a));dummy.rotation.set(.27,a,.48);dummy.scale.set(1,h,1);dummy.updateMatrix();
   clumps.setMatrixAt(i,dummy.matrix);clumps.setColorAt(i,new T.Color([0xfcb92c,0x168f68,0x9fe136,0x178858,0x4da434,0xff4365,0xedff82][i%7]).convertSRGBToLinear())
  }
 }
 // The island remains independent of other events until its guest leaves.
 const islands=[];
 function buildIsland(e){
  const p=e.finish.clone(),g=group(sc),trees=group(g);g.position.copy(p);g.name='Sky reef';
  const s={g,p,trees,axis:e.axis,trialId:e.id,count:e.precise>=5?7:5,obstacles:[],boxes:[],age:0,ready:false,geo:[],visited:false,away:0};
  skyGarden(s);
  s.animate=makeSkyReef(s,{material,group,mesh,pebble,ring,circle,sparks,instance,smooth,clamp});
  s.animate(0);islands.push(s)
 }
 function detachIsland(s){
  if(s.detached)return;s.detached=true;s.ready=false;
  const p=s.p,idx=PADS.indexOf(s.pad);if(idx>=0)PADS.splice(idx,1);
  if(lastPad&&lastPad[0]===s.pad[0]&&lastPad[1]===s.pad[1])lastPad=null;
  if(Math.hypot(safe.x-p.x,safe.z-p.z)<15.2&&Math.abs(safe.y-p.y)<.9)safe.y=Hs(safe.x,safe.z,safe.y);
  for(const c of s.boxes){
   if(near===c){near=null;prog=0}
   c.open=true;c.inScene=false;sc.remove(c.g);loadedChests.delete(c);
   const pos=c.g.position,key=Math.floor(pos.x/chestCell)+512*Math.floor(pos.z/chestCell);
   const cell=chestGrid.get(key),i=cell?.indexOf(c),j=chests.indexOf(c);
   if(i>=0){cell.splice(i,1);if(!cell.length)chestGrid.delete(key)}
   if(j>=0)chests.splice(j,1)
  }
  s.boxes.length=0
 }
 function crumble(s){
  const p=s.p;
  s.breakT=0;detachIsland(s);
  FieldLoot.floorRemoved([p.x-15,p.x+15,p.z-15,p.z+15,p.y]);
  if(!glide&&!skyd&&!riding&&!Travel.mount&&!Pilot.active){
   skyd=1;diveAge=99;glideFolded=false;fallPoseBlend=1
  }
  if(current?.id===s.trialId)ui.hidden=true;
  SoundSlots.world('wall_break',p,.73);
  burst(p.x,p.y+1,p.z,0xa6fbff,24)
 }
 function disposeIsland(s){
  detachIsland(s);sc.remove(s.g);for(const o of s.geo)o.dispose?.()
 }
 function islandTick(dt){
  for(let i=islands.length-1;i>=0;i--){
   const s=islands[i],p=s.p,t=s.age+=dt;
   if(s.breakT!=null){
    s.breakT+=dt;
    if(s.breakT>1.86){disposeIsland(s);islands.splice(i,1);continue}
   }
   s.animate(t,s.breakT);if(s.breakT!=null)continue;
   if(!s.ready&&t>=1.20){
    s.ready=true;PADS.push(s.pad);
    burst(p.x,p.y+3,p.z,0xffd044,28)
   }
   if(!s.ready)continue;
   while(s.boxes.length<s.count&&t>=1.29+s.boxes.length*.105){
    const j=s.boxes.length,a=s.axis+(j<5?(j-2)*.84:Math.PI+(j===5?-.47:.47)),r=j<5?6:5.2;
    const box=stash(p.x+r*Math.sin(a),p.y,p.z+r*Math.cos(a),true);
    // Keep the path to the gate readable even with seven overlapping shafts.
    box.beamHeight=3.15;
    box.glow.scale.y=.116;
    for(const sprite of box.glow.children)if(sprite.isSprite){
     sprite.position.y/=.116;sprite.scale.y/=.116
    }
    s.boxes.push(box)
   }
   const q=pl.position,d=Math.hypot(q.x-p.x,q.z-p.z),y=q.y-p.y;
   const padLift=skyd&&vy>12&&lastPad&&lastPad[0]===s.pad[0]&&lastPad[1]===s.pad[1];
   if(!s.visited&&((d<15.1&&y>-.65&&y<.94&&!glide&&!skyd&&vy<=.05)||padLift)){
    s.visited=true;
    if(current?.id===s.trialId){current.landed=true;ui.hidden=true}
   }
   if(!s.visited)continue;
   // Running over the rim, jumping away and using the launch pad count.
   // An ordinary jump peaks under 1.4 m and can never trigger this alone.
   s.away=d>15.35||y< -1.58||(y>3.8&&(skyd||glide))?s.away+dt:0;
   if(s.away>=.21)crumble(s)
  }
 }
 function resetIslands(){
  for(const s of islands)disposeIsland(s);
  islands.length=0
 }
 function islandContact(q){
  for(const s of islands){
   const y=q.y-s.p.y;if(!s.ready||y<-.6||y>5.3)continue;
   for(const [x,z,r,h] of s.obstacles){
    const dx=q.x-x,dz=q.z-z,d=dx*dx+dz*dz;
    if(y>=h||d>=r*r)continue;
    const f=r/Math.sqrt(d||1);q.x=x+(d?dx*f:r);q.z=z+dz*f
   }
  }
 }
 function trialFloor(x,z,py,h){
  const e=current;
  if(e?.kind==='disco'&&e.level!=null){
   const d=Math.hypot(x-e.p.x,z-e.p.z);
   if(d<=7.26)h=Math.max(h,e.level);
   else if(d<9.2)h+=(Math.max(h,e.level)-h)*smooth((9.2-d)/1.94)
  }
  for(const s of islands)if(s.ready&&py>=s.p.y-.72&&(x-s.p.x)**2+(z-s.p.z)**2<225)h=Math.max(h,s.p.y);
  return h
 }

 function vortexTick(e,dt,distance){
  const q=pl.position,t=e.age;
  animateWind(e,t);
  if(e.swirl.visible){
   const calm=window.TSMeridian?.calm;
   const proximity=1-smooth((distance-22)/196);
   if(typeof Solstice!=='undefined')Solstice.signal(0,proximity*smooth(t*.6)*smooth((e.duration-t)/1.6));
   const spin=calm?t*.58:t;
   e.inner.material.opacity=.29+(calm?0:.102*Math.sin(t*4));
   e.veil.material.uniforms.clock.value=spin;
   e.veil.material.uniforms.alpha.value=.24+.76*smooth((distance-3)/18);
   for(let j=0;j<e.leaves.count;j++){
    const a=(j*.618034+spin*(.175+.016*(j%5)))%1,theta=j*2.4-a*10.89;
    const r=2.6+(23+j%11)*(1-a)**2+6*a**3;
    dummy.position.set(r*Math.sin(theta),.61+27*a*a+.44*Math.sin(a*21+j),r*Math.cos(theta));
    const s=(.147+.23*((j*3)%7)/7)*Math.sin(a*Math.PI);
    dummy.scale.set(s*1.92,.19*s,s);
    dummy.rotation.set(spin*4+j,theta,spin*3+j*.27);dummy.updateMatrix();
    e.leaves.setMatrixAt(j,dummy.matrix)
   }
   e.leaves.instanceMatrix.needsUpdate=true;
   instance(e.surge,(o,s,i)=>{
    const f=(s[0]+t*.72)%1,a=i*2.4-t*1.78,r=3.2+21*(1-f)**2;
    o.position.set(r*Math.sin(a),.48+7*f*f,r*Math.cos(a));
    o.rotation.set(0,a+.42,-.5);o.scale.set(.06,.07,(.6+s[2])*Math.sin(Math.PI*f))
   });
   for(let i=0;i<e.bands.length;i++)e.bands[i].rotation.y=-spin*(2.7+.12*i);
   for(const b of [e.grit,e.spray])instance(b,(o,s)=>{
    const h=(s[0]+t*(.14+.15*s[2]))%1,a=s[1]*TAU-t*(3+s[3]),r=1.7+15*h*h+3*s[2];
    o.position.set(Math.cos(a)*r,65*h,Math.sin(a)*r);o.rotation.set(a,a*2,h*3);
    const u=(.12+s[3]*.31)*Math.sin(h*Math.PI);o.scale.set(u,u*.5,b===e.grit?u:u*4)
   })
  }
  if(e.phase==='draw'){
   banner(e,'Воздушная гонка · '+Math.round(distance)+' м','Влети в торнадо и пройди 8 колец за 30 секунд');
   if(!riding&&!Pilot.active&&!Mayhem.riding&&!Travel.mount&&!zip&&!inCan&&!Travel.climbing&&distance<36&&!sheltered(q)){
    if(glide&&distance<30&&q.y<e.p.y+37){
     const f=(1-distance/30)*dt*2.6;
     q.x+=(e.p.x-q.x)*f;q.z+=(e.p.z-q.z)*f
    }
    if(distance<8.6&&q.y<e.p.y+30&&q.y>e.p.y-5&&FieldLoot.line(q,e.p.x,e.p.y+1.8,e.p.z))launch(e)
   }
  }else if(e.phase==='lift'){
   banner(e,'Наверху — 8 колец','Пролети через них по порядку и открой остров с сундуками');
   if(glide)closeGlide();skyd=1;glideFolded=true;
   const u=clamp((t-e.launchTime)/2.6),a=u*8,drift=2.5*Math.sin(u*Math.PI);
   const pull=smooth(u*3);
   q.x=e.liftFrom.x+(e.p.x-e.liftFrom.x)*pull+drift*Math.sin(a);q.z=e.liftFrom.z+(e.p.z-e.liftFrom.z)*pull+drift*Math.cos(a);
   q.y=e.liftFrom.y+(e.top-e.liftFrom.y)*smooth(u);vy=0;hvx=hvz=0;
   const delta=Math.atan2(-e.fx,-e.fz)-yaw;
   yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*5);pitch+=(.17-pitch)*Math.min(1,dt*4);
   if(u>=1)deploy(e)
  }else if(e.phase==='hover'||e.phase==='race'){
   const r=e.rings[e.passed],fly=GlideFlight.current;
   if(t-e.start>=30){
    e.phase='lost';e.duration=t+3;e.gates.visible=false;
    banner(e,'Время вышло','Кольца пройдены · '+e.passed+'/8');return
   }
   // Twin rows of moving sparks trace the bend to the NEXT gate.
   const next=e.rings[e.passed+1]?.pos||e.finish;
   instance(e.path,(o,s,i)=>{
    const f=((i>>1)/24+t*.61)%1,side=i%2?1:-1;
    o.position.copy(r.pos).lerp(next,f).sub(e.p);
    o.position.x+=side*4.85*e.fz;o.position.z-=side*4.85*e.fx;o.position.y-=2.4;
    o.rotation.y=e.axis;
    const scale=.15+.09*Math.sin(f*Math.PI);o.scale.set(scale,scale,scale*5)
   });
   if(e.shock.visible){
    const f=(t-e.hitAt)/.44;e.shock.visible=f<1;e.shock.scale.setScalar(8+13*f);
    e.shock.position.copy(e.lastGate).sub(e.p);e.shock.position.x+=e.fx*43*f;e.shock.position.z+=e.fz*43*f
   }
   for(let j=e.passed;j<8;j++){
    const gate=e.rings[j];gate.guide.visible=gate.iris.visible=gate.ticks.visible=j===e.passed;gate.guide.position.z=.74*Math.sin(t*4);gate.ticks.rotation.z=t*(j%2?1:-1);gate.mark.visible=j===e.passed;
    gate.rim.material=material('light',j===e.passed?0xffcf38:0x45dfff,.82);
    const size=(j===e.passed?1+.026*Math.sin(t*5):1)*(.001+.999*smooth((t-e.appear-.106*j)/.69));
    gate.g.scale.set(gate.rx*size,gate.ry*size,size)
   }
   const dx=r.pos.x-q.x,dz=r.pos.z-q.z,d=Math.hypot(dx,dz);
   if(!glide||!fly||q.y<r.pos.y-16||d>88){retire(e);return}
   if(e.phase==='hover'){
    const u=t-e.appear,forward=k.KeyW||k.ArrowUp||jz<-.28;
    if(!forward)e.armed=true;
    q.set(e.p.x,e.top+.78*Math.sin(u*2.3),e.p.z);vy=hvx=hvz=0;
    Object.assign(fly,{speed:0,vx:0,vz:0,hold:0,spool:0,vertical:0,x:-Math.sin(yaw),z:-Math.cos(yaw),view:Math.atan2(-Math.sin(yaw),-Math.cos(yaw))});
    e.last.copy(q);e.path.visible=false;
    const startKey=touchUI?'Стик вперёд':e.armed?'Нажми W':'Отпусти W и нажми снова';
    banner(e,'Пролети через 8 колец по порядку',startKey+' — старт  •  '+(touchUI?'Сложи крыло':'S или сложи крыло')+' — вниз','race');
    if(k.KeyS||k.ArrowDown||jz>.44){retire(e);return}
    if(u>.38&&forward&&e.armed){e.phase='race';e.start=t;e.duration=t+31;e.path.visible=true}
    return
   }
   const remaining=Math.max(0,Math.ceil(30-(t-e.start)));
   const angle=Math.atan2(dx,dz)-Math.atan2(-Math.sin(yaw),-Math.cos(yaw));
   const hint=Math.cos(angle)<.55?(Math.sin(angle)>0?'← Поверни влево':'Поверни вправо →'):'W — разгон • A / D — поворот';
   const info=t-e.hitAt<.61?e.flash:'Пролети через кольцо '+(e.passed+1)+'   •   '+hint;
   banner(e,remaining+' с　·　'+e.passed+'/8　·　'+(e.precise>=5?'Бонус +2':'В центр '+e.precise+'/5'),info,remaining<6?'urgent':'race');
   if(fly&&glide){
    // Small vertical lift in the wind lane, with horizontal steering left to the player.
    if(d<52&&Math.cos(angle)>.35&&fly.speed>1){
     const dy=r.pos.y-1-q.y;
     fly.vertical+=(clamp(dy*Math.max(14,fly.speed)/Math.max(7,d),-6.5,6)-fly.vertical)*(1-Math.exp(-dt*8))
    }
    // Intersect the swept flight segment with the gate plane, including reverse passes.
    const prev=(e.last.x-r.pos.x)*e.fx+(e.last.z-r.pos.z)*e.fz,now=-dx*e.fx-dz*e.fz;
    if(prev*now<=0||Math.abs(now)<1.3){
     const v=V1.copy(e.last).lerp(q,clamp(prev/(prev-now||1))).sub(r.pos);v.y+=1;
     if((v.x*v.x+v.z*v.z)/(r.rx*r.rx)+v.y*v.y/(r.ry*r.ry)<9.25**2){
      const clean=v.lengthSq()<=4.75**2;
      e.precise+=Number(clean);e.combo=clean?e.combo+1:0;e.hitAt=t;e.lastGate=r.pos;
      e.flash=clean?(e.precise===5?'Бонус! Ещё два сундука':'Точно в центр!  ×'+e.combo):'Кольцо пройдено!';
      e.shock.rotation.y=e.axis;e.shock.visible=true;
      r.g.visible=false;e.passed++;bell((e.passed-1)%5,0,e.passed>5?1.5:1);
      fly.speed=Math.min(clean?46:42,fly.speed+(clean?7:3));
      if(clean){fly.jet=.74;burst(q.x,q.y+2,q.z,0xffd23a,14)}
      burst(q.x,q.y+1,q.z,0x8dffff,18);
      if(e.passed===8){
       buildIsland(e);window.Resonance?.play('found',.44);e.phase='won';e.duration=t+7;e.won=t;
       [0,2,4].forEach((n,i)=>bell(n,i*.14,2));
       e.gates.visible=false;
       banner(e,'8 из 8!  ·  '+(e.precise>=5?'7 сундуков':'5 сундуков'),'Остров прямо по курсу!')
      }
     }
    }
   }
   if(e.phase==='race'){
    const behind=-dx*e.fx-dz*e.fz;
    if(behind>6){
     banner(e,'Развернись к кольцу '+(e.passed+1)+'  ·  '+remaining+' с','Пролети сквозь обод с любой стороны')
    }
    if(q.y<r.pos.y-12||d>76||(d>46&&Math.cos(angle)<-.4)){retire(e);return}
   }
   e.last.copy(q);
  }else if(e.phase==='won'){
   const fly=GlideFlight.current;
   if(!e.landed&&fly&&t-e.won<4&&q.y>e.finish.y&&Math.hypot(q.x-e.finish.x,q.z-e.finish.z)<54){
    const dx=e.finish.x-q.x,dz=e.finish.z-q.z,d=Math.hypot(dx,dz);
    if(d>1&&!(k.KeyA||k.KeyD||k.KeyS||k.ArrowLeft||k.ArrowRight)){
     const a=Math.atan2(fly.x,fly.z),b=Math.atan2(dx,dz)-a,c=a+Math.atan2(Math.sin(b),Math.cos(b))*Math.min(1,dt*5);
     fly.x=Math.sin(c);fly.z=Math.cos(c)
    }
    fly.speed=Math.min(fly.speed,clamp(d*.96,1,24));fly.vertical=-3.8
   }
  }
 }

 function meteor(g,e){
  e.fallFX=MeteorFX.create(g,e.p,pl.position,5)
 }
 function beamLink(g,mat,a,b,r){
  const d=new V().subVectors(b,a),m=mesh(g,new T.CylinderGeometry(1,1,1,8),mat,0,0,0,true);
  m.position.copy(a).addScaledVector(d,.5);m.scale.set(r,d.length(),r);
  m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return m
 }
 function supply(g,e){
  decal(g,e.p,11);const fall=group(g),canopy=group(fall);canopy.position.y=9;
  const palette=[0xf15182,0xffca63,0x51dfe9,0xffe9b0];
  // A closed dome with a shared seam, one draw and matching normals
  // on the border between different fabric panels.
  const cloth=new T.SphereGeometry(5,72,12,0,2*Math.PI,0,Math.PI/2).toNonIndexed();
  const rgb=[],color=new T.Color(),uv=cloth.attributes.uv;
  for(let i=0;i<uv.count;i+=3){
   const a=(uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/3;
   color.setHex(palette[Math.floor(a*12)%4]).convertSRGBToLinear();
   for(let j=0;j<3;j++)rgb.push(color.r,color.g,color.b)
  }
  cloth.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const fabric=addOwned(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh(canopy,cloth,fabric,0,0,0,true).scale.y=.6;
  circle(canopy,0xffdb88,5,0,.85);
  const cord=material('lit',0xeac98c);
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   beamLink(canopy,cord,new V(Math.cos(a)*4.8,0,Math.sin(a)*4.8),new V(Math.cos(a)*1.15,-7,Math.sin(a)*1.15),.075)
  }
  const body=group(fall);mesh(body,new T.BoxGeometry(2.8,1.84,2.8),material('lit',0x275884),0,1.15,0,true);
  for(const x of [-1,1])for(const z of [-1,1]){
   mesh(body,new T.BoxGeometry(.20,2.03,.20),material('lit',0xffbf54),x*1.34,1.15,z*1.34,true)
  }
  for(const y of [.25,2.12])mesh(body,new T.BoxGeometry(2.95,.16,2.95),material('lit',0xe6b451),0,y,0,true);
  mesh(body,new T.OctahedronGeometry(.62),material('lit',0x66fff1),0,1.2,1.5,true);
  const beacon=halo(g,0x62ecff,0,2,0,7);
  const column=mesh(g,cone,material('light',0x63deff,.16),0,13,0);column.scale.set(2,24,2);
  fall.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  column.renderOrder=2;beacon.renderOrder=3;
  Object.assign(e,{fall,canopy,beacon,rings:[pulseRing(g,0xffdb72,4,.28)]})
 }
 function ice(g,e){
  decal(g,e.p,15);
  const pos=[],uv=[],idx=[],N=48,R=7;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,r=(13+Math.sin(a*7)*.9)*j/R,x=Math.cos(a)*r,z=Math.sin(a)*r;
   pos.push(x,ground(e.p.x+x,e.p.z+z)-e.p.y+.24,z);uv.push(.5+x/28,.5+z/28);
   if(j<R&&i<N){const k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  mesh(g,geo,material('lit',0x8de3ff,.68,'cyclone_cloud'),0,0,0,true);
  const crystals=new T.InstancedMesh(rock,material('lit',0x9deaff),45);g.add(crystals);
  for(let i=0;i<45;i++){
   const a=i*2.39996,r=10+(i%5)*.82,x=Math.cos(a)*r,z=Math.sin(a)*r;
   dummy.position.set(x,ground(e.p.x+x,e.p.z+z)-e.p.y+.5,z);
   dummy.rotation.set(Math.sin(a)*.24,a,Math.cos(a)*.24);dummy.scale.set(.22+(i%3)*.13,.65+(i%5)*.45,.22+(i%3)*.13);
   dummy.updateMatrix();crystals.setMatrixAt(i,dummy.matrix)
  }crystals.instanceMatrix.needsUpdate=true;
  Object.assign(e,{pts:sparks(g,170,material('light',0xd9f9ff,.9))})
 }
 function ground(x,z){
  const y=Hs(x,z);return Number.isFinite(y)?y:0
 }
 function arenaSite(x,y,z){
  if(nearChests(x,z,8).some(c=>Math.hypot(c.g.position.x-x,c.g.position.z-z)<8))return false;
  for(const c of FrontierWorld.circleNear(x,z))if(c.hi>y&&c.lo<y+2&&Math.hypot(x-c[0],z-c[1])<7.4+c[2])return false;
  for(const q of FrontierWorld.boxNear(x,z))if(y+2>q[7]&&q[8]>y+.1&&x>q[0]-7&&x<q[1]+7&&z>q[2]-7&&z<q[3]+7)return false;
  for(let j=0;j<12;j++){
   const a=j*TAU/12,u=x+Math.cos(a)*7,v=z+Math.sin(a)*7,h=ground(u,v);
   if(Math.abs(h-y)>1.22||botPointBlocked(u,v,h))return false
  }
  return true
 }
 function choose(kind){
  const p=pl.position;cam.getWorldDirection(V0);V0.y=0;V0.normalize();
  for(let i=0;i<80;i++){
   const ang=(i===0?0:rnd(-1.25,1.25)),dx=V0.x*Math.cos(ang)-V0.z*Math.sin(ang),dz=V0.x*Math.sin(ang)+V0.z*Math.cos(ang);
   const d=rnd(25,55),x=p.x+dx*d,z=p.z+dz*d,y=ground(x,z);
   if(y<1||Math.abs(y-H(x,z))>1.4||botPointBlocked(x,z,y)||Battle.outside(x,z,12))continue;
   if([ground(x+5,z),ground(x-5,z),ground(x,z+5),ground(x,z-5)].some(h=>Math.abs(h-y)>3))continue;
   if(kind==='disco'&&!arenaSite(x,y,z))continue;
   return new V(x,y,z)
  }
  if(kind==='disco')return null;
  const x=p.x+V0.x*18,z=p.z+V0.z*18,y=ground(x,z);
  return y>0?new V(x,y,z):null
 }
 function stopVoice(){
  for(const id of ['tornado_loop','ice_loop'])window.Resonance?.loop(id,false)
 }
 function audioTick(){
  if(!current||paused||Battle.watching||Battle.ended||window.mutedFX||document.hidden)return;
  const e=current,t=e.age;
  if(e.kind!=='ice'&&e.kind!=='tornado')return;
  const d=Math.hypot(pl.position.x-e.p.x,pl.position.z-e.p.z);
  if(e.kind==='ice'){
   window.Resonance?.loop('ice_loop',d<97,.185*(1-smooth(d/97)));return
  }
  // Keep the storm audible from the top of the funnel into the first rings.
  const tail=e.phase==='race'?.21:e.phase==='won'?.21*(1-smooth((t-e.won)/4)):0;
  const f=Math.max(tail,(1-smooth(d/155))/(1+d/59))*smooth((e.duration-t)/1.6);
  window.Resonance?.loop('tornado_loop',f>.01,.38*f,e.phase==='lift'?1.17:.96)
 }
 function playVoice(kind){
  if(kind==='meteor')WorldAudio.play('meteor_fall',current.p,.95);
  if(kind==='supply')WorldAudio.play('supply_drop',current.p,.74);
  if(kind==='ice')WorldAudio.play('ice_crack',current.p,.61)
 }
 function clear(){
  current?.fallFX?.dispose();stopVoice();if(ui)ui.className="";root.clear();for(const o of owned)o.dispose();owned.clear();current=null;windX=windZ=0;
  if(dancing){pl.rotation.z=0;dancing=false}if(ui)ui.hidden=true;if(toast)toast.hidden=true
 }
 function reset(){clear();resetIslands();serial=0;iceX=iceZ=0;clock=0;next=7;sequence=0;if(!root.parent)sc.add(root)}
 function callout(title,detail="СОБЫТИЕ НА ОСТРОВЕ",duration=4){
  if(!toast){toast=document.createElement('div');toast.id='spectacleToast';document.body.append(toast)}
  toast.innerHTML='<small>'+detail+'</small><strong>'+title+'</strong>';
  toast.style.animationDuration=duration+'s';
  toast.hidden=false;toast.classList.remove('arrive');void toast.offsetWidth;toast.classList.add('arrive');toastUntil=clock+duration
 }
 function say(kind){callout(names[kind],undefined,kind==='meteor'?1.65:4)}
 function trigger(kind,p=null,force=false){
  if(!names[kind]||gameMode!=='competition'||(!force&&current))return false;
  if(current?.phase&&!['idle','draw','lost'].includes(current.phase))return false;
  if(kind==='disco'&&p&&!arenaSite(p.x,p.y,p.z))p=null;
  p=p?.clone()||choose(kind);if(!p)return false;
  clear();if(!root.parent)sc.add(root);
  const g=group(root);g.position.copy(p);
  const e={id:++serial,kind,p,g,age:0,duration:kind==='tornado'?32:kind==='disco'?28:23,hit:false};
  current=e;({disco,tornado,meteor,supply,ice})[kind](g,e);say(kind);if(kind!=='disco')playVoice(kind);
  if(!ui){ui=document.createElement('div');ui.id='spectacleStatus';document.body.append(ui)}
  ui.hidden=false;return true
 }
 function reward(p){
  for(let i=0;i<2;i++){
   const x=p.x+(i?3:-3),z=p.z+2,y=ground(x,z);
   if(botPointBlocked(x,z,y))continue;
   const c=sharedChest();c.g.position.set(x,y,z);c.open=false;c.t=0;c.rare=true;c.gold=true;c.inScene=false;
   chests.push(c);indexChest(c)
  }
 }
 function tick(dt){
  if(gameMode!=='competition'||paused||Battle.ended||Battle.watching)return;
  islandTick(dt);
  if(!current&&(riding||skyd||glide||Pilot.active||Travel.mount))return;
  clock+=dt;
  if(toast&&clock>toastUntil)toast.hidden=true;
  if(!current&&clock>=next&&Battle.zone.r>150){
   const order=['disco','tornado','meteor','supply','ice'];
   if(trigger(order[sequence%order.length])){sequence++;next=clock+32+Math.random()*5}
   else {sequence++;next=clock+2}
  }
  const e=current;if(!e)return;
  e.age+=dt;const t=e.age,g=e.g,p=e.p;
  const distance=Math.hypot(pl.position.x-p.x,pl.position.z-p.z);
  if(ui&&e.kind!=='disco'&&e.kind!=='tornado'){
   const meteor=e.kind==='meteor',incoming=meteor&&t<5;
   const label=meteor&&!incoming?'Место падения':names[e.kind];
   const status='◆  '+label+'  ·  '+Math.round(distance)+' м  ·  '+(incoming?'Удар через ':'')+Math.max(0,Math.ceil((incoming?5:e.duration)-t))+' с';
   if(ui.textContent!==status)ui.textContent=status
  }
  if(e.kind==='disco'){
   danceTick(e,dt,distance)
  }else if(e.kind==='tornado'){
   vortexTick(e,dt,distance)
  }else if(e.kind==='ice'){
   instance(e.pts,(o,s)=>{const a=s[0]*Math.PI*2+t*.2,r=2+s[1]*15;
    o.position.set(Math.cos(a)*r,((s[2]*10+t*(.5+s[3]))%10)+.4,Math.sin(a)*r);
    o.scale.setScalar(.035+s[3]*.06);o.rotation.y=a});
  }else if(e.kind==='supply'){
   const f=smooth(t/8);e.fall.position.set(Math.sin(t*1.4)*(1-f)*2,65*(1-f),Math.cos(t*1.1)*(1-f)*2);
   e.fall.rotation.y=Math.min(t,8)*.15;const pack=smooth((t-7.65)/.46);
   e.canopy.scale.set(1-.96*pack,1-.995*pack,1-.96*pack);
   e.canopy.position.y=9-6.8*pack;e.canopy.visible=pack<1;e.beacon.visible=f>=1;
   e.rings[0].scale.setScalar(4+Math.sin(t*3)*.35);
   if(f>=1&&!e.hit){e.hit=true;WorldAudio.play('tree_land',p,.7);reward(p);say('supply')}
   if(f===1){e.fall.scale.setScalar(1-smooth((t-8.1)/.55));e.fall.visible=t<8.66}
  }else if(e.kind==='meteor'){
   e.fallFX?.tick(t,cam);
   if(!e.hit&&t>=5){
    e.hit=true;
    const impact=new V(p.x,p.y+1.2,p.z);WorldAudio.play('meteor_hit',impact,1);
    if(GameSpace.blastNear(impact,pl.position,13)){
     hurt(22,false,impact);vy=Math.max(vy,5);skyd=0
    }
    if(!MeteorFX.reduced&&distance<82)shake=Math.max(shake,.42*(1-distance/82));
    reward(p)
   }
   if(t>=10.3&&e.fallFX){e.fallFX.dispose();e.fallFX=null}
  }
  if(e.age>=e.duration){next=Math.max(next,clock+5);clear()}
 }
 function slide(dt,dx,dz){
  const e=current,q=pl.position;
  const on=e?.kind==='ice'&&Math.hypot(q.x-e.p.x,q.z-e.p.z)<13;
  const n=Math.hypot(dx,dz)||1,drag=Math.exp(-dt*(on?.95:5));
  iceX=(iceX+(on?dx/n*4*dt:0))*drag;iceZ=(iceZ+(on?dz/n*4*dt:0))*drag;
  let wx=0,wz=0;
  if(e?.kind==='tornado'&&e.phase==='draw'&&q.y<e.p.y+34){
   const x=e.p.x-q.x,z=e.p.z-q.z,d=Math.max(.1,Math.hypot(x,z));
   if(d<36&&sheltered(q)){windX=windZ=0;return {x:0,z:0}}
   if(d<36&&!Mayhem.riding&&q.y>e.p.y-5&&FieldLoot.line(q,e.p.x,e.p.y+2,e.p.z)){
    const f=(1-d/36)*138/d;
    wx=(x-z*.39)*f;wz=(z+x*.39)*f
   }
  }
  const wdrag=Math.exp(-dt*1.8);
  windX=(windX+wx*dt)*wdrag;windZ=(windZ+wz*dt)*wdrag;
  const speed=Math.hypot(windX,windZ);if(speed>17){windX*=17/speed;windZ*=17/speed}
  return {x:(iceX+windX)*dt,z:(iceZ+windZ)*dt}
 }
 function pose(){
  const e=current,ok=e?.kind==='disco'&&Math.hypot(pl.position.x-e.p.x,pl.position.z-e.p.z)<18&&!ads&&!build&&!glide&&!riding&&!Pilot.active&&!Travel.mount&&
   !(k.KeyW||k.KeyA||k.KeyS||k.KeyD||k.ArrowUp||k.ArrowDown||k.ArrowLeft||k.ArrowRight);
  if(ok){pl.rotation.z=Math.sin(e.age*5)*.11;dancing=true}
  else if(dancing){pl.rotation.z=0;dancing=false}
 }
 function map(ctx,tc,big){
  if(!current&&!islands.length)return;
  for(const s of islands){
   if(s.breakT!=null)continue;
   const [x,y]=tc(s.p.x,s.p.z);ctx.fillStyle='#ffdc61';ctx.fillRect(x-4,y-4,8,8)
  }
  if(!current||current.phase==='won')return;
  const point=current.phase==='race'?current.rings[current.passed].pos:current.p;
  const [x,y]=tc(point.x,point.z);
  ctx.save();ctx.fillStyle='#ff67c8';ctx.strokeStyle='#ffe28c';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,big?7:4,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()
 }
 window.eventFloor=trialFloor;
 return {sheltered,reset,clear,tick,pose,slide,jump,land,islandContact,audioTick,trigger,map,get target(){return current},get active(){return current?.kind||null}}
})();
