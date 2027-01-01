// Tangible ground detail in a bounded neighbourhood. Camera movement reuses
// 72 of 81 cells at a time. No global randomness, physics or spawn changes.
const LivingColor=(()=>{
 const T=THREE,groups=[],dummy=new T.Object3D(),tint=new T.Color(),cache=new Map(),clock={value:0};
 const stride=10,cap=33,side=9,spread=Math.floor(side/2);
 function blades(type){
  const v=[],c=[],color=new T.Color();
  function tri(a,b,d,k,l=k){
   v.push(...a,...b,...d);color.setHex(k);c.push(color.r,color.g,color.b,color.r,color.g,color.b);
   color.setHex(l);c.push(color.r,color.g,color.b)
  }
  for(let j=0;j<(type===1?6:10);j++){
   const f=j*2.4,s=Math.sin(f),u=Math.cos(f),r=.18+.38*(j%5)/4;
   const x=s*r,z=u*r,h=type===2?.51+.34*Math.sin(f):.24+.32*(j%3)/2;
   const a=[x-u*.09,-.08,z+s*.09],b=[x+u*.09,-.08,z-s*.09];
   if(type===2){
    const t=[x*1.26,h,z*1.26],m=[x*1.2,h*.42,z*1.2];
    tri(a,m,t,0x547071,0xe6ffa8);tri(m,b,t,0x7a9857,0xfffbc4)
   }else tri(a,b,[x*1.37,h,z*1.37],type?0x124f35:0x314521,type?0x49ad39:0xeeff96)
  }
  if(type===1)for(let j=0;j<3;j++){
   const f=j*2.39,x=.38*Math.sin(f),z=.31*Math.cos(f),y=.47+j*.075;
   tri([x-.027,0,z],[x+.027,0,z],[x,y,z],0x147646,0xadd442);
   for(let i=0;i<5;i++){
    const a=i*1.25664;
    const p=b=>[x+.144*Math.sin(b),y+.064+.069*Math.cos(b),z+.124*Math.cos(b)];
    tri([x,y,z],p(a),p(a+.95),0xffffff,0xff9c27)
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
 }
 function build(){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  m.onBeforeCompile=s=>{
   s.uniforms.herbClock=clock;s.uniforms.herbEye=DrawRanges.eye;
   s.vertexShader='uniform float herbClock;uniform vec3 herbEye;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 ground=instanceMatrix[3].xyz;
    float eyeDistance=distance(herbEye,ground);
    float nearHerb=smoothstep(1.44,2.58,eyeDistance)*(1.-smoothstep(25.,38.,eyeDistance));
    float phase=ground.x*.56+ground.z*.21;
    transformed.x+=(sin(phase+herbClock*1.9)+.34*sin(phase*.6+herbClock*3.8))*.27*max(0.,position.y);
    transformed*=nearHerb;`)
  };
  for(let i=0;i<3;i++){
   const geometry=blades(i);
   // Account for wind and the tip of a tuft retracting toward its origin.
   geometry.computeBoundingBox();geometry.boundingBox.expandByScalar(.43);
   const q=new T.InstancedMesh(geometry,m,side*side*cap);
   q.trimBounds=q.frustumCulled=true;
   q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(q.count*3),3);
   q.instanceColor.setUsage(T.DynamicDrawUsage);q.count=0;q.visible=false;q.receiveShadow=true;q.instanceMatrix.setUsage(T.DynamicDrawUsage);groups.push(q);sc.add(q)
  }
 }
 const flowers=[0xff452f,0xffb111,0xff62a5,0xfffaf3,0xc896ff],grass=[0x60ad3c,0x74be52,0xaaca48,0x4da846];
 function cell(u,v){
  let s=(Math.imul(302911,u)^Math.imul(527621,v)^54773)>>>0;
  const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  const list=[],blossom=flowers[s%5];
  for(let n=0;n<cap;n++){
   const x=(u+rand())*stride,z=(v+rand())*stride;
   if(Math.abs(x)>1184||Math.abs(z)>793||x>628&&x<980&&z> -138&&z<149||Crossroads.reserved(x,z,.5))continue;
   const y=H(x,z);
   if(y<.21||Trails.distance(x,z)<5.55||DesertWorld.contains(x,z,.1))continue;
   if(FrontierWorld.boxNear(x,z).some(a=>x>a[0]-.5&&x<a[1]+.5&&z>a[2]-.5&&z<a[3]+.5&&y>a[7]-1&&y<a[8]+.6))continue;
   const frost=y>42||z< -407,arid=z>400&&x<485,shore=y<1.56;
   if((frost||arid||shore)&&rand()<.62)continue;
   const f=rand(),i=frost||arid||shore?2:f<.13?1:0;
   const k=i===2?(frost?0xabdcff:arid?0xe7b55a:0x61c879):i?blossom:grass[s%4];
   list.push([i,x,y-.04,z,k,.43+rand()*.75,rand()*6.283])
  }
  return list
 }
 let lastX=1e6,lastZ=1e6;
 function tick(p,dt){
  if(!window.TSMeridian?.calm)clock.value+=dt;
  const x=Math.floor(p.x/stride),z=Math.floor(p.z/stride);
  const high=window.TSMeridian?.flora===false||p.y>H(p.x,p.z)+47;
  if(x===lastX&&z===lastZ&&!high)return;
  if(high){
   if(lastX!==1e6)for(const q of groups)q.visible=false;
   lastX=1e6;return
  }
  lastX=x;lastZ=z;
  for(const q of groups)q.count=0;
  for(const [k,l] of cache)if(Math.abs(x-l.x)>spread||Math.abs(z-l.z)>spread)cache.delete(k);
  for(let a=x-spread;a<=x+spread;a++)for(let b=z-spread;b<=z+spread;b++){
   if((a-x)**2+(b-z)**2>25)continue;
   const key=a+b*1024;
   if(!cache.has(key))cache.set(key,{x:a,z:b,list:cell(a,b)});
   for(const [i,u,y,v,c,r,t] of cache.get(key).list){
    if((u-(x+.5)*stride)**2+(v-(z+.5)*stride)**2>45.2**2)continue;
    const q=groups[i];dummy.position.set(u,y,v);dummy.rotation.y=t;dummy.scale.setScalar(r);dummy.updateMatrix();
    q.setMatrixAt(q.count,dummy.matrix);q.setColorAt(q.count++,tint.setHex(c))
   }
  }
  for(const q of groups){
   q.visible=q.count>0;if(!q.visible)continue;
   for(const a of [q.instanceMatrix,q.instanceColor]){
    a.updateRange.offset=0;a.updateRange.count=q.count*a.itemSize;a.needsUpdate=true
   }
  }
 }
 return {build,tick}
})();
