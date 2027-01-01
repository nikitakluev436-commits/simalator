// Pairs of ribbons share a single mesh. Their first cross-section is always
// the current pose. Only older samples run on a fixed time step.
const LightTrails=(()=>{
 const T=THREE,V=T.Vector3,N=48,step=1/72,cache=new Map(),TAU=2*Math.PI;
 const idleMaterial=new T.MeshBasicMaterial(),nozzle=Rally.exhaust;
 const skyColors=[['#ff6721','#ffbf19','#fffcba'],['#178fff','#4efff5','#f6ffff'],
  ['#7432ff','#ffa1f2','#fff9ff'],['#ff9233','#ffd64d','#fff9ac'],
  ['#00aa82','#46ffb6','#eafff4'],['#df2d90','#ff83bd','#ffeed4']];
 function emblem(g,item,x,y,r,angle=0){
  const [a,b,c]=item.kind==='wake'?item.palette:item.id===47?['#ff5620','#ffb600','#fffccb']:skyColors[item.v];
  const shape=({20:'spark',21:'bubble',22:'star',23:'coin',47:'sun',65:'gem',66:'heart',102:'star',112:'snow',122:'heart',132:'spark'})[item.id]||'star';
  g.save();g.translate(x,y);g.rotate(angle);g.scale(r/50,r/50);g.lineJoin=g.lineCap='round';
  const grad=g.createLinearGradient(-15,-40,15,40);
  grad.addColorStop(0,'#fff');grad.addColorStop(.28,c);grad.addColorStop(.47,b);grad.addColorStop(1,a);
  function polygon(n,inner){
   for(let i=0;i<n*2;i++){
    const t=i*Math.PI/n,l=i%2?inner:46;
    g.lineTo(l*Math.sin(t),-l*Math.cos(t))
   }g.closePath()
  }
  g.beginPath();
  if(shape==='heart'){
   g.moveTo(0,42);g.bezierCurveTo(-88,-12,-27,-66,0,-29);g.bezierCurveTo(27,-66,88,-12,0,42)
  }else if(shape==='coin'||shape==='bubble')g.ellipse(0,0,shape==='coin'?34:41,42,0,0,TAU);
  else if(shape==='gem'){for(const [u,v] of [[0,-46],[34,0],[0,46],[-34,0]])g.lineTo(u,v);g.closePath()}
  else if(shape==='snow'){
   for(let j=0;j<6;j++){const t=j*TAU/6,x=Math.cos(t),y=Math.sin(t);g.moveTo(0,0);g.lineTo(43*x,43*y);g.moveTo(31*x-11*y,31*y+11*x);g.lineTo(20*x,20*y);g.lineTo(31*x+11*y,31*y-11*x)}
  }else polygon(shape==='star'?5:shape==='sun'?10:4,shape==='star'?23:shape==='sun'?29:14);
  g.shadowColor=a;g.shadowBlur=r*.14;g.strokeStyle=a;g.lineWidth=9;g.stroke();g.shadowBlur=0;
  g.strokeStyle=c;g.lineWidth=shape==='snow'?5:4;g.stroke();
  if(shape!=='snow'){
   g.fillStyle=grad;g.fill();
   if(shape==='sun'||shape==='coin'){g.beginPath();g.ellipse(0,0,21,shape==='coin'?30:21,0,0,TAU);g.strokeStyle=a;g.lineWidth=4;g.stroke();g.beginPath();g.moveTo(0,-16);g.lineTo(5,-4);g.lineTo(15,0);g.lineTo(4,5);g.lineTo(0,16);g.lineTo(-4,4);g.lineTo(-15,0);g.lineTo(-5,-4);g.fillStyle=c;g.fill()}
   if(shape==='gem'){g.fillStyle=c;g.beginPath();g.moveTo(0,-40);g.lineTo(11,0);g.lineTo(0,35);g.lineTo(-11,0);g.fill()}
   g.fillStyle='white';g.beginPath();g.ellipse(shape==='heart'?-22:-10,shape==='heart'?-25:-13,shape==='heart'?11:6,4,-.65,0,TAU);g.fill()
  }
  g.restore()
 }
 const glints=new Map();
 function jewels(item){
  if(glints.has(item.id))return glints.get(item.id);
  const cv=document.createElement('canvas');cv.width=cv.height=128;emblem(cv.getContext('2d'),item,64,64,59);
  const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{art:{value:tex}},
   vertexShader:`attribute vec3 params;varying vec2 vUv;varying float fade;
    void main(){vUv=uv;fade=params.z;float a=params.y;
    vec4 p=modelViewMatrix*vec4(position,1.);
    p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(uv-.5)*params.x*length(modelMatrix[0].xyz);
    gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform sampler2D art;varying vec2 vUv;varying float fade;
    void main(){vec4 s=texture2D(art,vUv);gl_FragColor=vec4(s.rgb,s.a*fade);}`});
  glints.set(item.id,mat);return mat
 }
 function material(item){
  const car=item.kind==='wake',key=item.id===47?'sun':(car?'car':'air')+item.v;
  if(cache.has(key))return cache.get(key);
  const [a,b,c]=car?item.palette:item.id===47?['#ff4423','#ffb300','#fff7a6']:skyColors[item.v%6],mode=item.id===47?0:item.v%4;
  const cv=document.createElement('canvas');cv.width=512;cv.height=128;
  const g=cv.getContext('2d'),glow=g.createLinearGradient(0,0,0,128);
  for(const [t,col] of [[0,a+'00'],[.16,a+'34'],[.31,a+'8c'],[.43,b+'df'],[.485,c],[.515,'#ffffff'],[.57,b+'df'],[.69,a+'8c'],[.84,a+'34'],[1,a+'00']])glow.addColorStop(t,col);
  g.fillStyle=glow;g.fillRect(0,0,512,128);g.lineCap=g.lineJoin='round';
  // Whole periods extend beyond the join so the repeated texture has no cut line.
  for(const sign of [-1,1]){
   g.beginPath();
   for(let i=-16;i<=272;i++){
    const t=TAU*i/256;
    const dy=mode===0?21+Math.sin(t*2)*7:mode===1?18+9*Math.sin(t*4+Math.sin(t*4)*.7):
      mode===2?24*Math.cos(t*2):30*Math.sin(t);
    g.lineTo(i*2,64+sign*dy)
   }
   g.shadowColor=b;g.shadowBlur=7;g.lineWidth=5;g.strokeStyle=a;g.stroke();
   g.shadowBlur=0;g.lineWidth=1.9;g.strokeStyle=c;g.stroke();
   for(let j=0;j<4;j++){
    const x=49+128*j+sign*16,y=64+sign*(31+8*Math.sin(j*2.4)),r=5+(j%3)*2;
    g.beginPath();g.shadowColor=b;g.shadowBlur=6;
    if(mode===0){g.moveTo(x-23,y);g.lineTo(x+21,y);g.lineWidth=3}
    if(mode===1){g.moveTo(x-12,y-7);g.lineTo(x+8,y);g.lineTo(x-12,y+7);g.lineWidth=2.7}
    if(mode===2){
     g.moveTo(x-r*1.5,y);g.quadraticCurveTo(x,y-1,x,y-r);
     g.quadraticCurveTo(x,y-1,x+r*1.5,y);g.quadraticCurveTo(x,y+1,x,y+r);
     g.quadraticCurveTo(x,y+1,x-r*1.5,y);g.fillStyle=c;g.fill();g.lineWidth=.8
    }
    if(mode===3){g.ellipse(x,y,r*1.6,r*.76,sign*.48,0,TAU);g.lineWidth=2}
    g.strokeStyle=c;g.stroke();g.shadowBlur=0
   }
  }
  const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;tex.wrapS=T.RepeatWrapping;tex.anisotropy=4;
  const m=new T.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  cache.set(key,m);return m
 }
 function knot(){return {a:new V(),b:new V(),time:0,power:0}}
 function strip(){
  const geo=new T.BufferGeometry(),index=[];
  function attribute(name,n){
   const a=new T.BufferAttribute(new Float32Array(N*8*n),n).setUsage(T.DynamicDrawUsage);
   geo.setAttribute(name,a);return a
  }
  const pos=attribute('position',3),uv=attribute('uv',2),color=attribute('color',4);
  for(let i=0;i<N-1;i++)for(let j=0;j<4;j++){
   const k=i*8+j*2;index.push(k,k+1,k+8,k+8,k+1,k+9)
  }
  geo.setIndex(index);
  const mesh=new T.Mesh(geo,idleMaterial);
  const particles=new T.BufferGeometry(),xy=[],ids=[];
  for(let j=0;j<12;j++){let i=j*4;xy.push(0,0,1,0,1,1,0,1);ids.push(i,i+1,i+2,i,i+2,i+3)}
  particles.setIndex(ids);particles.setAttribute('uv',new T.Float32BufferAttribute(xy,2));
  const coords=new T.BufferAttribute(new Float32Array(144),3),params=new T.BufferAttribute(new Float32Array(144),3);
  particles.setAttribute('position',coords);particles.setAttribute('params',params);
  const sparks=new T.Mesh(particles,idleMaterial);sparks.frustumCulled=false;sparks.renderOrder=3;
  mesh.add(sparks);geo.addEventListener('dispose',()=>particles.dispose());
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=2;
  const history=Array.from({length:N},knot),live=knot(),a=new V(),b=new V();
  const across=new V(),tangent=new V(),normal=new V(),offset=new V(),v=new V();
  let head=0,count=0,clock=0,phase=0,prior=null,nextTime=0;
  function reset(){head=count=0;mesh.visible=false;prior=null;phase=0}
  function push(time){
   head=(head+N-1)%N;count=Math.min(count+1,N-1);
   const q=history[head];q.time=time;return q
  }
  function sample(i){return i===0?live:history[(head+i-1)%N]}
  function draw(life,scale){
   mesh.visible=count>0;
   if(!count)return;
   geo.setDrawRange(0,count*24);
   let distance=0;
   for(let i=0;i<=count;i++){
    const q=sample(i),prev=sample(Math.max(0,i-1)),next=sample(Math.min(count,i+1));
    distance+=(q.a.distanceTo(prev.a)+q.b.distanceTo(prev.b))*.5;
    const age=Math.min(1,Math.max(0,(clock-q.time)/life)),power=q.power;
    const fade=(1-age)*(1-age)*(1+2*age);
    const width=scale*(.72+.36*power)*(.66+.34*Math.min(1,distance/(scale*2.3)))*(1-.62*age*age);
    const u=distance/(scale*11.8)-phase;
    across.subVectors(q.b,q.a).normalize();
    tangent.subVectors(next.a,prev.a).add(next.b).sub(prev.b);
    normal.crossVectors(across,tangent);
    if(normal.lengthSq()<1e-10)normal.set(0,1,0);else normal.normalize();
    for(let j=0;j<4;j++){
     const center=j<2?q.a:q.b,alt=j%2;
     offset.copy(alt?normal:across).multiplyScalar(width*(alt?.72:1));
     const opacity=i===count?0:fade*(.67+.33*power)*(alt?.72:1)*Math.min(1,power*7);
     for(let side=0;side<2;side++){
      const k=i*8+j*2+side;
      v.copy(center).addScaledVector(offset,side?1:-1);
      pos.setXYZ(k,v.x,v.y,v.z);uv.setXY(k,u,side);color.setXYZW(k,1,1,1,opacity)
     }
    }
   }
   let total=0;
   for(let j=0;j<12;j++){
    const f=((j>>1)+(j%2)*.45+clock*1.7)%6/6, h=f*count,k=Math.floor(h),q=sample(k),q2=sample(k+1);
    const left=j%2===0,alpha=Math.min(1,f*12)*(1-f*f)*Math.min(1,count/8,distance/(scale*4))*Math.min(1,q.power*4);
    v.lerpVectors(left?q.a:q.b,left?q2.a:q2.b,h-k);
    v.y+=scale*(.42*Math.sin(clock*4+j*5)+f*.84);
    const size=scale*(j%3===0?1.46:1.06)*Math.sqrt(alpha);
    for(let i=0;i<4;i++){
     coords.setXYZ(total,v.x,v.y,v.z);params.setXYZ(total++,size,.42*Math.sin(j*4+clock*3),alpha)
    }
   }
   coords.needsUpdate=params.needsUpdate=true;
   pos.needsUpdate=uv.needsUpdate=color.needsUpdate=true
  }
  function hands(limbs){
   if(limbs?.length!==2)return false;
   const l=limbs[0].fore,r=limbs[1].fore;
   l.updateWorldMatrix(true,false);r.updateWorldMatrix(true,false);
   l.localToWorld(a.set(0,-.276,.004));r.localToWorld(b.set(0,-.276,.004));
   return true
  }
  function follow(dt,actor,gear,energy,air=false,limbs){
   clock+=dt;
   const life=air?.56:.46;
   if(actor&&gear){
    const m=material(gear);sparks.material=jewels(gear);
    if(!air||!hands(limbs)){
     actor.updateWorldMatrix(true,false);
     const x=air?.71:nozzle.x,y=air?1.08:nozzle.y,z=air?-.25:nozzle.z;
     a.set(-x,y,z).applyMatrix4(actor.matrixWorld);
     b.set(x,y,z).applyMatrix4(actor.matrixWorld)
    }
    if(prior!==actor||m!==mesh.material||clock-live.time>.18||live.a.distanceToSquared(a)>64){
     reset();prior=actor;mesh.material=m;nextTime=clock
    }else{
     // Fill every missed interval, including on slow frames, without ever
     // replacing the two live endpoints with the last recorded sample.
     while(nextTime<clock-1e-6){
      const f=(nextTime-live.time)/Math.max(1e-6,clock-live.time);
      const q=push(nextTime);nextTime+=step;
      q.a.lerpVectors(live.a,a,f);q.b.lerpVectors(live.b,b,f);
      q.power=live.power+(energy-live.power)*f
     }
    }
    live.a.copy(a);live.b.copy(b);live.time=clock;live.power=energy
   }else if(!count){prior=null;mesh.visible=false;return}
   phase=(phase+dt*(.66+live.power*.85))%1;
   while(count&&clock-sample(count).time>=life)count--;
   if(!count&&(!actor||!gear))prior=null;
   draw(life,air?.32:.49)
  }
  function demo(item,t,rig){
   mesh.material=material(item);sparks.material=jewels(item);clock=t;phase=t*1.22%1;count=head=0;
   const air=item.kind!=='wake';
   if(air){
    a.set(-.48,-.48,0);b.set(.48,-.48,0);
    if(hands(rig?.limbs)){
     mesh.updateWorldMatrix(true,false);mesh.worldToLocal(a);mesh.worldToLocal(b)
    }
   }
   for(let i=N-1;i>=0;i--){
    const f=i/(N-1),q=i?push(t-f):live;
    q.time=t-f;q.power=.95;
    if(air){
     const x=.39*Math.sin(f*2.35)+.075*Math.sin(7*f+t*2)*f;
     const wave=.14*Math.sin(t*4-6*f)*f;
     q.a.set(a.x-x,a.y+(1.12-a.y)*f,a.z+wave-.28*f);
     q.b.set(b.x+x,b.y+(1.12-b.y)*f,b.z-wave-.28*f)
    }else{
     // Same coordinate system as the tailpipes, even when the model is
     // pitched, scaled or rotated interactively in the inspector.
     const bend=f*Math.sin(4*t-7*f),z=nozzle.z-5.45*f;
     const y=nozzle.y+.29*bend+.18*f*f;
     q.a.set(-nozzle.x+.42*bend,y,z);q.b.set(nozzle.x+.42*bend,y,z)
    }
   }
   draw(1,air?.19:.58)
  }
  return {mesh,follow,reset,demo}
 }
 const car=strip(),flight=strip(),preview=strip();sc.add(car.mesh,flight.mesh);
 return {car,flight,preview,strip}
})();
