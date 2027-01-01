// A single, immutable sheet for both island events. The animation changes vertices, never pixels.
const MeteorFX=(()=>{
 'use strict';
 const T=THREE,TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
 const soft=x=>(x=clamp(x),x*x*(3-2*x));
 const SUN=0,STAR=1,CORE=2,PLUME=3,FIRE=4,CHIP=5,BURST=6,HOT=7,
       TARGET=8,CRATER=9,EMBER=10,DUST=11,SHINE=12,STREAK=13,CROWN=14,WAVE=15;
 const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let sheet,airMat;
 function bake(){
  if(sheet)return sheet;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  let state=23108;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  function tile(id,fn){
   ctx.save();ctx.translate((id%4)*256+128,Math.floor(id/4)*256+128);
   ctx.beginPath();ctx.rect(-124,-124,248,248);ctx.clip();
   ctx.lineJoin=ctx.lineCap='round';fn();ctx.restore()
  }
  function gradient(g,pairs){for(const [s,c] of pairs)g.addColorStop(s,c);return g}
  function circle(x,y,r,color,width=0,start=0,end=TAU){
   ctx.beginPath();ctx.arc(x,y,r,start,end);
   if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
   else{ctx.fillStyle=color;ctx.fill()}
  }
  function glow(x,y,r,pairs){circle(x,y,r,gradient(ctx.createRadialGradient(x,y,0,x,y,r),pairs))}
  function shape(points,color,width=0){
   ctx.beginPath();for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
   if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()}
   else{ctx.closePath();ctx.fillStyle=color;ctx.fill()}
  }
  function rays(count,base,length,width,color){
   for(let i=0;i<count;i++){
    ctx.save();ctx.rotate(TAU*(i+rnd()*.6)/count);
    const r=base*(.5+.5*rnd()),w=width*(.2+.8*rnd());
    shape([0,3*r/4,-w,r,-w*.26,length*.65,2,length*(.6+rnd()*.4),w,r],color);ctx.restore()
   }
  }
  const gold=[[0,'#fffcea'],[.21,'#ffdb73ed'],[.48,'#ff6f1699'],[1,'#ff410000']];
  tile(SUN,()=>glow(0,0,124,gold));
  tile(STAR,()=>{
   glow(0,0,120,[[0,'#fff'],[.16,'#fffde5f6'],[.42,'#95eaff80'],[1,'#42dcff00']]);
   for(let i=0;i<4;i++){shape([-10,0,0,-121,10,0],'#fffde6');ctx.rotate(TAU/4)}
   circle(0,0,17,'white');circle(0,0,49,'#fffbd682',1.5)
  });
  tile(CORE,()=>{
   const rim=[],n=17;
   for(let i=0;i<n;i++){const a=TAU*i/n,r=86+13*rnd();rim.push(r*Math.cos(a),r*Math.sin(a))}
   glow(0,0,124,gold);shape(rim,'#fffab1');
   ctx.scale(.95,.95);shape(rim,'#ff700b');ctx.scale(.97,.97);
   // Hot fissures separating facets of the tumbling rock.
   for(let i=0;i<n;i++){
    const j=2*i,k=(j+2)%(2*n),x=rim[j],y=rim[j+1],a=rim[k],b=rim[k+1];
    const hue=['#632039','#b33821','#fa5122','#56223a','#db441a'][i%5];
    shape([x,y,a,b,a*.52+10,b*.52+14,x*.52+10,y*.52+14],hue);
    shape([x,y,a,b,(x+a)*.4,(y+b)*.4],'#fe852785');
    if(i%3!==2){
     const fissure=[x,y,x*.78+4,y*.8-6,x*.52+10,y*.52+14,x*.23+15,y*.19+8];
     shape(fissure,'#ff641f',9);shape(fissure,'#ffde55',4);shape(fissure,'#ffffbe',1.8)
    }
   }
   shape([-37,-7,-29,-28,-6,-29,10,-36,45,-15,57,12,22,23,5,43,-36,28],'#5a2036');
   shape([-37,-7,-29,-28,-6,-29,15,-12,-15,5],'#ab3730');
   shape([-56,31,-5,11,8,-15,25,-15,53,-64],'#ffab1c',4);
   shape([-54,32,-6,12,8,-14,24,-14,53,-63],'#fff78b',1.8)
  });
  for(const id of [PLUME,DUST])tile(id,()=>{
   const gray=id===PLUME;
   for(let i=0;i<22;i++){
    const a=2.4*i,r=68*Math.sqrt(1-i/22),x=Math.sin(a)*r,y=Math.cos(a)*r,R=32+22*rnd();
    glow(x,y,R,gray?[[0,'#513953f8'],[.65,'#745264d8'],[1,'#e77e6000']]:
      [[0,'#ffb55cee'],[.61,'#ffdb9bc9'],[1,'#fff0be00']])
   }
  });
  tile(FIRE,()=>{glow(0,0,124,gold);rays(14,54,116,21,'#ff711cca');rays(9,38,98,23,'#ffd847ed');circle(0,0,38,'#fffabd')});
  tile(CHIP,()=>{
   shape([-91,36,-32,-82,38,-69,94,9,29,81,-56,67],'#59283e');
   shape([-91,36,-32,-82,38,-69,20,-21],'#fe7629');
   shape([-91,36,20,-21,29,81,-56,67],'#ad4234');
   shape([-90,36,-32,-82,38,-69],'#ffd455',9)
  });
  tile(BURST,()=>{rays(32,17,122,5,'#ffa018bd');rays(18,12,118,4,'#fffbbe');glow(0,0,65,gold)});
  tile(HOT,()=>glow(0,0,122,[[0,'#fff'],[.33,'#fff9b4'],[.57,'#ffb221e0'],[.79,'#ff5316ae'],[1,'#e0220000']]));
  tile(TARGET,()=>{
   glow(0,0,117,[[0,'#ff610071'],[.69,'#fe37001f'],[.91,'#ff391563'],[1,'#ff9f0000']]);
   circle(0,0,108,'#ff4e14',7);circle(0,0,108,'#ffea88',3);
   for(let i=0;i<12;i++){
    circle(0,0,99,'#ffde63',2,.08,.45);
    if(i%3===0)shape([-12,-91,0,-72,12,-91,0,-84],'#ffecae');
    ctx.rotate(TAU/12)
   }
   circle(0,0,25,'#ffbe59',3);circle(0,0,9,'#fffcd1')
  });
  tile(CRATER,()=>{
   glow(0,0,118,[[0,'#28122bec'],[.29,'#351528e8'],[.53,'#612137a4'],[1,'#9e331500']]);
   for(let i=0;i<21;i++){
    ctx.rotate(2.4);const r=48+rnd()*60;
    const cut=[0,10,-6,r*.37,3,r*.47,1,r*.6,11,r*.72,5,r];
    shape(cut,'#44203796',6);shape(cut,'#df4224cc',2.6);shape(cut.slice(0,8),'#ffb530',1.6);
    shape([4,r*.46,21,r*.41,29,r*.57],'#ed6024',1.2);
    circle(8,r*.78,1+rnd()*3,'#47213090')
   }
  });
  tile(EMBER,()=>{glow(0,0,115,gold);shape([0,-96,48,0,0,96,-48,0],'#ffde55');circle(0,0,29,'#fffbe1')});
  tile(SHINE,()=>{glow(0,0,124,[[0,'#fff'],[.36,'#fff3a8b3'],[1,'#ff641300']]);shape([-124,0,0,-9,124,0,0,9],'white')});
  tile(STREAK,()=>{
   const g=gradient(ctx.createLinearGradient(-123,0,114,0),[[0,'#ff411400'],[.52,'#ff552383'],[.86,'#ffb329e3'],[1,'#fffeda']]);
   for(let i=-3;i<=3;i++){
    const y=i*16,reach=-120+rnd()*61;
    shape([reach,y*1.9,10,y-6,73,y-13,113,y*.44,88,y+10,42,y+15],g)
   }
   shape([-120,0,62,-23,117,0,62,23],g)
  });
  tile(CROWN,()=>{for(let i=0;i<10;i++){circle(0,0,94,'#ff862fbe',9,0,.47);circle(0,0,94,'#fff6b2',4,.04,.49);ctx.rotate(TAU/10)}});
  tile(WAVE,()=>{
   ctx.fillStyle=gradient(ctx.createLinearGradient(0,-121,0,121),[[0,'#ff6a0000'],[.72,'#ff8c3199'],[.85,'#fff3cf'],[1,'#ff9d4000']]);
   ctx.fillRect(-124,-124,248,248)
  });
  sheet=new T.CanvasTexture(canvas);sheet.encoding=T.sRGBEncoding;
  sheet.minFilter=T.LinearMipmapLinearFilter;
  airMat=new T.MeshBasicMaterial({map:sheet,vertexColors:true,transparent:true,depthWrite:false});
  if(typeof ren!=='undefined')ren.initTexture?.(sheet);
  return sheet
 }
 // Keep the atlas and its vertex-alpha shader resident across events, including simultaneous ones.
 function prepare(){
  bake();
  if(typeof ren==='undefined'||typeof ren.compile!=='function')return;
  const preview=new T.Scene(),plane=new T.PlaneGeometry(1,1);
  preview.fog=sc.fog;
  plane.setAttribute('color',new T.BufferAttribute(new Uint8Array(16),4,true));
  preview.add(new T.Mesh(plane,airMat));
  ren.compile(preview,cam);
  plane.dispose()
 }
 if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:4000});
 else window.setTimeout(prepare,1400);

 // Local coordinates throughout. One draw for the terrain stamp, one for all airborne effects.
 function create(group,p,observer,fallTime=5,danger=true,wreck=false){
  const map=bake(),N=16,S=N+1,radius=danger?14.2:8,heights=new Float32Array(S*S);
  const floor=new T.PlaneGeometry(2*radius,2*radius,N,N).rotateX(-Math.PI/2);
  const fp=floor.attributes.position;
  for(let i=0;i<fp.count;i++){
   const x=fp.getX(i),z=fp.getZ(i);
   const h=Hs(p.x+x,p.z+z,p.y)-p.y+.14;
   fp.setY(i,h);heights[i]=h
  }
  function terrain(x,z){
   const a=clamp(.5+.5*x/radius)*N,b=clamp(.5+.5*z/radius)*N;
   const i=Math.min(N-1,a|0),j=Math.min(N-1,b|0),k=i+j*S,u=a-i,v=b-j;
   return (1-v)*((1-u)*heights[k]+u*heights[k+1])+v*((1-u)*heights[k+S]+u*heights[k+S+1])
  }
  function setTile(id){
   const uv=floor.attributes.uv;
   for(let j=0;j<S;j++)for(let i=0;i<S;i++)
    uv.setXY(j*S+i,((id%4)*256+9+i*238/N)/1024,1-((id>>2)*256+9+j*238/N)/1024);
   uv.needsUpdate=true
  }
  setTile(TARGET);
  const material=new T.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const marker=new T.Mesh(floor,material);marker.renderOrder=1;group.add(marker);
  const capacity=176,geo=new T.BufferGeometry(),indices=[];
  for(let i=0;i<capacity*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3);
  geo.setIndex(indices);
  function attribute(name,components,bytes=false){
   const data=bytes?new Uint8Array(4*capacity*components):new Float32Array(4*capacity*components);
   const a=new T.BufferAttribute(data,components,bytes).setUsage(T.DynamicDrawUsage);
   geo.setAttribute(name,a);return a
  }
  const pos=attribute('position',3),uv=attribute('uv',2),color=attribute('color',4,true);
  const air=new T.Mesh(geo,airMat);geo.boundingSphere=new T.Sphere();air.visible=false;air.renderOrder=2;group.add(air);
  let n=0,landed=false,done=false,lod=1;
  const right=new T.Vector3(),up=new T.Vector3(),eye=new T.Vector3(),forward=new T.Vector3();
  const start=new T.Vector3(p.x-observer.x,0,p.z-observer.z).normalize();
  if(!start.lengthSq())start.z=-1;
  const cross=new T.Vector3(-start.z,0,start.x);
  const approach=67+Math.max(24,Math.min(58,Math.hypot(p.x-observer.x,p.z-observer.z)));
  const seeds=Array.from({length:36},(_,i)=>({
   x:Math.sin(i*2.4),z:Math.cos(i*2.4),speed:3+(i*23%17)*.55,lift:5+(i*7%13)*.91,
   phase:(i*.618)%1,scale:.6+(i*17%11)*.11
  }));
  function quad(id,alpha){
   const i=n*4;n++;
   const a=(id%4)*.25+.009,b=1-(id>>2)*.25-.009,w=.232;
   uv.setXY(i,a,b-w);uv.setXY(i+1,a+w,b-w);uv.setXY(i+2,a+w,b);uv.setXY(i+3,a,b);
   const value=255*clamp(alpha)|0;
   for(let j=i;j<i+4;j++)color.setXYZW(j,255,255,255,value);
   return i
  }
  function sprite(id,x,y,z,w,h,alpha=1,angle=0){
   if(n>=capacity||alpha<.012||w<=0||h<=0)return;
   const depth=(x-eye.x)*forward.x+(y-eye.y)*forward.y+(z-eye.z)*forward.z;
   if(depth<.45)return;
   const fade=soft((depth-.45)/Math.max(1.4,Math.max(w,h)*.36));
   if(fade*alpha<.012)return;
   const i=quad(id,alpha*fade),c=Math.cos(angle),s=Math.sin(angle);
   const ax=(c*right.x+s*up.x)*w*.5,ay=(c*right.y+s*up.y)*w*.5,az=(c*right.z+s*up.z)*w*.5;
   const bx=(c*up.x-s*right.x)*h*.5,by=(c*up.y-s*right.y)*h*.5,bz=(c*up.z-s*right.z)*h*.5;
   pos.setXYZ(i,  x-ax-bx,y-ay-by,z-az-bz);pos.setXYZ(i+1,x+ax-bx,y+ay-by,z+az-bz);
   pos.setXYZ(i+2,x+ax+bx,y+ay+by,z+az+bz);pos.setXYZ(i+3,x-ax+bx,y-ay+by,z-az+bz)
  }
  function shock(r,w,alpha,height){
   if(alpha<=.01||r<.12)return;
   const count=lod===1?36:22,inner=Math.max(.02,r-w);
   for(let j=0;j<count&&n<capacity;j++){
    const k=quad(WAVE,alpha),a=-j*TAU/count,b=-(j+1)*TAU/count;
    // Counterclockwise from above. The front follows the slope under the impact.
    for(let v=0;v<4;v++){
     const t=v===0||v===3?a:b,d=v<2?r:inner,x=d*Math.cos(t),z=d*Math.sin(t);
     pos.setXYZ(k+v,x,terrain(x,z)+height*(v<2?1:.21)+.05,z)
    }
   }
  }
  const head=new T.Vector3(),prev=new T.Vector3(),tail=new T.Vector3(),delta=new T.Vector3();
  function path(out,f){
   // Approach diagonally across the initial field of view, then dive onto the mark.
   const u=1-Math.pow(clamp(f),1.55);
   out.copy(start).multiplyScalar(64*u).addScaledVector(cross,-approach*.555*u*u);
   // The early arc clears treetops. Both the light and the ribbons use this
   // same trajectory and reach the original gameplay hit point at f=1.
   out.y=1.18+u*(approach*.39+29*(1-u));return out
  }
  function flight(f,t){
   const reveal=soft(f*6),heat=soft((f-.08)*2),size=(5.15+1.95*heat)*(.35+.65*reveal);
   path(head,f);path(prev,f-.24);delta.subVectors(head,prev);
   const dx=delta.dot(right),dy=delta.dot(up),angle=Math.atan2(dy,dx),span=Math.hypot(dx,dy);
   // Draw the oldest wake first. Each knot stays at an earlier point on the same trajectory.
   const count=lod===1?12:6;
   for(let i=count;i>0;i--){
    const k=i/count,age=.32*k;
    if(f<age)continue;
    path(tail,f-age);
    const puff=4+11*k,spread=k*(1-k);
    const x=tail.x+Math.sin(31*k+t*3)*spread*5,y=tail.y+5*k,z=tail.z;
    sprite(PLUME,x,y,z,puff,puff,.72*heat*(1-k*k),1.8*k+t*.26);
    sprite(FIRE,tail.x,tail.y,tail.z,9-5*k,10-4*k,heat*(1-k)*.93,t*2+k*3)
   }
   tail.copy(head).addScaledVector(right,-.5*dx).addScaledVector(up,-.5*dy);
   sprite(STREAK,tail.x,tail.y,tail.z,span,10,heat*.97,angle);
   for(let i=0;i<(lod===1?20:9);i++){
    const q=seeds[i],k=(q.phase+t*.89)%1;
    path(tail,f-k*.19);
    sprite(EMBER,tail.x+q.x*k*9,tail.y+q.z*k*8,tail.z+q.z*k*7,
     q.scale*.56,q.scale*(1+k*2.8),heat*(1-k),angle-Math.PI/2+q.z*.18)
   }
   const x=head.x,y=head.y,z=head.z,pulse=Math.sin(13*t)*.07;
   if(!wreck&&!reduced&&!window.TSMeridian?.calm){
    // Successive, off-axis shock fronts along the same flight path.
    for(let i=0;i<3;i++){
     const phase=f*3.7-.61-i*.88;if(phase<=0||phase>=1)continue;
     path(tail,f-.086*phase);
     const a=soft(phase),d=7+19*a;
     sprite(CROWN,tail.x,tail.y,tail.z,d*.55,d,.68*Math.sin(a*Math.PI),angle);
     sprite(SHINE,tail.x,tail.y,tail.z,d*1.36,1.64,.67*(1-a),angle+Math.PI*.5)
    }
   }
   sprite(SUN,x,y,z,26,26,(.82+pulse)*reveal);
   sprite(FIRE,x,y,z,size*1.59,size*1.59,reveal,2.3*t);
   sprite(CORE,x,y,z,size,size,reveal,t*1.6+f*f);
   const flare=soft(f*13)*(1-soft((f-.16)*5));
   sprite(STAR,x,y,z,27,27,flare,.2*t);
   sprite(SHINE,x,y,z,61,6,flare);
   sprite(CROWN,x,y,z,size*1.35,size*1.35,(.37+pulse)*heat,-2*t);
   sprite(HOT,x,y,z,10,10,soft((f-.91)*11)*.94);
   if(danger)shock(radius*.89*(1-(f*3)%1),1.15,.7*Math.sin(Math.PI*((f*3)%1)),.16)
  }

 function impact(s){
   const fade=1-soft(s/.63),fire=1-soft(s/1.25),dust=1-soft((s-.35)/2.25);
   if(wreck&&s<1.1){
    // Opposed jets of flame, a blue ignition flash and a low pressure front.
    const k=1-soft(s/1.1),r=1+6*soft(s*1.5);
    shock(Math.min(radius-.2,.5+13*s),.78,k,.53);
    for(const sign of [-1,1]){
     sprite(STREAK,sign*r*.65,.94+2.4*s,0,r*1.6,4.1,k,sign===1?-.42:Math.PI+.42);
     sprite(BURST,sign*r*.37,2.4+2*s,0,13,14,k,.5*sign)
    }
   }
   if(s<1.7){
    shock(1.4+(wreck?6.5:12.6)*(1-(1-clamp(s/1.55))**3),1.6+s,dust*(1-soft((s-.46)/1.09)),.49);
    if(s>.16)shock(1+(wreck?6.1:9.6)*soft((s-.16)/1.35),1.1,fire,.25)
   }
   // A rising column is drawn behind the impact, leaving both reward positions visible.
   const smoke=(1-soft((s-1.23)/4.05))*soft(s*3);
   for(let i=0;i<(lod===1?8:4)&&smoke>0;i++){
    const q=seeds[i],a=s*(1.4+q.phase),r=(2.2+3.1*Math.sqrt(s))*q.scale;
    sprite(PLUME,q.x*(2+a*.6)+.9*s,1.3+2*a,q.z*2,r,r,.61*smoke,q.phase*4+.25*s)
   }
   if(s<2.61){
    const count=lod===1?12:6;
    for(let i=0;i<count;i++){
     const q=seeds[i],dist=(2+10*(1-Math.exp(-2.85*s)))*(.74+.29*q.phase);
     const x=dist*q.x,z=dist*q.z,size=(1+Math.sqrt(s)*5)*q.scale;
     sprite(DUST,x,terrain(x,z)+.42+s*.71,z,size,size*.76,.78*dust,q.phase+s*q.z*.5)
    }
   }
   if(fire>0){
    const squish=soft(s*6);
    if(!wreck)sprite(CORE,0,1.14-1.05*squish,0,8+2*squish,8-6.5*squish,fade,s*1.8);
    sprite(SUN,0,2,0,28,22,fire);
    sprite(BURST,0,1.9,0,14+31*soft(s*2.4),12+26*soft(s*3),fade,.09);
    for(let i=0;i<6;i++){
     const q=seeds[i+6],d=(1+4*s)*q.scale;
     sprite(FIRE,q.x*d,1.2+s*(3+q.phase*7),q.z*d,8,8+q.scale*2,fire,s*q.x)
    }
    sprite(HOT,0,2.2+s*3,0,14+9*s,11+11*s,1-soft(s/.94));
    sprite(SHINE,0,1.23,0,22,5,fire);
    sprite(SHINE,0,2.1,0,42,5,.92*fade);
    sprite(STAR,0,2.3,0,18,18,.73*fade,.2);
    if(wreck){
     sprite(CROWN,0,2.3,0,4+22*s,4+22*s,.82*fade,2*s);
     sprite(SHINE,0,2.3,0,24,2,fire,.54)
    }
   }
   for(let i=0;i<(lod===1?36:16);i++){
    const q=seeds[i],d=q.speed*s,x=q.x*d,z=q.z*d,h=1+s*(q.lift-6.3*s);
    if(h<terrain(x,z))continue;
    const r=q.scale*(1-soft((s-1.35)/1.15));
    if(i%3===0)sprite(CHIP,x,h,z,1.3*r,1.1*r,1,q.phase+q.z*s*7);
    else sprite(EMBER,x,h,z,.49*r,1.85*r,.98,Math.atan2(-q.speed*(right.x*q.x+right.z*q.z),q.lift-s*12.6))
   }
  }
  function tick(age,camera){
   if(done)return;
   const s=age-fallTime;
   if(s>=0&&!landed){landed=true;setTile(CRATER)}
   eye.subVectors(camera.position,p);
   const d2=eye.lengthSq();
   if(!wreck&&s<2.7&&typeof Solstice!=='undefined'){
    const gain=1-soft((Math.sqrt(d2)-70)/290);
    const flare=s<0?.38*soft((s+1.65)/1.65):.89*(1-soft(s/2.4));
    Solstice.signal(gain*flare*(reduced?.26:1))
   }
   marker.visible=d2<340*340;
   material.opacity=landed?.85*(1-soft((s-2.9)/2.4)):danger?.74+.21*Math.sin(5*age+age*age):.45;
   if(s>=5.3){air.visible=marker.visible=false;done=true;return}
   if(d2>560*560){air.visible=false;return}
   lod=d2>125*125?0:1;
   right.set(1,0,0).applyQuaternion(camera.quaternion);up.set(0,1,0).applyQuaternion(camera.quaternion);
   forward.set(0,0,-1).applyQuaternion(camera.quaternion);n=0;
   const sphere=geo.boundingSphere;
   if(!landed){
    flight(age/fallTime,age);
    path(prev,age/fallTime-.32);sphere.center.lerpVectors(head,prev,.5);
    sphere.radius=head.distanceTo(prev)*.5+35
   }else{
    impact(s);sphere.center.set(0,8,0);sphere.radius=40
   }
   air.visible=n>0;geo.setDrawRange(0,n*6);
   if(n>0)for(const a of [pos,uv,color]){
    a.updateRange.offset=0;a.updateRange.count=n*4*a.itemSize;a.needsUpdate=true
   }
  }
  function dispose(){
   done=true;group.remove(air,marker);geo.dispose();floor.dispose();material.dispose()
  }
  return {tick,dispose}
 }
 return {create,reduced}
})();
