// Rise 1.7. Footprints are fixed so terrain, navigation and loot use the same layout.
const Landmarks=(()=>{
 const T=THREE,sites=[],games=[],cells=new Map(),ambient=[],active=new Set(),none=[];
 const iron=0x374663,ink=0x20324b,honey=0xffb738,white=0xffefcf,wood=0x935336,red=0xed4353,cyan=0x52eaff,green=0x55ffac;
 const paints=[
 [0xee4838,0xfaf6d9,0x2470a4],[0x24a6ad,0xfdb839,0x634aaa],[0x8940b2,0xffbb55,0x395287],
 [0xfc9537,0x86eaff,0x514160],[0xe54d67,0x76eaca,0x2857a3],[0x4781ce,0xf9c159,0x503760],
 [0x1bac8b,0xffe166,0x2a5971],[0xec6f32,0x94e1fe,0x55539e],[0x84be53,0xffefd5,0x375981],
 [0xc9587b,0x55fddd,0x54498b],[0x8178df,0xffdc63,0x4a458a],[0x2e9fbd,0xffca57,0x344680]];
 const plots=[
 ['rocket','Космодром «Искра»',198,-591,98,82,12.2],
 ['city','Квартал облаков',-891,231,94,82,13],
 ['fleet','Флот над бухтой',-339,597,88,78,20],
 ['pit','Карьер гигантов',987,-225,84,80,20],
 ['arena','Стадион «Комета»',585,435,90,82,21],
 ['castle','Часовая цитадель',657,591,78,64,10],
 ['rocket','Пусковой полигон',-222,696,76,64,6.1],
 ['city','Неоновая миля',304,441,82,62,10],
 ['fleet','Верфь муссонов',412,-696,76,64,6],
 ['pit','Кобальтовая жила',-710,-334,76,62,13.7],
 ['arena','Кубок заката',-405,432,76,64,8.9],
 ['castle','Бастион прилива',124,447,74,64,8],
 ['port','Вокзал восхода',315,-228],['port','Сиреневый причал',444,102],['port','Аэропочта',162,147],
 ['port','Солнечный перрон',132,-291],['port','Врата мастерских',270,-96],['port','Площадь ветра',-36,-57],
 ['depot','Тир на мысе',447,-27],['market','Фруктовый ряд',60,225],['depot','Скалистое депо',-399,15],
 ['market','Пёстрые лавки',321,-15],['market','Горный базар',-243,216],['depot','Тир высотников',-51,-234],
 ['air','Небесная дуга',-158,-114],['air','Звёздный мост',32,-165],['air','Летучий сад',176,19],
 ['air','Верхний рейд',317,87],['air','Облачная гавань',-304,158],['air','Штормовой узел',-348,-97],
 ['arbor', 'Сады ливня', 549, 603, 128, 112, 6],
 ['resort', 'Отель «Северное сияние»', -903, -357, 106, 88, 7],
 ['works', 'Депо «Полярная стрела»', -669, -489, 116, 94, 8],
 ['airwave', 'Башня эфира', 555, -440, 100, 86, 6],
 ['mill', 'Пихтовый двор', 459, -87, 40, 34, 3.6],
 ['diner', 'Кафе «Искра»', 108, -414, 40, 34, 10.9],
 ['watch', 'Дозорная роща', -105, 54, 40, 34, 5.1],
 ['mill', 'Речная пилорама', 138, -42, 40, 34, 14.7],
 ['diner', 'Пикник на холме', 159, 189, 40, 34, 19.3],
 ['watch', 'Лесной кордон', 408, -135, 40, 34, 6.9],
 ['mill', 'Склад у тропы', 282, 228, 40, 34, 8.6],
 ['diner', 'Закусочная «Клён»', -348, -201, 40, 34, 15],
 ['watch', 'Высота 09', 225, -57, 40, 34, 7.7],
 ['mill', 'Сосновый стан', 108, -246, 40, 34, 16],
 ['diner', 'Кафе «Поворот»', -465, -12, 40, 34, 5.1],
 ['watch', 'Вышка заката', -375, 57, 40, 34, 21]];
 const key=(x,z)=>Math.floor(x/64)+64*Math.floor(z/64),local=(x,z)=>cells.get(key(x,z))||none;
 plots.forEach(([kind,name,x,z,w=36,d=32,h],i)=>{
  const air=kind==='air',small=i>=12&&i<24||i>=34;
  if(air){w=78;d=60}
  const [A,B,C]=paints[i%12],s={kind,name,x,z,w,d,h,A,B,C,air,small,i,finish:({arbor:1,resort:0,works:1,airwave:2,diner:1,mill:0,watch:3,castle:1,pit:1,fleet:0,market:0,rocket:3,arena:3})[kind]??2,
   extra:true,wild:i>=30,v:i<12?+(i>=6):i%6,tint:'#'+B.toString(16).padStart(6,'0'),rails:[],actions:[],spots:[],checks:[],n:0,entry:air?13:small?14:i>=30?d*.5-4:27};
  sites.push(s);
  for(let u=Math.floor((x-w/2-22)/64);u<=Math.floor((x+w/2+22)/64);u++)
   for(let v=Math.floor((z-d/2-22)/64);v<=Math.floor((z+d/2+22)/64);v++){
    const k=u+v*64;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)
   }
 });
 function reserved(x,z,r=0){
  for(const s of local(x,z))if(!s.air&&Math.abs(x-s.x)<s.w/2+1+r&&Math.abs(z-s.z)<s.d/2+1+r)return true;
  return false
 }
 function grade(g,nx,nz,step){
  for(const s of sites){
   if(s.air)continue;
   const u=(s.x+1200)/step,v=(s.z+810)/step;
   let h=s.h;
   if(h===undefined){
    let sum=0,n=0;
    for(let j=-5;j<=5;j++)for(let i=-6;i<=6;i++){sum+=g[Math.round(u+i)+Math.round(v+j)*(nx+1)];n++}
    h=sum/n
   }
   s.y=h+.17;
   const margin=s.small?10:19;
   for(let j=Math.floor(v-(s.d/2+margin)/step);j<=Math.ceil(v+(s.d/2+margin)/step);j++)
    for(let i=Math.floor(u-(s.w/2+margin)/step);i<=Math.ceil(u+(s.w/2+margin)/step);i++){
     const x=Math.abs((i-u)*step),z=Math.abs((j-v)*step),k=i+j*(nx+1),delta=Math.max(x-s.w/2,z-s.d/2);
     if(delta>=margin)continue;
     let f=Math.min(1,(margin-delta)/(margin-2.9));
     if(delta>3&&typeof Trails!=='undefined'){
      const rd=Trails.distance(i*step-1200,j*step-810);
      if(rd<11){
       const a=s.accessPath;
       if(s.exits?!s.exits.some(([x,z])=>Math.hypot(x-(i*step-1200),z-(j*step-810))<=margin+4):!a||Math.hypot(a[0][0]-(i*step-1200),a[0][1]-(j*step-810))>margin+4)f*=Math.min(1,Math.max(0,(rd-5)/6))
      }
     }
     g[k]+=(h-g[k])*f*f*(3-2*f);
     if(s.kind==='pit'&&x<18.1&&z<27)g[k]=h-Math.min(10.7,.79*(27-z))
    }
  }
  if(typeof Trails!=='undefined'&&Trails.routes)smoothExits(g,nx,nz,step);
 }
 // Stitch both verges to the finished plazas after the last terrain pass.
 // Keep the dry foundations and protected crossings pinned.
 function smoothExits(g,nx,nz,step){
  const pitch=nx+1,cells=new Map();
  for(const path of Trails.routes||[])if(path.forest){
   for(const [x,z] of path.pts){
    const u=Math.round((x+1200)/step),v=Math.round((z+810)/step);
    for(let i=u-4;i<=u+4;i++)for(let j=v-4;j<=v+4;j++){
     const a=i*step-1200,b=j*step-810,r=(a-x)**2+(b-z)**2,k=i+j*pitch;
     if(r>160||g[k]<.8||cells.has(k)&&cells.get(k)<=r)continue;
     cells.set(k,r)
    }
   }
  }
  // Upper and lower grade envelopes. Sweep the road cells in scanline
  // order, so a change can travel the whole length of a hill in one pass.
  if(!cells.size)return;
  const keys=Int32Array.from(cells.keys()).sort(),lo=g.slice(),hi=g.slice();
  const margin=new Float32Array(g.length),offsets=[1,pitch,pitch-1,pitch+1];
  for(const k of keys){
   const x=k%pitch*step-1200,z=(k/pitch|0)*step-810;
   if(!Crossroads.reserved(x,z,2.1)&&!Regions.reserved(x,z))
    margin[k]=Math.min(1,(161-cells.get(k))/92)
  }
  for(let n=0;n<10;n++){
   const dir=n%2?-1:1;
   for(let i=0;i<keys.length;i++){
    const k=keys[dir===1?i:keys.length-1-i];
    if(!margin[k])continue;
    for(let j=0;j<4;j++){
     const m=k+offsets[j]*dir;
     if(!margin[m])continue;
     const limit=(.25+.49*(1-Math.min(margin[k],margin[m])))*step*(j>1?1.414:1);
     if(lo[m]>lo[k]+limit)lo[m]=lo[k]+limit;
     if(hi[m]<hi[k]-limit)hi[m]=hi[k]-limit
    }
   }
  }
  for(const k of keys)g[k]+=(.5*(lo[k]+hi[k])-g[k])*margin[k]
  // The ramps must also meet immovable plaza corners. Constrain the short
  // transition zone without changing any protected cell.
  const mask=new Float32Array(g.length),seams=[];
  for(const k of keys){
   mask[k]=Math.min(1,(161-cells.get(k))/92);
   for(const off of offsets){
    const m=k+off;if(!cells.has(m))continue;
    const a=margin[k],b=margin[m];
    if(a+b===0)continue;
    const d=Math.min(mask[k],(161-cells.get(m))/92);
    const limit=(.26+.54*(1-d))*step*(off===pitch+1||off===pitch-1?1.414:1);
    seams.push(k,m,limit,a*.9/(a+b),b*.9/(a+b))
   }
  }
  for(let n=0;n<40;n++){
   let drift=0;
   for(let j=0;j<seams.length;j+=5){
    const i=n%2?j:seams.length-5-j,k=seams[i],m=seams[i+1],dh=g[m]-g[k];
    const excess=Math.abs(dh)-seams[i+2];if(excess<.001)continue;
    drift=Math.max(drift,excess);
    const f=dh<0?-excess:excess;g[k]+=f*seams[i+3];g[m]-=f*seams[i+4]
   }
   if(drift<.003)break
  }
 }
 function paint(a,c){
  for(const [m,i] of a.lights.parts){m.setColorAt(i,tmpColor.set(c));m.instanceColor.needsUpdate=true}
 }
 const tmpColor=new T.Color(),unit=new T.Object3D();
 let built=false,airborne=false,time=0,cool=0,scanning=null;
 function construct(s,K){
  const {b,lit,shell,solid,slab,collision,stash,stairs,bridge,stack,track,crate,label,girder:bar,awning,crystal,geo,part,world,flat,bright}=K;
  const {kind,v,y:Y,A,B,C,w:W,d:D}=s;
  const sides=[-1,1],steel=0x637995;
  const tube=(c,x,y,z,w,h,d=w,rx=0,rz=0,core=false)=>part(geo.round,c,x,y,z,w,h,d,rx,0,rz,null,core?s.root:s.near);
  const hoop=(c,x,y,z,d,hor=false,q=null)=>part(geo.ring,c,x,y,z,d,d,d*.81,hor?Math.PI/2:0,0,0,q,s.near,bright);
  const roof=(c,x,y,z,w,h)=>part(geo.roof,c,x,y,z,w,h,w,0,0,0,null,s.root);
  function rig(x,y,z,pieces,parent=s.root,mat=flat){
   const m=new T.InstancedMesh(geo.cube,mat,pieces.length);
   pieces.forEach(([c,u,t,r,w,h,d,angle=0,rx=0,ry=0],i)=>{
    unit.position.set(u,t,r);unit.rotation.set(rx,ry,angle);unit.scale.set(w,h,d);unit.updateMatrix();
    m.setMatrixAt(i,unit.matrix);m.setColorAt(i,tmpColor.set(c))
   });
   m.position.copy(world(x,y,z));InstanceBounds.register(m);parent.add(m);return m
  }
  function flight(x,z,y,to,top,w=4,c=steel){
   stairs(x,y,z,Math.sign(to-z),w,Math.abs(z-to),top-y,Math.ceil((top-y)/.42),c);
   s.checks.push([x,z,y,to,top,w])
  }
  function action(type,x,y,z,text,more={},color=honey){
   const a={type,p:world(x,y,z),s,text,lights:{parts:[]},color,...more};s.actions.push(a);return a
  }
  function panel(type,x,y,z,text,more={},color=honey){
   const a=action(type,x,y,z+.84,text,more,color);
   solid(ink,x,y+.66,z,1.42,1.32,.76);
   b(steel,x,y+1.35,z,1.66,.31,.89);
   lit(color,x,y+1.48,z+.08,1.27,.1,.65,a.lights);
   lit(color,x,y+.82,z+.395,.94,.54,.03,a.lights);
   for(const t of sides)b(white,x+t*.63,y+.72,z+.4,.095,1.12,.04);
   hoop(color,x,y+2.23,z,.91,false,a.lights);
   return a
  }
  function disk(type,x,y,z,text,more={},color=cyan){
   const a=action(type,x,y,z,text,more,color);
   tube(ink,x,y+.032,z,3,.08);hoop(color,x,y+.105,z,2.8,true,a.lights);
   for(const u of sides)lit(color,x+u*.39,y+.093,z,.98,.036,.31,a.lights,0,0);
   return a
  }
  function launch(x,y,z,power=22){
   disk('launch',x,y,z,'Взлететь на потоке',{power},green);
   for(let j=0;j<3;j++)for(const k of sides)lit(green,x+k*.36,y+.42+j*.44,z-.98,.94,.125,.105,null,-k*.52)
  }
  function radar(x,y,z){
   panel('scan',x,y,z,'Найти сундуки рядом',{},cyan);
   const m=rig(x,y+2.54,z,[[white,0,0,0,1.74,.19,.3],[cyan,0,0,0,.28,.29,1.63],[cyan,.85,.16,0,.2,.45,.3]],s.near);
   ambient.push({m,s,axis:'y',rate:1.7})
  }
  function portal(x,y,z,to){
   const dest=sites[to];
   disk('warp',x,y,z,'Перейти · '+dest.name,{dest},B);
   for(const k of sides){
    solid(C,x+2.25*k,y+2.05,z,.53,4.1,.75);lit(B,x+2.25*k,y+2.74,z+.42,.24,1.9,.13);
    shell(A,x+1.85*k,y+4.13,z,1.48,.62,.83,null,-.56*k)
   }
   shell(ink,x,y+4.57,z,3.08,.53,.81);
   label('ПЕРЕХОД',x,y+4.6,z+.48,4.75,1.17);
   const m=rig(x,y+2.62,z,[[B,0,0,0,.71,.71,.71,.785],[white,0,.07,.37,.26,.26,.06,.785]],s.near,bright);
   ambient.push({m,s,axis:'y',rate:2})
  }
  function store(x,y,z,word,c){
   slab(c,x,y+4.54,z,12,9,.47);
   solid(steel,x,y+2.04,z-4.28,12,4.1,.32,103);
   for(const k of sides){
    solid(white,x+k*5.73,y+2.08,z-1,.42,4.17,6,80,'wood');
    solid(wood,x+k*5.65,y+2.07,z+4.05,.43,4.15,.44,55,'wood');
    solid(wood,x+k*3.91,y+.58,z+2.87,3.52,1.16,1);
    for(let j=-1;j<=1;j++)tube([red,0x7bcc47,honey][j+1],x+k*3.91+j*.84,y+1.44,z+2.87,.76,.61)
   }
   shell(c,x,y+4.43,z+4.51,12.37,1.06,.31);awning(x,y+3.82,z+4.53,12,c);
   label(word,x,y+4.7,z+4.71,6,1.42);
   stash(x-3,y,z-1.75);stash(x+3,y,z-1.75);stash(x,y+4.54,z)
  }
  // The shutter shares one moving collider with the inside and outside faces.
  function vault(x,y,z){
   for(const k of sides){
    solid(C,x+k*8.79,y+2.76,z-5.49,.42,5.52,11);
    solid(C,x+k*5.9,y+2.76,z,6.2,5.52,.51);
    shell(A,x+k*3.11,y+2.55,z+.29,.6,5.12,.32);
    for(let i=0;i<4;i++)lit(B,x+k*3.11,y+.69+i*1.25,z+.49,.28,.79,.12);
    for(let i=0;i<3;i++)stash(x+k*4.7,y,z-2.45-3*i)
   }
   solid(C,x,y+2.76,z-10.8,18,5.52,.4);
   slab(iron,x,y+5.87,z-5.46,18.35,11.5,.39);
   shell(A,x,y+5.44,z+.29,18.35,.48,.6);label('ХРАНИЛИЩЕ',x,y+5.51,z+.65,7.6,1.48);
   const pieces=[[iron,0,2.74,0,5.6,5.48,.42]];
   for(let i=0;i<8;i++)pieces.push([i%2?steel:ink,0,.34+i*.68,.214,5.58,.52,.07]);
   for(const k of sides)pieces.push([honey,k*.62,2.85,.32,1.95,.4,.15,-k*.65]);
   const m=rig(x,y,z,pieces),q=collision(x,y+2.74,z,5.6,5.48,.48);
   s.gate={s,m,q,home:m.position.y,h:5.5,t:0,open:false,clear:false};
   s.prize=world(x,y,z+1.6);
   s.gate.spots=s.spots.slice(-6);
   for(const pos of s.gate.spots)Object.defineProperty(pos,"door",{value:s.gate})
  }
  function targets(x,y,z,offset){
   for(let i=-1;i<=1;i++){
    const u=x+i*offset,h=y+(i===0?2.28:1.88);
    const a=action('target',u,y,z+1.04,'Зажечь мишень',{objective:true},red);
    solid(iron,u,y+.57,z,.42,1.17,.38);
    const q=collision(u,h,z,2.25,2.3,.52,0,'metal');q.landmarkTarget=a;
    tube(white,u,h,z,2.42,.42,2.42,Math.PI/2);
    hoop(red,u,h,z+.24,2.16,false,a.lights);hoop(red,u,h,z-.25,2.16,false,a.lights);
    for(const k of sides)lit(red,u,h,z+.245*k,.68,.69,.1,a.lights,.785)
   }
   s.hint='Попади в три мишени или включи их вблизи'
  }
  function pennant(x,y,z,h,c){
   tube(white,x,y+h/2,z,.17,h);
   for(let i=0;i<6;i++)b(i===1?white:c,x+.35+i*.63,y+h-1+Math.sin(i*.98)*.19,z,.66,1.7-i*.11,.12)
  }
  function crosswalk(x,z,w,d){
   for(let j=-3;j<=3;j++)b(white,x+w*j/7,.039,z,w*.088,.06,d)
  }
  function avenue(w,d){
   b(iron,0,.007,0,w,.033,d);
   for(const k of sides)b(honey,k*(w/2-.35),.04,0,.17,.03,d);
   for(let i=-d/2+2;i<d/2;i+=3.5)b(white,0,.046,i,.18,.037,1.9);
   for(const k of sides)crosswalk(0,k*(d/2-6),w-2,2.3)
  }
  function tower(x,z,h,c){
   for(const i of sides)for(const k of sides)shell(c,x+i*1.39,h/2,z+k*1.39,.37,h,.37);
   for(let j=0;j<h-.5;j+=4){
    const top=Math.min(h,j+4);
    shell(ink,x,j+.15,z,3.54,.3,3.54);
    for(const k of sides){
     bar(c,[x-1.37,j,z+1.37*k],[x+1.37,top,z+1.37*k],.22);
     bar(c,[x+1.37*k,j,z-1.37],[x+1.37*k,top,z+1.37],.22)
    }
   }
   collision(x,h/2,z,3.08,h,3.08);slab(ink,x,h,z,4.4,4.4,.39)
  }
  if(s.wild){
   Canopy.construct(s,{...K,flight,rig,panel,disk,launch,radar,store,vault,pennant,tube,hoop,roof,ambient});
   s.goals=s.actions.filter(a=>a.objective);return
  }
  if(!s.air&&kind!=='pit'){
   slab(kind==='fleet'?0xb07b53:kind==='castle'?0x9d909a:kind==='arena'?0x448c68:0x8595a5,0,0,0,W,D,.57);
   for(const k of sides)for(const u of sides){
    const px=k*(W*.5-1.1),pz=u*(D*.5-1.1);
    b(B,px-3.52*k,.021,pz,7.49,.046,.35);b(B,px,.02,pz-3.52*u,.35,.04,7.49);
    pennant(px,0,pz,s.small?4.9:7.6,A)
   }
  }
  if(kind==='city'){
   const N=v?7:9,low=v?5:3;
   avenue(14,D);
   stack(-23,-16,N,0xbce3ec,A,'ОТЕЛЬ');stack(23,-16,4,0xecce9b,C,'ОФИС');
   stack(-23,16,3,0xe9a78c,C,'АРКАДА');stack(23,16,low,0xb4eee0,A,'РАДИО');
   for(const k of sides){
    bridge(23*k,10,0,4,16,B);
    bridge(0,10,16*k,30,4,C);
    for(let i=-1;i<=1;i++){
     const z=i*14;
     solid(white,10.84*k,.45,z,3,.9,5.38);
     for(let j=-1;j<=1;j++)part(geo.rock,j?0x418c75:0x72ae59,10.84*k,1.13,z+j*1.58,2.58,2.07,2.35);
     if(i)stash(10.75*k,0,z+i*4.55)
    }
    stash(0,10,16*k);stash(23*k,10,0);
    for(const i of sides){
     const x=35*k,z=i*12;
     solid(C,x,3,z,.42,6,.42);
     b(iron,x-k*1.14,6,z,2.7,.24,.38);lit(white,x-k*1.85,5.91,z,1.1,.22,.39);
     crate(x,0,z+3.8,2.31,wood)
    }
   }
   label('НА КРЫШУ',0,9.5,18.18,6,1.3);
   track([[-22.8,N*5+.53,-15],[-12,N*5+4,-8],[2,32,2],[14,low*5+6,11],[23,low*5+.53,16]],B);
   track([[-22,15.53,16],[-12,21,7],[10,26,-6],[23,20.53,-16]],A);
   // Overhead track starts at street level, away from the skybridges.
   track([[-10,.46,25],[-12,7,23],[-15,15,21],[-19.9,15.49,18]],cyan);
   launch(-25.6,N*5,-11.3,24);radar(12,0,23);
   for(const k of sides){
    tube(C,-26+k*1.5,5*N+4.67,-21,.46,9.3);
    lit(B,-26+k*1.5,5*N+9.31,-21,.65,.76,.65)
   }
   shell(ink,-26,N*5+6.5,-21,10,3.3,.43);label('ОТЕЛЬ',-26,N*5+6.5,-20.74,9.42,2.94);
   vault(0,0,12-D/2);
   // The route crosses both roofs but never forces a rail ride.
   for(const [x,y,z] of [[-20,15,12],[20,20,-13.5],[-20,5*N,-17.7]]){
    panel('relay',x,y,z,'Подключить ретранслятор',{objective:true},cyan);
    for(const k of sides){
     b(C,x+1.14*k,y+1.89,z-.16,.1,3.78,.18);
     lit(B,x+1.14*k,y+3.95,z-.16,.22,.68,.22)
    }
   }
   s.hint='Включи три ретранслятора на крышах'
  }
  if(kind==='rocket'){
   const H0=v?29:35;
   stack(-25,-15,v?2:4,0xdbebed,A,'ОФИС');
   store(24,0,-18,'МАСТЕРСКАЯ',A);store(24,0,11,'КАФЕ',C);
   vault(0,0,-17);
   for(const k of sides){
    tower(k*9,-2,H0-6,A);
    for(let i=0;i<3;i++){
     shell(C,7.2*k,6.2+i*8,-2,3.6,.55,1.04);lit(B,7.2*k,6.57+i*8,-1.43,3.6,.16,.14);
     crate(k*(15+i*3.3),0,22,2.55,k>0?A:C)
    }
    stash(9*k,H0-6,-2);stash(k*10.2,0,10);
    for(let j=-2;j<=2;j++)b(honey,6.6*k,.028,13.4+j*1.77,.5,.051,1.06)
   }
   bridge(0,H0-6,-6.5,21,3.74,C);
   // Landings line up with the gantry, without a rail across the end of the path.
   for(const k of sides)slab(steel,k*9,H0-6,-4.27,3.6,1.62);
   track([[-23,(v?10:20)+.54,-16],[-18,H0-2,-15],[-12,H0-2,-10],[-8,H0-5.52,-6.5]],cyan);
   tower(-25,13,9,C);bridge(-25,9,18,4,5.8,A);flight(-25,29,0,20.9,9,4);
   stash(-25,9,13);launch(-19,0,6);
   tube(iron,0,.044,0,13.4,.11);hoop(white,0,.128,0,12.7,true);
   const hull=[[white,0,12,0,5,18,5],[A,0,7,0,5.22,1.65,5.22],[A,0,19.7,0,5.16,2.22,5.16],
    [ink,0,14.5,2.55,2.09,2.33,.4,.79],[cyan,0,14.5,2.79,1.47,1.57,.18,.79],[iron,0,2.02,0,4,2.65,4]];
   for(let j=0;j<9;j++)hull.push([j<2?white:A,0,21+j*.83,0,5-j*.54,.87,5-j*.54]);
   for(const k of sides){
    hull.push([C,k*3.64,7.56,0,2.43,12.8,2.43],[B,k*3.64,13.74,0,2.5,1.46,2.55],[A,k*4.37,4,0,1.64,7.2,1.5,k*.35],
     [iron,k*3.6,.94,0,2.12,1.81,2.12],[white,k*3.64,14.93,0,1.64,1.03,1.65]);
    for(let j=0;j<5;j++)hull.push([B,k*3.62,5.13+j*1.21,1.24,.94,.5,.14])
   }
   const m=rig(0,0,0,hull),trail=rig(0,0,0,[[honey,0,-4,0,3,10,3],[white,0,-2,0,3.4,6,3.4],[red,0,-9,0,1.9,6,1.9],[B,-3.6,-2,0,1.34,6,1.34],[B,3.6,-2,0,1.34,6,1.34]],s.root,bright);
   trail.visible=false;
   const far=rig(0,0,0,hull.slice(0,16),s.far);
   s.rocket={s,m,trail,far,home:Y,t:0,clear:false,boxes:[collision(0,12,0,5,24,5),...sides.map(k=>collision(k*3.78,7,0,2.6,14,2.53))]};
   for(const k of sides)panel('start',k*5,0,9,'Включить зажигание',{objective:true},A);
   label('ПУСК',0,H0-6.4,-4.53,6.2,1.56);radar(14,0,-9);
   s.hint='Включи оба пульта у ракеты, чтобы открыть хранилище'
  }
  if(kind==='pit'){
   // Two open cuts join below ground. The side strips cover the interpolation fringe.
   slab(iron,0,-9,0,30,22,.5);
   for(const k of sides){
    slab(0xaf7959,k*(W/4+7.5),0,0,W/2-15,D,.5);
    slab(steel,0,0,k*(D/4+13),30,D/2-26,.52);
    for(const t of sides)slab(iron,k*9.5,0,t*18.5,11,15,.65);
    solid(C,k*15,-4.8,0,.67,10,52);
    for(const t of sides)solid(iron,4.27*t,-4.72,k*18.5,.53,9.4,15);
    flight(0,k*11,-9,k*26,0,8);
    for(let j=0;j<8;j++){
     const z=k*(12+j*1.85);
     for(const u of sides)b(j%2?honey:ink,4.68*u,.03,z,.92,.07,1.81);
    }
    for(let j=-2;j<=2;j++){
     solid(wood,k*13.9,-4.42,j*4.8,.72,9,.66);
     b(iron,k*13.9,-2.07,j*4.8,.79,.45,.81);
     for(let i=0;i<3;i++)b(i===1?A:wood,k*14.64,-7.33+i*2.8,j*4.8,.27,2.6,4.6)
    }
    for(const t of sides){
     stash(10.8*k,-9,6.5*t);stash(8.5*k,0,t*19);
     crate(k*5.6,-9,t*8,1.86);
     crystal(11*k,-9,3.13*t,v?cyan:0xff983e,1.25);
     solid(C,11*k,-8.43,3.13*t,2.2,1.14,2.2,62)
    }
    panel('drill',k*9,-9,0,'Запустить бур',{objective:true},B);
    // Wheels are animated only when close to the player.
    const spokes=[];
    for(let i=0;i<8;i++)spokes.push([A,0,0,0,.26,8,.46,i*Math.PI/8]);
    spokes.push([B,0,0,0,1.56,1.56,.88,.78]);
    const m=rig(k*9,-4.61,-1,spokes,s.near);
    hoop(B,9*k,-4.61,-1,9);
    ambient.push({m,s,axis:'z',rate:k*.67});
    for(const t of sides)b(iron,k*9+t*2.89,-6.14,-1,.25,5.7,.45);
    tower(19*k,3,k<0?26:17,A);
    shell(A,12*k,k<0?25:16,3,23,2,2.73);
    for(let j=0;j<8;j++)bar(ink,[k*(j*2.74+1),k<0?24:15,4.39],[k*(j*2.74+3.62),k<0?26:17,4.39],.22);
    tube(ink,k*3.7,k<0?20:12,3,.14,k<0?8:6);
    shell(honey,k*3.7,k<0?16:9,3,2.42,2.22,2.42);
    stash(19*k,k<0?26:17,3);
    label('СПУСК',k*9,1.47,12,4,1,-1);label('СПУСК',k*9,1.47,12,4,1);
    for(const u of sides)b(iron,k*9+1.7*u,.7,12,.16,1.55,.16)
   }
   vault(25,0,-16);store(-26,0,-16,'МАСТЕРСКАЯ',A);
   stack(-26,18,2,0xdbc9aa,A,'ОФИС');
   for(const k of sides)for(let j=-3;j<=3;j++){
    b(wood,k*5,-8.95,j*2.71,3,.1,.43);
    if(!j)for(const u of sides)b(steel,k*5+u,-8.88,0,.14,.15,19)
   }
   track([[-24,10.51,17],[-22,26.25,12],[-19,26.49,3]],B);
   track([[19,17.49,3],[23,19,9],[27,6,17],[26,.46,23]],cyan);
   launch(-19,0,-7,29);radar(20,0,17);
   s.hint='Включи два бура на дне карьера'
  }
  if(kind==='arena'){
   for(let i=-4;i<=4;i++)b(i%2?0x52a65d:0x459953,0,.012,i*4.25,33,.041,4.25);
   for(const k of sides){
    b(white,k*16,.051,0,.17,.061,38);b(white,0,.051,k*18.8,32,.061,.19);
    for(let j=0;j<13;j++){
     const x=k*(17.78+j*1.17),y=(j+1)*.433;
     slab(j%4===0?white:(j%4===2?A:C),x,y,0,1.17,39,y+.21,true);
     if(j%2)for(let i=-7;i<=7;i++)if(i%4)b(i%3===0?B:A,x+.22*k,y+.23,i*2.38,.63,.44,1.73)
    }
    slab(C,k*33.4,5.63,0,3.09,39,.55);
    for(const t of sides){
     tower(31*k,t*23,19,C);
     shell(ink,31*k,19.43,t*23,7.56,3.39,1.32);
     for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)lit(white,31*k+1.38*i,18.77+j*1.46,t*23-.68*t,1.04,1.02,.13);
     stash(k*33.26,5.63,11*t);stash(k*8,0,t>0?22:-16)
    }
    for(const t of [-15,-7,7,15]){
     solid(C,33*k,9.4,t,.43,7.54,.5);
     bar(A,[33*k,10.6,t],[24*k,13.43,t],.29)
    }
    for(let j=-4;j<=4;j++)shell(j%2?A:white,k*29,13.25,j*4.28,11,.36,4.25,null,-.1*k);
    store(19*k,0,25,k>0?'КАФЕ':'РЫНОК',k>0?A:C);
    launch(19*k,0,-24);
    for(const u of sides)solid(white,k*5,2.19,u*17,.35,4.38,.35);
    solid(white,0,4.38,k*17,10.37,.37,.37)
   }
   b(white,0,.049,0,32,.05,.17);hoop(white,0,.09,0,10,true);
   vault(0,0,-19);targets(0,0,-9,10.8);
   // The mascot ball is an optional shortcut, not an additional condition for loot.
   const ball=new T.Group(),ballG=new T.IcosahedronGeometry(1.11,1);
   const colors=[],point=ballG.attributes.position;
   for(let i=0;i<point.count;i+=3){
    tmpColor.set(i%12===9?C:i%15===0?B:white);
    for(let j=0;j<3;j++)colors.push(tmpColor.r,tmpColor.g,tmpColor.b)
   }
   ballG.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   ball.add(new T.Mesh(ballG,new T.MeshLambertMaterial({vertexColors:true})));
   const shadow=new T.Mesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x123e3a,transparent:true,opacity:.42,depthWrite:false}));
   shadow.rotation.x=-Math.PI/2;
   s.near.add(ball,shadow);
   const kick=action('kick',0,0,0,'Ударить по мячу');
   const game={s,ball,shadow,kick,vel:new T.Vector3(),last:-10};
   s.game=game;games.push(game);centre(game);
   s.hint='Зажги мишени. Гол заменит одно попадание';
   for(const k of sides){
    for(let j=0;j<7;j++)b(j%2?A:white,(j-3)*1.45,4.38,k*17,1.46,.44,.44);
    for(let j=0;j<5;j++)for(const i of sides)b(j%2?A:white,i*5,.45+j*.87,k*17,.41,.84,.41)
   }
   for(const k of sides)shell(iron,k*6.7,9,-26,.73,7,.73);
   shell(ink,0,13,-26,19.74,6.83,1.36);
   label('КОМЕТА',0,14.44,-25.28,11.92,3);
   for(const [i,a] of s.actions.filter(a=>a.objective).entries())lit(red,(i-1)*5,11.61,-25.23,3.95,1.07,.12,a.lights);
   radar(-11,0,26)
  }
  if(kind==='castle'){
   vault(0,0,-17);
   const towerCol=v?0x85c5cc:0xd4c9bc;
   for(const k of sides)for(const t of sides){
    const x=k*25,z=t*19;
    stack(x,z,t<0?4:2,towerCol,C,'ОФИС');
    const y=t<0?20:10;
    for(let j=-2;j<=2;j++)for(const u of sides){
     shell(C,x+j*3,y+.56,z+u*7.7,1.88,1.16,.83);
     shell(C,x+u*7.7,y+.56,z+j*3,.8,1.17,1.8)
    }
    if(t<0){
     for(const i of sides)for(const j of sides)solid(C,x+2.92*i,y+3,z+2.55*j,.43,6,.43);
     roof(A,x,y+9,z,16,8);tube(B,x,y+14,z,.4,3);
     pennant(x,y+14,z,4,B)
    }else pennant(x-3,y,z-3,6.5,A)
   }
   for(const k of sides){
    bridge(25*k,10,0,4,22,C);
    bridge(16.86*k,10,-19,1.04,3.63,C);
    slab(C,k*13,10,-19,8,4);
    for(let j=-3;j<=3;j++)shell(C,k*16,3.2,j*2.5,1.8,6.4,2.25);
    solid(C,k*16,3.2,0,1.75,6.4,17.12);
    for(let j=-2;j<=2;j++){
     shell(towerCol,k*16,6.89,j*3.6,2.24,1.16,2);
     b(A,k*16,5.86,j*3.6,2.31,.28,2.46)
    }
    stash(k*25,10,0);stash(k*13,10,-19);
    pennant(12*k,0,16,7,A);crate(13*k,0,10,2.23);stash(13*k,0,4.5)
   }
   slab(C,0,10,-19,18.04,4);
   solid(towerCol,0,16.7,-24,10,21.66,5);
   for(const k of sides){
    shell(A,4.86*k,16.81,-21.5,.78,21.74,.87);
    lit(B,4.86*k,16.81,-21.06,.24,21.77,.12)
   }
   roof(C,0,33.34,-23.26,17.74,12);tube(B,0,40,-23,.36,3.88);
   tube(ink,0,21,-21,9.32,1.28,9.32,Math.PI/2);hoop(B,0,21,-20.32,9.1);
   for(let j=0;j<12;j++)b(white,3.38*Math.cos(j*Math.PI/6),21+3.38*Math.sin(j*Math.PI/6),-20.31,.63,.23,.16,null,j*Math.PI/6);
   for(const n of [0,1]){
    const m=rig(0,21,-20.15+n*.14,[[n?B:white,0,n?1.04:1.37,0,n?.49:.23,n?2.35:3,.095]],s.near,bright);
    ambient.push({m,s,axis:'z',rate:n?-.12:-.72})
   }
   s.order=v?[2,0,1]:[0,2,1];
   for(let j=0;j<3;j++){
    const x=(j-1)*10,z=j===1?13:-4;
    panel('rune',x,0,z,'Зажечь знак '+(j+1),{objective:true,index:j},B);
    for(let i=0;i<=j;i++)lit(B,x+(i-j*.5)*.52,3.43,z,.31,1.17,.21);
    const n=s.order[j];
    for(let i=0;i<=n;i++)lit(B,(j-1)*3+(i-n*.5)*.54,13.81,-21.39,.31,1.52,.31)
   }
   s.hint='Порядок знаков под часами  ·  '+s.order.map(i=>i+1).join(' → ');
   launch(10,0,22);radar(-10,0,22);
   track([[-23,10.51,19],[-14,18,10],[13,21,-4],[24,20.52,-16]],B)
  }
  if(kind==='fleet'){
   // A walkable two-storey hull suspended between the loading quays.
   const beam=18;
   slab(wood,0,12,0,beam,41,.68);
   for(let i=0;i<5;i++)shell(i===1?B:i%2?wood:C,0,11.14-i*.85,0,beam-.48-i*2,.89,40-i*2.57);
   collision(0,9.44,0,14,4.29,34);
   for(let j=0;j<3;j++){
    slab(wood,0,12,21.82+j*2.61,15-j*4,2.67,.52);
    shell(C,0,10.9,21.82+j*2.61,14-j*4,1.8,2.64)
   }
   bar(B,[0,11.23,21],[0,16.46,32],.49,.49,true);
   for(const k of sides){
    for(let j=-8;j<=8;j++){
     const z=j*2.35;
     if(Math.abs(z)>2.5&&Math.abs(z)<17)b(B,8.84*k,10.29,z,.29,.75,.76,null,.785);
     if(Math.abs(z)>2.5)b(B,k*8.81,12.46,z,.19,1.1,.16)
    }
    for(const t of sides){
     solid(B,8.84*k,12.54,t*11.7,.24,.23,16);
     tower(24*k,14*t,12,C);stash(24*k,12,14*t);
     bar(ink,[8.44*k,11.88,14*t],[24*k,11.93,14*t],.25);
     bar(ink,[8.44*k,10.88,14*t],[24*k,7,14*t],.17);
     stash(k*6,12,t*10);stash(k*4.4,0,13*t);
     crate(k*13,0,t*18,3.49,A);
     for(let j=0;j<3;j++)crate(k*(20+3*j),0,20*t,2.69,j===1?C:wood)
    }
    slab(C,24*k,12,0,6,24);
    bridge(15*k,12,0,12,4,wood);
    panel('bell',k*5,12,k*15,'Ударить в колокол',{objective:true},B);
    for(const t of sides)b(wood,k*5+t*1.5,13.73,15*k,.26,3.46,.25);
    b(B,k*5,15.35,k*15,3.4,.25,.51);
    roof(B,k*5,14.57,15*k,1.49,1.24);
    track([[31*k,.4,25],[32*k,7,19],[32*k,15,7],[24*k,12.5,0]],B);
    launch(23*k,0,0,24)
   }
   for(let j=-1;j<=1;j++){
    const z=j*12,h=j===0?28:19,u=j===0?25:19;
    solid(wood,0,12+h/2,z,.79,h,.79);
    tube(honey,0,11.8+h,z,3.15,.7);
    pennant(0,12+h,z,3.4,A);
    for(let i=0;i<2;i++){
     const y=12+h-1.32-i*7.56,w=u-i*2;
     shell(wood,0,y,z,w+.85,.31,.34);
     // Curved topsails, individual hems, narrow coloured stripes.
     for(let r=0;r<8;r++){
      const a=r/8*Math.PI,d=(r+1)/8*Math.PI;
      const dz=1.94*(Math.sin(d)-Math.sin(a)),sy=.82;
      const width=w-(r-3.5)**2*.11;
      shell(r===0||r===7?B:i===0?A:white,0,y-(r+.5)*sy,z+1.94*Math.sin((a+d)*.5),width,Math.hypot(sy,dz)+.02,.16,null,0,-Math.atan2(dz,sy));
      for(const k of sides)b(i===0?white:A,k*width*.37,y-(r+.5)*sy,z+1.94*Math.sin((a+d)*.5)+.11,1.23,Math.hypot(sy,dz)+.025,.1,null,0,-Math.atan2(dz,sy))
     }
    }
    for(const k of sides)bar(ink,[0,11.92+h,z],[8.6*k,12.6,z+4],.11);
    hoop(B,0,12+h-4.8,z+2.14,4.28)
   }
   vault(0,0,-18);store(-24,0,-25,'ДОКИ',C);
   radar(12,0,8);
   s.hint='Позвони в колокола на носу и корме корабля'
  }
  if(kind==='market'){
   for(const k of sides){
    store(8.63*k,0,-8,k<0?'ПЕКАРНЯ':'РЫНОК',k<0?A:C);
    store(8.63*k,0,5,k>0?'КАФЕ':'СЫР',k>0?A:C);
    bridge(8.63*k,4.54,-1.5,3.2,4,B);
    for(let j=-2;j<=2;j++){
     const z=j*5.13;
     solid(wood,17.56*k,4.35,z,.31,8.7,.31);
     bar(B,[17.56*k,8.68,z],[0,11.34,z],.14)
    }
    for(let j=-3;j<=3;j++)shell(j%2?white:A,k*8.1,9.75,j*3.6,16.6,.31,3.57,null,-k*.176);
    flight(15.88*k,12,0,3.7,4.54,2.55,wood);
    slab(wood,15.88*k,4.54,2.49,2.72,2.63)
   }
   bridge(0,4.54,-8,5.27,3.2,B);radar(0,0,-10);
   launch(0,0,13,23);
   s.hint='Лестницы ведут на крыши лавок. В центре есть сканер'
  }
  if(kind==='depot'){
   vault(0,0,-4);targets(0,0,3,8.3);
   for(const k of sides){
    flight(k*11,1,0,-9,5.87,3.94);
    slab(iron,k*11,5.87,-11.11,4.3,4.33);
    stash(k*5,5.87,-10);
    for(let j=0;j<3;j++)crate(14.6*k,0,2+j*3.21,2.7,j%2?C:wood);
    tower(k*14,11,8,C);
    bar(A,[k*14,8,11],[0,12,11],.48,.65,true);
    shell(A,14*k,8.31,0,.41,.53,22.1)
   }
   shell(ink,0,11.6,11,9.2,2.56,.52);label('ТИР',0,11.58,11.34,8.9,2.13);
   for(let j=0;j<3;j++)lit(B,0,.039,8.3+j*1.22,4+j*1.62,.074,.2);
  }
  if(kind==='port'){
   const f=v%2?3:2;
   stack(-8,-5,f,0xffd495,A,v%3?'ПОЧТА':'РАДИО');
   tower(11,-9,5*f,C);
   bridge(4.51,5*f,-9,9.4,3.03,B);
   portal(8,0,4,24+v);
   radar(-5,0,7);
   for(const k of sides)crate(14,0,k*5,2.7,A);
   stash(5,0,-9);stash(11,5*f,-9);
   launch(11,0,-2,24);
   for(let j=0;j<3;j++)hoop(B,11,5*f+3.5+j*1.14,-9,6-j*1.1,true);
   s.hint='Светящаяся арка ведёт на небесную станцию'
  }
  if(s.air){
   // The original floating observatory remains the centre of this station.
   for(const k of sides){
    const x=k*28;
    slab(C,x,0,13,19.22,18,.73);slab(white,x,0,-11,18,17,.65);
    bridge(x,0,1,5.8,7,B);
    bridge(13*k,0,13,11,4.67,steel);
    for(let j=0;j<3;j++){
     shell(j===1?B:C,x,-1.55-j*1.43,13,16-j*2.7,1.47,15-j*2.7);
     shell(j===1?B:C,x,-1.55-j*1.43,-11,15-j*2.7,1.47,14-j*2.7)
    }
    tube(C,x,-6.44,13,5,3);hoop(cyan,x,-7.87,13,6,true);
    portal(x,0,12,v+(k>0?6:0));
    store(x,0,-13,k>0?'СТАНЦИЯ':'КАФЕ',k>0?A:C);
    for(const t of sides)stash(x+5*t,0,17);
    pennant(x+7*k,0,5,6,B);
    track([[x,4.98,-10],[(x*.77),10,-16],[12*k,7,-20],[5*k,.44,-19]],B)
   }
   slab(C,0,0,13,15,13,.54);
   slab(C,0,0,-18,21,23,.66);
   for(const k of sides)bridge(k*14.75,0,-14,8.5,3.75,B);
   for(const k of sides)portal(k*6,0,-25,24+(v+(k>0?1:5))%6);
   portal(0,0,17,12+v);
   radar(0,0,-15);launch(4.67,0,10);
   stash(0,0,-23);stash(-5,0,10);
   s.hint='Боковые арки ведут к большим районам, дальние — к соседним станциям'
  }
  if(s.i<12)portal(-5,0,s.entry+(kind==="pit"?1:0),24+s.i%6);
  if(!s.air&&!s.small){
   function hedge(x,z,w=8){
    solid(white,x,.41,z,w,.82,2.85);
    b(wood,x,.88,z,w-.22,.15,2.61);
    for(let j=0;j<5;j++){
     const px=x+(j-2)*w*.17;
     part(geo.rock,[0x50893d,0x60b663,0x3b9872][(j+s.i)%3],px,1.17,z,w*.31,1.82+.47*Math.sin(j*9),2.42);
     for(let i=0;i<3;i++)part(geo.jewel,[white,A,honey][i],px+i*.43-.4,1.88+.17*Math.cos(i+j),z+.4*Math.sin(i*4),.46,.68,.47)
    }
   }
   function container(x,z,c,high=false){
    const n=high?2:1;
    for(let j=0;j<n;j++){
     const y=j*3.22;
     if(j)slab(iron,x,y,z,7.62,4.22,.21);
     for(const k of sides){
      const ch=solid(c,x+3.69*k,y+1.51,z,.23,3.02,4.19,85,'metal').chunk;
      for(let i=-3;i<=3;i++)b(iron,x+3.83*k,y+1.51,z+i*.56,.06,2.96,.14,ch);
      for(const t of sides)b(B,x+3.69*k,y+1.51,z+t*2.1,.24,3.01,.14,ch)
     }
     const ch=solid(c,x,y+1.51,z-2,7.2,3.02,.21,78,'metal').chunk;
     for(let i=-6;i<=6;i++)b(ink,x+i*.54,y+1.51,z-2.14,.125,3.01,.09,ch);
     if(j)stash(x,y,z)
    }
    slab(c,x,n*3.22,z,7.81,4.31,.22);
    b(B,x,n*3.22-.09,z+2.19,7.64,.22,.12);
    stash(x,0,z)
   }
   function stall(x,z,c){
    solid(wood,x,.52,z,5.2,1.04,2.32);
    for(const t of sides){
     b(C,x+t*2.39,1.88,z,.18,3.83,.18);
     for(let i=0;i<4;i++)tube(i%2?red:honey,x+t*(.27+i*.53),1.26,z,.45,.48)
    }
    for(let j=0;j<6;j++)b(j%2?white:c,x+j-2.5,3.53,z,1,.29,3.89,null,0,.15)
   }
   for(const k of sides){
    if(kind==='rocket'){
     container(14*k,-D/2+4.47,A,k===1&&!v);
     if(!v){
      container(36*k,29,C,k===1);
      for(let j=0;j<3;j++)b(white,k*38,.021,2+j*5,14,.044,.24);
      hedge(36*k,-8)
     }
     hedge(13*k,27);crate(31*k,0,-4,2.26);
    }else if(kind==='city'){
     if(!v)for(const t of sides){hedge(k*24,t*32,14);stall(k*12,t*33,t>0?A:C)}
     for(const t of sides){
      const z=t*25;
      b(white,k*23,.04,z,4,.045,1);
      for(let i=0;i<3;i++)b(B,k*(35+i*1.3),.045,z,1,.048,3.52)
     }
     for(const t of sides)container(35.67*k,t*4.69,t>0?A:C);
    }else if(kind==='pit'){
     container(10*k,27.69,A);
     for(let j=0;j<3;j++)crate((k<0?-33:32),0,j*4.2-5,2.62,k>0?A:C);
     if(!v)container(k*29,-32,C,true);
     for(let j=0;j<4;j++)b(honey,18.16*k,.059,11+j*2.13,4.5,.092,.4);
    }else if(kind==='fleet'){
     container(15*k,-25,C);
     for(let j=0;j<4;j++)b(white,k*26,.049,-6+j*3,8,.076,.3);
     if(!v){hedge(26*k,33,16);stall(k*35,4,B)}
     for(const t of sides){tube(honey,15*k,1.045,t*7,1.73,2.09);collision(15*k,1.045,t*7,1.67,2.09,1.67)}
    }else if(kind==='castle'){
     hedge(7.33*k,3.81,6.42);
     stall(k*11,-12,A);
     for(let j=0;j<8;j++){
      const z=-11+4.9*j;
      b(C,k*4,.027,z,.4,.06,3.85);
      b(B,k*3.7,.03,z,.1,.063,3.75)
     }
     for(const t of sides)crate(k*28,0,6*t,2.6,C);
    }else if(kind==='arena'){
     container(24*k,-26,A);
     if(!v){hedge(14*k,-35,16);hedge(24*k,34,16);stall(k*35,-13,C)}
     for(let j=0;j<3;j++)b(white,k*(8+j*2),.052,27,1,.075,4.6)
    }
   }
  }
  s.goals=s.actions.filter(a=>a.objective);
 }
 function build(make){
  if(built)return;built=true;
  for(const s of sites){
   if(s.air)s.y=Math.max(72,H(s.x,s.z)+37)+1.29;
   make(s)
  }
 }
 function view(camera){
  const p=camera.position,range=DrawRanges.buildings||435;
  const detail=(55+55*DrawRanges.distance)*(camera.fov<49?1.45:1);
  for(const s of sites){
   const d=(s.x-p.x)**2+(s.z-p.z)**2+Math.max(0,Math.abs(s.y-p.y)-30)**2;
   const r=s.small?26:s.wild?Math.ceil(Math.hypot(s.w,s.d)*.5):53;
   const present=d<(range+r+(s.root.visible||s.far.visible?12:0))**2;
   s.near.visible=s.root.visible=present&&d<(detail+r+(s.root.visible?16:0))**2;
   s.far.visible=present&&!s.root.visible
  }
 }
 function locked(c){return !!c?.door&&!c.door.clear}
 const mark=new T.Vector3(),destination=new T.Vector3();
 function here(p){
  for(const s of local(p.x,p.z)){
   if(Math.abs(p.x-s.x)<=s.w/2+2&&Math.abs(p.z-s.z)<=s.d/2+2&&p.y>s.y-(s.kind==='pit'?12:3)&&p.y<s.y+59)return s
  }
 }
 function action(p){
  if(time<cool)return null;
  let d=2.54**2,found=null;
  for(const s of local(p.x,p.z))for(const a of s.actions){
   if(a.done||Math.abs(p.y-a.p.y)>1.3)continue;
   const r=p.distanceToSquared(a.p);if(r>=d)continue;
   if(typeof FieldLoot!=='undefined'&&!FieldLoot.line(p,a.p.x,a.p.y,a.p.z))continue;
   found=a;d=r
  }
  return found
 }
 function placeFree(p){
  for(const q of FrontierWorld.boxNear(p.x,p.z)){
   if(q.inactive||(q.chunk&&!q[5])||p.y>=q[8]-.055||p.y+1.81<=q[7])continue;
   if(p.x>q[0]-.38&&p.x<q[1]+.38&&p.z>q[2]-.38&&p.z<q[3]+.38)return false
  }
  for(const q of FrontierWorld.circleNear(p.x,p.z)){
   if(!q.inactive&&p.y<q.hi&&p.y+1.81>q.lo&&(p.x-q[0])**2+(p.z-q[1])**2<(q[2]+.39)**2)return false
  }
  return true
 }
 function land(s){
  for(const [u,v] of [[0,0],[1.9,0],[-1.9,0],[0,-2.1],[2.8,-2],[0,2.35]]){
   const x=s.x+u,z=s.z+s.entry+v;
   if(Math.abs(Hs(x,z,s.y)-s.y)>.1)continue;
   if(placeFree(destination.set(x,s.y+.05,z)))return destination
  }
  return null
 }
 function release(g){
  if(g.open)return;
  g.open=true;g.s.unlockedAt=time;active.add(g);
  say('Открывается хранилище · 6 сундуков');snd('bell',.58);
  burst(g.m.position.x,g.home+1.18,g.m.position.z+1,honey,15)
 }
 function strike(a){
  if(!a||a.done||a.type!=='target')return;
  trigger(a)
 }
 function trigger(a){
  if(a.done)return;
  const s=a.s,goals=s.goals;
  if(s.order&&s.order[goals.filter(t=>t.done).length]!==a.index){
   for(const t of goals){t.done=false;paint(t,t.color)}
   say('Попробуй в порядке '+s.order.map(i=>i+1).join(' → '));snd('hit_wood',.22);return
  }
  a.done=true;if(s.wild)Canopy.activate(a);paint(a,green);burst(a.p.x,a.p.y+1.52,a.p.z,green,10);
  snd(a.type==='bell'?'bell':'pickup',.47);
  const count=goals.filter(t=>t.done).length;
  if(count!==goals.length){say(({sluice:'Фонтаны',steam:'Котлы',signal:'Передатчики',start:'Зажигание',drill:'Буры',bell:'Колокола',target:'Мишени',relay:'Антенны',rune:'Знаки'})[a.type]+' · '+count+' / '+goals.length);return}
  if(s.rocket){say('Зажигание! Старт через секунду');active.add(s.rocket);snd('launch',.56)}
  else release(s.gate)
 }
 function use(a,p){
  if(!a||a.done||time<cool||p.distanceToSquared(a.p)>2.54**2)return;
  cool=time+.34;
  if(a.objective){Travel.interact();trigger(a);return}
  if(a.type==='saw'||a.type==='snack'){if(a.type==='snack'&&hp>=100){say('Здоровье полное');return}Canopy.supply(a);paint(a,green);return}
  if(a.type==='lift'){Canopy.board(a,p);return}
  if(a.type==='kick'){
   const g=a.s.game;
   g.last=time;g.moving=true;g.back=0;
   g.vel.set(-Math.sin(yaw)*21,6.55,-Math.cos(yaw)*21);
   Travel.interact();snd('hit_wood',.45);
   burst(g.ball.position.x,g.ball.position.y,g.ball.position.z,honey,6);
   return
  }
  if(a.type==='warp'){
   const q=land(a.dest);
   if(!q){say('Выход перекрыт');return}
   burst(p.x,p.y+1,p.z,cyan,10);
   Travel.stopSlide();closeGlide();airborne=false;vy=jb=hvx=hvz=coy=0;
   p.copy(q);safe.copy(q);yaw=0;pitch=.25;prog=0;near=nl=null;
   burst(p.x,p.y+1,p.z,honey,15);snd('zipline',.56);say(a.dest.name);cool=time+.77;
   const ui=document.getElementById('helm');
   if(ui&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    ui.animate?.([{boxShadow:'inset 0 0 17vmin 5vmin #80f9ffcd'},{boxShadow:'inset 0 0 2vmin 0 #80f9ff00'}],{duration:540});
   return
  }
  if(a.type==='launch'){
   Travel.stopSlide();closeGlide();glideFolded=false;fallPoseBlend=0;skyd=1;diveAge=99;vy=a.power;hvx=hvz=jb=0;airborne=true;
   burst(p.x,p.y+.34,p.z,green,9);snd('launch',.5);say(typeof touchUI!=='undefined'&&touchUI?'Прыжок · Раскрыть дельтаплан':'Пробел · Раскрыть дельтаплан');return
  }
  if(a.type==='scan'){
   Travel.interact();
   const hits=nearChests(p.x,p.z,90).filter(c=>!c.open&&!locked(c)&&c.g.position.distanceToSquared(p)<=8100);
   hits.sort((a,b)=>p.distanceToSquared(a.g.position)-p.distanceToSquared(b.g.position));
   scanning={at:time,origin:p.clone(),hits:hits.slice(0,16)};
   say(hits.length?'Сундуки на карте · 20 секунд':'В радиусе 90 м всё собрано');snd('pickup',.5)
  }
 }
 function touchGround(){const launched=airborne;airborne=false;return launched}
 function centre(g){
  const {s,vel,ball,kick,shadow}=g;
  kick.done=false;vel.set(0,0,0);kick.p.set(s.x,s.y,s.z);
  ball.position.copy(kick.p);ball.position.y+=1.18;
  shadow.position.copy(kick.p);shadow.position.y+=.135;shadow.scale.setScalar(1);
  g.scored=false;g.back=0;g.moving=false;g.last=-10
 }
 function playBall(g,dt){
  if(!g.moving)return;
  if(g.back){if(time>=g.back)centre(g);return}
  const {s,ball,shadow,kick,vel}=g,p=ball.position,base=s.y+1.18;
  if(time-g.last>11){centre(g);return}
  const count=Math.max(1,Math.ceil(dt*60)),d=dt/count;
  for(let j=0;j<count;j++){
   const vx=vel.x*d,vz=vel.z*d;
   vel.y-=19*d;p.addScaledVector(vel,d);
   ball.rotation.z-=vx*.86;ball.rotation.x+=vz*.86;
   const x=p.x-s.x,z=p.z-s.z;
   if(p.y<=base){
    p.y=base;vel.y=vel.y< -1.7?vel.y*-.55:0;
    const f=Math.exp(-1.68*d);vel.x*=f;vel.z*=f
   }
   const goal=Math.abs(x)<3.81&&p.y-s.y<3.14;
   if(goal&&Math.abs(z)>=17){
    g.back=time+1.55;g.kick.done=true;
    if(s.root.visible){
     for(let i=-1;i<=1;i++)burst(p.x+i*2,p.y+1,p.z,i?cyan:honey,9);
     snd('bell',.54)
    }
    const left=s.goals.find(t=>!t.done);
    if(!g.scored&&left&&!s.gameGoal){
     s.gameGoal=g.scored=true;
     strike(left);
     if(!s.gate.open)say('Гол! Зажжена ещё одна мишень')
    }else if(s.root.visible)say('Гол!');
    break
   }
   if(Math.abs(x)>15.52){vel.x=-vel.x*.81;p.x=s.x+Math.sign(x)*15.5}
   if(!goal&&Math.abs(z)>15.65){vel.z=-vel.z*.76;p.z=s.z+Math.sign(z)*15.62}
   // Bounce off targets and placed walls. Never traverse a closed storage room.
   for(const q of FrontierWorld.boxNear(p.x,p.z)){
    if(!q.landmarkTarget&&!q[11]||q.inactive||p.y+1<q[7]||p.y-1>q[8])continue;
    const a=p.x-Math.max(q[0],Math.min(p.x,q[1])),b=p.z-Math.max(q[2],Math.min(p.z,q[3]));
    const r=a*a+b*b,approach=a*vel.x+b*vel.z;
    if(r<1.17&&r>.0001&&approach<0){
     const k=1.77*approach/r;vel.x-=k*a;vel.z-=k*b
    }
   }
  }
  kick.p.set(p.x,s.y,p.z);shadow.position.copy(kick.p);shadow.position.y+=.135;
  shadow.scale.setScalar(Math.max(.47,1-(p.y-base)*.22));
  kick.done=!!g.back||p.y>base+1.15
 }
 function remove(q){
  FrontierWorld.detachBox(q);BOT_NAV.ready=false
 }
 function step(p,dt,onFoot){
  time+=dt;Canopy.step(dt,time);
  for(const g of games)if(g.moving)playBall(g,dt);
  for(const it of ambient)if(it.s.near.visible)it.m.rotation[it.axis]=time*it.rate;
  for(const e of active){
   const t=e.t+=dt;
   if(e.trail){
    if(t<1)continue;
    if(!e.clear){
     e.clear=true;
     for(const q of e.boxes)remove(q);
     if(e.s.root.visible)burst(e.s.x,e.home+1,e.s.z,honey,24);
     release(e.s.gate)
    }
    const dy=(t-1)**2*15;
    e.m.position.y=e.far.position.y=e.trail.position.y=e.home+dy;
    e.trail.visible=true;e.trail.scale.y=.8+Math.sin(t*34)*.15;
    if(t>=4.8){e.m.visible=e.trail.visible=e.far.visible=false;active.delete(e)}
   }else{
    const f=Math.min(1,t/1.12);
    // Retract the shutter into the header, never clip through the roof.
    const rise=f*f*(3-2*f);e.m.scale.y=1-rise;e.m.position.y=e.q[7]=e.home+5.48*rise;e.q[8]=e.home+5.48;
    if(f===1){e.clear=true;remove(e.q);e.m.visible=false;active.delete(e)}
   }
  }
  if(scanning&&time-scanning.at>20)scanning=null;
  updateHint(onFoot?here(p):null,p)
 }
 function reset(){
  Canopy.reset();cool=time=0;scanning=null;airborne=false;active.clear();
  for(const s of sites){
   if(s.game){centre(s.game);s.gameGoal=false}
   for(const a of s.actions)if(a.done){a.done=false;paint(a,a.color)}
   const g=s.gate;
   if(g){
    if(g.clear&&!BOX.includes(g.q))BOX.push(g.q);
    g.open=g.clear=false;g.t=0;g.m.scale.y=1;g.m.visible=true;g.m.position.y=g.q[7]=g.home;g.q[8]=g.home+5.48
   }
   const e=s.rocket;
   if(e){
    if(e.clear)for(const q of e.boxes)if(!BOX.includes(q))BOX.push(q);
    e.m.visible=e.far.visible=true;e.trail.visible=false;e.clear=false;e.t=0;
    e.m.position.y=e.far.position.y=e.trail.position.y=e.home
   }
   s.visited=undefined;s.claimed=false
  }
  FrontierWorld.invalidateBoxes();BOT_NAV.ready=false;
  if(hint)hint.hidden=true;current=null
 }
 let hint=null,current=null,refresh=0;
 function updateHint(s,p){
  if(!hint)hint=document.getElementById?.('districtTask');
  if(!hint)return;
  if(current===s&&(!s||refresh>time))return;
  current=s;refresh=time+.16;
  if(!s){hint.hidden=true;return}
  if(s.visited==null)s.visited=time;
  if(s.gate?.clear&&p.z<s.prize.z-1.9&&p.z>s.prize.z-12.55&&Math.abs(p.x-s.prize.x)<8.6&&Math.abs(p.y-s.y)<3)s.claimed=true;
  const left=s.goals.filter(t=>!t.done);
  let title,caption;
  if(left.length){
   let a=s.order?left.find(t=>t.index===s.order[s.goals.length-left.length]):left.sort((a,b)=>a.p.distanceToSquared(p)-b.p.distanceToSquared(p))[0];
   mark.copy(a.p);
   const levels=mark.y-p.y>3?' ↑':mark.y-p.y< -3?' ↓':'';
   title='Хранилище  ·  '+(s.goals.length-left.length)+' / '+s.goals.length;
   if(a.direction)title=a.direction+'  ·  '+(s.goals.length-left.length)+' / '+s.goals.length;
   caption=(s.gameGoal?'Попади в оставшиеся мишени':s.hint)+'  ·  '+Math.round(mark.distanceTo(p))+' м'+levels
  }else if(s.gate?.open&&!s.claimed&&time-s.unlockedAt<80){
   mark.copy(s.prize);title='Хранилище открыто';
   caption='Вход  ·  '+Math.round(mark.distanceTo(p))+' м'+(p.y<s.y-3?' ↑':p.y>s.y+3?' ↓':'')
  }else if(scanning){
   const hit=scanning.hits.find(c=>!c.open);
   if(hit){
    mark.copy(hit.g.position);title='Сканер  ·  '+Math.ceil(20+scanning.at-time)+' с';
    caption='Сундук  ·  '+Math.round(mark.distanceTo(p))+' м'+(mark.y>p.y+2?' ↑':mark.y<p.y-2?' ↓':'')
   }
  }else if(!s.gate&&time-s.visited<9){title=s.name;caption=s.hint}
  if(!title){hint.hidden=true;return}
  const child=hint.firstElementChild,next=hint.lastElementChild;
  if(child.textContent!==title)child.textContent=title;
  if(next.textContent!==caption)next.textContent=caption;
  hint.hidden=false
 }
 function map(c,tc,big,p){
  c.save();
  for(const s of sites){
   const [x,y]=tc(s.x,s.z);if(tc.outside(x,y))continue;
   const r=big?s.small?3.5:6:s.small?3.3:4.2;
   c.beginPath();
   if(s.air){c.moveTo(x,y-r-2);c.lineTo(x+r,y+r);c.lineTo(x-r,y+r);c.closePath()}
   else if(s.small)c.rect(x-r,y-r,2*r,2*r);
   else c.arc(x,y,r,0,Math.PI*2);
   c.lineWidth=2;c.strokeStyle='#062243';c.fillStyle=s.air?'#71f7ff':s.small?'#fff2b4':'#ffc547';c.stroke();c.fill();
   if(big&&(SeaChart.detail||!s.small&&!s.air||Math.hypot(p.x-s.x,p.z-s.z)<120))islandLabel(c,s.name,x,y,s.air?'#a4ffff':'#ffe071',s.small||s.air)
  }
  if(!big&&current){
   const s=current,goals=s.goals;
   const dot=(p,col,r)=>{
    const [x,y]=tc(p.x,p.z);
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle='#122747';c.lineWidth=2.2;c.stroke();c.fillStyle=col;c.fill()
   };
   if(s.gate?.open&&!s.claimed)dot(s.prize,'#53ffac',6);
   else for(const a of goals)if(!a.done)dot(a.p,s.order&&a.index!==s.order[goals.filter(t=>t.done).length]?'#fffbd1':'#ff8751',4+Math.sin(time*5)*.8);
   for(const a of s.actions){
    if(a.type==='warp')dot(a.p,'#73f5ff',3.2);
    if(a.type==='lift'&&Math.abs(a.p.y-p.y)<2.1){
     const [u,v]=tc(a.p.x,a.p.z),k=a.down?-1:1;
     c.beginPath();c.moveTo(u-3.5,v+2*k);c.lineTo(u,v-3*k);c.lineTo(u+3.5,v+2*k);
     c.strokeStyle='#062243';c.lineWidth=4;c.stroke();c.strokeStyle='#92fcff';c.lineWidth=2;c.stroke()
    }
   }
  }
  if(scanning){
   const [x,y]=tc(scanning.origin.x,scanning.origin.z);
   const r=tc(scanning.origin.x+90,scanning.origin.z)[0]-x;
   c.beginPath();c.arc(x,y,r*Math.min(1,(time-scanning.at)*.74),0,Math.PI*2);c.strokeStyle='#63fff8';c.lineWidth=1.6;c.stroke();
   for(const h of scanning.hits)if(!h.open){
    const [a,b]=tc(h.g.position.x,h.g.position.z);c.fillStyle='#f9c43d';c.strokeStyle='#2f1c20';c.lineWidth=1.8;
    c.fillRect(a-3,b-3,6,6);c.strokeRect(a-3,b-3,6,6)
   }
  }
  c.restore()
 }
 return {sites,local,reserved,grade,build,construct,view,here,action,step,reset,use,land,map,strike,locked,touchGround}
})();
