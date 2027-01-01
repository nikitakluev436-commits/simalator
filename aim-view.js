// Use the final camera projection for the reticle and the projectile path.
// Shotguns retain a symmetric spread around the centre of the screen.
const AimView=(()=>{
 const T=THREE,ray=new T.Raycaster(),center=new T.Vector2(0,0);
 const body=new T.Vector3(),start=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),delta=new T.Vector3();
 function sample(){
  cam.updateMatrixWorld(true);ray.setFromCamera(center,cam);
  const o=ray.ray.origin,d=ray.ray.direction;
  body.set(pl.position.x,pl.position.y+1.4,pl.position.z);
  const depth=Math.max(.05,delta.subVectors(body,o).dot(d));
  start.copy(o).addScaledVector(d,depth);
  const blocked=GameSpace.contact(body,start)||(typeof Survival!=="undefined"&&Survival.intercept(body,start));
  right.setFromMatrixColumn(cam.matrixWorld,0).normalize();up.setFromMatrixColumn(cam.matrixWorld,1).normalize();
  return {origin:(blocked?body:start).clone(),direction:d.clone(),right:right.clone(),up:up.clone(),
   blocked,body:body.clone(),visual:start.clone()}
 }
 function directions(view,count,spread){
  const out=[];
  for(let i=0;i<count;i++){
   if(i===0||count===1){out.push(view.direction.clone());continue}
   const r=spread*Math.sqrt(i/(count-1)),a=i*2.3999632297;
   out.push(view.direction.clone().addScaledVector(view.right,Math.cos(a)*r).addScaledVector(view.up,Math.sin(a)*r).normalize())
  }
  return out
 }
 // Magnetism at release only. Do not steer the camera, bend a bounce or see through a wall.
 function assist(view,t){
  if(view.blocked||t.boom||t.t==='bounce'||typeof competitors==='undefined')return;
  const rel=new T.Vector3(),to=new T.Vector3(),axis=view.direction,from=view.origin;
  const scope=t.t==='snip',limit=scope?.003:.009;
  let best=Infinity,selected=null;
  function candidate(p){
   const depth=(p.x-from.x)*axis.x+(p.y+1.1-from.y)*axis.y+(p.z-from.z)*axis.z;
   if(depth<2||depth>(scope?165:92))return;
   const h=from.y+axis.y*depth-p.y;
   to.set(p.x,p.y+Math.max(.34,Math.min(1.91,h)),p.z);
   rel.copy(to).sub(from);const along=rel.dot(axis);
   const miss=Math.sqrt(Math.max(0,rel.lengthSq()-along*along));
   if(miss<.27||miss>.99+Math.min(.31,depth*limit))return;
   const score=miss/(depth+16)+depth*.000075;
   if(score>=best||!GameSpace.clear(from,to)||Survival.intercept(from,to))return;
   best=score;selected=rel.normalize().clone()
  }
  for(const b of competitors)if(b.active&&b.alive&&b.g?.visible)candidate(b.g.position);
  if(typeof FOES!=='undefined')for(const f of FOES)if(!f.dead&&f.g.visible)candidate(f.g.position);
  if(selected)axis.lerp(selected,Math.min(.32,limit/Math.max(.00001,axis.angleTo(selected)))).normalize()
 }
 function guard(view,flash){
  if(!view.blocked&&flash.distanceToSquared(view.body)>.0001){
   const hit=GameSpace.contact(view.body,flash)||(typeof Survival!=="undefined"&&Survival.intercept(view.body,flash));
   if(hit){view.blocked=hit;view.origin.copy(view.body);view.visual.copy(flash)}
  }
  if(view.blocked)flash.copy(view.body)
 }
 return {sample,directions,assist,guard}
})();
window.shoot=function(T,roundIndex=0,firstDelay=0){
 window.Resonance?.shot(T.t,null,roundIndex?1+.018*roundIndex:T.pack?.86+spinHeat*.33:1,roundIndex?.34:1);
 if(typeof Breakers!=="undefined")Breakers.fire(T);
 const view=AimView.sample(),cd=view.direction;
 AimView.assist(view,T);
 // The inventory and rival definitions share IT. Only player projectiles get the boost.
 const round={...T,dmg:Math.min(T.t==='snip'?99:Infinity,Math.round(T.dmg*1.12))};
 pl.rotation.y=Math.atan2(cd.x,cd.z);
 if(!roundIndex)PetTrail.shot();
 const flash=view.body.clone();
 if(gun?.userData?.fl){window.Fleet?.pointGun?.(cd);gun.userData.fl.getWorldPosition(flash);AimView.guard(view,flash)}
 const A=window.getPlayerProjectileAssets(T),count=T.pel||1;
 for(const [j,direction] of AimView.directions(view,count,T.t==='petal'||T.t==='bounce'?0:ads?.026:.052).entries()){
  // If cover separates the character from the camera ray, start at the body
  // and point into the cover so the normal collision test stops the shot.
  const d=view.blocked?view.visual.clone().sub(view.origin).normalize():direction;
  let m=ShotCraft.mesh(T);
  if(m){m.position.copy(view.origin);sc.add(m)}
  else if(A.tpl){m=A.tpl.clone();m.position.copy(view.origin);sc.add(m)}
  else m=add(A.geo,A.mat,view.origin.x,view.origin.y,view.origin.z);
  m.quaternion.setFromUnitVectors(UP,d);BUL.push(ShotCraft.setup({m,firstDelay,v:d.clone().multiplyScalar(T.sp*(T.boom?1:T.t==="snip"?1.48:1.23)),T:round,t:2,flash:T.t==='arc'||T.t==='volt'?flash:null},T.salvo?roundIndex:view.blocked?0:j,ads))
 }
 if(!view.blocked&&gun?.userData?.fl)gun.userData.fl.scale.set(2,2,1);
 shake=T.t==='nova'?.142:T.salvo?(roundIndex?.014:.042):T.t==='volt'?.064:T.boom?.21:T.t==='snip'?.036:T.burst?.025:.042;
 pitch=Math.max(-1.49,pitch-(T.t==='snip'?.009:T.boom?.022:T.salvo?.00054:T.pack?.0006:T.burst?.0016:.004));
 bloom=Math.min(.049,bloom+(T.salvo?.002:T.pel?.023:.009));
 if(typeof upgMuzzle==='function')upgMuzzle(flash,cd,T,roundIndex?.42:1);
 if(typeof ShotFX!=='undefined')ShotFX.flare(flash,cd,T,roundIndex?.68:1);
 if(!roundIndex&&gameMode==='competition'&&typeof botHearGunshot==='function')botHearGunshot(pl.position.x,pl.position.z,T)
};
