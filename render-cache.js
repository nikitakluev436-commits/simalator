// Only the main renderer uses this pass. Three r128 normally updates even hidden
// subtrees before filtering by visibility. Keep every visible transform exact,
// including those outside the camera frustum which may still cast a shadow.
(()=>{
 const original=ren.render.bind(ren),last=new THREE.Vector3(Infinity,Infinity,Infinity);
 const stock=THREE.Object3D.prototype.updateMatrixWorld;
 function branch(node){
  if(!node.visible)return;
  // Preserve overrides (e.g. SkinnedMesh updates its bind matrix).
  if(node.updateMatrixWorld!==stock){node.updateMatrixWorld(true);return}
  if(node.matrixAutoUpdate)node.updateMatrix();
  node.matrixWorld.multiplyMatrices(node.parent.matrixWorld,node.matrix);
  node.matrixWorldNeedsUpdate=false;
  const children=node.children;
  for(let i=0;i<children.length;i++)branch(children[i])
 }
 function update(scene){
  scene.updateMatrix();
  scene.matrixWorld.copy(scene.matrix);scene.matrixWorldNeedsUpdate=false;
  for(let i=0;i<scene.children.length;i++){
   const o=scene.children[i];
   if(o.visible&&o.renderRadius&&VisibleInstances.outside(o,scene.matrixWorld))continue;
   branch(o)
  }
 }
 let stamp=-Infinity;
 ren.shadowMap.autoUpdate=false;
 ren.render=function(scene,camera){
  if(scene!==sc)return original(scene,camera);
  if(ren.shadowMap.enabled){
   const now=performance.now(),moved=last.distanceToSquared(dl.target.position);
   if(now-stamp>=32||moved>4||!dl.shadow.map){
    ren.shadowMap.needsUpdate=true;stamp=now;last.copy(dl.target.position)
   }
  }
  if(!scene.autoUpdate||scene.parent||!scene.matrixAutoUpdate||scene.updateMatrixWorld!==stock)
   return original(scene,camera);
  const measure=FrameMeter.measuring,fast=FrameMeter.fast;
  if(!fast&&!measure)return original(scene,camera);
  const at=measure?performance.now():0;
  try{
   if(fast&&FrameMeter.tuned!==false)VisibleInstances.begin(ren,camera,dl);
   if(fast)update(scene);else scene.updateMatrixWorld();
   const elapsed=measure?performance.now()-at:0;
   // This pass has already updated the scene. Disable the duplicate just
   // for this render. Explicit queries and every other scene stay native.
   scene.autoUpdate=false;
   const out=original(scene,camera);
   if(measure)FrameMeter.record(elapsed,ren.info.render);
   return out
  }finally{VisibleInstances.end();scene.autoUpdate=true}
 }
})();
