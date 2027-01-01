// A permanent boardwalk in existing water. Coordinates are relative to the market square.
const SunPier=(()=>{
 const T=THREE,Y=1.55,spots=[],pi=Math.PI;
 let X,Z,built=false,rotor,drop;
 const navy=0x173558,teal=0x09a9ab,red=0xfe5343,gold=0xffb421,cream=0xffefc7,plum=0x86434b;
 function locate(){
  // Use a straight stretch of shoreline. Avoid bridges, islands and existing solids.
  let winner=-Infinity;
  for(let x=-890;x<=890;x+=34){
   for(let z=750;z>100;z-=6){
    if(H(x,z-34)<.4||H(x,z-29)>1.4)continue;
    let high=-10;
    for(let u=-31;u<=31;u+=4)for(let v=-21;v<=23;v+=4)high=Math.max(high,H(x+u,z+v));
    if(high>.9)continue;
    let score=-Math.abs(x)/600-Math.abs(z-340)/240-high*.08;
    if(score<=winner)continue;
    if(BOX.some(q=>!q.inactive&&q[1]>x-32&&q[0]<x+32&&q[3]>z-33&&q[2]<z+24&&q[8]>.3))continue;
    if(COL.some(q=>!q.inactive&&Math.hypot(q[0]-x,q[1]-z)<32+q[2]))continue;
    X=x;Z=z;winner=score
   }
  }
  if(X==null){
   for(let z=735;z>=100;z-=8)for(let x=-1050;x<=1050;x+=40){
    if(H(x,z-34)<.2||H(x,z)>.1)continue;
    let high=-10;
    for(let u=-32;u<=32;u+=4)for(let v=-24;v<=24;v+=4)high=Math.max(high,H(x+u,z+v));
    if(high<.7&&!BOX.some(q=>q[1]>x-32&&q[0]<x+32&&q[3]>z-30&&q[2]<z+24)){X=x;Z=z;return}
   }
  }
 }
 function build(){
  if(built)return;
  locate();if(X==null){console.warn('SunPier: no free shore');return}
  built=true;
  const a=HarborWorld.batch(X,Z,1050),cyl=new T.CylinderGeometry(.5,.5,1,16),
   cone=new T.ConeGeometry(.5,1,14),gem=new T.DodecahedronGeometry(.5),ring=new T.TorusGeometry(.45,.05,6,28);
  const box=(c,x,y,z,w,h,d,...r)=>a.b(c,X+x,Y+y,Z+z,w,h,d,...r);
  const shape=(g,c,x,y,z,w,h,d,...r)=>a.put(g,c,X+x,Y+y,Z+z,w,h,d,...r);
  const wall=(x,y,z,w,h,d)=>HarborWorld.solid(X+x,Y+y,Z+z,w,h,d);
  const top=(x,y,z,w,d)=>HarborWorld.top(X+x,Y+y,Z+z,w,d);
  const beam=(c,x,y,z,u,v,t,r)=>a.bar(c,[X+x,Y+y,Z+z],[X+u,Y+v,Z+t],r);
  function panel(c,x,y,z,w,h,d){box(c,x,y,z,w,h,d);wall(x,y,z,w,h,d)}
  function deck(x,z,w,d,y=0){
   panel(navy,x,y-.30,z,w,.60,d);top(x,y,z,w,d);
   const count=Math.ceil(d/.65);
   for(let i=0;i<count;i++)box([0xde904f,0xe49a56,0xf0ac68,0xe9a360][i%4],x,y-.07,z-d/2+(i+.5)*d/count,w,.154,d/count-.014);
   for(let s of [-1,1])for(let t=-d/2+.5;t<d/2;t+=4){
    shape(cyl,plum,x+s*(w/2-.28),y-2,z+t,.5,4,.5);
    shape(cyl,gold,x+s*(w/2-.28),y-.47,z+t,.56,.17,.56)
   }
  }
  deck(0,0,40,30);deck(0,-24,6,18);deck(0,19,8,8);
  for(let j=0;j<10;j++){
   const y=-(j+1)*.23;
   panel(0xd89050,0,y-.11,23.5+j,5,.22,1);top(0,y,23.5+j,5,1)
  }
  function chest(x,z,y=0){spots.push(Object.assign([X+x,Z+z,Y+y],{pier:true}))}
  function shop(x,z,tint,name){
   // Open front and side door. The canopy and rooftop have independent collisions.
   for(const s of [-1,1]){
    panel(tint,x+s*5,2,z-1, .28,4,6);
    panel(cream,x+s*4.9,2,z+3.85,.32,4,.32);
    for(let i=0;i<3;i++)box(gold,x+s*4.9,.4+i*.25,z+3.85,.36,.09,.36)
   }
   panel(tint,x,2,z-4,10,4,.3);
   for(let i=-4;i<=4;i++)box(cream,x+i,2,z-3.81,.07,4,.05);
   panel(navy,x,4.1,z,10.6,.24,8.6);top(x,4.22,z,10.6,8.6);
   box(gold,x,4.24,z+4.25,10.8,.18,.18);
   for(let i=-5;i<=5;i++){
    const c=i%2?tint:cream;
    box(c,x+i,3.55,z+4.96,.99,.14,1.95,.42);
    shape(cyl,c,x+i,3.12,z+5.82,.41,.98,.41,0,0,pi/2)
   }
   a.label(name,X+x,Y+4.91,Z+3.95,7.2,1.42,'#152c54','#fff3bd');
   panel(plum,x-2,.53,z+1.25,4.2,1.06,1.25);
   box(cream,x-2,1.07,z+1.25,4.4,.08,1.34);
   for(let i=0;i<12;i++)shape(gem,[gold,red,0x8ed238][i%3],x-3.6+(i%6)*.59,1.3,z+1+Math.floor(i/6)*.5,.53,.46,.52);
   for(let j=0;j<14;j++){
    const u=x+Math.sign(x)*6.85,v=z+5.8-j*.68,h=(j+1)*4.22/14;
    box(tint,u,h/2,v,3,h,.68);box(cream,u,h-.04,v,3,.08,.7);
    wall(u,h/2,v,3,h,.68).stair=true;top(u,h,v,3,.68)
   }
   chest(x+2,z-1);chest(x,z,4.22)
  }
  shop(-10,-7,teal,'МАНГО');shop(10,-7,red,'ПРИБОЙ');
  // Rooftop crossing with an open lane beneath it.
  panel(navy,0,4.08,-7,9.5,.28,3.5);top(0,4.22,-7,9.5,3.5);
  for(let s of [-1,1]){
   box(gold,0,4.27,-7+s*1.68,9.5,.1,.16);
   for(let i=0;i<4;i++)box(cream,s*(1.15+i*.76),.026,3+i*1.15,.45,.035,1.15,0,-s*.54)
  }
  function garden(x,z){
   panel(navy,x,.42,z,3.4,.84,3.4);box(cream,x,.84,z,3.55,.15,3.55);
   shape(cyl,plum,x,3.4,z,.61,5.3,.61);wall(x,3.4,z,.58,5.3,.58);
   for(let i=0;i<10;i++){
    const t=i*pi/5;
    shape(gem,i%2?0x16ad78:0x6cc94a,x+Math.sin(t)*1.62,6.2+i%3*.34,z+Math.cos(t)*1.62,1.55,.68,4.55,.29,t);
    shape(gem,i%2?0xfc6584:0xffc438,x+Math.sin(t)*1.18,1.22,z+Math.cos(t)*1.18,.78,.86,.76)
   }
  }
  for(let s of [-1,1]){
   garden(s*16,10);garden(s*7,4);
   for(let j=0;j<3;j++){
    const x=s*(10+j*1.72),z=10;
    panel(j===1?gold:teal,x,.7,z,1.66,1.4,1.4);
    for(let k of [-1,1])box(navy,x+k*.54,.7,z+.71,.12,1.4,.055)
   }
   chest(s*10,8);
   for(let j=0;j<8;j++){
    const x=s*19.75,z=-14+j*4;
    panel(navy,x,.58,z,.26,1.16,.26);shape(cyl,gold,x,1.22,z,.39,.17,.39)
   }
   panel(cream,s*19.75,.92,0,.16,.18,28);
   for(let i=0;i<5;i++){
    let x=s*(21+i*1.8),z=3+i*.68;
    shape(gem,0x526890,x,-1,z,4.8,3.2+i*.24,4.4,0,i)
   }
  }
  chest(1.53,8);chest(0,-12);
  // A low divider to vault, or walk around on either side.
  panel(teal,0,.49,1,4,.98,.42);box(cream,0,1,1,4.1,.1,.5);
  for(let j=-3;j<=3;j++)box(gold,j*.53,.51,1.22,.19,.63,.05,0,0,-.45);
  // Roof springboard. Uses the same take-off and landing code as the island pads.
  shape(cyl,navy,0,4.32,-7,3.4,.21,3.4);
  shape(ring,0x39ffff,0,4.46,-7,3.28,3.28,1.4,pi/2);
  for(let s of [-1,1])box(0x55ffff,s*.42,4.44,-7,.26,.04,1.28,0,-s*.78);
  PADS.push([X,Z-7,Y+4.22,35]);
  // Striped lighthouse with a rotating four-point navigational star.
  deck(25,-8,10,12);wall(25,7,-8,5.6,14,5.6);
  for(let j=0;j<7;j++)shape(cyl,j%2?cream:red,25,1+j*2,-8,7-j*.34,2,7-j*.34);
  shape(cyl,navy,25,14,-8,7,.56,7);shape(cyl,0xffdf63,25,15.6,-8,4,3,4);
  for(let j=0;j<8;j++)shape(cyl,navy,25+2*Math.cos(j*pi/4),15.6,-8+2*Math.sin(j*pi/4),.18,3,.18);
  shape(cone,teal,25,18,-8,7.5,2.6,7.5);
  rotor=new T.Group();rotor.position.set(X+25,Y+21,Z-8);sc.add(rotor);
  const m=new T.MeshBasicMaterial({color:0xffdb40}),geo=new T.OctahedronGeometry(1);
  for(let i=0;i<2;i++){const q=new T.Mesh(geo,m);q.scale.set(.54,2,.54);q.rotation.z=i*pi/2;rotor.add(q)}
  shape(ring,gold,25,21,-8,5,5,5);
  for(const s of [-1,1])panel(navy,s*8,3.5,12,.27,7,.27);
  for(let j=0;j<24;j++){
   const u=j/24,v=(j+1)/24,x=u*16-8,h=7-1.4*Math.sin(u*pi);
   beam(navy,x,h,12,v*16-8,7-1.4*Math.sin(v*pi),12,.055);
   shape(cone,[gold,red,teal,cream][j%4],x+.28,h-.44,12,.66,.88,.15,0,0,pi)
  }
  a.done();FrontierWorld.invalidate();
 }
 function jump(){
  if(!riding||paused||!built||Battle.ended||Battle.watching||document.hidden||window.Intermission?.held||document.getElementById('mm').classList.contains('big'))return;
  jumpBus();diveAge=99;yaw=0;pitch=.43;
  pl.position.set(X,Y+8,Z+13);safe.set(X,Y+.05,Z+13);pl.rotation.y=pi;hvx=hvz=0;vy=-7;
  openGlide();drop.hidden=true;say('Солнечный пирс · рынок и маяк')
 }
 function reset(){
  build();if(!built)return;
  if(!drop){
   drop=document.createElement('button');drop.id='pierJump';
   drop.innerHTML='<b>СОЛНЕЧНЫЙ ПИРС</b><span>J · Высадиться у рынка</span>';
   document.body.append(drop);drop.onclick=jump;
   window.addEventListener('keydown',e=>{if(!/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)&&e.code==='KeyJ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)jump()})
  }
  drop.hidden=false
 }
 function frame(p,dt){
  if(!built||!drop)return;
  drop.hidden=!riding||paused||Battle.ended||Battle.watching;
  rotor.visible=Math.hypot(p.x-X,p.z-Z)<500;
  if(rotor.visible&&!paused)rotor.rotation.y+=dt*1.6
 }
 function map(c,tc,big){
  if(!built||!big)return;
  const [u,v]=tc(X,Z);c.save();c.translate(u,v);c.fillStyle='#ffbf28';c.strokeStyle='#122748';c.lineWidth=3;
  c.beginPath();c.arc(0,0,6,0,pi*2);c.fill();c.stroke();c.font='bold 13px sans-serif';c.textAlign='center';
  c.strokeText('Солнечный пирс',0,-10);c.fillText('Солнечный пирс',0,-10);c.restore()
 }
 return {jump,reset,frame,map,spots,build,inside:p=>built&&Math.abs(p.x-X)<32&&Math.abs(p.z-Z)<29}
})();
