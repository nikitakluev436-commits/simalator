// Original eight-beat phrases. Hand targets are shoulder-local. Boot targets
// stay on the stage as the pelvis shifts, with separate heel/toe controls.
const DanceMotion=(()=>{
 const T=THREE,{sin:S,cos:C,PI:P,abs,min,max}=Math,TAU=P*2;
 const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const beat=[117,128,104,124,134,96,144,108,122,106,128,118,132,126,112,148];
 const colors=[0xffcf50,0x4de6ff,0xff799d,0xffc23c,0x3cffeb,0x50b5ff,0xfd87ff,0x75eaff,0xff91c3,0x8eabff,0xff8459,0xff5266,0xffd345,0x55ffc8,0xd48cff,0x9bff62];
 function phrase(v,b,o){
  const w=P*b,s=S(w),c=C(w),rise=.5-.5*C(2*w),groove=S(w*.5),drive=C(w*.5);
  o.x=.053*s;o.y=.587+.051*rise;o.z=0;o.spin=0;o.pitch=.09+.045*c;
  o.twist=.2*S(w-.44);o.roll=-.07*s;o.nod=.092*S(2*w-.32);o.look=-.12*s;o.bank=.052*s;o.jump=0;
  for(const l of o.legs){
   const k=l.k,step=max(0,-s*k),lift=step*step;
   l.x=k*.166;l.y=.088*lift;l.z=.045*lift;l.toe=0;l.turn=.1*k;
   l.h=.22;l.up=-.31;l.front=.16;l.pole=-1;
   const wave=S(w-.45*k),punch=max(0,k*c)**4;
   switch(v){
    case 0: { // Salute: a two-step and an overhead fan
     const hi=smooth(1.55*k*groove+.5);
     l.h=.20+hi*(.115+.11*S(2*w));l.up=-.31+.68*hi;l.front=.11+.14*(1-hi);
     l.y=.09*lift;l.z=.155*lift;l.turn+=.13*k*rise;o.pitch=.08-.12*rise;o.look=.34*groove;
     o.roll=.16*groove-.075*s;o.x=.078*s;break
    }
    case 1: { // Hornpipe, alternating heel taps
     const wide=smooth((-drive+.25)*1.35);
     l.h=-.312+.78*wide;l.up=-.18+.23*wide+k*.052+.042*c;l.front=.29-.21*wide+k*.057;
     l.z=lift*(.22+.095*groove);l.y=.128*lift;l.x=k*(.16+.072*lift);l.toe=-.28*lift;
     o.jump=.054*rise;o.twist=.34*c;o.roll=.105*s;o.pitch=.06;o.bank=.066*C(w+.5);break
    }
    case 2: { // Double shoulder shake, opening the arms
     const open=smooth(.93*drive+.32),chuckle=S(4*w)*.5+.5;
     l.h=-.21+.63*open;l.up=-.24+.46*open+.051*chuckle;l.front=.246-.13*open+.056*k;
     o.pitch=.31-.54*open+.075*chuckle;o.nod=.125*chuckle-.23*open;o.y=.535+.068*open+.037*chuckle;
     o.x=.091*s;o.twist=.17*s;o.roll=.14*groove;l.x=.204*k;l.y=lift*.04;l.z=-lift*.1;break
    }
    case 3: { // Victory: gather, high V, settle, punch
     const jump=max(0,-drive)**2,pump=smooth(1.15*k*s+.4);
     o.jump=.175*jump;o.y=.554+.045*rise+.037*jump;o.pitch=.2-.31*jump;o.look=.16*s;
     l.h=.19+.1*jump;l.up=-.26+.57*pump+.55*jump*(1-.86*pump);l.front=.18+.07*rise;
     l.x=k*(.18+.11*jump);l.z=-.155*jump;l.y=lift*.059+.094*jump;l.toe=.42*jump;break
    }
    case 4: { // Shuffle: slide one foot back, fold the opposite knee
     const scuff=S(w*k+.4);
     l.z=.151*k*c+.058*lift;l.y=.174*lift;l.toe=.33*lift-.12*punch;l.x=k*(.157+.037*lift);
     l.up=-.214-.172*scuff;l.h=.14+.184*max(0,k*groove);l.front=.142+.28*k*c;
     o.y=.565+.048*rise;o.jump=.032*rise;o.pitch=.174+.071*c;o.x=.084*s;
     o.twist=-.32*c;o.roll=-.113*s;o.bank=.085*c;break
    }
    case 5: { // Wave from one wrist through shoulders to the other
     const a=w-1.45*k;
     l.h=.39+.069*C(a);l.up=.315*S(a);l.front=.098+.094*C(a);l.pole=-.65+.49*C(a-.4);
     o.roll=-.245*s;o.twist=.24*groove;o.x=.119*s;o.pitch=.04+.112*c;o.look=.44*c;
     o.nod=.088*S(w-.95);l.y=.056*lift;l.x=k*(.16+.105*lift);l.z=.074*lift;break
    }
    case 6: { // Star jumps, delayed alternating toe touch
     const leap=rise**2;
     o.jump=.184*leap;o.y=.54+.073*rise;o.roll=.16*s;o.twist=.35*groove;
     l.x=k*(.156+.158*leap);l.y=.047*leap;l.z=k*.125*groove*leap;l.toe=.41*leap;
     l.h=.16+.28*rise;l.up=-.31+.59*rise;l.front=.14*C(w);o.nod=-.136*leap;break
    }
    case 7: { // Popping: shoulders and head stop out of phase
     const snap=x=>Math.tanh(4.4*x),a=snap(S(w-.21)),d=snap(drive);
     o.twist=.34*d;o.roll=-.14*a;o.look=-.53*snap(C(w*.5-.55));o.pitch=.154+.09*snap(c);
     o.nod=.13*snap(S(w-.6));o.x=.076*a;o.y=.572+.041*snap(c);
     l.h=.20+.195*k*d;l.front=.266-.136*k*d;l.up=.244*k*a;l.pole=-.38+.64*k*d;
     l.x=k*.183;l.y=.114*lift;l.z=.112*lift;l.turn=.14*k+.24*a;break
    }
    case 8: { // Disco point, rocking through the knees
     const reach=smooth(.5+k*groove*1.14),angle=.82*wave+.28;
     l.h=-.10*(1-reach)+reach*.448*C(angle);l.up=-.32*(1-reach)+reach*.46*S(angle);
     l.front=.172-.092*reach;l.y=.062*lift;l.z=-.118*lift;l.x=k*(.19+.056*lift);
     o.roll=-.22*groove+.092*s;o.twist=.34*groove;o.x=.081*s;o.look=.46*groove;o.pitch=.043;break
    }
    case 9: { // Heel rises as the other foot glides back
     const heel=smooth(2.15*(-s*k)+.05);
     l.toe=.51*heel;l.y=.116*heel;l.z=.174*k*c;l.x=k*.151;
     o.y=.568+.016*rise;o.pitch=.19+.087*groove;o.x=.039*s;o.twist=.19*c;o.roll=-.064*s;
     l.h=.105+.08*rise;l.up=-.327+.137*k*c;l.front=.285*k*c;
     if(k===1){const tip=smooth(.6+1.45*groove);l.h-=.2*tip;l.up+=.6*tip;l.front+=.18*tip}
     o.look=.32*drive;o.nod=.156*c;break
    }
    case 10: { // Alternating diagonal kicks
     l.x=k*(.187+.113*lift);l.z=.395*lift;l.y=.27*lift;l.toe=-.36*lift;l.turn=.22*k;
     l.h=.36-.44*lift;l.up=-.09+.22*lift+.095*c;l.front=.116+.255*lift;
     o.y=.532+.073*rise;o.pitch=-.24*rise+.1;o.x=.093*s;o.roll=-.185*s;o.twist=.37*s;break
    }
    case 11: { // Curved flourishes, complete turn on the last two beats
     const a=w*.5+k*1.52;
     l.h=.296+.101*C(a);l.up=.38*S(a);l.front=.13+.136*C(a+.3);
     o.x=.08*s;o.spin=TAU*smooth((b-6)/1.97);o.twist=.38*groove;o.roll=-.18*groove;
     o.pitch=-.083;o.look=-.44*groove;o.bank=-.14*groove;
     l.z=.14*lift;l.y=.109*lift;l.x=k*(.151+.041*lift);l.turn=k*.3;break
    }
    case 12: { // Low squat kicks, arms folded
     l.h=-.328;l.up=-.154+k*.056;l.front=.282-.062*k;
     l.z=.385*lift;l.y=.113*lift;l.x=k*(.179+.035*lift);l.toe=-.36*lift;
     o.y=.456+.056*rise+.026*drive;o.x=.091*s;o.pitch=.098+.069*c;
     o.twist=.17*s;o.roll=-.082*s;o.jump=.045*rise;break
    }
    case 13: { // Boxing footwork, jabs and a duck
     const jab=max(0,k*s)**3,bob=max(0,-drive)**3;
     l.h=-.086+.10*jab;l.up=.035+.1*jab-.066*rise;l.front=.27+.226*jab;
     l.x=k*.189;l.z=k*.106;l.y=.079*lift;l.toe=.32*lift;
     o.pitch=.136+.19*bob;o.y=.562+.042*rise-.099*bob;o.twist=-.45*s;o.roll=.093*c;
     o.x=.082*s;o.look=.34*s;o.nod=.095*c;break
    }
    case 14: { // Balancing turns
     const glide=max(0,-drive)**2;
     l.z=.095*lift-.376*glide*lift;l.y=.14*lift+.119*glide*lift;l.toe=.45*lift;
     l.h=.414;l.up=.171*k*s+.099*drive;l.front=.12+.182*k*c;
     o.x=.123*s;o.spin=1.25*groove;o.roll=.224*s;o.pitch=.09+.274*glide;o.twist=.18*c;
     o.y=.571+.045*rise;o.look=-.41*groove;break
    }
    case 15: { // Two beats high, two beats low
     const up=smooth(.51+groove*1.45);
     l.h=.215+.139*k*c;l.up=-.19+.464*up+.15*wave*k;l.front=.218+.123*k*s;
     o.y=.535+.063*rise;o.jump=.119*rise;o.x=.061*s;o.roll=-.142*s;o.twist=.278*c;
     l.y=.116*lift;l.z=-.192*lift;l.toe=.52*lift;l.x=k*(.153+.075*rise);break
    }
   }
  }
 }
 const localX=new T.Vector3(1,0,0),down=new T.Vector3(0,-1,0),Y=new T.Vector3(0,1,0),axis=new T.Vector3(),pole=new T.Vector3(),joint=new T.Vector3(),dir=new T.Vector3();
 const side=new T.Vector3(),up=new T.Vector3(),back=new T.Vector3(),basis=new T.Matrix4();
 const hip=new T.Vector3(),target=new T.Vector3(),tmp=new T.Quaternion(),face=new T.Quaternion(),euler=new T.Euler();
 // Two-bone IK with a soft reach limit to prevent snapping at extension.
 function solve(a,b,v,px,py,pz,L,R){
  const reach=L+R-.0002,range=L===R?.083:.013,length=max(abs(L-R)+.002,v.length());
  const d=length<reach-range?length:reach-range+range*Math.tanh((length-reach+range)/range);
  axis.copy(v).normalize();
  pole.set(px,py,pz);pole.addScaledVector(axis,-axis.dot(pole)).normalize();
  const along=(L*L+d*d-R*R)/(2*d);
  joint.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,L*L-along*along)));
  if(L===R){
   // A stable elbow plane defines roll even when pointing straight up.
   side.crossVectors(axis,pole).normalize();
   up.copy(joint).normalize().negate();back.crossVectors(side,up);
   a.setFromRotationMatrix(basis.makeBasis(side,up,back));
   b.setFromAxisAngle(localX,-2*Math.acos(d/(L+R)));return
  }
  a.setFromUnitVectors(down,dir.copy(joint).normalize());
  b.setFromUnitVectors(down,dir.copy(axis).multiplyScalar(d).sub(joint).normalize());
  b.premultiply(tmp.copy(a).invert())
 }
 const elbows=[[1.4,-1.35],[.37,-.72],[.85,-.47],[1.5,-1.3],[.34,-1.9],[.28,-1.4],[.21,-1.9],[1.56,-1],[.81,-1.6],[2,-1.4],[.4,-.35],[.64,-1.5],[.54,-.42],[.71,-.12],[.56,-1.26],[1.45,-1.5]];
 function channels(){return {legs:[{k:-1},{k:1}]}}
 function state(){return {q:Array.from({length:12},()=>new T.Quaternion()),xyz:Array.from({length:3},()=>new T.Vector3())}}
 function sample(v,t,p,out,game){
  const b=(t*beat[v]/60)%8;
  phrase(v,b,p);face.setFromAxisAngle(Y,p.spin);
  let h=p.y;
  for(const l of p.legs){
   const dx=l.x-(p.x+l.k*.144);
   h=min(h,.155+l.y+Math.sqrt(max(0,.509**2-dx*dx-l.z*l.z)))
  }
  h+=p.jump;
  out.xyz[0].set(p.x,h-.004,p.z).applyQuaternion(face);
  out.q[0].setFromEuler(euler.set(p.pitch,p.twist,p.roll,'YXZ')).premultiply(face);
  out.q[1].setFromEuler(euler.set(-p.pitch*.63+p.nod,-p.twist*.51+p.look,-p.roll*.56+p.bank,'YXZ'));
  for(let i=0;i<2;i++){
   const l=p.legs[i],k=l.k,j=2+i*5;
   hip.set(p.x+.144*k,h,0);out.xyz[i+1].copy(hip).applyQuaternion(face);
   target.set(l.x,.155+l.y+p.jump+(game?0:.012-.145*l.z),l.z).sub(hip);
   solve(out.q[j],out.q[j+1],target,k*.21,0,1,.30,.21);
   tmp.copy(out.q[j]).multiply(out.q[j+1]).invert();
   out.q[j+2].setFromEuler(euler.set(l.toe,l.turn,0,'YXZ')).premultiply(tmp);
   out.q[j].premultiply(face);
   target.set(k*l.h,l.up,l.front);
   solve(out.q[j+3],out.q[j+4],target,k*elbows[v][0],l.pole,elbows[v][1],.255,.255)
  }
  return b
 }
 // Single instanced draw per active soloist.
 let sparkle,light;
 function lightShow(root,game){
  if(!sparkle){
   sparkle=new T.OctahedronGeometry(1);
   light=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.87,depthWrite:false,blending:T.AdditiveBlending})
  }
  const count=game?26:40,m=new T.InstancedMesh(sparkle,light,count),point=new T.Object3D();
  const accent=new T.Color(),gold=new T.Color(0xffcc52),white=new T.Color(0xffffff),height=game?.021:.039;
  m.frustumCulled=false;m.renderOrder=5;m.name='Dance glints';root.add(m);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const tip=new T.Vector3(),a=new T.Vector3();
  function write(i,x,y,z,w,h,d,c,twist,pitch=0){
   point.position.set(x,y,z);point.scale.set(w,h,d);point.rotation.set(pitch,twist,0);point.updateMatrix();
   m.setMatrixAt(i,point.matrix);m.setColorAt(i,c)
  }
  function render(v,t,b,out,fade){
   m.visible=true;accent.setHex(colors[v]);const n=game?12:20;
   for(let i=0;i<n;i++){
    const theta=i*TAU/n+.49*t,phase=(b/2+i%2*.5)%1,r=.52+.36*phase;
    const s=fade*(1-phase*phase)*(.64+.36*S(theta*3-t*5));
    write(i,r*C(theta),height-(game?0:.156*r*S(theta)),r*S(theta),.027*s,.022*s,.123*s,i%4?accent:gold,-theta)
   }
   let i=n;
   for(let j=0;j<2;j++){
    const k=j*2-1,L=2+j*5;
    tip.set(k*.291,.391,0);
    tip.add(a.set(0,-.255,0).applyQuaternion(out.q[L+3]));
    tip.add(a.set(0,-.284,0).applyQuaternion(out.q[L+4]).applyQuaternion(out.q[L+3]));
    tip.applyQuaternion(out.q[0]).add(out.xyz[0]);
    for(let f=0;f<3;f++){
     const w=.012*fade,sz=.075*fade*(.55+.45*S(2*P*b));
     write(i++,tip.x,tip.y,tip.z,f===0?sz:w,f===1?sz:w,f===2?sz:w,f===1?white:accent,t*3)
    }
   }
   const left=count-i;
   for(let j=0;j<left;j++){
    const u=(t*1.02+j*.618)%1,theta=j*2.399+t*1.16,r=.73+.17*S(theta*2),size=.028*fade*S(P*u)**2;
    write(i++,r*C(theta),.06+1.61*u,r*S(theta),size,size*2,size,j%3?accent:gold,t*7,theta*.45)
   }
   m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
  }
  return {render,hide(){m.visible=false},dispose(){root.remove(m);m.dispose?.()}}
 }
 function controller(root,body,head,limbs,game){
  const nodes=[body,head,...limbs.flatMap(l=>[l.leg,l.shin,l.ankle,l.arm,l.fore])],pos=[body,limbs[0].leg,limbs[1].leg];
  const last=state(),out=state(),p=channels();
  let style=-1,clock=0,age=0,fx=null,weight=0,baseWeight=0,previous=0;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  function reset(){style=-1;clock=age=weight=0;fx?.hide()}
  function frame(v,dt){
   if(v!==style){
    if(!weight){
     for(let i=0;i<nodes.length;i++)last.q[i].copy(nodes[i].quaternion);
     for(let i=0;i<3;i++)last.xyz[i].copy(pos[i].position)
    }
    baseWeight=weight;style=v;previous=age=clock=0
   }
   age+=dt;clock+=dt;if(v>=0)clock=globalThis.DanceRadio?.phase(v,clock)??clock;
   const mix=smooth(age/(v<0?.21:.32)),b=v<0?0:sample(v,clock,p,out,game);
   // Blend from the displayed pose to avoid flipping arcs across 180°.
   const fraction=mix===1?1:(mix-previous)/(1-previous);
   previous=mix;weight=baseWeight+((v<0?0:1)-baseWeight)*mix;
   for(let i=0;i<nodes.length;i++){
    const q=nodes[i].quaternion;
    last.q[i].slerp(v<0?q:out.q[i],fraction);q.copy(last.q[i])
   }
   for(let i=0;i<3;i++){
    last.xyz[i].lerp(v<0?pos[i].position:out.xyz[i],fraction);pos[i].position.copy(last.xyz[i])
   }
   if(!reduced&&v>=0&&mix>.04){
    if(!fx)fx=lightShow(root,game);
    fx.render(v,clock,b,last,weight)
   }else fx?.hide();
   return weight
  }
  return {frame,reset,dispose(){fx?.dispose()},get active(){return weight>0||style>=0}}
 }
 return {controller,colors,beat,sample,channels,state}
})();
