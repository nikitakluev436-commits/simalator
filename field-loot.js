// Only the item being looked at gets a bright rim. All drops share geometry and materials.
const FieldLoot=(()=>{
 const T=THREE,markers=new Map(),models=new Map(),a=new T.Vector3(),b=new T.Vector3();
 const disc=new T.CircleGeometry(1,32),rim=new T.RingGeometry(.91,1,40);
 let feather=null;
 // Four compass points, with separate curved rim segments and no opaque card.
 const cursor=(()=>{
  const p=[];
  function point(r,a){p.push(Math.cos(a)*r,Math.sin(a)*r,0)}
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2;
   point(1.18,a);point(.90,a+.115);point(.90,a-.115);
   for(let i=0;i<10;i++){
    const u=a+.16+i*.125,v=u+.125;
    point(.943,u);point(1,u);point(1,v);point(.943,u);point(1,v);point(.943,v)
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g
 })();
 function marker(t){
  const spec=IT[t],key=spec.r;
  if(!markers.has(key)){
   if(!feather){
    const cv=document.createElement('canvas');cv.width=cv.height=96;
    const c=cv.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fff');g.addColorStop(.64,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(0,0,96,96);feather=new T.CanvasTexture(cv)
   }
   const make=(opacity,map=null)=>new T.MeshBasicMaterial({color:RC[key],map,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
   markers.set(key,[make(.46,feather),make(.50),make(.94)])
  }
  const mats=markers.get(key),pad=new T.Mesh(disc,mats[0]),edge=new T.Mesh(rim,mats[1]);
  pad.rotation.x=-Math.PI/2;pad.position.y=.035;pad.scale.setScalar(spec.ammo?.47:.82);
  edge.scale.setScalar(.83);edge.position.z=.009;pad.add(edge);
  return {pad,edge,mats,focus:0}
 }
 function model(t,make){
  if(!models.has(t))models.set(t,make());
  return models.get(t).clone()
 }
 // A short sight line keeps loot and chest prompts on the player's side of a solid wall.
 function line(p,x,y,z){
  return GameSpace.clear(a.set(p.x,p.y+1.04,p.z),b.set(x,y+.52,z))
 }
 function reachable(p,l,r=1.85){
  return l.k>=1&&Math.abs(p.y-l.y)<1.55&&(p.x-l.x)**2+(p.z-l.z)**2<=r*r&&line(p,l.x,l.y,l.z)
 }
 function support(x,z,level){
  return Math.max(Hs(x,z,level==null?undefined:level-.14),0)
 }
 function place(x,z,fx,fz,level){
  // An explicit source floor caps the search. Hs with no height would select the roof.
  if(!Number.isFinite(level))return {x,z,y:support(x,z)};
  const from={x:fx,y:level,z:fz};
  function valid(u,v){
   const y=support(u,v,level);
   if(Math.abs(y-level)>.66||!line(from,u,y,v))return null;
   for(const q of FrontierWorld.boxNear(u,v)){
    if(!q.inactive&&u>q[0]-.18&&u<q[1]+.18&&v>q[2]-.18&&v<q[3]+.18&&y+.87>q[7]&&y+.09<q[8])return null
   }
   for(const q of FrontierWorld.circleNear(u,v)){
    if(!q.inactive&&!q.grove?.bush&&y+.88>q.lo&&y+.1<q.hi&&(u-q[0])**2+(v-q[1])**2<(q[2]+.15)**2)return null
   }
   return {x:u,y,z:v}
  }
  const first=valid(x,z);if(first)return first;
  const angle=Math.atan2(z-fz,x-fx);
  for(const r of [1.07,.53])for(let i=0;i<10;i++){
   const t=angle+i*2.39996,q=valid(fx+Math.cos(t)*r,fz+Math.sin(t)*r);if(q)return q
  }
  return {x:fx,z:fz,y:support(fx,fz,level)}
 }
 function floorRemoved(tile){
  if(typeof LOOT==='undefined')return;
  for(const l of LOOT){
   if(l.x<tile[0]||l.x>tile[1]||l.z<tile[2]||l.z>tile[3]||Math.abs(l.y-tile[4])>.27)continue;
   const y=support(l.x,l.z,l.y);
   if(y<l.y-.02){l.fall=Math.max(0,l.g.position.y-y);l.y=y;l.k=1;l.vy=0}
  }
 }
 // Store each drop by its resting position. Only nearby cells are scanned by a looter.
 const cells=new Map(),cellKey=(x,z)=>x+z*1024;
 function add(l){
  if(l.g){l.phase=window.spawnPhase?.(l.g)??l.g.id;l.g.renderRadius=10}
  l.cell=cellKey(Math.floor(l.x/16),Math.floor(l.z/16));
  if(!cells.has(l.cell))cells.set(l.cell,new Set());
  cells.get(l.cell).add(l);LOOT.push(l)
 }
 function nearby(p,r){
  const found=[];
  for(let x=Math.floor((p.x-r)/16);x<=Math.floor((p.x+r)/16);x++)
   for(let z=Math.floor((p.z-r)/16);z<=Math.floor((p.z+r)/16);z++){
    const set=cells.get(cellKey(x,z));if(set)for(const l of set)found.push(l)
   }
  return found
 }
 function reset(){
  for(const l of LOOT)sc.remove(l.g);
  cells.clear();LOOT.length=0;nl=null;tag.hidden=true
 }
 function remove(l){
  const i=LOOT.indexOf(l);if(i<0)return false;
  const set=cells.get(l.cell);if(set){set.delete(l);if(!set.size)cells.delete(l.cell)}
  LOOT.splice(i,1);sc.remove(l.g);if(nl===l)nl=null;
  l._reservedBot=null;return true
 }
 function prompt(l){
  const t=IT[l.t];
  if(t.ammo)return t.n+'  ×'+(l.amount??t.q);
  const full=!INV.includes(null);
  if(full&&!sel)return 'Выбери слот 2–6 для замены';
  return (full?'Заменить на ':'Подобрать ')+t.n+(t.pack?'  ·  '+(l.mg??t.mag)+' + '+(l.amount??t.pack):t.am?'  ·  '+(l.mg??t.mag)+'/'+t.mag:t.stack?'  ·  ×'+(l.amount??t.stack):'')
 }
 const tag=document.createElement('div');tag.id='nearLoot';tag.hidden=true;document.body.append(tag);
 const projected=new T.Vector3();
 function step(p,dt,n,allow){
  let closest=null,range=81;
  let target=null,best=Infinity;
  const auto=[];
  for(const l of LOOT){
   const g=l.g,h=g.children[0];
   l.hold=Math.max(0,(l.hold||0)-dt);
   if(l.fall>0){
    l.vy+=22*dt;l.fall=Math.max(0,l.fall-l.vy*dt);g.position.set(l.x,l.y+l.fall,l.z)
   }else if(l.k<1){
    l.k=Math.min(1,l.k+dt*l.rate);
    g.position.set(l.fx+(l.x-l.fx)*l.k,l.y+Math.sin(l.k*Math.PI)*l.arc,l.fz+(l.z-l.fz)*l.k)
   }
   const dist=g.position.distanceToSquared(p);
   g.visible=dist<14400;if(!g.visible)continue;
   if(allow&&dist<range&&l.k>=1&&!l.fall&&Math.abs(l.y-p.y)<2&&line(p,l.x,l.y,l.z)){closest=l;range=dist}
   h.position.y=.75+Math.sin(n*.0032+(l.phase??g.id))*.072;
   h.rotation.y+=dt*.91;
   const mark=l.mark;
   mark.pad.visible=l.k>=1&&!l.fall;
   mark.focus+=((allow&&nl===l?1:0)-mark.focus)*(1-Math.exp(-dt*14));
   mark.edge.material=mark.mats[1];mark.edge.geometry=rim;
   mark.edge.scale.setScalar(.83+.13*mark.focus);mark.edge.rotation.z=0;
   h.position.y+=mark.focus*.19;h.rotation.y-=dt*.61*mark.focus;
   if(!l.baseScale)l.baseScale=h.scale.clone();
   h.scale.copy(l.baseScale).multiplyScalar(1+.26*mark.focus);
   if(mark.focus>.05){
    const heading=Math.atan2(p.x-l.x,p.z-l.z);
    const turn=heading-h.rotation.y;h.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*9))*mark.focus
   }
   if(!allow||dist>6||l.fall||!reachable(p,l))continue;
   const t=IT[l.t],r=Math.hypot(l.x-p.x,l.z-p.z);
   if(r<1.6&&t.ammo&&INV.some(v=>v&&IT[v].am===t.ammo)){auto.push(l);continue}
   // A little hysteresis prevents flicker between drops at the same distance.
   const score=(typeof Footing==="undefined"?r:Footing.rank(r,l.x-p.x,l.z-p.z,yaw))+(t.ammo?.24:0)+(l.hold>0?.32:0)-(nl===l?.14:0);
   if(score<best){best=score;target=l}
  }
  for(const l of auto)if(pickLoot(l)&&closest===l)closest=null;
  if(target){
   const m=target.mark;
   m.edge.material=m.mats[2];m.edge.geometry=cursor;m.edge.rotation.z=n*.00054
  }
  tag.hidden=true;
  if(closest&&!target&&!paused){
   projected.copy(closest.g.position);projected.y+=1.65;projected.project(cam);
   if(Math.abs(projected.x)<.78&&Math.abs(projected.y)<.76&&Math.abs(projected.z)<1&&GameSpace.clear(cam.position,closest.g.position.clone().add(new T.Vector3(0,.74,0)))){
    const name=IT[closest.t].n;if(tag.textContent!==name)tag.textContent=name;
    tag.style.left=(50+50*projected.x)+'%';tag.style.top=(50-50*projected.y)+'%';tag.hidden=false
   }
  }
  return target
 }
 return {add,nearby,reset,model,marker,place,reachable,line,remove,step,prompt,floorRemoved}
})();
