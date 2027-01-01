// All world sounds share the same camera-relative stereo field, including file://.
const WorldAudio=(()=>{
 const right=new THREE.Vector3(),front=new THREE.Vector3(),origin=new THREE.Vector3(),point=new THREE.Vector3();
 const ranges={shield_drink:15,heal:14,pet_tag:9,hit_earth:19,hit_water:22,hit_metal:29,hit_wood:22,seat:15,meteor_hit:188,meteor_fall:175,supply_drop:75,ice_crack:69,surfacing:107,car_crash:42,bush_break:17,car_hit_tree:46,car_hit_bush:18,car_hit_post:42,car_hit_wall:48,tree_land:38,tree_snap:35,build_wall:29,chest_open:22,pickup:12,build:29,enemy_hit:19,enemy_die:24,wall_break:32,pickaxe_hit:18,blaster:54,pulse:55,rotor:53,arc:63,volt:53,petal:44,bounce:48,disc:45,nova:70,split:54,shotgun:60,sniper:85,magma_hit:79,magma_fly:92,magma_steam:31,explosion:92,rocket:68,collapse:71,spring:28,glass:31,ufo:57};
 function mix(name,pos){
  const ear=Battle.watching?cam.position:pl.position,dx=pos.x-ear.x,dy=(pos.y??0)-ear.y-(Battle.watching?0:1.35),dz=pos.z-ear.z;
  const d=Math.hypot(dx,dy,dz),r=ranges[name]||(name==='foot'?16:32);
  if(!(d<r))return {gain:0,pan:0,hz:1000,d};
  right.set(1,0,0).applyQuaternion(cam.quaternion);
  front.set(0,0,-1).applyQuaternion(cam.quaternion);
  const pan=(right.x*dx+right.z*dz)/Math.max(1,Math.hypot(dx,dz));
  const rear=front.x*dx+front.z*dz<0;
  const reference=r>100?32:(r>=65?12:8);
  const gain=(1-(d/r)**2)**2/(1+(d/reference)**1.65);
  return {gain,pan:Math.min(.94,Math.max(-.94,pan)),hz:Math.max(1000,18200/(1+d*.098))*(rear?.72:1),d}
 }
 function blocked(pos){
  if(Battle.watching)origin.copy(cam.position);
  else {origin.copy(pl.position);origin.y+=1.35}
  point.copy(pos);point.y+=.32;
  return !GameSpace.clear(origin,point)
 }
 function play(name,pos,volume=.45,fallback=null){
  if(!pos||window.mutedFX)return;
  return window.Resonance?.play(name,volume,{pos,fallback})
 }
 return {mix,blocked,play,update(){window.Resonance?.spatial()},clear(){window.Resonance?.clearSpace()}}
})();
