// One eruption per competition. The front, warning edge and damage use the same terrain field.
const Caldera=(()=>{
 'use strict';
 const T=THREE,TAU=2*Math.PI,wait=8,duration=46,step=2.25,N=112,half=N*step/2;
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
 let active=null,spent=false,panel;
 function hide(){if(panel)panel.hidden=true}
 function reset(){
  if(active){sc.remove(active.g);active.g.traverse(o=>{if(o.isInstancedMesh)o.dispose?.()});active.disposables.forEach(o=>o.dispose());active=null}
  spent=false;hide()
 }
 function label(a,b,danger){
  if(!panel){panel=document.createElement('div');panel.id='eruptionWarning';document.body.append(panel)}
  panel.hidden=false;panel.classList.toggle('danger',danger);
  if(panel.dataset.title===a+b)return;
  panel.dataset.title=a+b;panel.innerHTML='<strong>'+a+'</strong><span>'+b+'</span>'
 }
 function spawn(z){
  const p={x:-210,y:VOLC,z:125},g=new T.Group(),disposables=new Set(),keep=o=>(disposables.add(o),o);
  sc.add(g);g.position.set(p.x,p.y,p.z);
  const a=active={g,p,t:-wait,hit:0,disposables,rows:0,rocks:[],heights:new Float32Array((N+1)**2),times:new Float32Array((N+1)**2),axis:Math.atan2(z.x-p.x,z.z-p.z)};
  spent=true;
  const mat=hex=>keep(new T.MeshBasicMaterial({color:new T.Color(hex).convertSRGBToLinear()}));
  const shape=(parent,geo,m,x,y,z)=>{
   const o=new T.Mesh(geo,m);parent.add(o);o.position.set(x,y,z);return o
  };
  const sun=mat(0xffec74),ember=keep(new T.IcosahedronGeometry(1,0));
  const glow=keep(new T.MeshBasicMaterial({color:0xff9e31,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  a.wave=shape(g,keep(new T.TorusGeometry(1,.028,6,64)),glow,0,4,0);
  a.wave.rotation.x=Math.PI/2;
  a.tails=new T.InstancedMesh(ember,mat(0xffffff),84);a.tails.frustumCulled=false;g.add(a.tails);a.tails.setColorAt(0,sun.color);a.tails.count=0;
  a.ejecta=new T.InstancedMesh(ember,sun,92);a.ejecta.frustumCulled=false;g.add(a.ejecta);a.ejecta.visible=false;
  a.ash=new T.InstancedMesh(keep(new T.OctahedronGeometry(1)),mat(0xffffff),112);a.ash.frustumCulled=false;g.add(a.ash);
  const chip=new T.Color();
  for(let i=0;i<112;i++)a.ash.setColorAt(i,chip.setHex([0xff5213,0xffd25d,0xff8e11,0xffed98,0x4e3346][i%5]).convertSRGBToLinear());
  const smoke=keep(new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.68,depthWrite:false}));
  a.smoke=new T.InstancedMesh(ember,smoke,19);a.smoke.frustumCulled=false;g.add(a.smoke);
  const molten=keep(new T.MeshBasicMaterial({vertexColors:true}));
  a.flameGeo=keep(flameTongue());a.flameMat=keep(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false}));
  const axes=keep(new T.TorusGeometry(2.9,.095,6,32));
  a.prepared=0;a.prepareRock=i=>{
   // Choose open ground in the final circle. The projectile still leaves the real crater.
   let target;
   for(let j=0;j<26;j++){
    const b=a.axis+i*2.4+j*.87,d=(.21+.56*((i*7+j*3)%13)/13)*Math.min(92,z.r||86);
    const x=z.x+Math.sin(b)*d,w=z.z+Math.cos(b)*d,h=H(x,w);
    if(h<.6||botPointBlocked(x,w,h)||Hs(x,w)>h+.6)continue;
    target=new T.Vector3(x-p.x,h-p.y+.21,w-p.z);break
   }
   if(!target)return;
   const reticle=shape(g,axes,sun,target.x,target.y,target.z);reticle.rotation.x=Math.PI/2;
   const m=shape(g,clod(keep,i),molten,0,0,0);m.scale.setScalar(1.33);
   a.rocks.push({m,target,world:target.clone().add(p),reticle,flight:3+Math.min(4,target.length()/160),time:.6+i*4.9,landed:false});m.visible=reticle.visible=false
  }
  // Local halo keeps the world lighting program unchanged.
  a.light=shape(g,keep(new T.PlaneGeometry(37,37)),keep(new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{power:{value:0}},
    vertexShader:'varying vec2 q;void main(){q=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec2 q;uniform float power;void main(){float r=max(0.,1.-2.*length(q));gl_FragColor=vec4(1.,.23,.04,r*r*power);}'
  })),0,8,0);
  a.v=new Float32Array((N+1)**2*3);
  const indices=new Uint16Array(N*N*6);let at=0;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const k=j*(N+1)+i;indices[at++]=k;indices[at++]=k+1;indices[at++]=k+N+1;indices[at++]=k+1;indices[at++]=k+N+2;indices[at++]=k+N+1
  }
  const field=keep(new T.BufferGeometry());field.setIndex(new T.BufferAttribute(indices,1));
  field.setAttribute('position',new T.BufferAttribute(a.v,3));field.setAttribute('arrival',new T.BufferAttribute(a.times,1));
  a.clock={value:-wait};
  const lava=keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{age:a.clock},vertexShader:
   'attribute float arrival;varying float at;varying vec2 place;void main(){at=arrival;place=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
    varying float at; varying vec2 place; uniform float age;
    void main(){
     float time=age-at;
     if(time < -2.25)discard;
     float h=length(place)*1.3-age*3.;
     vec2 q=place*.89;float h1=sin(h+sin(q.y*1.43))+sin(q.y*.88+q.x*1.73+age)+cos(q.y*2.6-q.x*.87+age*.5);
     float f=smoothstep(-1.35,1.4,h1);
     vec3 col=mix(vec3(.52,.026,.05),vec3(1.,.38,.024),f);
     col=mix(col,vec3(1.,.94,.35),pow(f,5.)*.89);
     if(time<0.){
      float pulse=.5+.5*sin(age*10.);if(fract(h*.23+q.x*.17+q.y*.21)>.36)discard;
      col=mix(vec3(1.,.19,.04),vec3(1.,.92,.35),pulse);
     }else if(time<.35)col=vec3(1.,.95,.58);
     gl_FragColor=vec4(col,1.);
    }`}));
  a.field=shape(g,field,lava,0,0,0);a.field.visible=false;
  a.keep=keep;cue('vent_rumble',.33)
 }
 // Spread generation over the warning. Do not sample procedurally generated terrain every frame.
 function bake(a){
  const end=Math.min(N+1,a.rows+(a.t>-3?3:1));
  for(;a.rows<end;a.rows++)for(let i=0;i<=N;i++){
   const k=a.rows*(N+1)+i,x=i*step-half,z=a.rows*step-half,r=Math.hypot(x,z);
   if(r>125){
    a.times[k]=95;a.v[3*k]=x;a.v[3*k+1]=-a.p.y;a.v[3*k+2]=z;continue
   }
   const angle=Math.atan2(x,z)-a.axis;
   const bed=Math.max(0,H(a.p.x+x,a.p.z+z)),y=bed;
   let dist=Infinity;
   for(const b of [-1.52,-.8,-.28,.26,.78,1.53,2.52,-2.6]){
    const delta=angle-b-.11*Math.sin(r*.081+b*5)-.04*Math.sin(r*.21+b);
    dist=Math.min(dist,Math.abs(delta-TAU*Math.round(delta/TAU))*r)
   }
   const banks=5.2+Math.sin(r*.24)*1.12+Math.min(4,Math.max(0,a.p.y-bed)*.33);
   const uphill=Math.max(0,bed-a.p.y-21),edge=Math.max(0,dist-banks)*5;
   a.heights[k]=y+.29;
   a.times[k]=r<16?r/6:2.65+(r-16)*.235+edge+uphill*2;
   if(dist>banks+4||r>121||uphill>9)a.times[k]=r<16?r/6:95;
   if(r<6.6||bed<.2)a.times[k]=95;
   a.v[3*k]=x;a.v[3*k+1]=a.heights[k]-a.p.y;a.v[3*k+2]=z
  }
  if(a.rows===N+1){a.field.geometry.computeBoundingSphere();a.field.visible=true}
 }
 function sample(a,x,z,data){
  const u=(x-a.p.x+half)/step,v=(z-a.p.z+half)/step;
  if(u<0||u>=N||v<0||v>=N)return Infinity;
  const i=Math.floor(u),j=Math.floor(v),k=i+(N+1)*j,s=u-i,t=v-j;
  return s+t<=1?data[k]*(1-s-t)+data[k+1]*s+data[k+N+1]*t:
   data[k+N+2]*(s+t-1)+data[k+N+1]*(1-s)+data[k+1]*(1-t)
 }
 function hot(p,lead=0){
  const a=active;
  if(!a)return false;
  for(const b of a.rocks){
   const t=a.t-b.time-b.flight;
   if(t+lead<0||t>=lifetime||!b.pool)continue;
   const x=p.x-b.world.x,z=p.z-b.world.z,d=x*x+z*z;
   if(d>3.56**2)continue;
   const angle=Math.atan2(z,x),r=3.24+.19*Math.sin(angle*7+b.seed)+.12*Math.cos(angle*11);
   if(d>(r*(t<0?1:.12+.88*smooth(t/.34)))**2)continue;
   const dy=p.y-H(p.x,p.z);if(dy>=-.62&&dy<.8)return true
  }
  if(a.rows<=N||a.t>duration||a.t+lead<sample(a,p.x,p.z,a.times))return false;
  return p.y<sample(a,p.x,p.z,a.heights)+.43
 }
 function floor(x,z,h){return h}
 function arc(v,b,f){
  v.copy(b.target).multiplyScalar(f);
  v.y+=(1-f)*2+(180+75*(b.flight-3))*f*(1-f);
  return v
 }
 const smokeTint=new T.Color(),smokeLow=new T.Color(0xd75036).convertSRGBToLinear(),smokeHigh=new T.Color(0x353153).convertSRGBToLinear();
 const dummy=new T.Object3D(),hotColor=new T.Color(0xff4513).convertSRGBToLinear();
 function clod(keep,i){
  const geo=keep(new T.IcosahedronGeometry(1,2)),v=geo.attributes.position,c=[],col=new T.Color();
  for(let j=0;j<v.count;j++){
   const x=v.getX(j),y=v.getY(j),z=v.getZ(j),n=Math.sin(x*6+i+z*4)*Math.cos(y*7-z*2)+Math.sin(6*z+i+y*5)*.4;
   const r=1+.19*n+.08*y;
   v.setXYZ(j,x*r*1.15,y*r*1.42,z*r*.89);
   col.setHex(n>.44?0x41182a:n>-.12?0xe7330c:n>-.49?0xff9d14:0xfff19d).convertSRGBToLinear();
   c.push(col.r,col.g,col.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo
 }
 function flameTongue(){
  const g=new T.BufferGeometry(),p=[],colors=[],faces=[],gold=new T.Color();
  // Three curling lobes and two embers. Their inner edges are incandescent.
  const sections=[[0,.6,0],[.15,1,.02],[.36,.86,.26],[.59,.53,.07],[.78,.32,-.25],[.92,.14,-.1],[1,0,.32]];
  for(const [x,z,w,height,bend] of [[0,0,.84,1,1],[.52,.36,.51,.67,-1],[-.59,-.28,.42,.52,-.7],[-.71,.4,.147,.14,-1],[.66,-.38,.12,.096,1]]){
   const first=p.length/3;
   for(let i=0;i<sections.length;i++){
    const [h,r,b]=sections[i];
    for(let j=0;j<6;j++){
     const a=TAU*j/6;
     p.push(x+b*bend+Math.sin(a)*r*w,-.56+h*height+(height<.2?1.07:0),z+Math.cos(a)*r*w);
     gold.setHex(height<.2?0xffef66:[0xff650a,0xffdf3c,0xfff58c,0xffb019,0xff6212,0xfa3117,0xff8053][i]).convertSRGBToLinear();
     colors.push(gold.r,gold.g,gold.b);
     if(i){const k=first+i*6+j,l=first+i*6+(j+1)%6;faces.push(k-6,l-6,k,l-6,l,k)}
    }
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(faces);return g
 }
 const lifetime=9;
 function* puddle(a,b,keep,seed){
  // Build a terrain-conforming surface once during the warning. Keep its local origin close to the impact.
  const geo=keep(new T.BufferGeometry()),p=b.world,positions=[0,-.095,0],uv=[0,0],idx=[],n=40;
  for(let j=1;j<=7;j++)for(let i=0;i<n;i++){
   const t=i*TAU/n,r=j/7*(3.24+.19*Math.sin(t*7+seed)+.12*Math.cos(t*11));
   const x=Math.cos(t)*r,z=Math.sin(t)*r,k=1+i+(j-1)*n,l=1+(i+1)%n+(j-1)*n;
   positions.push(x,H(x+p.x,z+p.z)-p.y+.115,z);uv.push(j/7*Math.cos(t),j/7*Math.sin(t));
   if(i===n-1)yield;
   if(j===1)idx.push(0,l,k);else idx.push(k-n,l,k,l-n,l,k-n)
  }
  geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const age={value:0},mat=keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{age},
   vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
   varying vec2 q;uniform float age;
   void main(){
    float r=length(q),lip=.12+.88*smoothstep(0.,.34,age);
    if(r>lip)discard;
    vec2 s=q*11.;s+=.65*vec2(cos(age+s.y*1.3),sin(s.x+age*2.));
    float a=abs(sin(s.x)*cos(s.y)+.45*sin(s.y*1.9+s.x+age));
    vec3 melt=mix(vec3(1.,.18,.017),vec3(1.,.96,.35),1.-smoothstep(.06,.43,a));
    float frost=smoothstep(6.7,9.,age);
    vec3 col=mix(melt,vec3(.27,.048,.052),smoothstep(.66,.97,a+r*.12+frost*.67));
    if(r>lip-.065)col=vec3(1.,.73,.04);
    gl_FragColor=vec4(col*(1.-.63*frost),1.);
   }`}));
  const bed=new T.Mesh(geo,mat),flames=new T.InstancedMesh(a.flameGeo,a.flameMat,16);
  bed.position.copy(b.target);bed.visible=false;bed.add(flames);a.g.add(bed);flames.frustumCulled=false;
  const jets=[];
  for(let i=0;i<16;i++){
   const x=Math.cos(i*2.4)*Math.sqrt(i)*.67,z=Math.sin(i*2.4)*Math.sqrt(i)*.67;
   jets.push([x,H(x+p.x,z+p.z)-p.y+.08,z]);

  }
  b.seed=seed;b.pool={bed,flames,age,jets}
 }
 function burn(b,t){
  const {bed,flames,age,jets}=b.pool;age.value=t;bed.visible=t<lifetime;
  if(!bed.visible)return;
  const k=smooth(t/.32)*smooth((lifetime-t)*.75);
  for(let i=0;i<16;i++){
   const [x,y,z]=jets[i],h=k*(1.04+.41*Math.sin(9*t+i)+.26*Math.cos(i*7-14*t));
   dummy.position.set(x,y+h*.48,z);dummy.rotation.set(.23*Math.cos(t*6+i),i+t,.24*Math.sin(8*t+i));
   dummy.scale.set(.26*h,h,.27*h);dummy.updateMatrix();flames.setMatrixAt(i,dummy.matrix)
  }
  flames.instanceMatrix.needsUpdate=true
 }
 function cue(name,v,pos){
  if(typeof SoundSlots==='undefined'||window.mutedFX)return;
  if(pos)SoundSlots.world(name,pos,v);else SoundSlots.once(name,v)
 }
 function heat(){
  if(!active||active.t<0)return 0;
  const q=pl.position;let gain=0;
  for(const b of active.rocks)if(b.landed&&b.pool?.bed.visible)gain=Math.max(gain,clamp(1-b.world.distanceTo(q)/23)*clamp((lifetime-b.pool.age.value)/2));
  if(hot(q))gain=Math.max(gain,.68);
  return gain*.38
 }
 function animate(a){
  const t=a.t,m=smooth((t+wait)/6),p=a.p;
  const pulse=t<0?0:(t%4.9)/4.9;
  a.wave.visible=t>=0;a.wave.position.y=3+42*pulse;
  a.wave.scale.setScalar(4+48*Math.sqrt(pulse));a.wave.material.opacity=(1-pulse)**3;
  const calm=window.TSMeridian?.calm;
  const heat=(.17+.30*smooth((t+2.6)/3)+.52*Math.exp(-Math.max(0,t)*1.4)*smooth((t+.2)*5))*m;
  if(typeof Solstice!=='undefined')Solstice.signal(heat*(1-smooth((t-duration+3)/3)));
  a.light.material.uniforms.power.value=(.69+(calm?0:.105*Math.sin(t*8)))*m;
  a.ash.visible=t>-.75&&t<duration-1;
  if(a.ash.visible){
   const fade=smooth((t+.75)/2.2)*(1-smooth((t-duration+3)/2));
   for(let i=0;i<112;i++){
    const f=(t*(.093+.011*(i%4))+11+i*.618034)%1;
    const a0=i*2.399+f*1.5,r=5+f*(5+((i*43)%31)),s=(.06+.14*(i%9)/8)*Math.sin(f*Math.PI)*fade;
    dummy.position.set(Math.sin(a0)*r+11*f,4+f*(12+i%24)+Math.cos(i+t)*.43,Math.cos(a0)*r);
    dummy.rotation.set(i*.4,a0+.2,t*.6+i*.3);
    dummy.scale.set(s,s*(2.5+Math.cos(a0)),s);dummy.updateMatrix();a.ash.setMatrixAt(i,dummy.matrix)
   }
   a.ash.instanceMatrix.needsUpdate=true
  }
  a.clock.value=t;a.ejecta.visible=t>=0;
  for(let j=0;j<19;j++){
   const f=(t*.115+10+j*.618)%1,ang=j*2.4;
   dummy.position.set(Math.sin(ang)*f*7+18*f*f,2+73*f,Math.cos(ang)*f*7);
   const r=m*(3.4+15*f)*Math.pow(Math.sin(Math.PI*f),.68);
   a.smoke.setColorAt(j,smokeTint.copy(smokeLow).lerp(smokeHigh,smooth(f*3.49)).multiplyScalar(1+f*.73+.09*Math.sin(j)));
   dummy.scale.set(r*1.21,r*.82,r);dummy.rotation.set(j,f,j*.3);
   dummy.updateMatrix();a.smoke.setMatrixAt(j,dummy.matrix)
  }
  a.smoke.instanceMatrix.needsUpdate=true;a.smoke.instanceColor.needsUpdate=true;
  if(t<0)return;
  for(let j=0;j<92;j++){
   const f=(t*(.4+j%3*.07)+j*.618)%1,ang=j*2.4,r=f*(6+j%16);
   dummy.position.set(Math.sin(ang)*r,2+f*(1-f)*(115+j%98)-2*f,Math.cos(ang)*r);
   dummy.scale.setScalar((1-f)*(.48+j%6*.22));dummy.rotation.set(f,ang,t);
   dummy.updateMatrix();a.ejecta.setMatrixAt(j,dummy.matrix)
  }
  a.ejecta.instanceMatrix.needsUpdate=true;
  let count=0;
  for(const b of a.rocks){
   const dt=t-b.time,f=clamp(dt/b.flight),left=b.flight-dt;
   b.m.visible=dt>=0&&left>0;b.reticle.visible=left>0&&left<3.2;
   if(b.reticle.visible){
    b.reticle.scale.setScalar(1.07+.09*Math.sin(t*12));
    if(!Battle.watching&&Math.hypot(pl.position.x-p.x-b.target.x,pl.position.z-p.z-b.target.z)<12)a.warn=t+.12
   }
   if(!b.flew&&left<1.84){b.flew=true;cue('magma_fly',.72,b.world)}
   if(b.landed&&b.pool?.bed.visible){
    burn(b,-left);
    if(!b.pool.bed.visible)cue('magma_steam',.48,b.world)
   }
   if(b.m.visible){
    arc(b.m.position,b,f);b.m.rotation.set(t*5,f*22,t*2);
    for(let j=0;j<36;j++){
     const u=f-(j+1)*.0019;if(u<0)break;
     arc(dummy.position,b,u);dummy.position.y+=Math.sin(j*1.6+t*12)*.24;
     dummy.scale.setScalar((1-j/36)*1.27);dummy.rotation.set(j,t,j);
     dummy.updateMatrix();a.tails.setMatrixAt(count,dummy.matrix);
     a.tails.setColorAt(count,j<8?a.ejecta.material.color:hotColor);count++
    }
   }
   if(left<=0&&!b.landed){
    b.landed=true;const v=b.target.clone().add(p);burst(v.x,v.y+1,v.z,0xff7020,23);
    burn(b,0);cue('magma_hit',.92,v);
    if(!Battle.watching&&pl.position.distanceTo(v)<3.1&&GameSpace.blastNear(v,pl.position,3.1))hurt(12,false,"Магма");
    for(const bot of competitors)if(bot.alive&&bot.active&&bot.g.position.distanceTo(v)<3.1&&GameSpace.blastNear(v,bot.g.position,3.1))hitBot(bot,12,'lava')
   }
  }
  a.tails.count=count;
  if(count){a.tails.instanceMatrix.needsUpdate=true;a.tails.instanceColor.needsUpdate=true}
 }
 function stepFrame(dt,zone,next){
  if(!spent&&zone.r<=145)spawn(next);
  const a=active;if(!a)return;
  a.t+=dt;if(a.rows<=N)bake(a);
  if(a.prepared<7){a.prepareRock(a.prepared++);if(a.prepared===7)a.prepareRock=null}
  else {
   if(!a.job){const i=a.rocks.findIndex(b=>!b.pool);if(i>=0)a.job=puddle(a,a.rocks[i],a.keep,i)}
   if(a.job&&a.job.next().done)a.job=null
  }
  if(a.t>duration){reset();spent=true;return}
  animate(a);
  if(Battle.ended){hide();return}
  if(a.t<0){
   label('Извержение через '+Math.ceil(-a.t)+' с','Кальдера · следи за кругами на земле',false);
   shake=Math.max(shake,.038+.06*Math.sin(a.t*4)**6)
  }else{
   if(a.t<=dt){shake=Math.max(shake,.82);cue('eruption',.56);WorldAudio.play('explosion',new T.Vector3(a.p.x,a.p.y+12,a.p.z),1)}
   if(a.t<4)shake=Math.max(shake,.26*(1-a.t/4));
   if(a.warn>a.t)label('Падает сгусток магмы!','Выйди из светящегося круга',true);
   else if(!Battle.watching&&hot(pl.position,2.25))label(hot(pl.position)?'Лава!':'Сюда течёт лава','Уходи в сторону или строй вверх',true);
   else if(a.t<4)label('Извержение Кальдеры','Берегись потоков лавы и огненных луж',true);
   else hide();
   a.hit-=dt;
   if(a.hit<=0){
    a.hit+=.75;
    if(!Battle.watching&&!riding&&hot(pl.position))hurt(9,true,"Лава");
    for(const b of competitors)if(b.active&&b.alive&&hot(b.g.position))hitBot(b,9,'lava')
   }
  }
 }
 function evade(b,dt){
  if(!active||active.t< -2.5||b.car||!hot(b.g.position,2.5))return false;
  const p=b.g.position,zone=Battle.nextZone;
  if(!b.lavaUntil||b.lavaUntil<active.t){
   let best=null,score=Infinity;
   for(let i=0;i<24;i++){
    const a=i*2.4,d=7+i*.62,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=H(x,z);
    if(y<0||hot({x,y,z},6)||botPointBlocked(x,z,y)||Battle.outside(x,z,1))continue;
    const cost=.42*d+Math.hypot(x-zone.x,z-zone.z)-.35*y;
    if(cost<score){best={x,z};score=cost}
   }
   if(!best)return false;
   b.lavaUntil=active.t+.75;botSetGoal(b,best.x,best.z,null,true)
  }
  if(!b.goal)return false;
  botMove(b,dt,7.7);if(!b.airborne)botPlay(b,'Run_swordRight');return true
 }
 function map(ctx,tc){
  if(!active)return;
  const [x,y]=tc(active.p.x,active.p.z);ctx.save();ctx.fillStyle='#ff5b28';ctx.strokeStyle='#ffe490';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+8,y+6);ctx.lineTo(x-8,y+6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 }
 window.eruptionFloor=floor;
 return {reset,hide,tick:stepFrame,evade,floor,hot,map,get heat(){return heat()},get vent(){return active?.p}}
})();
