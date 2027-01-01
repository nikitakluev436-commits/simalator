// Narrow phase for large instance batches. Three r128 normally submits the
// entire batch when even one part intersects the view. Work in the mesh's
// local coordinate system and never overwrite the game's authoritative slots.
const VisibleInstances=(()=>{
 const T=THREE,entries=new WeakMap(),active=[];
 const light=new T.Frustum(),view=new T.Frustum(),projection=new T.Matrix4();
 const eyeFrustum=new T.Frustum(),guard=new T.Sphere(),hidden=[];
 let enabled=false,shadow=null;
 function begin(renderer,camera,sun){
  if(!camera||camera.parent||camera.isArrayCamera||renderer.xr?.isPresenting)return;
  shadow=null;
  if(renderer.shadowMap.enabled&&sun.castShadow&&renderer.shadowMap.needsUpdate){
   if(!sun.shadow?.updateMatrices||renderer.shadowMap.type===T.VSMShadowMap)return;
   sun.updateWorldMatrix(true,false);sun.target.updateWorldMatrix(true,false);
   sun.shadow.updateMatrices(sun);
   shadow=sun.shadow.getFrustum()
  }
  camera.updateMatrixWorld();
  eyeFrustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  enabled=true
 }
 // Only explicitly bounded roots qualify. No range cutoffs. Dynamic parts
 // must fit inside the guard at all poses, including open gliders and flames.
 function outside(o,parent){
  if(!enabled||!o.matrixAutoUpdate||!parent.equals(identity))return false;
  guard.center.copy(o.position);
  guard.radius=o.renderRadius*Math.max(1,Math.abs(o.scale.x),Math.abs(o.scale.y),Math.abs(o.scale.z));
  if(eyeFrustum.intersectsSphere(guard)||shadow&&shadow.intersectsSphere(guard))return false;
  hidden.push(o);o.visible=false;return true
 }
 function end(){
  enabled=false;shadow=null;
  for(const o of hidden)o.visible=true;hidden.length=0;
  for(let i=active.length-1;i>=0;i--){
   const a=active[i],o=a.mesh;
   o.instanceMatrix=a.original;o.instanceColor=a.colors;o.count=a.count;
   a.live=false
  }
  active.length=0
 }
 function prepare(o){
  const original=o.instanceMatrix,colors=o.instanceColor,n=original.count;
  const attr=k=>new T.InstancedBufferAttribute(new Float32Array(n*k),k).setUsage(T.DynamicDrawUsage);
  const a={mesh:o,original,colors,live:false,shape:null,version:-1,colorVersion:-1,
   packed:attr(16),tints:colors?attr(3):null,bounds:new Float32Array(6*n),indices:new Int32Array(n),size:-1};
  entries.set(o,a);return a
 }
 function bounds(a,o){
  const geo=o.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const {min,max}=geo.boundingBox;
  const x=(max.x+min.x)*.5,y=(max.y+min.y)*.5,z=(max.z+min.z)*.5;
  // Match the largest possible local sway in Grove's vertex shader.
  const sway=o.groveWind ? .0042*Math.max(0,max.y-1.6)*max.y:0;
  const u=(max.x-min.x)*.5+sway,v=(max.y-min.y)*.5,w=(max.z-min.z)*.5;
  const m=a.original.array,b=a.bounds,abs=Math.abs;
  for(let k=0,j=0;k<o.count*16;k+=16,j+=6){
   b[j]=m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12];
   b[j+1]=m[k+1]*x+m[k+5]*y+m[k+9]*z+m[k+13];
   b[j+2]=m[k+2]*x+m[k+6]*y+m[k+10]*z+m[k+14];
   b[j+3]=abs(m[k])*u+abs(m[k+4])*v+abs(m[k+8])*w+.06;
   b[j+4]=abs(m[k+1])*u+abs(m[k+5])*v+abs(m[k+9])*w+.06;
   b[j+5]=abs(m[k+2])*u+abs(m[k+6])*v+abs(m[k+10])*w+.06
  }
  a.boundCount=o.count;a.shape=geo;a.version=a.original.version
 }
 function hits(planes,b,i){
  const x=b[i],y=b[i+1],z=b[i+2],u=b[i+3],v=b[i+4],w=b[i+5];
  for(let k=0;k<6;k++){
   const p=planes[k],n=p.normal;
   if(n.x*(n.x<0?x-u:x+u)+n.y*(n.y<0?y-v:y+v)+n.z*(n.z<0?z-w:z+w)+p.constant<0)return false
  }
  return true
 }
 const identity=new T.Matrix4();
 function local(f,m,tmp){
  if(m.equals(identity))return f.planes;
  // Local equation P' = M^T P. No inverse is required, even for zero scale.
  const e=m.elements;
  for(let i=0;i<6;i++){
   const p=f.planes[i],{x,y,z}=p.normal,q=tmp.planes[i];
   q.normal.set(e[0]*x+e[1]*y+e[2]*z,e[4]*x+e[5]*y+e[6]*z,e[8]*x+e[9]*y+e[10]*z);
   q.constant=p.constant+e[12]*x+e[13]*y+e[14]*z
  }
  return tmp.planes
 }
 function write(out,source,ids,size){
  const data=out.array,full=source.array,n=out.itemSize;
  for(let i=0,d=0;i<size;i++){
   let j=ids[i]*n;
   for(let k=0;k<n;k++)data[d++]=full[j++]
  }
  out.updateRange.offset=0;out.updateRange.count=size*n;out.needsUpdate=true
 }
 function filter(o,f){
  if(!enabled)return true;
  if(!o.count)return false;
  // Scene bounds still reject whole offscreen clusters. Preserve a single
  // authoritative face order for facade and glazing across both passes.
  if(o.stableFacade)return true;
  if(!o.trimBounds&&o.count<16)return true;
  let a=entries.get(o);
  if(a?.live)return true;
  if(!a||a.original!==o.instanceMatrix||a.colors!==o.instanceColor)a=prepare(o);
  const changed=a.shape!==o.geometry||a.version!==a.original.version||a.boundCount<o.count;
  if(changed)bounds(a,o);
  const eye=local(f,o.matrixWorld,view);
  const sun=shadow&&o.castShadow&&f!==shadow?local(shadow,o.matrixWorld,light):null;
  let n=0,dirty=changed||a.colorVersion!==a.colors?.version;
  const ids=a.indices,b=a.bounds;
  for(let i=0;i<o.count;i++){
   if(!hits(eye,b,i*6)&&!(sun&&hits(sun,b,i*6)))continue;
   if(ids[n]!==i)dirty=true;
   ids[n++]=i
  }
  // A batch can be submitted to the shadow camera alone. Do not let that
  // pass reuse stale buffers after an all-visible or all-hidden frame.
  if(n===0||n===o.count){a.size=-1;return n!==0}
  if(dirty||n!==a.size){
   write(a.packed,a.original,ids,n);
   if(a.colors)write(a.tints,a.colors,ids,n);
   a.colorVersion=a.colors?.version;a.size=n
  }
  a.count=o.count;a.live=true;active.push(a);
  o.count=n;o.instanceMatrix=a.packed;o.instanceColor=a.tints;
  return true
 }
 return {begin,end,filter,outside}
})();

