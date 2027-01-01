const Forge=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,{sin,cos}=Math;
 // Authored along +X, with the grip centered at the local origin. Bake once,
 // so all inlays, ferrules, gems and blade edges need only two draws.
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.21,side:T.DoubleSide});
 const lit=new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1,vertexColors:true,side:T.DoubleSide});
 function bake(p){
  const dst=new T.Group(),lists=[[],[]];
  p.updateMatrixWorld(true);
  p.traverse(m=>{if(m.isMesh)lists[+!!m.material.isMeshBasicMaterial].push(m)});
  for(const [i,parts] of lists.entries()){
   if(!parts.length)continue;
   const vs=[],ns=[],cs=[],idx=[],v=new V(),n=new T.Matrix3();
   for(const m of parts){
    const g=m.geometry,a=g.attributes,pos=a.position,N=a.normal,c=m.material.color.clone().convertSRGBToLinear(),base=vs.length/3;n.getNormalMatrix(m.matrixWorld);
    for(let k=0;k<pos.count;k++){
     v.fromBufferAttribute(pos,k).applyMatrix4(m.matrixWorld);vs.push(v.x,v.y,v.z);
     v.fromBufferAttribute(N,k).applyNormalMatrix(n);ns.push(v.x,v.y,v.z);cs.push(c.r,c.g,c.b);
     if(!g.index)idx.push(base+k)
    }
    if(g.index)for(const j of g.index.array)idx.push(base+j)
   }
   const g=new T.BufferGeometry();
   for(const [k,a] of Object.entries({position:vs,normal:ns,color:cs}))g.setAttribute(k,new T.Float32BufferAttribute(a,3));
   g.setIndex(idx);g.computeBoundingSphere();dst.add(new T.Mesh(g,i?lit:mat))
  }
  return dst
 }
 function detail(i,t,p,put,jewel,ring,blade,hi){
  const accent=[0xceeeff,0x89fcff,0xff6a16,0xffca4a,0xc5fa56,0xfaedbd,0xffbf41,0xff483b,0x6ffff1,0xff8874,0xffda86,0xbfffff,0xffb632,0xff144e,0x85ffe2,0xffdd28][i];
  const trim=i===1||i===11||!i?0xc4ecff:0xffbb48;
  const wire=(points,col,w=.014)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new V(...a))),hi?17:7,w,hi?7:4),col,0,0,0);
  if(hi){
   const path=Array.from({length:91},(_,j)=>[-.32+j*.012,.086*cos(j*.62),.086*sin(j*.62)]);
   put(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>new V(...a))),151,.010,5),trim,0,0,0);
   for(let j=0;j<6;j++)put(new T.CylinderGeometry(.086,.09,.035,18),j%2?t.c:trim,.785+j*.043,0,0,pi/2);
  }
  for(const s of [-1,1]){
   if(i===1||i===11)for(let k=0;k<4;k++)jewel(k%2?0xf7ffff:t.a,1.42-.035*k,s*(.29+.15*k),0,.24-k*.03,.077,.071,s*(.65+k*.12));
   if(i===2||i===13)for(let k=0;k<3;k++)blade(s,[[.03,.19+k*.19],[.33-k*.054,.36+k*.18],[.06,.36+k*.2]],k%2?t.c:t.a);
   if(i===3||i===15)for(let j=0;j<7;j++){const a=j*pi/7;jewel(trim,1.32+.26*cos(a),s*.26*sin(a),0,.12,.043,.08,s*a)}
   if(i===4||i===14)for(let j=0;j<3;j++)jewel(j%2?0x17835c:accent,1.05-j*.05,s*(.31+.14*j),0,.15,.064,.035,-s*.98);
   if(i===5)for(let j=0;j<4;j++)jewel(t.c,1.29-.045*j,s*(.32+.14*j),0,.22,.051,.065,s*.47);
   if(i===7)for(let j=0;j<3;j++)blade(s,[[.10,.17+.17*j],[.16,.25+.17*j],[-.10,.30+.17*j],[-.11,.23+.17*j]],t.a,0,.152);
   if(i===8||i===9)wire([[1.12,s*.32,0],[1.02,s*.62,0],[.85,s*.64,0],[.9,s*.55,0]],trim,.031);
   if(i===10)wire([[1.04,s*.93,0],[.87,s*.71,0],[.83,s*.43,0],[1.02,s*.24,0]],trim,.042);
   if(i===12)jewel(t.a,1.52,s*.31,0,.22,.071,.06,s*.79);
   if(hi)for(const z of [-1,1]){
    if(i!==9)wire([[1.425,s*.14,z*.075],[1.39,s*.46,z*.074],[1.275,s*.70,z*.076],[1.08,s*.95,z*.075]],trim,.011);
    for(let j=0;j<4;j++)jewel(accent,1.32-.043*j,s*(.31+.14*j),z*.078,.033,.058,.023,-s*.3)
   }
   if(![5,10,12,14].includes(i)){
    ring(trim,1.32,0,s*.18,.159,.022);
    jewel(accent,1.32,0,s*.204,.128,.147,.073,i*.32)
   }
   if(hi)for(let j=0;j<5;j++)jewel(accent,-.24+j*.213,0,s*.086,.052,.023,.015)
  }
 }
 const q=new T.Quaternion(),h=new T.Quaternion(),v=new V(),axis=new V(1,0,0),right=new V(1,0,0),up=new V(0,1,0),side=new V(),z=new V(),basis=new T.Matrix4();
 function orient(l,p,dir,holder=false){
  // Convert from the torso frame back to the wrist. Palm has a separate
  // -90 degree yaw and unit conversion for the ranged weapons.
  dir.normalize();side.copy(up).addScaledVector(dir,-dir.y).normalize();z.crossVectors(dir,side).normalize();
  q.setFromRotationMatrix(basis.makeBasis(dir,side,z));
  h.copy(l.arm.quaternion).multiply(l.fore.quaternion);
  if(holder)h.multiply(p.parent.quaternion);
  p.quaternion.copy(h.invert()).multiply(q)
 }
 function idle(l,p,t){
  l.arm.rotation.set(-.09,0,-.26);l.fore.rotation.set(-.43,0,.04);
  orient(l,p,v.set(-.88,.51+.04*sin(t*3),.42))
 }
 // Time, shoulder, elbow, torso twist, wrist elevation, reach across the chest.
 const keys=[[0,-.12,-.48,0,.36,-.78],[.19,-1.18,-1.03,-.28,1.31,-.67],
 [.34,-2.35,-.63,-.46,1.91,-.53],[.45,-1.81,-.5,-.20,1.02,-.63],
 [.57,-.92,-.14,.28,-.59,.12],[.66,-.72,-.18,.34,-.82,.27],
 [.79,-.55,-.52,.2,-.23,-.09],[1,-.12,-.48,0,.36,-.78]];
 function sample(x,k){
  let i=1;while(i<keys.length-1&&keys[i][0]<x)i++;
  const a=keys[i-1],b=keys[i],l=keys[Math.max(0,i-2)],r=keys[Math.min(keys.length-1,i+1)],u=(x-a[0])/(b[0]-a[0]);
  return a[k]+(b[k]-a[k])*u*u*(3-2*u)+u*(1-u)*.5*((b[k]-l[k])*(1-u)-(r[k]-a[k])*u)
 }
 function pose(actor,p,phase,run,t){
  const a=actor.limbs[0],b=actor.limbs[1],x=Math.max(0,Math.min(1,phase)),w=sin(x*pi)**2;
  const pitch=sample(x,4),s=sample(x,5);
  a.arm.rotation.set(sample(x,1)+.31*run*(1-w)*sin(10*t),-.16*w,-.23-.31*w);
  a.fore.rotation.set(sample(x,2),-.10*w,.04);
  actor.body.rotation.y+=sample(x,3);actor.body.rotation.x+=.24*w*w;
  actor.body.position.y-=.068*w;actor.head.rotation.y-=.68*sample(x,3);
  b.arm.rotation.x+=w*(.73-b.arm.rotation.x);b.fore.rotation.x-=w*.65;
  for(const l of actor.limbs){l.shin.rotation.x+=.29*w;l.leg.rotation.x-=.16*w}
  p.position.set(.015/37,-.026/37,0);
  orient(a,p,v.set(s,sin(pitch),cos(pitch)*(.6+.39*w)),true)
 }
 function impact(i){
  const p=pl.position;
  burst(p.x+sin(pl.rotation.y)*1.06,p.y+.51,p.z+cos(pl.rotation.y)*1.06,PICKS[i].a,6)
 }
 return {pose,idle,bake,detail,impact}
})();
