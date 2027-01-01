// Shared high-detail meshes. Bake the small fittings into two draw calls per item.
window.Elixirs=(()=>{
 const T=THREE,cache=new Map(),tau=Math.PI*2;
 const finish=[new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.32}),new T.MeshBasicMaterial({vertexColors:true})];
 function make(type){
  const shell=new T.Group(),bins=[[],[]],wind=type==='wind',orb=type==='ward';
  const gold=0xffbd45,light=0xffec9d,steel=0x273550,ink=0x172139,white=0xeaffff;
  const a=wind?0xff781e:orb?0xa459ff:0x136eff,b=wind?0xffdf3f:orb?0xef88ff:0x34fafa;
  function put(g,c,x,y,z,rot=[0,0,0],lit=0,scale=[1,1,1]){
   const geo=g.index?g.toNonIndexed():g;
   geo.scale(...scale);geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)));geo.translate(x,y,z);
   const col=new T.Color(c).convertSRGBToLinear(),v=geo.attributes.position.array,n=geo.attributes.normal.array,arr=bins[lit];
   for(let j=0;j<v.length;j+=3)arr.push(v[j],v[j+1],v[j+2],n[j],n[j+1],n[j+2],col.r,col.g,col.b);
   geo.dispose();if(g!==geo)g.dispose()
  }
  const round=(r,y,h,c,s=20,top=r)=>put(new T.CylinderGeometry(top,r,h,s),c,0,y,0);
  const ring=(r,y,t,c,l=0)=>put(new T.TorusGeometry(r,t,6,28),c,0,y,0,[Math.PI/2,0,0],l);
  const dot=(x,y,z,r,c,l=0)=>put(new T.SphereGeometry(r,7,5),c,x,y,z,[0,0,0],l);
  const line=(points,r,c,l=0)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(6,points.length*2),r,5),c,0,0,0,[0,0,0],l);
  const profile=(rows,c,n=24)=>put(new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),n),c,0,0,0);
  if(orb){
   put(new T.IcosahedronGeometry(.346,1),a,0,0,0);
   for(const s of [-1,1]){
    round(.36,s*.049,.055,ink,12);ring(.356,s*.02,.013,b,1);
    round(.235,s*.267,.065,steel,12);ring(.224,s*.292,.015,b,1);
    for(let i=0;i<8;i++){
     const t=tau*i/8;
     const p=(r,y)=>[r*Math.sin(t),y*s,r*Math.cos(t)];
     line([p(.354,.064),p(.32,.16),p(.222,.27)],.032,steel);
     dot(...p(.36,.085),.018,light);
     put(new T.OctahedronGeometry(.046),b,...p(.344,.155).map((v,j)=>j===1?v:(v*.96)),[0,t,0],1,[.7,1,.7])
    }
   }
   ring(.36,0,.017,white,1);round(.182,.32,.093,ink,10);round(.134,.384,.06,gold,10);
   put(new T.BoxGeometry(.33,.066,.155),steel,.036,.434,0);
   put(new T.BoxGeometry(.09,.3,.137),steel,.244,.336,0,[0,0,.55]);
   put(new T.TorusGeometry(.087,.017,6,20),light,-.17,.398,.061);
   round(.129,-.322,.05,ink,10);
  }else{
   if(wind){
    profile([[-.41,0],[-.41,.112],[-.35,.164],[-.13,.179],[.02,.24],[.095,.24],[.22,.105],[.364,.088],[.364,0]],a,12);
    round(.16,-.373,.075,gold,12,.182);ring(.17,-.312,.015,light);
    for(let i=0;i<2;i++)line(Array.from({length:22},(_,j)=>{
     const u=j/21,t=u*5+i*Math.PI,r=.179+.073*u;
     return [r*Math.sin(t),-.3+u*.37,r*Math.cos(t)]}),.014,b,1);
    for(const s of [-1,1])for(let i=0;i<3;i++){
     const x=.195+i*.013,y=.137-i*.073;
     line([[s*x,y-.077,0],[s*(x+.09),y-.037,0],[s*(.429-i*.047),y+.092-i*.012,0]],.025,i===0?gold:white,i===0?0:1)
    }
    ring(.233,.093,.025,gold);ring(.19,.15,.014,light);
    put(new T.OctahedronGeometry(.107),white,0,.02,.256,[0,0,-.3],1,[.58,1.07,.23])
   }else{
    profile([[-.37,0],[-.37,.204],[-.32,.296],[-.24,.333],[.048,.337],[.153,.29],[.228,.123],[.35,.12],[.35,0]],a);
    round(.29,-.331,.08,steel,24,.325);ring(.32,-.288,.018,gold);
    ring(.335,-.239,.012,b,1);ring(.339,.045,.018,b,1);ring(.306,.128,.024,gold);
    for(let k=0;k<10;k++){
     const t=tau*k/10;
     dot(.328*Math.sin(t),-.205,.328*Math.cos(t),.018,light);
     dot(.334*Math.sin(t+.18),-.16+(k%4)*.045,.334*Math.cos(t+.18),.011+(k%3)*.006,b,1)
    }
    for(const s of [-1,1]){
     const crest=new T.Shape();crest.moveTo(0,.158);crest.lineTo(.138,.105);crest.lineTo(.115,-.048);crest.quadraticCurveTo(.09,-.119,0,-.17);crest.quadraticCurveTo(-.09,-.119,-.115,-.048);crest.lineTo(-.138,.105);crest.closePath();
     for(const [r,c,z,l] of [[1,gold,.333,0],[.81,ink,.353,0],[.62,b,.372,1]])put(new T.ExtrudeGeometry(crest,{depth:.013,bevelEnabled:false,curveSegments:5}),c,0,-.051,z*s,[0,s===1?0:Math.PI,0],l,[r,r,1]);
     line([[s*.265,-.15,.216],[s*.269,.05,.214],[s*.188,.16,.183]],.012,white,1)
    }
   }
   const r=wind?.102:.138;
   round(r,.303,.116,steel,16);ring(r,.261,.018,gold);ring(r,.33,.018,b,1);
   round(r+.012,.384,.077,gold,16);round(r*.79,.462,.096,0xbc6632,14,r*.87);
   round(r*.87,.511,.012,light,14);
   for(let i=0;i<12;i++)dot((r+.013)*Math.sin(i*tau/12),.38,(r+.013)*Math.cos(i*tau/12),.012,light)
  }
  bins.forEach((arr,i)=>{
   const g=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(arr),9);
   ['position','normal','color'].forEach((n,j)=>g.setAttribute(n,new T.InterleavedBufferAttribute(data,3,j*3)));
   g.computeBoundingSphere();shell.add(new T.Mesh(g,finish[i]))
  });
  return shell
 }
 function model(g,t){
  if(!cache.has(t))cache.set(t,make(t));
  g.userData.sharedVial=true;g.add(cache.get(t).clone());return g
 }
 let use=null,held=null,key='';
 function reset(){if(held)held.parent?.remove(held);held=null;key='';use=null}
 function cancel(){use=null}
 function begin(t,done){
  if(use||paused||build||Travel.mount||Travel.climbing||INV[sel]!==t||skyd||glide||riding||zip||Travel.swim)return;
  use={t,slot:sel,done,age:0};DanceDeck.stop()
 }
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 function pose(actor,dt,step){
  const item=INV[sel],body=actor.body;
  if(!['wind','shield','ward'].includes(item)||riding||skyd||glide||build||zip||Travel.mount||Travel.swim||Travel.climbing||Pilot.active||Battle.ended||step>=0){
   if(held||use)reset();return
  }
  if(key!==item||held?.parent!==body){
   if(held)held.parent?.remove(held);key=item;held=model(new T.Group(),item);body.add(held)
  }
  if(use&&(use.slot!==sel||use.t!==item))cancel();
  if(use&&!paused){
   const before=use.age;use.age+=dt;
   if(before<.36&&use.age>=.36)SoundSlots.once('shield_drink',.77);
   if(use.age>=1.14){const done=use.done;reset();done();return}
  }
  const t=use?.age||0,lift=ease(t/.37)*(1-ease((t-.83)/.31));
  const tilt=ease((t-.21)/.29)*(1-ease((t-.78)/.27)),gulp=Math.sin(t*25)*tilt;
  const h=actor.head;h.rotation.x-=.29*tilt+.034*gulp;h.rotation.y-=.13*lift;
  const scale=item==='ward'?.47:.5;
  const mouth=new T.Vector3(0,-.222,.31).applyQuaternion(h.quaternion).add(h.position);
  held.scale.setScalar(scale);held.rotation.set(-1.79*tilt-.04*gulp,.28*(1-lift),-.19*(1-lift));
  const target=mouth.sub(new T.Vector3(0,.49*scale,0).applyQuaternion(held.quaternion));
  held.position.set(-.27,.178,.308).lerp(target,lift);
  const hand=held.position.clone().add(new T.Vector3(-.102,.03+lift*.07,-.06-lift*.08).applyQuaternion(held.quaternion));
  actor.reach(actor.limbs[0],hand.x,hand.y,hand.z);
  if(lift>0){
   const l=actor.limbs[1],a=l.arm.quaternion.clone(),f=l.fore.quaternion.clone();
   actor.reach(l,.15,.285,.354);l.arm.quaternion.slerp(a,1-lift);l.fore.quaternion.slerp(f,1-lift)
  }
 }
 return {model,reset,begin,pose,cancel,get drinking(){return !!use}}
})();