// Three r128 tests a mesh's shared geometry, which describes only one instance.
// Use a separate local bound for each static batch, including in shadow passes.
const InstanceBounds = (() => {
 const originalTest = THREE.Frustum.prototype.intersectsObject;
 THREE.Frustum.prototype.intersectsObject = function (mesh) {
  if (mesh.trimBounds) return VisibleInstances.filter(mesh,this);
  if (!mesh.instanceBounds) return originalTest.call(this, mesh);
  const bounds=mesh.instanceBounds;
  if (!bounds.matrix.equals(mesh.matrixWorld)) {
   bounds.matrix.copy(mesh.matrixWorld);
   bounds.world.copy(bounds.local).applyMatrix4(mesh.matrixWorld);
  }
  return this.intersectsBox(bounds.world)&&VisibleInstances.filter(mesh,this);
 };

 const transform = new THREE.Matrix4(), piece = new THREE.Box3();
 function register(mesh, alternateGeometry) {
  const bounds = new THREE.Box3(), source = new THREE.Box3();
  for (const geometry of [mesh.geometry, alternateGeometry]) {
   if (!geometry) continue;
   if (!geometry.boundingBox) geometry.computeBoundingBox();
   source.union(geometry.boundingBox);
  }
  for (let i = 0; i < mesh.count; ++i) {
   mesh.getMatrixAt(i, transform);
   bounds.union(piece.copy(source).applyMatrix4(transform));
  }
  // Small padding covers roundoff at frustum edges. GPU instance matrices
  // above were read back from the actual Float32 attribute.
  bounds.expandByScalar(.01);
  mesh.instanceBounds = {local:bounds, world:bounds.clone(), matrix:new THREE.Matrix4()};
  mesh.frustumCulled = true;
 }
 return {register};
})();

