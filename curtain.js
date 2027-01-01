// Separate presentation timeline. The simulation and score remain locked.
window.Curtain=(()=>{
 const V=THREE.Vector3,S=Math.sin,cl=t=>Math.max(0,Math.min(1,t)),ease=t=>(t=cl(t),t*t*(3-2*t));
 const up=new V(0,1,0);
 let stop=null;
 function cast(g,rig,personal=false){
  const p=g.position,ceiling=1.25+GameSpace.first(p.clone().addScaledVector(up,1.25),up,6);
  const h=Math.min(personal?5.55:6,ceiling-.23),size=Math.min(.72,h*.15);
  const M=RiseShip.make(size);sc.add(M.root);M.root.position.copy(p).y+=h;
  M.beam.visible=M.core.visible=true;M.bm.uniforms.a.value=0;
  const root=rig.root;
  const sign=Math.sin(p.x*4+p.z*12)>0?1:-1;
  const base=typeof Hs==='function'?Math.max(0,Hs(p.x,p.z,p.y)):p.y;
  const air=Math.max(0,Math.min(3,p.y-base));
  return {M,saucer:M.root,rig,size,h,p,sign,air,scale:root.scale.clone(),t:0,ceiling}
 }
 function move(a,u){
  const {M,h,size,p,rig,air,sign}=a,{root,head,body,limbs}=rig;
  const drop=ease(u/.205),hit=cl((u-.19)/.137),lift=cl((u-.305)/.5),buzz=Math.sin(Math.PI*lift);
  const spin=ease(lift),suck=ease((lift-.65)/.35),w=lift*15;
  const y=h-air*drop*(1-spin)+Math.min(5,Math.max(0,a.ceiling-h-.2))*(1-ease(u/.28))+h*1.6*ease((u-.83)/.23);
  M.root.position.copy(p);M.root.position.y+=y;M.root.position.x+=5*ease((u-.85)/.2);
  M.spin.rotation.y=u*9;M.tilt.rotation.z=.035*S(23*u)-.42*ease((u-.85)/.15);
  M.bm.uniforms.t.value=performance.now()*.001;
  M.bm.uniforms.a.value=ease((u-.15)/.125)*(1-ease((u-.785)/.08));
  M.beam.scale.y=M.core.scale.y=Math.max(.1,y/size-.85);
  // Pivot from boots to back, with a short rebound and a second, softer settle.
  root.position.set(sign*.28*buzz*S(w),-air*drop*(1-spin)+.405*drop+.145*S(hit*Math.PI)+(h-.9)*(.24*lift+.76*lift*lift),.66*drop*(1-spin)+.19*buzz*S(1.45*w));
  root.rotation.set(1.51*drop-.54*spin+.23*buzz*S(w+1),sign*(.12*drop+spin*6.9),sign*(.1*drop+.38*buzz*S(w*1.29)));
  root.scale.copy(a.scale).multiplyScalar(1-.995*suck);
  head.rotation.set(-.24*drop+.24*buzz*S(w+2),.24*S(9*u),.2*buzz*S(w));body.rotation.set(.05,.12*buzz*S(w),0);
  for(const {k,arm,fore,leg,shin,ankle} of limbs){
   const flutter=S(w*1.46+k*1.6),whip=S(hit*Math.PI),hang=ease(lift*5);
   arm.rotation.set(-.6*drop+hang*(1.75+.53*flutter),0,k*(.26+drop*.91+.32*whip-.79*hang+.26*buzz*S(w+k)));
   fore.rotation.set(-.35+hang*(1.26+.33*S(w+k)),0,-k*.12);
   leg.rotation.set(-.38*drop-.43*whip+hang*(.94+.42*S(w+k)),0,k*(.13+.13*drop+.15*buzz*flutter));
   shin.rotation.set(.34*drop+.34*whip+hang*(.47+.32*flutter),0,0);ankle.rotation.x=.27*buzz*flutter
  }
 }
 function dispose(a){if(a?.M){sc.remove(a.M.root);RiseShip.dispose(a.M);a.M=null}}
 window.startBotAbduction=b=>{
  if(!b||b.abduction||!b.g)return;
  for(const o of [b.bar,b.label,b.interactBar,b.canopy])if(o)o.visible=false;
  const p=b.g.position,near=p.distanceTo(cam.position)<230&&b.g.visible;
  if(near&&!b.rig)setupBotModel(b);
  if(b.palm)b.palm.visible=false;
  if(!near||!b.rig){b.abduction={t:0,saucer:new THREE.Group(),scale:b.g.scale.clone()};return}
  if(b.proxy)b.proxy.visible=false;
  b.g.visible=b.model.visible=true;b.abduction=cast(b.g,b.rig);

 };
 window.updateBotAbductions=dt=>{
  for(let i=BOT_ABDUCTIONS.length-1;i>=0;i--){
   const {b}=BOT_ABDUCTIONS[i],a=b.abduction;
   if(a){
    a.t+=dt;
    if(a.M)move(a,a.t/1.68);
    else b.g.scale.copy(a.scale).multiplyScalar(1-ease(a.t/.43));
    if(a.t<(a.M?1.68:.44))continue;
    dispose(a);b.g.visible=false;b.abduction=null
   }
   BOT_ABDUCTIONS.splice(i,1)
  }
 };
 function play(done){
  stop?.();
  const g=new THREE.Group(),rig=Fleet.driver(),old=pl.visible;
  const vehicle=typeof Rally!=='undefined'?Rally.driverCar:null;
  const driver=vehicle?.children.find(o=>o.name==='root'&&o.getObjectByName('arm1'));
  const seated=driver?.getObjectByName('arm1')&&driver!==vehicle?driver:null;
  if(seated)seated.visible=false;
  g.position.copy(pl.position);
  if(vehicle){g.position.x+=2*Math.cos(vehicle.rotation.y);g.position.z-=2*Math.sin(vehicle.rotation.y);g.position.y=Math.max(0,Hs(g.position.x,g.position.z,g.position.y))}
  g.rotation.y=pl.rotation.y;g.add(rig.root);rig.root.scale.setScalar(.86);sc.add(g);pl.visible=false;
  const a=cast(g,rig,true),eye=cam.position.clone(),q=cam.quaternion.clone(),fov=cam.fov;
  const dir=eye.clone().sub(a.p);dir.y=0;if(dir.length()<.01)dir.z=1;dir.normalize();
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let id,last=performance.now();
  stop=()=>{cancelAnimationFrame(id);stop=null;dispose(a);sc.remove(g);rig.dispose();pl.visible=old;if(seated)seated.visible=true;
   cam.position.copy(eye);cam.quaternion.copy(q);cam.fov=fov;cam.updateProjectionMatrix()
  };
  function frame(now){
   const dt=Math.min(.075,cl((now-last)*.001));last=now;a.t+=dt;
   const u=cl(a.t/(reduced?1.44:2.72)),pull=ease((u-.09)/.6);
   try{
    move(a,u);updateBotAbductions(dt);
    const focus=a.p.clone();focus.y+=.93-a.air*ease(u/.205)*(1-ease((u-.305)/.5))+(a.h*.53-.65)*ease((u-.26)/.54);
    const back=dir.clone().applyAxisAngle(up,reduced?0:.32*pull);back.y=.18-.1*pull;back.normalize();
    const dist=4.45+(reduced?1:2.32)*pull,fly=focus.clone().addScaledVector(back,dist).lerp(eye,1-ease(u/.24));
    back.subVectors(fly,focus);const len=back.length();back.normalize();
    cam.position.copy(focus).addScaledVector(back,Math.max(.25,GameSpace.first(focus,back,len)-.15));
    cam.fov=fov+(58-fov)*ease(u/.26);cam.updateProjectionMatrix();cam.lookAt(focus);cam.quaternion.slerp(q,1-ease(u/.165));
    ren.render(sc,cam)
   }catch(err){console.error('Curtain',err);stop();done();return}
   if(u>=1){stop();done()}else id=requestAnimationFrame(frame)
  }
  id=requestAnimationFrame(frame)
 }
 return {play,cancel(){stop?.()}}
})();
