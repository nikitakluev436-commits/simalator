// Reward island. Only its assembly and departure move the large meshes.
// Each sector has its own closed rock faces and shares the same planar UVs.
function makeSkyReef(s,{material,group,mesh,pebble,ring,circle,sparks,instance,smooth,clamp}){
 const T=THREE,TAU=Math.PI*2,S=Math.sin,C=Math.cos;
 const {g,trees,axis,p}=s;
 const keep=o=>(s.geo.push(o),o);
 const tint=c=>new T.Color(c).convertSRGBToLinear();
 const basic=c=>material('basic',c),lit=c=>material('lit',c);
 const colors=keep(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 const gold=lit(0xffbf49),jade=lit(0x126978),ice=basic(0x94ffff),pearl=lit(0xffdfa0);
 const box=keep(new T.BoxGeometry(1,1,1)),gem=keep(new T.OctahedronGeometry(1));
 const wedges=[],falls=[],body=group(trees),arch=group(trees);
 arch.rotation.y=axis;
 function piece(parent,geo,mat,x,y,z,w,h,d){
  const m=mesh(parent,geo,mat,x,y,z);m.scale.set(w,h,d);return m
 }
 function stone(parent,mat,...args){return piece(parent,box,mat,...args)}
 function facets(parent){
  const v=[],c=[],uv=[];
  function tri(a,b,d,color){
   const t=tint(color);
   for(const q of [a,b,d]){v.push(...q);c.push(t.r,t.g,t.b);uv.push(.5+q[0]/30,.5-q[2]/30)}
  }
  function bake(mat=colors){
   const geo=keep(new T.BufferGeometry());
   for(const [name,list,size] of [['position',v,3],['color',c,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(list,size));
   geo.computeVertexNormals();return mesh(parent,geo,mat)
  }
  return {tri,bake}
 }
 const strata=[[0,15,0x6fce40],[-.42,15.1,0x338d52],[-.77,14.94,0x18395a],[-1.04,14.48,0x39ebee],[-1.19,14.53,0xac6a53],[-2.07,14.28,0x885478],[-3.6,13.55,0x503679],[-5.8,10,0x262252],[-8,5.4,0x135073],[-10.6,.02]];
 for(let i=0;i<12;i++){
  const wing=group(g),a=(i+.5)*TAU/12,top=facets(wing),rock=facets(wing);
  const at=(n,j)=>{
   const [h,r]=strata[n],u=(i*6+j)*TAU/72,k=n>4&&n<9?.8*S(u*23+n*.8):0;
   return [(r+k)*S(u),h+k*.79,(r+k)*C(u)]
  };
  for(let j=0;j<6;j++){
   top.tri([0,0,0],at(0,j),at(0,j+1),0xffffff);
   for(let n=0;n<strata.length-1;n++){
    const a=at(n,j),b=at(n,j+1),d=at(n+1,j),e=at(n+1,j+1),col=strata[n][2];
    rock.tri(a,d,b,col);rock.tri(b,d,e,col);
    if(!j||j===5){
     const l=j?b:a,h=j?e:d;
     const u=[0,strata[n][0],0],v=[0,strata[n+1][0],0];
     const mid=[(l[0]+h[0])*.27,(l[1]+h[1])*.5,(l[2]+h[2])*.27];
     const side=[0x8dce49,0x704839,0xdc7937,0x61f9ff,0xc47846,0x8d5357,0x70477e,0x4f3a78,0x1b929c][n];
     rock.tri(u,l,mid,side);rock.tri(mid,l,h,col);
     rock.tri(mid,h,v,side);rock.tri(u,mid,v,n===3?0xccffff:col)
    }
   }
  }
  top.bake(s.turf);rock.bake();
  const h=2.65+2*C(i*9)**2,x=S(a)*9,z=C(a)*9;
  piece(wing,pebble,lit([0x57508f,0x463465,0x526096][i%3]),x,-5,z,3.58,h,3.58).rotation.y=a;
  piece(wing,gem,lit(i%2?0x00ede3:0x31afff),x,-5.1-h*.79,z,1.14,h*.69,1.18).rotation.set(.15*C(a),a,-.15*S(a));
  wedges.push({wing,a,order:(i*5)%12})
 }
 // Feather-shaped leaves, flowering plants and carved trunks share a mesh.
 const garden=facets(body);
 function frond(x,y,z,a,length,w,rise,bend,green,light){
  const v=(u,j)=>{
   const b=a+.21*u,l=length*u,r=w*j*S(Math.PI*u)**.72;
   return [x+S(b)*l+C(b)*r,y+rise*u-bend*u*u-.36*Math.abs(r),z+C(b)*l-S(b)*r]
  };
  for(let i=0;i<8;i++){
   const u=i/8,f=u+.125;
   for(const j of [-1,1]){
    const c=j<0?green:light;
    garden.tri(v(u,0),v(u,j),v(f,j),c);garden.tri(v(f,j),v(f,0),v(u,0),c)
   }
  }
 }
 for(let i=0;i<4;i++){
  const a=axis+(i<2?1:-1)*(1.08+i%2*1.04),x=11*S(a),z=11*C(a),h=4.9+i%2*1.76;
  s.obstacles.push([x+p.x,z+p.z,.69,h]);
  for(let k=0;k<8;k++){
   const r=.44-.023*k;
   const trunk=piece(body,pebble,lit(k%2?0x995332:0xc37940),x+.077*k*S(a),(k+.5)*h/8,z+.077*k*C(a),r,h/9,r);
   trunk.rotation.y=a+k
  }
  for(let k=0;k<14;k++){
   frond(x+.54*S(a),h,z+.54*C(a),k*2.4+i,k%2?3.72:2.58,k%2?.84:.58,k%2?2.53:3.1,k%2?3.8:2.25,k%2?0x0d8360:0x168b46,k%2?0x13ba76:0x97dd38)
  }
  for(let k=0;k<3;k++)piece(body,pebble,lit(0xec7831),x+.55*S(a)+.31*S(2.1*k),h-.16,z+.55*C(a)+.31*C(2.1*k),.29,.39,.31);
  const fall=group(g);fall.rotation.y=a+.25;falls.push(fall);
  for(let j=-2;j<=2;j++){
   const m=stone(fall,material('light',[0x3588f8,0x26e2ff,0xabffff][(j+2)%3],.81),j*.43,-6,15.12,.45,12,.28);
   m.rotation.x=-.06
  }
  for(let j=0;j<6;j++)piece(fall,pebble,ice,(j-2.5)*.41,-.07,14.93,.45,.24+.14*S(j),.56)
 }
 for(let i=0;i<42;i++){
  const a=i*2.4,r=12.45+1.88*S(i*3.7)**2,x=r*S(a),z=r*C(a);
  for(let j=0;j<6;j++)frond(x,0,z,j*2.39+i,.82+.46*C(j),.265,1.9+.37*S(i),1.21,0x1b9251,j%2?0x9de832:0x39d47f);
  piece(body,gem,lit([0xff6385,0xffb62e,0xff384e][i%3]),x,.75,z,.24,.57,.24)
 }
 garden.bake();
 // A gilded sun gate frames the last stretch of the approach.
 for(const x of [-4.45,4.45]){
  s.obstacles.push([p.x+x*C(axis)+7*S(axis),p.z-x*S(axis)+7*C(axis),1.09,6.36]);
  stone(arch,pearl,x,2.98,7,1.35,5.96,1.42);
  for(const h of [.35,1.04,4.92,5.59])stone(arch,jade,x,h,7,1.76,.62,1.8);
  for(const h of [.72,1.4,4.55,5.25,5.94])stone(arch,gold,x,h,7,1.84,.13,1.86);
  for(const j of [-1,1]){
   stone(arch,jade,x,3,7+j*.716,.49,3.15,.05);
   piece(arch,gem,ice,x,3,7+j*.8,.43,1.18,.29)
  }
  for(let j=0;j<4;j++)stone(arch,j%2?jade:gold,x*(1+j*.055),6.09+j*.27,7,2.64-j*.28,.27,2.32-j*.24);
  piece(arch,gem,ice,x*1.15,7.69,7,.53,1.28,.53)
 }
 stone(arch,jade,0,5.89,7,9.24,.83,1.47);
 for(let i=-3;i<=3;i++)stone(arch,gold,1.015*i,5.89,7,.72,.72,1.54).rotation.z=.785;
 const sun=group(arch);sun.position.set(0,7.13,7);
 for(const r of [1.72,2.02])mesh(sun,ring,r>2?gold:ice).scale.setScalar(r);
 for(let i=0;i<12;i++){
  const a=i*TAU/12;
  piece(sun,gem,gold,2.34*S(a),2.34*C(a),0,.22,i%3?.45:.93,.23).rotation.z=-a
 }
 const heart=piece(sun,gem,lit(0x00e4ff),0,0,0,.98,1.48,.98);
 const pad=group(arch);pad.position.set(4.9,0,10.45);
 circle(pad,0xffd847,1.78,.19);circle(pad,0x6ffcff,1.3,.2);
 mesh(pad,keep(new T.CylinderGeometry(1.7,1.8,.19,24)),lit(0x086a97),0,.09,0);
 s.pad=[p.x+10.45*S(axis)+4.9*C(axis),p.z+10.45*C(axis)-4.9*S(axis),p.y,37];
 // Collapse static decoration by material, retaining independent animated parts.
 function consolidate(parent,skip){
  const byMaterial=new Map();
  for(const m of parent.children)if(m.isMesh&&!skip.includes(m)){
   if(!byMaterial.has(m.material))byMaterial.set(m.material,[]);
   byMaterial.get(m.material).push(m)
  }
  const v=new T.Vector3();
  for(const [mat,parts] of byMaterial){
   if(parts.length<2)continue;
   const data=[];
   for(const m of parts){
    m.updateMatrix();const geo=m.geometry,vertices=geo.attributes.position,idx=geo.index;
    for(let i=0;i<(idx||vertices).count;i++){
     v.fromBufferAttribute(vertices,idx?idx.getX(i):i).applyMatrix4(m.matrix);
     data.push(v.x,v.y,v.z)
    }
    parent.remove(m)
   }
   const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.computeVertexNormals();
   mesh(parent,geo,mat)
  }
 }
 consolidate(body,[]);consolidate(arch,[]);consolidate(sun,[heart]);
 const dust=sparks(g,154,material('light',0xffec8d,.96)),mist=sparks(g,96,material('light',0xa7ffff,.84));
 keep(dust.m);keep(mist.m);
 const chips=sparks(g,104,lit(0xffffff));
 keep(chips.m);
 for(let i=0;i<104;i++)chips.m.setColorAt(i,tint([0x845177,0x1eafb8,0xffb446,0x4e4388,0x78e3df,0x4a9b47][i%6]));
 const pulse=circle(g,0x92ffff,1,.09,.9);
 return function animate(t,b){
  const breaking=b!=null;
  if(breaking||t<1.52)for(const {wing,a,order} of wedges){
   const f=breaking?clamp((b-.023*order)/1.44):1-smooth((t-.045*order)/.69);
   const angle=a+(breaking?.47:-1.09)*f,r=(breaking?19:14)*f;
   wing.position.set(r*S(angle),breaking?4*f-34*f*f:-f*(11+order*.63),r*C(angle));
   wing.rotation.set(f*(breaking?1.46:.32)*C(a),f*(breaking?1.48:-.82),-f*(breaking?1.46:.32)*S(a));
   wing.scale.setScalar(.001+.999*(breaking?1-smooth((f-.47)/.53):1-f*.69))
  }
  const fall=breaking?1-smooth(b/.52):1,bloom=fall*smooth((t-.76)/.67);
  trees.scale.set(1,.001+.999*bloom,1);trees.visible=bloom>.002;
  arch.scale.y=.001+.999*fall*smooth((t-.89)/.78);
  sun.rotation.z=t*.25;heart.rotation.y=t*1.8;
  for(let i=0;i<falls.length;i++){
   const f=falls[i];f.visible=bloom>.005;f.scale.y=bloom;
   for(let j=0;j<5;j++){
    const m=f.children[j],h=13+2*S(t*3.28+j+i)+1.4*C(t*5.13+j*4);
    m.scale.y=h;m.position.y=-h*.5;m.position.z=15.12+.03*h
   }
  }
  const wave=breaking?b/.63:(t-1.12)/.78;
  pulse.visible=wave>0&&wave<1;pulse.scale.setScalar(.2+17*clamp(wave));
  dust.m.visible=breaking||t<2.35;
  if(dust.m.visible)instance(dust,(o,seed,i)=>{
   const f=clamp(((breaking?b:t)-.56*seed[1])/(breaking?1.28:1.76)),a=i*2.4+f*3.8;
   const d=breaking?2+22*f+seed[3]*5:1+21*(1-f)+seed[3]*5;
   const y=breaking?13*f-33*f*f:-(1-f)*13+S(f*Math.PI)*5;
   o.position.set(d*S(a),y+seed[2]*5,d*C(a));o.rotation.set(a,a+f,1.2*f);
   const k=.165*S(f*Math.PI);o.scale.set(k,k*(breaking?3:6),k)
  });
  chips.m.visible=breaking||t<1.66;
  if(chips.m.visible)instance(chips,(o,seed,i)=>{
   const u=clamp(((breaking?b:t)-seed[0]*.39)/1.26),f=breaking?u:1-u;
   const a=i*2.39996+f*(breaking?-.44:1.78),r=3.8+seed[1]*12+f*12;
   const y=breaking?f*(22*seed[2]+4)-37*f*f:-f*(seed[2]*18+2);
   o.position.set(r*S(a),y-2+seed[3]*2,r*C(a));o.rotation.set(i+f*6,f*11,a);
   const w=(.14+.8*seed[2])*S(f*Math.PI);o.scale.set(w,w*1.6,w*.8)
  });
  mist.m.visible=trees.visible;
  if(trees.visible)instance(mist,(o,seed,i)=>{
   const f=(t*(.64+seed[2]*.34)+seed[0])%1,a=falls[i%4].rotation.y+(seed[1]-.5)*.154,d=15.3+f;
   o.position.set(d*S(a),-15*f*bloom,d*C(a));const k=.14*S(f*Math.PI);o.scale.set(k,k*(1+3*f),k)
  })
 }
}