// Match the horizon to the altitude, so leaving the bus cannot instantly hide the forest.
// Keep the terrain beneath distant props, and keep high-detail ranges near the player.
const DrawRanges=(()=>{
 // r128 leaves cameraPosition at the origin on Lambert materials without
 // environment maps. Send the eye explicitly, in the same space as the terrain.
 const ranges={},bands=[],eye={value:new THREE.Vector3()};
 // Opaque depth stays intact. Only the final few metres use screen-door coverage.
 function shade(material,key,width,margin=0){
  
  const edge={value:new THREE.Vector3(1e5,1e5+1,1e5+2)};
  const before=material.onBeforeCompile,key0=material.customProgramCacheKey();
  bands.push({edge,key,width,margin});
  material.customProgramCacheKey=()=>key0+'-horizon-'+key;
  material.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer);
   shader.uniforms.horizonEdge=edge;shader.uniforms.islandEye=eye;
   shader.vertexShader='varying vec2 coastFade;uniform vec3 horizonEdge;uniform vec3 islandEye;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    #ifdef USE_INSTANCING
     float extent=length(instanceMatrix[3].xz-islandEye.xz);
    #else
     float extent=length((modelMatrix*vec4(transformed,1.)).xz-islandEye.xz);
    #endif
    coastFade=vec2(smoothstep(horizonEdge.x,horizonEdge.z,extent),smoothstep(horizonEdge.y,horizonEdge.z,extent));`);
   shader.fragmentShader='varying vec2 coastFade;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
    if(coastFade.x>0.0){
     gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(.68,.77,.86)+vec3(.016,.018,.04),coastFade.x);
     if(${key==="trees"?"coastFade.y":"0.0"}>fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.0058388)))))discard;
    }`)
  };
  return material
 }
 function update(camera,onBus=false){
  const h=camera.position.y;
  eye.value.set(camera.position.x??0,h,camera.position.z??0);
  let f=onBus?1:Math.max(0,Math.min(1,(h-46)/184));
  f=f*f*(3-2*f);
  ranges.trees=526+350*f;
  ranges.buildings=580+256*f;
  ranges.props=260+463*f;
  ranges.sectors=(touchUI?179:374)*(1-f)+984*f;
  ranges.ground=690+350*f;
  ranges.outer=1035+103*f;
  ranges.wide=typeof FrameMeter!=="undefined"&&FrameMeter.wide;
  ranges.distance=typeof FrameMeter==="undefined"?1:FrameMeter.distance;
  for(const key of ['trees','buildings','props','sectors','ground','outer'])ranges[key]*=ranges.distance*.5;
  ranges.air=f;
  for(const b of bands){
   const end=ranges[b.key]-b.margin;
   const solid=b.key!=='trees';
   b.edge.value.set(end-b.width,solid?end-1:end-b.width*.39,end)
  }
 }
 return Object.assign(ranges,{update,shade,eye,distance:1.5,trees:394.5,buildings:435,props:195,sectors:280.5,ground:517.5,outer:776.25,air:0})
})();

