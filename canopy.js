// Rise 1.7 · The landscape and the town kit own the fixed geometry. Only a
// device that has been switched on or boarded needs a live animation.
const Canopy=(()=>{
 const night=0x20344c,iron=0x445470,sky=0x59ddfa,cream=0xffefc6,snow=0xf6fcff,honey=0xffb52b,teal=0x147f84,
  cherry=0xe92f54,wood=0x945134,leaf=0x408952,brass=0xc47037,berry=0x79276a,ice=0x9deffd,sides=[-1,1],
  all=[],running=new Set(),temp=new THREE.Vector3();
 let passenger=null;
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 function reset(){
  if(passenger)passenger.visible=false;
  passenger=null;running.clear();
  for(const a of all){a.t=0;a.motion(0,0,false)}
 }
 function activate(a){
  if(!a.motion)return;
  a.t=0;running.add(a)
 }
 function step(dt,time){
  if(passenger&&(typeof zip==='undefined'||zip?.platform!==passenger)){passenger.visible=false;passenger=null}
  for(const a of running){
   a.t+=dt;
   if(a.t>a.duration&&(!a.loop||!a.s.root.visible)){
    if(!a.loop){a.motion(1,time,true);running.delete(a)}
    continue
   }
   a.motion(smooth(a.t/a.duration),time,true)
  }
 }
 function cabPoint(r,t,p){
  // At the upper stop, roll across the lip before releasing the player.
  const f=r.down?1-t:t;
  p.copy(r.lower);p.y+=.045+(r.upper.y-r.lower.y)*smooth(f/.8);
  p.z+=(r.upper.z-r.lower.z)*smooth((f-.78)/.22);
  return p
 }
 function blocked(p){
  for(const q of FrontierWorld.boxNear(p.x,p.z)){
   if(q.inactive||q.chunk&&!q[5]||p.y>=q[8]-.035||p.y+1.79<=q[7])continue;
   if(p.x>q[0]-.36&&p.x<q[1]+.36&&p.z>q[2]-.36&&p.z<q[3]+.36)return true
  }
  return false
 }
 function board(a,p){
  const r={cab:true,lower:a.lower,upper:a.upper,platform:a.platform,down:a.down,
   seconds:1.04+(a.upper.y-a.lower.y)/18};
  for(let i=0;i<=80;i++)if(blocked(cabPoint(r,i/80,temp))){say('Лифт заблокирован');return}
  Travel.stopSlide();closeGlide();vy=hvx=hvz=jb=coy=zt=0;
  zip=r;passenger=r.platform;passenger.visible=true;
  cabPoint(r,0,p);passenger.position.copy(p);snd('zipline',.39)
 }
 function ride(dt){
  const r=zip,p=pl.position;
  const n=Math.max(1,Math.ceil(dt*120));
  for(let j=0;j<n;j++){
   zt=Math.min(1,zt+dt/(n*r.seconds));
   cabPoint(r,zt,temp);
   if(blocked(temp)){zip=null;passenger.visible=false;passenger=null;vy=0;say('Путь перекрыт');return}
   p.copy(temp);
  }
  passenger.position.set(p.x,p.y,r.lower.z);
  vy=hvx=hvz=jb=coy=0;
  if(zt===1){passenger.visible=false;passenger=null;zip=null;safe.copy(p);snd('bell',.32)}
 }
 function supply(a){
  if(a.done)return;
  a.done=true;Travel.interact();activate(a);
  if(a.type==='saw'){addMat('wood',40);snd('hit_wood',.4);say('Древесина  +40')}
  else {const gain=Math.min(100-hp,25);hp+=gain;updHP();snd('heal',.48);say('Перекус  ·  +'+gain+' здоровья')}
  burst(a.p.x,a.p.y+1,a.p.z,honey,10)
 }
 function construct(s,K){
  const {b,lit,shell,solid,slab,collision,stash,bridge,track,crate,label,girder:bar,awning,geo,part,world,bright,bay,
   flight,rig,panel,disk,launch,radar,store,vault,pennant,tube,hoop,roof,ambient}=K;
  const {w:W,d:D,kind,A,B,C}=s;
  function motion(a,duration,loop,fn){
   Object.assign(a,{duration,loop,motion:fn,t:0});all.push(a);fn(0,0,false);return a
  }
  function lift(x,base,z,top){
   const h=top-base,lower=world(x,base,z),upper=world(x,top,z-3.8);
   const pieces=[[night,0,-.17,0,3.54,.35,3.42],[honey,0,-.11,1.71,3.58,.22,.11]];
   for(const k of sides){
    solid(night,x+k*2,base+h/2+1.35,z,.45,h+2.7,.67);
    lit(sky,x+k*2,base+h/2,z+.35,.2,h,.11);
    pieces.push([sky,k*1.69,.53,0,.1,1.16,3.25],[cream,k*1.69,1.15,0,.21,.18,3.32])
   }
   shell(A,x,top+2.91,z,4.54,.65,1.09);label('ЛИФТ',x,top+2.9,z+.57,3.71,.97);
   const platform=rig(x,base,z,pieces);platform.visible=false;
   for(const down of [false,true]){
    const y=down?top:base,v=down?z-3.8:z;
    disk('lift',x,y,v,down?'Лифт вниз':'Лифт на '+top+' м',{lower,upper,down,platform},sky);
    for(const k of sides)for(let i=0;i<2;i++)lit(sky,x+k*.36,y+.88+i*.53,v-1,.88,.14,.12,null,(down?1:-1)*k*.54)
   }
  }
  function gem(c,x,y,z,w,h,d,angle=0,far=false){
   part(geo.jewel,c,x,y,z,w,h,d,0,.3,angle,null,far?s.root:s.near)
  }
  function bunch(c,x,y,z,w,h,d,far=false){
   part(geo.rock,c,x,y,z,w,h,d,.19,x*.45,.09,null,far?s.root:s.near)
  }
  function sign(word,x,y,z,w=6,k=1){
   shell(night,x,y,z,w+.5,w*.26+.32,.37);label(word,x,y,z+k*.204,w,w*.25,k);
   lit(honey,x,y-w*.14-.13,z,w,.09,.43)
  }
  function bed(x,y,z,c,flowers=false){
   const ch=solid(wood,x,y+.42,z,5.6,.84,2,58,'wood').chunk;
   b(cream,x,y+.79,z,5.83,.21,2.13,ch);
   for(let j=-1;j<=1;j++){
    part(geo.rock,flowers?leaf:c,x+j*1.77,y+1.24,z,2.18,1.55,1.92,.1,j,.11,ch);
    if(flowers)for(const k of sides)part(geo.jewel,k<0?honey:c,x+j*1.73+k*.41,y+1.96,z+.19*k,.87,.96,.78,0,0,k*.46,ch)
   }
  }
  function seat(x,y,z,c,k=1){
   const ch=solid(wood,x,y+.34,z,3.8,.68,1.27,45,'wood').chunk;
   b(c,x,y+.69,z,3.97,.34,1.35,ch);b(c,x,y+1.1,z-k*.56,3.9,1.02,.37,ch);
   for(const j of sides)b(cream,x+1.85*j,y+.92,z,.27,.54,1.3,ch)
  }
  function lamp(x,y,z){
   const ch=solid(night,x,y+2.35,z,.24,4.7,.24,33,'wood').chunk;
   b(iron,x,y+4.4,z,1.06,.21,1.06,ch);lit(cream,x,y+5,z,.87,.99,.87,ch);
   b(night,x,y+5.61,z,1.15,.25,1.15,ch)
  }
  function stepsRoof(x,y,z,w,h,d,c){
   const n=Math.ceil(w/4),dx=w/2/n;
   for(let j=0;j<n;j++){
    const u=w/2-(j+.5)*dx,top=y+h*(j+1)/n;
    for(const k of sides){
     slab(c,x+u*k,top,z,dx,d,.63);
     for(const v of sides)b(cream,x+u*k,top-.24,z+v*d/2,dx,.38,.16)
    }
   }
   for(const k of sides)for(const v of sides)bar(wood,[x+k*w/2,y-.51,z+v*(d/2-.27)],[x,y+h-.51,z+v*(d/2-.27)],.41,.4,true)
  }
  function rail(x,y,z,w,c=night){
   const ch=solid(c,x,y+.59,z,w,1.18,.19,80,'wood').chunk;
   b(cream,x,y+1.16,z,w+.08,.14,.28,ch);
   for(let j=-w/2+.5;j<w/2;j+=1.36)b(honey,x+j,y+.62,z,.12,.87,.24,ch)
  }
  function avenue(x,z,w,d,c=0xdbaf79){
   b(c,x,.017,z,w,.038,d);
   for(const k of sides)b(cream,x+k*(w/2-.24),.041,z,.23,.022,d)
  }
  // An inset border, destination stripe and corner posts keep entry lanes clear.
  slab(({arbor:0x74b782,resort:0xb1cadb,works:0x83889b,airwave:0x576987})[kind]||0xbf915d,0,0,0,W,D,.55);
  for(const k of sides){
   b(cream,k*(W/2-.68),.018,0,.35,.04,D-1);
   b(cream,0,.02,k*(D/2-.7),W-1,.04,.32);
   for(const j of sides){
    pennant(k*(W/2-1.6),0,j*(D/2-1.6),s.small?5:7,A);
    if(!s.small){lamp(k*(W/2-5),0,j*(D/2-6));bed(k*(W/2-10),0,j*(D/2-5),A,true)}
   }
  }
  if(!s.small){
   for(const k of sides){
    for(let i=0;i<3;i++)b(honey,k*2,.055,D/2-4-i*2.7,4.93,.035,.68,null,0,0,k*.47);
    b(cream,0,.022,k*(D/2-10),W-7,.049,4.7)
   }
  }
  // Vaulted galleries. The panels are horizontal steps so landing, roof walking
  // and shots use the same surfaces. Ribs run on top of the coloured panels.
  function gallery(x,y,z,w,d,r,main,trim,glass){
   const n=Math.ceil(w/2),step=w/n;
   const arch=t=>r*Math.sqrt(Math.max(0,1-(t*2/w)**2));
   for(let j=0;j<n;j++){
    const u=-w/2+step*(.5+j),h=y+arch(u);
    for(const k of sides){
     const length=d*(glass?.19:.5);
     slab(j%3?main:trim,x+u,h,z+k*(d-length)/2,step,length,.56);
    }
    if(!glass||Math.abs(u)>w*.38)continue;
    for(const k of sides)b(cream,x+u,h-.31,z+k*d*.31,step,.26,.23)
   }
   for(let j=-3;j<=3;j++){
    const zz=z+d*j/6;
    for(let i=0;i<16;i++){
     const a=-w/2+i*w/16,b1=a+w/16;
     bar(j%3?trim:cream,[x+a,y+arch(a)+.21,zz],[x+b1,y+arch(b1)+.21,zz],.52,.62,j%3===0)
    }
    for(const k of sides){
     solid(trim,x+k*w/2,y/2,zz,1.08,y+.62,1.09);
     shell(cream,x+k*w/2,y*.64,zz,1.27,.39,1.32);
     b(night,x+k*w/2,.67,zz,1.51,1.4,1.53)
    }
   }
   for(const k of sides){
    shell(trim,x+k*w/2,y,z,1.18,.87,d+1);
    for(let j=-2;j<=2;j++)if(j!==0){
     const zz=z+(j-Math.sign(j)*.5)*d/6;
     bay(x+k*w/2,0,zz,d/6-1,1,main);
     shell(trim,x+k*w/2,4.87,zz,.78,.42,d/6-.9)
    }
    for(const j of sides)bar(trim,[x+k*w/2,y-2.6,z+j*d/2],[x+k*(w/2-5),y+2.7,z+j*d/2],.54)
   }
  }
  function flower(x,y,z,h,c){
   tube(leaf,x,y+h/2,z,.36,h);
   for(const k of sides)gem(0x9bd246,x+k*1.04,y+h*.45,z,1.51,4.4,1.09,-k*.96);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    gem(i%2?c:0xff8192,x+1.6*Math.cos(a),y+h+1.6*Math.sin(a),z,2.38,4,1.9,a-Math.PI/2)
   }
   bunch(honey,x,y+h,z+.45,2.8,2.7,1.91)
  }
  // Local coordinates. Decorations use the same static batches as the arch,
  // with no lamps, floating colliders or extra per-building update loop.
  function festoon(x1,x2,y,z,sag,colors,n=12){
   const rise=i=>y-sag*(1-((i/n-.5)*2)**2);
   for(let j=0;j<n;j++){
    const dx=(x2-x1)/n,x=x1+dx*j,h=rise(j);
    bar(night,[x,h,z],[x+dx,rise(j+1),z],.093);
    if(!j)continue;
    const k=.71+.27*(j%2);
    b(brass,x,h-.22,z,.16,.48,.16);
    part(geo.rock,colors[j%colors.length],x,h-.84*k,z,.91*k,1.22*k,.91*k,0,.14*j,0,null,s.near,bright);
    tube(brass,x,h-1.42*k,z,.48*k,.16);
    if(j%2)gem(honey,x,h-1.74*k,z,.23,.61,.23)
   }
  }
  function rosette(x,y,z,k,c){
   for(let j=0;j<10;j++){
    const a=Math.PI*j*.2;
    gem(j%2?c:cream,x+1.54*k*Math.sin(a),y+1.54*k*Math.cos(a),z,k*1.22,k*3.39,k*.61,-a,true)
   }
   tube(brass,x,y,z+.14*k,k*2.74,.42*k,2.74*k,Math.PI/2);
   tube(honey,x,y,z+.42*k,k*2.24,.49*k,2.24*k,Math.PI/2);
   gem(cream,x,y,z+.73*k,k*1.03,k*1.86,k*.51)
  }
  if(kind==='arbor'){
   rosette(0,21.68,31.79,1.87,0xff4966);
   for(const k of sides){
    bar(0x247358,[k*21.75,14,31.28],[k*7.42,23,31.28],.43,.37,true);
    festoon(k*21.72,k*2.7,19.26,32.1,2.31,[honey,0xff6171,0x8ef1df]);
    for(let j=0;j<11;j++){
     const x=k*(21.73-.98*j),y=14+14*Math.sqrt(1-(x/22)**2);
     const len=1.9+1.36*Math.sin(j*1.34)+j%3;
     b(0x1d643a,x,y-.5*len,31.68,.14,len,.18);
     for(let i=0;i<4;i++){
      const side=i%2?1:-1;
      gem(i%2?0x45b846:0x7acc44,x+side*.23,y-len*(i*.22+.14),31.83,.65,1.21,.47,side*.8)
     }
     bunch(j%2?0xff599c:0xffc739,x,y-len,31.92,.72,.72,.56)
    }
    for(let j=0;j<4;j++)flower(k*21.94,14.1,-25+j*14,2.45+j%2,0xfc4563)
   }
   // An open conservatory around a flowering tree, with two elevated water gardens.
   s.hint='Включи насосы на боковых террасах';
   avenue(0,0,12,D,0xeca875);
   gallery(0,14,-3,44,68,14,0x25a898,0x12526c,true);
   const coral=0xff5569,mint=0x94d53d;
   vault(0,0,-23);
   for(const k of sides){
    const x=k*36;
    slab(teal,x,7,-4,25,48,.65);
    slab(cream,x,7,25,25,10,.53);
    flight(x,43,0,30,7,6,0xe3aa6b);
    for(const v of [-26,-11,6,24])for(const j of sides){
     solid(cream,x+j*10.8,3.54,v,1.36,7.08,1.41);
     shell(teal,x+j*10.8,6,v,2.5,1.1,2.5)
    }
    for(const z of [-18,-5,9,23]){
     bed(x+k*10,7,z,coral,true);bed(x-k*10,7,z,mint);
     if(z!==23)rail(x,7,z-4.1,7.71,teal)
    }
    for(const v of [-18,16]){
     stash(x-6,7,v);stash(x+6,0,v);stash(x-6,0,v-5);
     bed(x,0,v+2,coral,true)
    }
    const a=panel('sluice',x,7,18,'Запустить фонтан',{objective:true},sky);
    a.direction=k<0?'Западная терраса':'Восточная терраса';
    sign('НАСОС',x,10.51,17,4.4);
    // Jets turn into a rising spiral and continue pulsing after the gate opens.
    tube(teal,x,7.41,1,8,.84);tube(ice,x,7.86,1,7.41,.14);
    collision(x,7.42,1,6.12,.84,6.12);
    const jets=[];
    for(let t=0;t<10;t++){
     const u=t*Math.PI/5,X=2.6*Math.cos(u),Z=2.6*Math.sin(u),h=t%2?5:7;
     jets.push([t%2?sky:ice,X,h/2,Z,.31,h,.31],[snow,X,h+.5,Z,.58,.67,.58,.76])
    }
    jets.push([sky,0,5,0,.98,10,.98],[snow,0,10.38,0,1.06,1.06,1.06,.785]);
    const water=rig(x,7.94,1,jets,s.root,bright);
    motion(a,.97,true,(f,t,on)=>{water.visible=on;water.scale.y=f*(.95+.13*Math.cos(t*2.7));water.rotation.y=t*.86});
    for(const z of [-39,36]){
     const u=k*51;
     bed(u,0,z,coral,true);flower(u,1,z,6,berry);
     for(const j of sides)bed(u,0,z+4*j,mint)
    }
    store(k*28,0,-42,'САД',k<0?coral:teal);
    store(k*16,0,40,k<0?'КАФЕ':'БИЛЕТЫ',k<0?teal:coral);
    lift(k*28,0,32.25,7);
    for(const j of sides){
     bed(k*15,0,j*15,mint);seat(k*15,0,j*19,teal,j);
     stash(k*10,0,j*15)
    }
    for(let j=0;j<4;j++){bed(k*55,0,j*11-18,mint);flower(k*55,1,j*11-18,5+j%2,coral)}
    flight(k*17,8,0,-5,7,4,teal);
    slab(wood,k*21,7,-9,10,8);
    stash(k*18,7,-10);
    bridge(k*17,7,-19,4,12,wood);
    stash(k*17,7,-23);
    for(const z of [-37,31]){
     shell(cream,k*12,11,z,20,1.11,1);
     for(let j=0;j<5;j++)bar(teal,[k*(4+j*4),11,z],[k*(4+j*4),14+14*Math.sqrt(1-((4+j*4)/22)**2),z],.35)
    }
    for(const z of [2,26,-32])lamp(k*8,0,z);
    stash(k*51,0,14);
    track([[k*31,7.46,-18],[k*26,15,-32],[k*15,15,-41],[0,6.33,-30+k*2]],k<0?coral:sky)
   }
   bridge(0,7,-23,32,4,wood);
   launch(0,7,-23,29);
   radar(-7,0,35);
   sign('САДЫ ЛИВНЯ',0,13.43,31.54,16);
   // Layered canopy with branches, hanging lanterns and a gilded tree surround.
   collision(0,6,0,4.3,12,4.3);
   tube(brass,0,6.7,0,4.5,13.4,4.5,0,0,true);
   tube(teal,0,.38,0,11,.74);collision(0,.37,0,9,.74,9);hoop(honey,0,.82,0,11,true);
   for(let i=0;i<11;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a),r=8.9-i*.44,h=13+i*1.31;
    bar(wood,[0,4+i*.7,0],[r*x,h,r*z],1.53,1.54,true);
    bunch(i%3?0xf95273:0xffa164,x*r,h,r*z,11,7,10,true);
    bunch(i%3?0xff94a0:0xffd25c,x*r,h+2,r*z,8.52,5.51,8);
    bunch(leaf,x*r,h-2.27,r*z,9,3.76,9);
    b(brass,x*r,h-4.1,r*z,.094,2.89,.094);
    gem(honey,x*r,h-5.8,r*z,1,1.62,1)
   }
   for(let i=0;i<6;i++)bunch(i%2?coral:0xffb05f,Math.cos(i*1.047)*4,27+Math.sin(i*8)*1.3,Math.sin(i*1.047)*4,9,7.9,9,true);
   stash(0,0,9);stash(0,0,-10)
  }
  if(kind==='resort'){
   // An open five-storey atrium between two wings. A stair route works even
   // while the express lift is busy, and the back gallery leads to the bells.
   s.hint='Позвони в колокола на двух крышах';
   avenue(0,0,10,D,0x8a1d46);
   // The hotel's red and gold motif continues down the aisle and galleries.
   for(const k of sides){
    for(let j=0;j<2;j++)b(j?honey:cream,k*(4.1+.36*j),.087,0,.13,.025,D-.55);
    for(let i=1;i<5;i++){
     const y=i*5;
     for(let q=0;q<5;q++){
      const z=16-8*q;
      b(k<0?teal:cherry,k*12.69,y-1.69,z,.2,3.22,1.32);
      gem(cream,k*12.51,y-1.77,z,.26,1.64,1.07);
      gem(honey,k*12.38,y-1.77,z,.27,.92,.59)
     }
     for(let j=-2;j<=2;j++){
      b(night,k*25+j*4.28,y+.59,22.58,2.92,.83,.16);
      b(0xc22741,k*25+j*4.28,y+.62,22.69,2.79,.62,.11);
      gem(honey,k*25+j*4.28,y+.53,22.87,.83,1.21,.36)
     }
    }
    for(let j=0;j<=4;j++){
     const z=17-j*6.9;
     b(wood,k*12.83,12.4,z,.27,24.86,.41);
     for(let floor=0;floor<5;floor++){
      const h=2.87+5*floor;
      b(night,k*12.54,h+.52,z,.94,.16,.17);
      lit(0xffc25f,k*12.13,h,z,.43,.93,.44);
      b(brass,k*12.13,h-.52,z,.53,.12,.53)
     }
    }
   }
   for(let i=0;i<7;i++){
    const z=22-i*7;
    b(0xf59f31,0,.082,z,2.48,.032,2.48,null,0,0,.785);
    b(0x961d42,0,.104,z,1.79,.026,1.79,null,0,0,.785);
    b(cream,0,.124,z,.57,.022,.57,null,0,0,.785)
   }
   festoon(-12.43,12.43,11.4,18.6,2.8,[cherry,honey,ice],16);
   festoon(-12.43,12.43,16.4,11.4,3.15,[honey,ice,cherry],16);
   rosette(0,12.46,3.06,1.14,honey);
   vault(0,0,-23);
   for(const k of sides){
    const x=k*25;
    for(let i=0;i<5;i++){
     const y=5*i,c=i%2?0xa64a35:0xc46b40;
     // Leave a 5 x 10 m stairwell in the slab, with an open landing at either end.
     const top=y+5;
     slab(wood,x-5.5,top,0,13,38);
     slab(wood,x+9,top,0,6,38);
     for(const j of sides)slab(wood,x+3.5,top,j*12,5,14);
     flight(x+3.5,5,y,-5,top,5,0xd39866);
     for(const j of sides){
      bay(x+7.28,y,j*18.85,9.43,0,c,1);
      for(const v of [-14,-6,6,14]){
       if(j===-k&&i%2===0&&i>0&&v===-14)continue;
       bay(x+j*11.82,y,v,8,1,c,1)
      }
      bay(x-7.28,y,j*18.85,9.43,0,c,1);
      if(j===1)for(const q of sides)for(const v of [-18.56,18.56])solid(wood,x+q*11.85,y+2.42,v,.82,4.87,.91);
      shell(cream,x,top-.24,j*19,24.51,.49,.59);
      shell(wood,x+j*12,top-.25,0,.62,.49,38.44);
      if(i){
       slab(wood,x,y,j*20.8,24,3.54,.26);
       rail(x,y,j*22.48,23.89,cherry);
       for(const q of sides)b(cream,x+q*11,y-1,j*20.8,.22,2.1,3.36,null,0,j*.48)
      }
     }
     // Two guest rooms per level with actual doors, soft seating and headboards.
     for(const j of sides){
      solid(wood,x-6.57,y+2.36,j*5,10.48,4.72,.35,92,'wood');
      solid(c,x-1.42,y+2.35,j*8,.33,4.7,6,96,'wood');
      solid(c,x-1.42,y+2.35,j*17,.33,4.7,3.6,92,'wood');
      const mattress=solid(wood,x-9,y+.5,j*9,4.17,1,5,56,'wood').chunk;
      b(cream,x-9,y+1.07,j*9,4.18,.18,4.97,mattress);
      b(cherry,x-9,y+1.22,j*9.65,4.23,.16,3.36,mattress);
      for(const d of sides)b(snow,x-9+d,y+1.34,j*7,1.56,.36,.91,mattress);
      lit(honey,x-6,y+3.7,j*5.25,.78,.85,.18);
      stash(x-7,y,j*15);
      seat(x+9,y,j*12,0x346683,j);
      stash(x+9,y,j*6)
     }
     if(i%2===0)bed(x-8,y,2,leaf);
     if(i<4)awning(x,y+4.18,19.24,6,i%2?teal:cherry)
    }
    const bx=k*30;
    lift(bx,0,24.95,25);slab(wood,k*30.5,25,20.9,11,4);
    stepsRoof(x,27,0,25,7,33,0x1e7386);
    // Walkable belfry runs along the front edge, with a sign and two open sides.
    const u=k*18;
    slab(wood,u,25,20.9,14,4);
    for(const j of sides)solid(wood,u+j*2.7,28.5,18.1,.68,7,.7);
    roof(cherry,u,33.6,18,8.4,4.21);
    shell(cream,u,31.42,18,6.45,.49,2.55);
    const bell=rig(u,31.27,18.12,[[brass,0,-.8,0,.48,1.5,.46],[honey,0,-1.44,0,2.15,1.66,1.85],
     [honey,0,-2.36,0,2.81,.49,2.28],[brass,0,-2.92,0,.61,.8,.58]]);
    const a=panel('bell',u,25,18.63,'Позвонить в колокол',{objective:true},honey);
    a.direction=k<0?'Западная крыша':'Восточная крыша';
    motion(a,2.6,false,(f,t,on)=>bell.rotation.z=on?Math.sin(20*f)*(1-f)*1.23:0);
    stash(x,25,18);stash(x,25,-18);
    // The chimney base sits inside the stepped alpine roof.
    for(const z of [-11,7]){
     solid(wood,x+6*k,32.6,z,2.5,5.6,2.6);shell(cream,x+6*k,35.61,z,3.44,.68,3.31)
    }
    store(k*16,0,33,k<0?'КАФЕ':'РЕСЕПШЕН',k<0?teal:cherry);
    for(const z of [27,11,-7,-24]){
     tube(wood,k*44,1.25,z,1.04,2.5);collision(k*44,1.28,z,1.03,2.56,1.03);
     for(let j=0;j<3;j++)roof(j===2?ice:teal,44*k,4.1+j*2.5,z,8-j*1.72,5.1)
    }
    launch(k*39,0,-32,37);stash(k*39,0,30);
   }
   for(let i=1;i<=5;i++){
    const z=i%2?0:-16;
    bridge(0,i*5,z,26,5,wood);
    for(const k of sides)for(let j=-1;j<=1;j++){
     b(cream,j*7,i*5-1.15,z+2.26*k,.16,1.92,.17);
     lit(honey,j*7,i*5-2.15,z+2.26*k,.67,.87,.61)
    }
   }
   stepsRoof(0,29,0,26,10,16,0x184f78);
   for(const k of sides){
    solid(wood,k*12.44,27,3,1,5,1.01);
    bar(wood,[0,38,7.53],[k*12,29,7.53],1,1,true)
   }
   sign('СИЯНИЕ',0,30,8.13,15);hoop(honey,0,34.49,8.31,4.53);
   sign('ОТЕЛЬ',0,6,3,9);
   radar(-6,0,23);stash(0,10,-16);stash(0,20,-16);
   track([[-18,25.46,-18],[-13,26,-29],[0,28,-34],[13,26,-29],[18,25.46,-18]],honey)
  }
  if(kind==='works'){
   s.hint='Разожги котлы обоих паровозов';
   vault(0,0,-29);avenue(0,0,9,D,0x8293a8);
   for(const k of sides){
    const x=k*23,c=k===1?cherry:0x168781;
    gallery(x,10,-4,30,58,8,0x394761,0xa84335,false);
    // Station clock, brass hands, sunburst and enamel numerals.
    tube(night,x,12.77,25.6,7.19,.84,7.19,Math.PI/2,0,true);
    tube(cream,x,12.77,26.08,6.53,.19,6.53,Math.PI/2);
    hoop(honey,x,12.77,26.29,7.06);
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6;
     b(night,x+2.42*Math.sin(a),12.77+2.42*Math.cos(a),26.32,.21,i%3?.48:.75,.11,null,-a)
    }
    bar(night,[x,12.77,26.4],[x-1.39,13.52,26.4],.34);
    bar(brass,[x,12.77,26.5],[x+1.63,14.13,26.5],.22);
    gem(cherry,x,12.77,26.7,.82,.82,.38);
    for(const j of sides)for(let i=0;i<3;i++){
     const size=9.4-1.84*i;
     shell(i===1?cream:c,x+j*(3.4+size/2),13.19-.85*i,25.42,size,.62,.53,null,j*.15)
    }
    for(let i=0;i<5;i++)for(const j of sides){
     b(honey,x+j*14.66,2.2+1.13*i,25.61,1.11,.44,.15,null,.31);
     lit(0xffd16b,x+j*12,9.78,20-i*10,1.13,.65,1.13)
    }
    for(const j of sides)b(iron,x+j*2,.083,-2,.33,.15,85);
    for(let i=-19;i<=19;i++)b(wood,x,.035,i*2.14,6.1,.089,.51);
    // Boiler and pilot, with an open footplate and separate covered carriage.
    tube(c,x,4.14,12,5.63,13,5.63,Math.PI/2,0,true);
    collision(x,4.07,12,5.3,5.59,13);
    solid(night,x,1.32,9,6.8,1.48,20);
    for(const j of sides)collision(x+3.68*j,1.64,7.1,.71,3.28,16.9);
    for(const j of [7,10,14,18])tube(honey,x,4.14,j,5.84,.32,5.84,Math.PI/2);
    tube(night,x,4.14,18.55,5.06,.35,5.06,Math.PI/2);
    hoop(brass,x,4.14,18.81,4.6);tube(cream,x,4.14,18.82,1.88,.32,1.88,Math.PI/2);
    for(const j of sides){
     for(let i=0;i<5;i++){
      const z=1+3.33*i;
      tube(night,x+j*3.46,1.79,z,3.18,.59,3.18,0,Math.PI/2);
      tube(c,x+j*3.78,1.79,z,2.4,.15,2.4,0,Math.PI/2);
      b(honey,x+j*3.91,1.5,z,.21,.26,3.34)
     }
     lit(cream,x+j*2.48,2.16,19,.69,.66,.42);
     shell(honey,x+j*3.34,2,9,.26,.23,19.92)
    }
    tube(night,x,7.95,15,2.03,3.35,2.03,0,0,true);tube(brass,x,9.55,15,2.94,.83);
    slab(c,x,2.25,1.2,8,8.4,.5);
    for(const j of sides)for(const d of sides)solid(c,x+j*3.69,5,1.2+d*3.91,.54,5.61,.55);
    slab(c,x,8,1.2,8.67,9.19,.47);sign('БОЙЛЕР',x,6.67,-2.9,5,-1);
    flight(x,-7,0,-3,2.25,4,iron);
    const fire=panel('steam',x,2.25,1,'Разжечь котёл',{objective:true},honey);
    fire.direction=k<0?'Бирюзовый паровоз':'Алый паровоз';
    const smoke=rig(x,9.9,15,Array.from({length:6},(_,j)=>[j%2?0xb7dcfa:snow,Math.sin(j)*.7,.3+j*.97,0,.81+.32*j,1.82,.8+.32*j,j*.38]),s.near);
    const lamps=rig(x,4.14,19.04,[[0xffdd69,0,0,0,1.36,1.36,.29,.785],[cream,0,0,.2,.79,.79,.16]],s.root,bright);
    motion(fire,1.2,true,(f,t,on)=>{
     smoke.visible=lamps.visible=on;smoke.scale.y=f*(.77+.2*Math.sin(t*5));
     smoke.rotation.y=t;smoke.rotation.z=.22*Math.cos(t*2.7);lamps.rotation.z=t
    });
    // The baggage cars open on both sides, the tool loft is reached from the yard.
    for(const j of sides){
     solid(c,x+j*3.73,2.37,-15, .41,4.75,7.5,102,'wood');
     solid(c,x+j*3.73,2.37,-26,.41,4.75,6,102,'wood');
     bay(x+j*2.7,0,-29,2.34,0,c);
     seat(x+j*1.93,0,-15,teal);
     shell(honey,x+j*3.96,4.26,-20,.24,.31,18)
    }
    slab(night,x,5,-20,8.05,18,.34);stash(x,0,-25);stash(x,0,-18);stash(x,5,-23);
    stash(x,5,-14);
    const u=k*46;
    flight(u,29,0,9,11,5,c);slab(night,u,11,-11,11,40,.64);
    for(const j of [-28,-15,-2,7])for(const d of sides){
     solid(brass,u+d*4.27,5.4,j,.91,10.8,.89);
     bar(cream,[u+d*4.27,7.63,j],[u+d*2,11,j],.41)
    }
    lift(u-3.5*k,0,11.31,11);
    for(const j of [-22,-8]){
     crate(u+2,11,j,2.65,c);stash(u-2,11,j);
     stash(u,0,j);crate(u-2,0,j+4,2.52,c)
    }
    track([[u,11.46,3],[u,16,24],[x+10*k,21,32],[x,20,24],[x,18.46,6]],honey);
    launch(u,11,-26,26);
    for(const j of sides){
     for(let i=0;i<3;i++){crate(x+j*10,0,i*6-23,2.8,i%2?cherry:teal);stash(x+j*10,0,i*6+5)}
    }
    store(k*11,0,34,k===1?'КАССА':'БИЛЕТЫ',c);
    // Signal gantry with hazard stripes over each track.
    for(const j of sides){
     solid(iron,x+j*6.4,4.1,33,.88,8.2,.88);
     for(let i=0;i<4;i++)b(honey,x+j*6.4,1+i*.66,33,1,.29,1);
     for(let i=0;i<3;i++)lit([cherry,honey,0x47ff8b][i],x+j*6.4,7-i,33.5,.7,.7,.22)
    }
    shell(iron,x,8.31,33,14,.91,.96);sign('СТРЕЛА',x,8.59,33.63,7)
   }
   slab(0xc0563e,0,9,-14,16,5);rail(0,9,-16.3,16);rail(0,9,-11.7,5);
   for(const k of sides){
    flight(k*5.5,5,0,-11.5,9,4,iron);
    // Interrupt the front balustrade at the two stair landings.
    stash(k*4,0,-19)
   }
   radar(0,9,-15);sign('ДЕПО',0,10.64,25,11);
   shell(cherry,0,10,25,17,.83,.94);
   for(const k of sides)solid(iron,k*7,5,25,.89,10,.89)
  }
  if(kind==='airwave'){
   s.hint='Включи передатчики на трёх уровнях';
   const violet=0x5c42ae,pink=0xf84a96;
   // Two record decks mark the studio roofs. The moving stylus is visible from a glider.
   for(const k of sides){
    const x=31*k,tint=k>0?sky:pink;
    for(const j of sides)bar(night,[x+j*5,17.9,-17],[x+j*3.52,27,-17],.87,.87,true);
    tube(night,x,26,-17,15.54,1.11,15.54,Math.PI/2,0,true);
    hoop(tint,x,26,-16.25,15.47);
    for(let j=0;j<3;j++)hoop(j===1?iron:violet,x,26,-16.29,11.81-j*2.23);
    tube(tint,x,26,-16.1,5.34,.56,5.34,Math.PI/2);
    tube(night,x,26,-15.69,1.56,.32,1.56,Math.PI/2);
    const needle=rig(x,26,-15.48,[[cream,0,5.15,0,.41,2.32,.36],[honey,0,3.79,0,.72,.79,.52]],s.near,bright);
    ambient.push({s,m:needle,axis:'z',rate:.55*k});
    for(let i=-6;i<7;i++){
     const h=2.1+Math.sin(i*4.2)*1.53;
     lit(i%2?tint:cream,x+i*1.22,18+h/2,10.12,.71,h,.22)
    }
   }
   avenue(0,0,13,D,night);
   vault(0,0,-29);
   // Staggered terraces leave a central light well. A public stage at the front
   // leads up to three control booths and the observation deck.
   for(const k of sides){
    const x=k*31;
    for(let n=0;n<3;n++){
     const y=n*6,w=23-n*3;
     slab(n%2?pink:violet,x,y+6,-6,w,35,.54);
     for(const j of sides){
      for(const v of [-21,9]){
       solid(night,x+j*(w/2-1),y+3,v,1.42,6,1.42);
       lit(k<0?pink:sky,x+j*(w/2-1),y+3,v+.74,.46,5.48,.13)
      }
      bay(x+j*(w/2-.63),y,-13,13,1,violet);
      bay(x+j*(w/2-.63),y,4,9,1,night);
      shell(night,x+j*(w/2-.63),y+5,-6,.43,.91,32);
      for(const v of [-20,8])stash(x+j*4.85,y,v);
      seat(x+j*4.61,y,-10,violet);
      b(pink,x+j*2.85,y+.022,1,.22,.038,18);
      for(let f=0;f<3;f++)lit(k<0?pink:sky,x+j*(2.5+f*.79),y+4,10,.4,1+f,.26)
     }
     solid(night,x,y+1,-13,7,2,1.7);
     for(let i=0;i<9;i++)lit(i%2?sky:honey,x-2.8+.7*i,y+1.17,-12.1,.38,.58+Math.sin(i*3.94)*.49,.18);
     for(const z of [-18,3])lit(snow,x,y+5.33,z,6,.16,.47)
    }
    for(let n=0;n<3;n++){
     const y=n*6,xx=x+(n-1)*5.5;
     flight(xx,n%2?22:12,y,n%2?12:22,y+6,4.1,iron);
     if(!(n%2))slab(night,x,y+6,24,18,4,.45);else slab(night,x,12,11.75,18,.5,.45);
     if(!n)rail(x,y+6,25.79,18)
    }
    slab(night,x-3,18,16.75,11,10.51,.56);
    for(const j of sides)solid(night,x+j*8,9,24,1,18,1);
    // The top landing is set back one step from the lift.
    lift(x,0,29,18);
    slab(iron,x,18,26.5,6,1,.55);
    slab(iron,x,18,-25.55,8,4.1,.55);
    for(const z of [-30,35]){
     for(const j of sides)crate(x+j*6,0,z,2.38,violet);stash(x,0,z)
    }
    launch(x,18,16,24);stash(x,18,-14);stash(x,18,8);
    sign('СТУДИЯ',x,20,11,8);
    track([[x,18.46,5],[x*.75,24,14],[k*16,31,9],[k*11,30,1],[k*7,27.46,0]],k<0?pink:sky)
   }
   for(let j=0;j<3;j++){
    const y=9*j,w=32-j*5;
    slab(j===2?pink:violet,0,y+9,-6,w,25,.73);
    for(const k of sides){
     const x=k*(w/2-1);
     if(j!==2)solid(night,x,y+4.5,-6,1,9,24);
     else{
      solid(night,x,y+4.5,-12.5,1,9,11);solid(night,x,y+4.5,2.5,1,9,7);
      solid(night,x,y+6.6,-4,1,4.8,6)
     }
     for(let t=-1;t<=1;t++)lit(j%2?pink:sky,x+k*.55,y+4.5,-6+t*7,.16,7.26,1);
     for(const z of [-17,5])solid(iron,x,y+4.5,z,1.35,9,1.27);
     stash(k*6,y,2);
     bed(k*6,y,-15,pink,true)
    }
    // Tiered broadcast console turns on an animated bank of VU meters.
    const a=panel('signal',0,y,-9,'Запустить передатчик '+(j+1),{objective:true},j===1?pink:sky);
    a.direction=['Первый этаж','Лифт на 9 м','Лифт на 18 м'][j];
    solid(night,0,y+4.3,-11,14,7.8,.66);
    sign('ЭФИР',0,y+7,-10.33,5);
    const meters=[];
    for(let n=0;n<3;n++){
     const bars=[];
     for(let m=-2;m<=2;m++){
      const hh=2.7+Math.sin(m*1.07+n)*1.62;
      bars.push([m===0?honey:j===1?sky:pink,m*.73,hh/2,0,.53,hh,.29])
     }
     meters.push(rig((n-1)*4.3,y+1,-10.4,bars,s.near,bright))
    }
    motion(a,.39,true,(f,t)=>meters.forEach((m,i)=>m.scale.y=.09+f*(.65+.27*Math.sin(t*7+i*2))));
    if(j){
     // Balconies in front of the centre tower, each served by its own cabin.
     slab(iron,0,y,8,21,3.2,.36)
    }
   }
   slab(iron,0,27,8,21,3.2,.36);
   for(let j=0;j<3;j++)lift((j-1)*7,0,11.72,9*(j+1));
   for(const k of sides){
    slab(iron,k*18,18,-4,9,5,.54);
    for(const z of [-6.4,-1.6])rail(k*18,18,z,9,pink);
    solid(night,k*9.5,30,-5,1.27,6,1.08);
    for(let i=0;i<3;i++){
     const x=k*(7.5+i*2);
     lit(i%2?pink:sky,x,12,6.65,.78,9-i*2,.24)
    }
   }
   sign('В ЭФИРЕ',0,32,-4,18);
   tube(night,0,32,-11,4,10,4,0,0,true);collision(0,32,-11,4,10,4);
   for(let i=0;i<4;i++){tube(i%2?pink:sky,0,37+i*3,-11,2.4-i*.38,3,2.4-i*.38,0,0,true);hoop(ice,0,36+3*i,-11,9-i*1.18,true)}
   gem(honey,0,49,-11,4.5,6.65,4.5,0,true);
   const dial=rig(0,41,-11,[[cream,-4,0,0,8,.53,1.78],[sky,-8,0,0,1.28,3.12,2.23],[cream,5,0,0,10,.48,1.12],[pink,9,0,0,.62,5.46,3.8]]);
   ambient.push({s,m:dial,axis:'y',rate:1.55});
   radar(0,27,-2);launch(0,27,-16,30);
   // An open-air dance floor at the foot of the tower.
   for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
    const x=i*4,z=j*4+26;
    b((i+j)%2?night:iron,x,.049,z,3.88,.07,3.88);
    if((i+j)%3===0)lit(i%2?sky:pink,x,.097,z,3.15,.04,.16)
   }
   for(const k of sides){
    const x=k*16;
    solid(night,x,5,26,4.9,10,4.3);
    for(const y of [2.67,7.25]){
     tube(iron,x,y,28.28,4.3,.52,4.3,Math.PI/2);
     hoop(y>5?sky:pink,x,y,28.62,3.9);
     tube(night,x,y,28.65,1.82,.38,1.82,Math.PI/2)
    }
    stash(x,0,31)
   }
  }
  if(s.small){
   const f=s.i%2?1:-1;
   avenue(0,12,9,10);lamp(-16,0,11);bed(15,0,12,C,true);
   if(kind==='mill'){
    s.hint='Станок выдаёт дерево для стройки';
    for(const k of sides){
     for(const x of [-16,-3,6])solid(wood,x,2.6,k*8-4,.73,5.2,.71);
     bay(-15.86,0,-4+k*4,8,1,wood,1);
     bay(6,0,-4+k*4,8,1,wood,1);
     if(k===1)for(let j=0;j<3;j++){
      const z=5-j*7;
      tube(wood,15,1,z,1.91,6,1.91,Math.PI/2);
      tube(cream,15,1,z+3.03,1.5,.1,1.5,Math.PI/2);
      collision(15,1,z,1.9,2,6)
     }
    }
    slab(wood,-5,5.33,-4,23,17);
    stepsRoof(-5,5.81,-5,24,4.5,14,0xbf4b35);
    sign('ЛЕСОПИЛКА',-5,6.32,4.8,9);
    stash(-12,0,-8);stash(3,0,-8);stash(1,0,1);stash(-11,0,9);
    const a=panel('saw',-5,0,3,'Нарезать доски  ·  +40',{});
    solid(iron,-5,1.05,-1,6,2.1,2.54);
    const saw=[[cream,0,0,0,2.54,2.54,.36,.78],[night,0,0,.23,.62,.62,.23]];
    for(let j=0;j<10;j++){const v=j*.628;saw.push([iron,1.66*Math.cos(v),1.66*Math.sin(v),0,.86,.92,.35,v+.52])}
    const m=rig(-5,2.42,-.57,saw,s.near);
    motion(a,1.21,false,(f)=>m.rotation.z=-f*19);
    launch(10,0,6,21);
    for(let i=0;i<4;i++){
     crate(-15+i*2.5,0,-13,2.47,i%2?wood:C);
     b(honey,-5+i*2.7,.075,9,.29,.12,4.2,null,0,0,.49)
    }
   }else if(kind==='diner'){
    s.hint='Перекуси у стойки и проверь крышу';
    const c=f>0?cherry:teal;
    for(const j of sides){
     for(const k of sides)bay(j*11,0,-4+4*k,8,1,cream);
     bay(j*7.1,0,4,7.8,0,c);
     seat(j*8,0,-8,c);stash(j*7,0,-3);
     bed(j*9,0,10,leaf);crate(j*16,0,-6,2.56,c)
    }
    solid(cream,0,2.34,-12,22,4.68,.37,111);
    slab(c,0,5,-4,23,17,.43);awning(0,4,4.31,23,c);
    sign('КОФЕ',0,6.09,4.58,7.4);
    // Giant takeaway cup and striped straw.
    tube(cream,-5,7.49,-4,5,5,5,0,0,true);tube(c,-5,7.59,-4,5.1,2.57);
    tube(night,-5,10,-4,5.74,.61);
    tube(c,-4.5,11.35,-4,.56,3,.56,0,-.32,true);collision(-5,7.51,-4,4.9,5,4.9);
    stash(1,5,0);stash(6,5,-9);stash(0,0,-10);
    panel('snack',0,0,-3,'Перекусить  ·  +25 здоровья',{},cherry);
    for(const k of sides)solid(c,k*2, .66,-3,2.31,1.32,.82);
    lift(8,0,6.6,5);
    for(const k of sides){
     const u=k*15;
     tube(c,u,3.16,4,5.25,.25);roof(c,u,3.68,4,5.38,.96);
     solid(cream,u,1.58,4,.19,3.16,.19,0);
     tube(cream,u,.99,4,2.81,.27);collision(u,.57,4,2.37,1.13,2.37);
     seat(u,0,6.43,c,-1);seat(u,0,1.61,c)
    }
   }else{
    s.hint='Наверху сканер сундуков и воздушный поток';
    for(const j of sides)for(const k of sides){
     const x=-4+j*6,z=-4+k*6;
     solid(wood,x,7,z,.84,14,.84);
     for(let i=0;i<2;i++)bar(wood,[x,1+i*6,z],[x+j*-12,6+i*6,z],.41)
    }
    slab(wood,-4,14,-4,15,15,.59);
    rail(-4,14,-11.17,13);
    for(const k of sides){rail(-4+k*4.74,14,3.17,3.56);bay(-4+k*7,14,-4,12,1,0xa54835,1)}
    stepsRoof(-4,19,-4,17,5.56,17,teal);
    lift(-4,0,5.86,14);
    radar(-7,14,-7);launch(9,0,0,23);
    stash(0,14,-6);stash(-8,0,-4);stash(6,0,11);stash(15,0,-3);
    sign('ДОЗОР',-4,17,3,6);
    pennant(-4,24,-4,4.82,honey);
    // Lookout firewood, field desk and a small canvas shelter.
    for(const j of sides){
     solid(wood,11+j*5,2.07,-8,.29,4.14,.29);
     shell(s.i%2?cherry:teal,11+j*2.7,4.65,-8,5.74,.35,9.12,null,-j*.3);
     crate(11+3*j,0,-10,2.1,C);
     bed(-14,0,5*j,leaf);
     for(const v of sides)b(honey,-4+j*6,10.96,-4+v*6,1.03,.58,1.03)
    }
    seat(11,0,6,teal);bed(11,0,4,honey,true);
    rail(0,0,-13,10);lamp(17,0,-13)

   }
  }
 }
 return {construct,activate,board,ride,supply,reset,step}
})();
