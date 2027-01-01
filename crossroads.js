// Crossroads • authored settlements on the existing mainland. One metre per unit.
const Crossroads=(()=>{
 const T=THREE,sites=[],byName=new Map(),byId=new Map(),cells=new Map();
 const plans=[
  ['sky',[[26,'Башни Авроры'],[7,'Квартал турбин'],[4,'Лунная аркада']]],
  ['mine',[[5,'Медные штольни'],[19,'Рубиновый забой'],[25,'Копи прилива']]],
  ['bank',[[9,'Полярный архив'],[41,'Банк миражей'],[27,'Тайник разведки']]],
  ['farm',[[13,'Двор ветряков'],[10,'Северная сыроварня'],[31,'Вишнёвая мельница']]],
  ['ruin',[[28,'Сады двух солнц'],[15,'Врата затмения'],[14,'Обители мха']]],
  ['dock',[[45,'Крановая верфь'],[37,'Сухие доки'],[44,'Терминал Искра']]]
 ];
 const tints={sky:'#65eeff',mine:'#ffac63',bank:'#ffdc62',farm:'#aafa85',ruin:'#db95ff',dock:'#ff8585'};
 const key=(x,z)=>Math.floor(x/64)+64*Math.floor(z/64);
 function nameSites(){
  if(sites.length)return;
  for(const [kind,items] of plans)items.forEach(([id,name],v)=>{
   const spot=FrontierTerrain.sites[id],x=spot[1],z=spot[2];
   spot[0]=name;
   const s={x,z,name,id,kind,v,underground:kind==='mine'||kind==='bank',rails:[],n:0};
   sites.push(s);byName.set(name,s);byId.set(id,s);
   for(let a=Math.floor((x-40)/64);a<=Math.floor((x+40)/64);a++)
    for(let b=Math.floor((z-40)/64);b<=Math.floor((z+40)/64);b++){
     const k=a+64*b;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s)
    }
  })
 }
 const empty=[];
 function reserved(x,z,r=0){
  if(typeof Landmarks!=="undefined"&&Landmarks.reserved(x,z,r))return true;
  for(const s of cells.get(key(x,z))||empty)
   if(Math.abs(x-s.x)<23+r&&Math.abs(z-s.z)<23+r)return true;
  return false
 }
 // Dig the tunnels into the actual height data, before rendering or collision indexing.
 // The stone apron conceals the entire interpolation fringe. Surface roads stay intact.
 function grade(g,nx,nz,step){
  for(const s of sites){
   const u=(s.x+1200)/step,v=(s.z+810)/step,k=Math.round(u)+Math.round(v)*(nx+1);
   const h=g[k];s.y=h+.16;
   for(let b=Math.floor(v)-10;b<=Math.ceil(v)+10;b++)for(let a=Math.floor(u)-10;a<=Math.ceil(u)+10;a++){
    const x=Math.abs((a-u)*step),z=Math.abs((b-v)*step),i=b*(nx+1)+a;
    const w=Math.max(0,Math.min(1,(29-Math.max(x,z))/5));
    g[i]+=(h-g[i])*w*w*(3-2*w);
    if(s.underground&&((x<=15.1&&z<=12.1)||(x<=7.6&&z<=21.1))){
     g[i]=h-Math.max(0,6.9-.733*Math.max(0,z-11.12))
    }
   }
  }
 }
 const navy=0x243550,iron=0x405571,rim=0xffedc9,amber=0xffb331,red=0xe34e45,
  mint=0x50f6d3,ice=0x83e6ff,walnut=0x84513e,coal=0x352e44,steel=0x69869d;
 const geo={},o=new T.Object3D(),white=new T.Color(),axis=new T.Vector3(0,1,0);
 let flat,bright,signs,done=false;
 const atlas=new Map();
 // All lettering and pictograms share one atlas. Only the exposed front is drawn.
 function lettering(){
  const c=document.createElement('canvas');c.width=2048;c.height=2048;
  const a=c.getContext('2d');
  const words=['НА КРЫШУ','АРКАДА','ОТЕЛЬ','КАФЕ','ШТОЛЬНЯ','АРХИВ','ОХРАНА','МЕЛЬНИЦА','ПЕКАРНЯ',
   'ОБА ЗНАКА','ДОКИ','ВЫХОД','ЭКСПРЕСС','МАСТЕРСКАЯ','СЕЙФ','СПУСК','А1','Б2','В3','04',
   'СЕВЕР','ХРУСТАЛЬ','ГРУЗЫ','САД','К ЗНАКАМ','СТАНЦИЯ','ОФИС','МЕТРО','РЫНОК','СЫР','РАДИО','ПОЧТА','ПЕРЕХОД','ХРАНИЛИЩЕ','ПУСК','КОМЕТА','ТИР','САДЫ ЛИВНЯ','ЛИФТ','КАССА','РЕСЕПШЕН','ПЕРРОН','ДЕПО','В ЭФИРЕ','АНТЕННА','СТУДИЯ','ЛЕСОПИЛКА','ДОЗОР','НАВЕРХ','НАСОС','БОЙЛЕР','ФОНТАН','РОЩА','СТРЕЛА','СИЯНИЕ','ГАЛЕРЕЯ','БИЛЕТЫ','КОФЕ','ЭФИР'];
  words.forEach((w,i)=>{
   const x=i%4*512,y=(i>>2)*128;
   a.save();a.translate(x,y);a.fillStyle='#162740';a.fillRect(0,0,512,128);
   a.fillStyle='#ffb142';a.fillRect(9,9,12,110);a.fillRect(491,9,12,110);
   a.fillStyle='#243a59';a.fillRect(27,9,458,50);
   a.textAlign='center';a.textBaseline='middle';a.font='900 74px Deck, Arial, sans-serif';
   a.fillStyle='#fff4d6';a.fillText(w,256,69,435);a.restore();
   const g=new T.PlaneGeometry(1,1),uv=g.attributes.uv;
   for(let j=0;j<4;j++)uv.setXY(j,(x+4+uv.getX(j)*504)/2048,1-(y+124-uv.getY(j)*120)/2048);
   atlas.set(w,g)
  });
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;
  return new T.MeshBasicMaterial({map:t})
 }
 function build(){
  if(done)return;done=true;
  geo.cube=new T.BoxGeometry();geo.round=new T.CylinderGeometry(.5,.5,1,12);
  geo.jewel=new T.OctahedronGeometry(.5);geo.rock=new T.DodecahedronGeometry(.5,0);
  geo.ring=new T.TorusGeometry(.444,.056,5,20);geo.roof=new T.CylinderGeometry(.095,.52,1,12);
  flat=new T.MeshLambertMaterial();bright=new T.MeshBasicMaterial();signs=lettering();
  for(const s of sites)construct(s);
  if(typeof Landmarks!=="undefined")Landmarks.build(construct)
 }
 function construct(s){
  const {x:X,z:Z,y:Y,v,kind}=s,bins=new Map(),near=s.near=new T.Group(),root=s.root=new T.Group();
  const surface=TownKit.walls[s.finish??{farm:0,mine:1,bank:2,ruin:1,dock:3,sky:2}[kind]];
  root.name=s.name;root.add(near);sc.add(root);
  const ink=[],world=(x,y,z)=>new T.Vector3(X+x,Y+y,Z+z);
  // One opaque batch per distant landmark. Damage slots are shared with the
  // playable building so changing distance can never reseal a doorway or window.
  const far=s.far=new T.Group(),proxy=[];
  far.name=s.name+' · фасад';far.visible=false;sc.add(far);
  let interior=false;
  function reduced(c,x,y,z,w,h,d,ch=null,rz=0,rx=0,ry=0){
   o.position.set(X+x,Y+y,Z+z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();
   proxy.push([o.matrix.clone(),c,ch])
  }
  function part(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,ch=null,layer=near,mat=null){
   o.position.set(X+x,Y+y,Z+z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();
   const id=g.uuid+(layer===near?'n':'r')+(mat===bright?'l':'');
   let slot=bins.get(id);
   if(!slot){slot={g,layer,mat:mat||TownKit.material(g,flat),items:[]};bins.set(id,slot)}
   slot.items.push([o.matrix.clone(),c,ch]);
   if(interior||layer!==root||y+h*.5<-.29)return;
   if(g===surface)proxy.push([o.matrix.clone(),c,ch]);
   else if(g===geo.ring){
    for(let j=0;j<8;j++){
     const a=j*Math.PI/4,u=Math.sin(a)*w*.445;
     reduced(c,x+Math.cos(ry)*u,y+Math.cos(a)*h*.445,z-Math.sin(ry)*u,w*.39,h*.122,d*.13,null,-a,0,ry)
    }
   }else if(g===geo.jewel)reduced(c,x,y,z,.76*w,.8*h,.76*d,ch,rz+.54,rx,ry);
   else if(g===geo.roof){
    reduced(c,x,y-.82,z,w*.9,h*.51,d*.9);reduced(c,x,y+1.06,z,w*.48,h*.45,d*.48)
   }else reduced(c,x,y,z,w*.95,h,d*.95,ch,rz,rx,ry)
  }
  const b=(c,x,y,z,w,h,d,ch=null,rz=0,rx=0,ry=0)=>part(geo.cube,c,x,y,z,w,h,d,rx,ry,rz,ch);
  const shell=(c,x,y,z,w,h,d,ch=null,rz=0,rx=0)=>part(surface,c,x,y,z,w,h,d,rx,0,rz,ch,root);
  const lit=(c,x,y,z,w,h,d,ch=null,rz=0)=>part(geo.cube,c,x,y,z,w,h,d,0,0,rz,ch,near,bright);
  function label(word,x,y,z,w=4,h=1,side=1){
   const g=atlas.get(word).attributes;
   for(const j of [0,2,1,2,3,1])ink.push(X+x+side*w*g.position.getX(j),Y+y+h*g.position.getY(j),Z+z,g.uv.getX(j),g.uv.getY(j))
  }
  function collision(x,y,z,w,h,d,hp=0,type='stone'){
   const q=[X+x-w*.5,X+x+w*.5,Z+z-d*.5,Z+z+d*.5,null,hp,hp,Y+y-h*.5,Y+y+h*.5,type];
   if(hp){q.chunk={cols:[q],parts:[],floor:null};q.builtWall=true;Districts.register(q.chunk)}
   BOX.push(q);return q
  }
  function solid(c,x,y,z,w,h,d,hp=0,type='stone'){
   const q=collision(x,y,z,w,h,d,hp,type);
   shell(c,x,y,z,w,h,d,q.chunk);return q
  }
  function slab(c,x,y,z,w,d,t=.32,stair=false){
   const a=solid(c,x,y-t*.5,z,w,t,d);
   if(stair)a.stair=true;else a.deck=true;
   PLAT.push([a[0],a[1],a[2],a[3],Y+y]);return a
  }
  function stash(x,y,z){
   const q=[X+x,Z+z,Y+y];STRUCTURE_CHEST_SPOTS.push(q);if(s.extra)s.spots.push(q);s.n++
  }
  function girder(c,a,e,w,d=w,core=false,glow=false){
   const p=world(...a),q=world(...e),n=q.clone().sub(p),l=n.length();
   o.quaternion.setFromUnitVectors(axis,n.normalize());
   const {x,y,z}=o.rotation;
   part(core?surface:geo.cube,c,(a[0]+e[0])*.5,(a[1]+e[1])*.5,(a[2]+e[2])*.5,w,l+.015,d,x,y,z,null,core?root:near,glow?bright:null)
  }
  function stairs(x,y,z,sign,w,run,rise,n,c){
   const skip=interior;interior=true;
   if(!skip)reduced(c,x,y+rise/2-.12,z+sign*run/2,w,.4,Math.hypot(run,rise),null,0,-sign*Math.atan2(rise,run));
   const dz=run/n,dy=rise/n;
   for(let k=0;k<n;k++){
    const top=y+dy*(k+1),zz=z+sign*dz*(k+.5);
    slab(c,x,top,zz,w,dz,dy+.16,true);
    b(k%3===0?amber:rim,x,top-.085,zz-sign*(dz*.5+.014),w,.105,.04)
   }
   for(const side of [-1,1]){
    const u=x+side*(w*.5-.08);
    girder(iron,[u,y-.18,z],[u,y+rise-.18,z+sign*run],.16,.18)
   }
   interior=skip
  }
  function crate(x,y,z,w=2,c=walnut){
   const ch=solid(c,x,y+w*.5,z,w,w,w,44,'wood').chunk;
   for(const i of [-1,1]){
    b(0xd99b55,x,y+w*(.5+i*.42),z,w+.09,.13,w+.1,ch);
    b(0xd99b55,x+i*w*.422,y+w*.5,z,.13,w,w+.09,ch);
    b(0xf2c37f,x,y+w*.5,z+i*(w*.5+.033),w*1.07,.12,.06,ch,.77*i)
   }
  }
  function lamp(x,y,z,col=amber){
   b(navy,x,y,z,1.1,.36,.55);lit(col,x,y-.18,z,1,.18,.46)
  }
  function beacon(x,y,z,col){
   for(const side of [-1,1])b(iron,x+.48*side,y+.75,z,.12,1.5,.12);
   b(navy,x,y+1.48,z,1.8,.23,.58);lit(col,x,y+1.69,z,1.52,.2,.35)
  }
  function awning(x,y,z,w,col,side=1){
   const n=Math.max(5,Math.round(w));
   for(let k=0;k<n;k++){
    const u=x+((k+.5)/n-.5)*w,c=k%2?rim:col;
    b(c,u,y,z+side*.9,w/n,.17,1.9,null,0,side*.21);
    b(c,u,y-.35,z+side*1.78,w/n,.34,.14)
   }
  }
  function crystal(x,y,z,col,size=1,large=false){
   for(let i=-1;i<=1;i++){
    const h=(i?1.5:2.6)*size;
    part(geo.jewel,i===-1?ice:col,x+i*.52*size,y+h*.41,z+i*.2,size,h,size,0,.48*i,-i*.37,null,large?root:near);
   }
  }
  // Two glazed bays with destructible sill, lintel, frame and window.
  function bay(x,y,z,w,axis,c,style=0){
   const h=4.68,mid=2.4,paneW=w-1.04;
   const seg=(u,v,a,d,ch)=>{
    const px=x+(axis?0:u),pz=z+(axis?u:0),ww=axis?.32:a,dd=axis?a:.32;
    const q=collision(px,y+v,pz,ww,d,dd,ch?0:78,style?'wood':'stone');
    if(ch){q.chunk=ch;q.builtWall=true;q[5]=q[6]=78;ch.cols.push(q)}
    shell(c,px,y+v,pz,ww,d,dd,q.chunk);
    return q.chunk
   };
   const ch=seg(0,.55,w,1.1);
   seg(0,4.19,w,.98,ch);
   for(const a of [-1,1])seg(a*(w*.5-.26),mid,.52,2.6,ch);
   TownKit.windowAt((g,c,u,h,vv,w1,h1,d1,a,b,k,owner)=>part(g,c,u-X,h-Y,vv-Z,w1,h1,d1,a,b,k,owner),
    X+x,Y+y+mid,Z+z,paneW,2.6,axis,ch);
   // Three strips retain the exact heights of the sill, breakable glass and lintel.
   const strip=(c,v,h,width,owner)=>reduced(c,x,y+v,z,axis?.32:width,h,axis?width:.32,owner);
   strip(c,.55,1.1,w,ch);strip(c,4.19,.98,w,ch);strip(0x436782,mid,2.6,w,ch.window.chunk);
   b(rim,x,y+1.08,z,axis?.58:w,.14,axis?w:.58,ch);
   b(navy,x,y+3.78,z,axis?.42:w,.17,axis?w:.42,ch)
  }
  function stack(x,z,floors,c,accent,word){
   const hotel=word==='ОТЕЛЬ',office=word==='ОФИС',lodge=kind==='farm'||kind==='mine';
   Districts.buildings.push({x:X+x,z:Z+z,y:Y,w:16,d:16,levels:floors,root});
   if(!s.extra)slab(steel,x,0,z,16.35,16.35,.49);
   interior=true;
   for(const a of [-1,1])for(const b of [-1,1])reduced(accent,x+a*7.87,floors*2.5,z+b*7.87,.56,floors*5,.56);
   for(let j=0;j<floors;j++){
    const y=j*5,top=y+5;
    for(const sign of [-1,1]){
     for(const side of [-1,1]){
      bay(x+sign*5,y,z+side*7.84,6,0,c,kind==='farm');
      bay(x+sign*7.84,y,z+side*4.7,6,1,c,kind==='farm')
     }
     interior=false;
     solid(accent,x,y+4.22,z+sign*7.84,4,.92,.32);
     if(j>0&&j!==2)solid(c,x+sign*7.84,y+2.34,z,.32,4.68,3.4,72);
     else solid(accent,x+sign*7.84,y+4.22,z,.32,.92,3.4);
     interior=true;
     solid(accent,x+sign*7.92,y+2.34,z+7.9,.46,4.68,.46);
     solid(accent,x+sign*7.92,y+2.34,z-7.9,.46,4.68,.46);
     const out=sign*(z>0?1:-1);
     if(j&&out>0&&(hotel||lodge||word==='РАДИО')){
      // Short balconies face away from the street, out of the rail corridors.
      const edge=z+sign*9.9;
      reduced(accent,x,y-.1,z+sign*9.02,7.8,.21,2.06);
      slab(accent,x,y,z+sign*9.02,7.8,2.06,.21);
      collision(x,y+.49,edge,7.81,.98,.14);
      shell(rim,x,y+.94,edge,7.8,.17,.17);
      for(let k=-5;k<=5;k++)b(iron,x+k*.76,y+.48,edge,.083,.94,.09);
      for(const k of [-1,1]){
       b(rim,x+k*3.81,y+.94,edge-sign*.9,.14,.14,1.97);
       collision(x+k*3.81,y+.49,edge-sign*.9,.14,.98,1.97)
      }
     }
     if(office||kind==='bank'){
      for(const k of [-1,1])b(iron,x+sign*8.19,y+2.35,z+k*1.64,.48,4.67,.41);
      for(let k=0;k<3;k++)b(accent,x+sign*8.27,y+3.83+k*.3,z,.46,.13,14.88)
     }else if(kind==='sky'){
      lit(word==='РАДИО'?0xff638a:ice,x+sign*8.19,y+2.18,z+sign*7.91,.11,4.11,.24)
     }
    }
    reduced(accent,x,top-.16,z,16.39,.32,16.39);
    // Identical stairwells above each run, open landings at both ends.
    slab(j===floors-1?accent:0xdea668,x-2,top,z,12,16);
    slab(accent,x+7.6,top,z,.8,16);
    for(const sign of [-1,1])slab(accent,x+5.6,top,z+sign*6,3.2,4);
    stairs(x+5.6,y,z+4,-1,3.2,8,5,11,iron);
    for(const sign of [-1,1]){
     shell(accent,x,top-.19,z+sign*8.12,16.6,.38,.22);
     b(rim,x+sign*8.11,top-.13,z,.21,.24,16.3)
    }
    const ch=solid(j%2?walnut:iron,x-4.7,y+.69,z-1.65,4.6,1.38,1.2,50,'wood').chunk;
    b(rim,x-4.7,y+1.4,z-1.65,4.8,.11,1.3,ch);
    for(let a=0;a<4;a++)b(a%2?accent:amber,x-6+a*.84,y+1.71,z-1.63,.63,.5,.59,ch);
    if(j%2)crate(x-6,y,z+1.4,1.55);
    else {b(navy,x-7.4,y+2.45,z,.22,1.92,2.8);lit(ice,x-7.25,y+2.45,z,.08,1.6,2.45)}
    lamp(x,top-.53,z+2,ice);
    stash(x-4.8,y,z+4.95);stash(x-3.8,y,z-5.1);stash(x+2,y,z-4.95);
   }
   for(const sign of [-1,1]){
    label(word,x,4.24,z+sign*8.16,3.81,.83,sign);
    awning(x,3.64,z+sign*8,5,accent,sign)
   }
   interior=false;
   const top=floors*5;
   for(const i of [-1,1]){
    solid(rim,x-5.4,top+.45,z+7.82*i,5.1,.9,.38);
    solid(rim,x-7.8,top+.45,z+4*i,.38,.9,6.8)
   }
   if(hotel)stash(x+1.12,top,z-5.42);else stash(x-4.6,top,z-4.2);stash(x+1,top,z+4.55);
   for(const i of [0,1]){
    solid(iron,x-5.9,top+.65,z+i*2.4,2.1,1.3,1.95);
    part(geo.round,steel,x-5.9,top+1.34,z+i*2.4,1.58,.16,1.58);
    for(let a=0;a<5;a++)b(navy,x-6.35+a*.22,top+1.44,z+i*2.4,.09,.04,1.08)
   }
   beacon(x-7,top,z-7,ice);
   if(office||kind==='bank'){
    // Rooftop antennae, fins and recessed illuminated windows.
    for(let k=0;k<4;k++){
     const u=x-5.6+k*1.37;
     b(navy,u,top+.64,z+5.67,1.29,.16,2.75,null,0,-.32);
     for(const a of [-1,1])b(ice,u+a*.55,top+.71,z+5.67,.046,.05,2.69,null,0,-.32);
     b(iron,u,top+.32,z+5.67,.15,.63,.15)
    }
    for(const a of [-1,1])shell(accent,x+a*7.91,top+.56,z-6.6,.52,1.6,2.8)
   }else if(lodge){
    // Chimneys, clerestory and raised timber cornices around a playable roof.
    solid(walnut,x-6.21,top+1.63,z+5.44,1.63,3.26,1.62);
    for(const h of [2.83,3.27])b(rim,x-6.21,top+h,z+5.44,2,.21,2);
    for(const a of [-1,1]){
     shell(accent,x,top+.06,z+a*8.19,17,.48,.66);
     for(let k=0;k<5;k++)b(walnut,x-6+k*3,top-.65,z+a*8.21,.38,1.06,.62)
    }
   }else if(word==='РАДИО'){
    for(const a of [-1,1])girder(navy,[x-5.2+a*1.4,top,z+5.7],[x-5.2,top+6.82,z+5.7],.24,.28,true);
    for(let k=1;k<=5;k++)b(amber,x-5.2,top+k,z+5.7,3.2-.38*k,.15,.34);
    part(geo.jewel,red,x-5.2,top+7,z+5.7,.95,1.33,.91,0,0,0,null,root)
   }
   for(let j=0;j<floors;j++){
    const base=j*5;
    for(const k of [-1,1]){
     const front=z+Math.sign(z)*8.21;
     if(j>0&&hotel||word==='АРКАДА'||kind==='farm'){
      const xx=x+k*5;
      b(accent,xx,base+1.02,front,4.13,.47,.78);
      for(let f=-1;f<=1;f++)part(geo.rock,[0x4b9957,0x79c949,0x408850][f+1],xx+f*1.2,base+1.39,front,1.58,.89,1.16)
     }
    }
   }
  }
  function bridge(x,y,z,w,d,c){
   slab(c,x,y,z,w,d,.46);
   const horizontal=w>d,len=horizontal?w:d;
   for(const side of [-1,1]){
    const px=x+(horizontal?0:side*(w/2-.1)),pz=z+(horizontal?side*(d/2-.1):0);
    collision(px,y+.48,pz,horizontal?w:.14,1,horizontal?.14:d);
    for(const j of [0,1])shell(j?amber:iron,px,y+.19+j*.78,pz,horizontal?w:.16,.14,horizontal?.16:d);
    for(let j=-len/2+.2;j<len/2;j+=1.4)b(iron,px+(horizontal?j:0),y+.54,pz+(horizontal?0:j),.13,.96,.13);
   }
  }
  // Sample an arc once. Boarding from either end reuses the same vertices.
  function track(points,col){
   const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
   const path=curve.getSpacedPoints(40);
   for(let i=0;i<40;i+=5){
    const a=path[i],b=path[i+5],n=b.clone().sub(a),l=n.length();
    o.quaternion.setFromUnitVectors(axis,n.normalize());
    const {x,y,z}=o.rotation;
    reduced(col,(a.x+b.x)*.5,(a.y+b.y)*.5-.11,(a.z+b.z)*.5,.42,l+.11,.45,null,z,x,y)
   }
   interior=true;
   for(let i=0;i<40;i++){
    const a=path[i],f=path[i+1];
    girder(navy,[a.x,a.y-.22,a.z],[f.x,f.y-.22,f.z],.36,.39,true);
    girder(col,a.toArray(),f.toArray(),.16,.21,false,true)
   }
   interior=false;
   const pts=path.map(q=>world(q.x,q.y+.08,q.z)),len=curve.getLength();
   for(const r of [false,true]){
    const i=r?40:0,u=path[i];
    s.rails.push({rail:true,a:pts[i],b:pts[40-i],pts,len,dir:r?-1:1});
    part(geo.round,navy,u.x,u.y-.27,u.z,3.1,.22,3.1);
    part(geo.ring,col,u.x,u.y-.13,u.z,2.6,2.6,1.6,Math.PI/2,0,0,null,near,bright);
    for(const k of [-1,1])b(amber,u.x+k*1.18,u.y+.18,u.z,.16,.98,.16)
   }
  }
  function city(){
   const c=[0x63cee0,0xffb54f,0x9e87e1][v],hot=[0xc34061,0x228c92,0xe2673a][v];
   const n=4+v;
   stack(-12,-12,n,0xf6deb2,hot,'ОТЕЛЬ');stack(12,-12,3,c,navy,'ОФИС');
   stack(-12,12,2,0xffc886,0x387b92,v===0?'АРКАДА':'КАФЕ');stack(12,12,2+v,0xffe6d8,hot,'РАДИО');
   bridge(0,10,-12,8,3.35,iron);bridge(-12,10,0,3.65,8,iron);
   bridge(0,10,12,8,3.35,iron);
   if(v!==1)bridge(12,10,0,3.65,8,iron);
   const crown=n*5,f=10+v*5;
   // Elevated diagonal and street-level lift, both accessible without a glider.
   track([[-12,crown+.38,-12],[-5,crown+2,-5],[1,crown+1,0],[7,f+4,7],[12,f+.38,12]],mint);
   track([[0,.38,18],[.2,2.6,10],[0,7,1],[-1,15,-4],[-2.7,crown+1.4,-6.5],[-6,crown+1.75,-8],[-12,crown+.38,-8]],amber);
   for(const x of [-1.85,1.85]){
    solid(iron,x,1.95,18,.31,3.9,.34);lit(mint,x,2,18.2,.22,2,.14)
   }
   solid(navy,0,3.86,18,4.1,.86,.45);label('НА КРЫШУ',0,3.86,18.25,3.94,.8);
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    b(ice,12+Math.cos(a)*1.45,17.67,-12+Math.sin(a)*1.45,.21,5,.21)
   }
   part(geo.ring,amber,12,18.6,-12,5.3,5.3,4,0,.32,0,null,root);
   part(geo.jewel,c,12,18.6,-12,2.6,3.6,1.9,0,0,0,null,root);
   for(let j=0;j<3;j++){
    const xx=-19+j*1.8;
    solid(hot,xx,crown+2+j*.79,-15,1.25,4.2+j*1.58,1.25);
    b(rim,xx,crown+3+j*1.58,-15,1.32,.26,1.32);
    lit(ice,xx,crown+4.18+j*1.58,-15,1.36,.25,1.36)
   }
   // Pavement and planters leave the central crossroads open.
   slab(0x52728a,0,-.07,0,7,42);slab(0x52728a,-12,-.07,0,17,7);slab(0x52728a,12,-.07,0,17,7);
   for(const a of [-1,1])for(let j=0;j<6;j++){
    b(rim,a*(4.3+j*.6),-.049,0,.32,.021,4);
    b(rim,0,-.049,a*(4.3+j*.6),4,.021,.32)
   }
  }
  function gate(x,y,z,ritual=false){
   const g=s.gate={at:world(x,y,z),lift:0,time:0,open:false,pads:[],ritual,group:new T.Group()};
   const c=ritual?0x967044:navy;
   if(ritual){
    g.slot=proxy.length;
    reduced(c,x,y+2,z,5.93,4,.68);
    g.closed=proxy[g.slot][0]
   }
   root.add(g.group);g.group.position.copy(g.at);
   g.box=collision(x,y+2,z,5.94,4,.69,0,'metal');
   const door=new T.InstancedMesh(geo.cube,flat,13),t=new T.Object3D();let i=0;
   function trim(color,u,h,d,w,r,l,angle=0){
    t.position.set(u,h,d);t.scale.set(w,r,l);t.rotation.z=angle;t.updateMatrix();
    door.setMatrixAt(i,t.matrix);door.setColorAt(i++,white.set(color))
   }
   trim(c,0,2,0,5.93,4,.68);
   for(const k of [-1,1]){
    trim(amber,k*2.72,2,.39,.31,3.97,.16);
    trim(iron,k*1.34,2,.36,2.43,3.77,.09);
    trim(amber,k*.82,2,.47,.12,2.62,.17);
    for(const j of [-1,1])trim(ritual?mint:amber,k*.5,2+j*.5,.61,1.46,.18,.13,-k*j*.785)
   }
   trim(navy,0,2,.58,1.3,1.3,.1,.785);trim(ritual?mint:red,0,2,.69,.68,.68,.12,.785);
   g.group.add(door);InstanceBounds.register(door);
   for(const a of [-1,1])solid(c,x+3.31*a,y+2,z,.62,4,.94);
   solid(c,x,y+4.41,z,7.25,.82,1.04);
   label(ritual?'ОБА ЗНАКА':'СЕЙФ',x,y+4.41,z+.54,3.26,.75);
   for(const side of ritual?[-1,1]:[0]){
    const u=side*13,v=ritual?6:z+4;
    const p={pos:world(u,y,v),time:0,done:false};g.pads.push(p);
    part(geo.round,navy,u,y+.06,v,4,.12,4);
    const band=p.band=new T.Mesh(geo.ring,new T.MeshBasicMaterial({color:amber}));
    band.position.copy(p.pos);band.position.y+=.16;band.scale.set(3.66,3.66,1.7);band.rotation.x=-Math.PI/2;root.add(band);
    for(const a of [-1,1])lit(amber,u+a*.36,y+.14,v,1.15,.055,.21,null,0);
    if(ritual){
     for(let k=0;k<=4;k++)b(amber,u*(.22+.135*k),y+.037,6,.74,.063,.25)
    }
   }
   if(!ritual){
    const lasers=g.lasers=new T.InstancedMesh(geo.cube,new T.MeshBasicMaterial({color:0xff4249}),3);
    for(let i=0;i<3;i++){t.position.set(0,.39+i*.59,0);t.rotation.z=0;t.scale.set(5.79,.075,.09);t.updateMatrix();lasers.setMatrixAt(i,t.matrix)}
    lasers.position.set(X,Y+y,Z+z+7);InstanceBounds.register(lasers);root.add(lasers);
    for(const side of [-1,1])solid(iron,side*3,y+1.22,z+7,.35,2.44,.45);
    // breakable service tunnel gives a quieter way in
    for(const side of [-1,1]){
     const ch=solid(walnut,side*6.8,y+2.5,z,6.35,5,.44,62,'wood').chunk;
     for(const k of [-1,1])b(amber,side*6.8,y+2.4,z+.31,7.28,.22,.19,ch,k*.58)
    }
   }
  }
  function tunnels(){
   const mine=kind==='mine',stone=[0x755571,0x994c32,0x47657b][v],c=mine?stone:iron;
   const jewel=[0x59eee5,0xff6855,0xc799ff][v],y=-5.4;
   slab(c,0,y,0,24,18,.82);
   // Retaining walls and two symmetrical stairways. Cutouts never cover the stairs.
   for(const a of [-1,1]){
    slab(c,a*13.5,0,0,16,44,.55);
    slab(c,a*4.35,0,0,2.3,44,.55);
    solid(c,a*11.5,y/2,0,2,5.4,18);
    for(const k of [-1,1]){
     solid(c,k*6.92,y/2,a*8.75,7.44,5.4,.5);
     solid(c,k*3.45,y/2,a*15.5,.5,5.4,13);
     solid(mine?walnut:navy,k*3.24,1.9,a*10,.55,3.8,.66);
     solid(iron,k*3.56,.42,a*15.76,.36,.84,11.7);
     b(amber,k*3.56,.89,a*15.76,.4,.15,11.7)
    }
    stairs(0,y,a*9,a,6.4,12,5.4,12,mine?walnut:steel);
    slab(iron,0,0,a*21.5,6.4,1,.65);
    solid(c,0,-3,a*21.5,6.4,5.36,.88);
    solid(navy,0,3.84,a*10,7.5,1.35,.82);
    label(mine?'ШТОЛЬНЯ':'АРХИВ',0,3.84,a*10.425,5.14,1.18,a);
    label('ВЫХОД',0,3.84,a*9.57,4.1,1,-a);
    for(const k of [-1,1])lit(amber,k*2.93,3.84,a*10.45,.38,.63,.14)
   }
   slab(c,0,0,0,6.4,18,.55);
   for(const a of [-1,1]){
    for(const f of [-1,1]){
     const x=a*8.1,z=f*5.94;
     stash(x,y,z);
     if(mine){
      crystal(a*9.85,y,f*3,jewel,1.16);
      stash(a*5.07,y,f*6.54)
     }else if(f===-1)stash(a*4.1,y,-6.04)
    }
    for(let k=-2;k<=2;k++){
     b(mine?walnut:steel,a*10.26,y+2.41,k*3.74,.42,4.82,.39);
     lit(mine?jewel:ice,a*9.97,y+2.8,k*3.74,.14,1.78,.21)
    }
   }
   if(mine){
    // Alternate routes around two quarry pillars, with timber bracing and ore carts.
    for(const a of [-1,1]){
     solid(stone,a*4,y+2.44,0,3,4.88,6.6);
     for(const f of [-1,1]){
      solid(walnut,a*2.19,y+2.42,f*3.4,.52,4.85,.5,65,'wood');
      if(a===1){b(walnut,0,y+4.54,f*3.4,6,.63,.65);lamp(0,y+4.08,f*3.4)}
      crystal(a*4,y,f*3.75,jewel,.84)
     }
     for(const u of [-1,1])b(steel,a*7.67+u*.73,y+.079,0,.12,.13,16);
     for(let k=-6;k<=6;k++)b(walnut,a*7.67,y+.023,k*1.14,2.15,.044,.21);
     solid(iron,a*7.65,y+.76,a*(v-1)*1.5,2,1.3,2.35,58,'metal');
     b(amber,a*7.65,y+1.35,a*(v-1)*1.5,2.12,.16,2.45);
     crystal(a*7.65,y+1.4,a*(v-1)*1.5,jewel,.58)
    }
    for(const f of [-1,1])stash(f*1.5,y,f*6.8);
    const mast=v===1?-13:13;
    for(const j of [-1,1]){
     for(const a of [-1,1])b(steel,mast+a*.86,.082,j*9,.12,.13,20);
     for(let k=1;k<15;k++)b(walnut,mast,.027,j*1.31*k,2.36,.054,.21)
    }
    const wagon=solid(iron,mast,1.1,-10.8,2.4,1.48,3.55,80,'metal').chunk;
    b(amber,mast,1.76,-10.8,2.56,.29,3.68,wagon);
    for(const k of [-1,1])for(const j of [-1,1]){
     part(geo.round,coal,mast+k*1.04,.5,-10.8+j*1.14,.88,.42,.88,0,0,1.571,wagon);
     part(geo.jewel,jewel,mast+k*.53,2.13,-10.8+j*.78,1.45,1.94,1.3,0,k*.4,j*.22,wagon)
    }
    for(const a of [-1,1])for(const f of [-1,1]){
     solid(iron,mast+a*3,8.5,1+f*3,.58,17,.58);
     girder(amber,[mast+a*3,0,1+f*3],[mast-a*3,9,1+f*3],.36,.36,true);
     girder(iron,[mast+a*3,9,1+f*3],[mast-a*3,16,1+f*3],.36,.36,true)
    }
    slab(iron,mast,17,1,8,8,.62);
    part(geo.ring,amber,mast,20.1,1,7.8,7.8,7,0,0,0,null,root);
    for(let k=0;k<5;k++)b(navy,mast,20.1,1,6.28,.17,.17,null,Math.PI*k/5);
    stash(mast-2.3,17,3);stash(mast+2.3,17,3);
    track([[mast,.38,17],[mast,2,12],[mast,12,8],[mast,17.48,6.26],[mast,17.38,3]],jewel);
    stack(-mast,-10,2,0xe8ac6b,0x72413e,'МАСТЕРСКАЯ');
    for(const k of [-1,1]){
     crystal(-mast+5*k,0,14,jewel,2.24,true);solid(stone,-mast+5*k,1.08,14,2.35,2.16,2.21);
     for(let j=0;j<4;j++){
      const x=-mast+5*k+k*(j%2?1:-1)*1.19,z=14+(j<2?-1:1)*2.04;
      part(geo.rock,stone,x,.53,z,2.74,2.08,3.22,0,j,j*.61,null,root);
      collision(x,.54,z,2.21,1.54,2.22)
     }
    }
    stash(-mast,0,14);
    for(const a of [-1,1])for(const f of [-1,1]){stash(mast+a*4.8,0,f*8);crate(mast+a*4.8,0,f*11)}
   }else{
    // Break the marked boards to sneak in from the north.
    const back=solid(walnut,0,y+2.5,-8.57,6.4,5,.46,95,'wood').chunk;
    for(const a of [-1,1])b(amber,0,y+2.5,-8.87,7,.18,.16,back,a*.6);
    gate(0,y,-2);s.gate.back=back.cols[0];
    for(const a of [-1,1])stash(a*1.8,y,-4.2);
    stack(-13,-11,2+v,0xb2d8e3,0x366483,'ОХРАНА');
    stack(13,11,2,0xe5c78d,navy,'АРХИВ');
    for(const a of [-1,1]){
     const u=13*a,t=-11*a;
     for(const k of [-1,1]){
      solid(steel,u+5.65*k,2.55,t,.56,5.1,.56);
      solid(iron,u+4.1*k,1.06,t+1.9,1.55,2.12,1.55,54,'metal');
      stash(u+3*k,0,t-3);stash(u+5*k,0,t+5.4)
     }
     slab(iron,u,5.1,t,14,9,.46);
     b(amber,u,4.86,t+4.57,14,.24,.16);
     part(geo.round,navy,u,5.9,t,3,1.6,3);
     part(geo.round,ice,u,7.4,t,5,.6,5,.69,0,.31,null,root);
     stash(u-4,5.1,t+1.55);stash(u+4,5.1,t-1.55)
    }
   }
  }
  function countryside(){
   const roof=[0xaf3346,0x29638a,0xc35327][v],paint=[0xf4884c,0xffd474,0xffa2aa][v];
   const x=v===1?11:-11;
   stack(x,-11,2,paint,roof,v===1?'СЫР':'ПЕКАРНЯ');
   // Timber barn with a hay loft and a central double-height aisle.
   const u=-x,t=10;
   slab(walnut,u,0,t,17,19,.51);
   for(const j of [-1,1]){
    for(let k=-1;k<=1;k++){
     const ch=solid(roof,u+j*8,3.48,t+6*k,.4,6.96,6,67,'wood').chunk;
     for(let m=-2;m<=2;m++)b(paint,u+j*8.22,3.5,t+k*6+m*.96,.085,6.94,.13,ch)
    }
    for(const k of [-1,1]){
     const ch=solid(roof,u+5.55*k,3.47,t+8.8*j,5.08,6.94,.4,65,'wood').chunk;
     for(const sign of [-1,1])b(rim,u+5.55*k,3.6,t+9.04*j,7.5,.22,.18,ch,sign*.92);
     b(rim,u+3*k,3.45,t+9.06*j,.32,6.9,.21,ch)
    }
    solid(roof,u,6,t+8.8*j,6,1.93,.4);
    label('МЕЛЬНИЦА',u,5.97,t+9.025*j,5.76,1.42,j);
    // Timber gable ends. Stepped roof has a walkable, solid loft ceiling.
    for(let k=0;k<4;k++){
     const half=8.6-k*1.8,top=7.4+k*.8;
     slab(roof,u+j*(half-.9),top,t,1.8,19.25,.86);
     b(0xf58b54,u+j*(half-.84),top+.037,t,.14,.069,19.26);
     for(const a of [-1,1])solid(paint,u+a*(half-.9)*.5,top-.68,t+8.81*j,half-.9,.78,.36);
     shell(rim,u+j*(half-.9),top-.21,t+9.68*j,1.8,.4,.18)
    }
    for(const k of [-1,1]){
     stash(u+j*5.5,0,t+k*6);
     crate(u+j*5.3,0,t+k*2.75,2.1);
    }
    b(rim,u+j*8.47,7.22,t,.23,.33,19.45)
   }
   slab(iron,u,10.13,t,2.8,19.25,.52);
   for(const a of [-1,1]){
    b(amber,u,9.84,t+a*9.69,2.8,.41,.21);
    b(navy,u,8.09,t+a*9.06,2.07,1.57,.21);
    for(const k of [-1,0,1])b(rim,u,8.14+k*.43,t+a*9.24,1.98,.095,.12)
   }
   slab(walnut,u-5.55,4,t,4.55,17,.34);
   stairs(u-1.94,0,t+5,-1,2.52,7.5,4,9,walnut);
   slab(walnut,u-1.94,4,t-4.15,2.65,3.3);
   stash(u-5.6,4,t-5.8);stash(u-5.6,4,t+5.9);
   for(const k of [-1,1]){lamp(u,8.31,t+k*3);stash(u,10.13,t+k*6)}
   // Silo and moving windmill are local to this district.
   const m=x+1,z=12;
   slab(0xc59264,m,0,z,16,15,.42);slab(0xc59264,u,0,-11,16,15,.42);
   part(geo.round,paint,m,6.6,z,8,13.6,8,0,0,0,null,root);
   part(geo.roof,roof,m,15.5,z,9.6,4.2,9.6,0,0,0,null,root);
   for(let i=0;i<4;i++)part(geo.round,rim,m,1.5+i*3.5,z,8.16,.36,8.16);
   const silo=[X+m,Z+z,3.98];silo.lo=Y-.3;silo.hi=Y+16.9;COL.push(silo);
   const wheel=s.wheel=new T.InstancedMesh(geo.cube,flat,17);wheel.position.set(X+m,Y+10,Z+z+4.3);
   let n=0;
   function vane(c,x,y,z,w,h,d,a){
    o.rotation.set(0,0,a);o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();
    wheel.setMatrixAt(n,o.matrix);wheel.setColorAt(n++,white.set(c))
   }
   vane(amber,0,0,.4,1.36,1.36,.75,.78);
   for(let j=0;j<4;j++){
    const a=Math.PI*.5*j;
    for(const [dist,offset,width,h,c] of [[3.94,0,.32,7.9,walnut],[5.08,.86,1.45,5.43,rim],[6.93,.86,1.54,.45,roof],[3.3,.86,1.54,.31,roof]]){
     vane(c,Math.cos(a)*offset-Math.sin(a)*dist,Math.sin(a)*offset+Math.cos(a)*dist,c===walnut?0:c===rim?.02:.13,width,h,.16,a)
    }
   }
   InstanceBounds.register(wheel);root.add(wheel);
   for(const a of [.62,.62+Math.PI/2])reduced(rim,m,10,z+4.3,1,15,.32,null,a);
   for(const i of [-1,1]){
    stash(m+i*5.78,0,z+1);stash(m+i*5.78,0,z-4.4);
    crate(m+i*6.22,0,z+5,2.25,0xe7a43a)
   }
   // Farm stand and hedges across from the bakery.
   for(const j of [-1,1])for(const i of [-1,1]){
    const xx=u+j*4.6,zz=-11+i*4.2;
    solid(walnut,xx,1.97,zz,.37,3.94,.37,36,'wood');
    stash(xx-1.82*j,0,zz-1.62*i);
    crate(xx+1.6*j,0,zz,1.62,0xe9ad41)
   }
   slab(roof,u,4.13,-11,11,10.2);awning(u,3.81,-5.9,10,roof);
   label('РЫНОК',u,3.19,-4.02);stash(u+3,4.13,-10);stash(u-3,4.13,-10);
   solid(walnut,u,.54,-11,6.7,1.08,1.37,44,'wood');
   for(let j=-4;j<=4;j++)for(let k of [-1,1])part(geo.rock,j%3?red:0x9ad93c,u+.69*j,1.26,-11+.32*k,.72,.64,.68)
  }
  function shrine(){
   const c=[0x6cbf9a,0xeaa25d,0x86a876][v],tile=[0x336472,0xa14842,0x275f60][v],gem=[mint,0xff9251,0xa197ff][v];
   slab(tile,0,0,0,43,43,.53);
   // Sealed sanctum with two pressure plates and a loop of stairs over it.
   for(const a of [-1,1]){
    solid(tile,a*9.5,3.4,-10,1,6.8,16);
    solid(c,a*6.45,3.4,-2,5.8,6.8,.9);
    for(const k of [-1,1])stash(5.55*a,0,-10+4.92*k);
    stash(a*2.25,0,-13.8);
    for(let i=0;i<4;i++){
     const z=-16+i*4;
     solid(c,11*a,2.91,z,2.04,5.82,2.6);
     b(amber,11*a,4.65,z,2.17,.41,2.74);
     b(tile,11*a,5.8,z,2.24,.42,2.91)
    }
    stairs(15*a,0,-2,-1,5.5,12,6.8,14,tile);
    slab(tile,15*a,6.8,-16,6.2,4);
    slab(c,11*a,6.8,-16,2.2,4);
    for(const k of [-1,1]){
     const u=a*(13+4.5*k);
     solid(tile,u,3.74,5.9,2,7.48,2);
     for(const y of [1,5.9,7.4])b(amber,u,y,5.9,2.48,.46,2.48);
     crystal(u,7.61,5.9,gem,1.11,true);
     stash(u,0,10.1);stash(u,0,1.3)
    }
    slab(c,13*a,7.8,5.9,11.2,2.64,.52);
    b(amber,13*a,7.52,7.3,11.4,.29,.17);
    for(let j=0;j<3;j++)lit(gem,13*a+(j-1)*.9,7.55,7.46,.44,.44,.09,null,.79);
    for(const k of [-1,1]){
     const xx=a*(6.2+k*2);
     const ch=solid(c,xx,1.24,16,3.96,2.48,3.7,99).chunk;
     b(tile,xx,2.26,16,4.03,.42,3.86,ch);
     stash(xx,0,19.96)
    }
    crate(18.8*a,0,16,2.4);
    for(let j=0;j<2;j++)stash(19.6*a,0,-15+j*7);
    stash(12*a,6.8,-16)
   }
   solid(tile,0,3.4,-18,19.8,6.8,.7);
   slab(tile,0,6.8,-10,20,16.8,.56);gate(0,0,-2,true);
   for(let i=0;i<3;i++)slab(i%2?tile:c,0,7.3+i*.5,-10,10-i*1.24,8-i*1.35,.5,true);
   for(const j of [-1,1]){
    stash(j*6.2,6.8,-7);stash(j*1.84,8.3,-10);
    solid(c,4.12*j,9.9,-10,1.1,6.2,1.22);
    lamp(5*j,5.66,-10,gem)
   }
   part(geo.ring,amber,0,12.1,-10,8.91,8.91,7.2,0,0,0,null,root);
   part(geo.jewel,gem,0,12.1,-10,3.1,5.5,3,0,0,0,null,root);
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    b(rim,5.02*Math.sin(a),12.1+5.02*Math.cos(a),-10,.48,1.02,.47,null,-a)
   }
  }
  function freight(){
   const c=[0x308791,0xd2593b,0x5269a7][v],paint=[0xefa630,0x22a594,0xe16843][v];
   slab(steel,0,0,0,43,43,.52);
   for(const j of [-1,1]){
    const x=j*13;
    for(const i of [-1,1]){
     const z=i*11;
     solid(paint,x,7.6,z,.95,15.2,.95);
     solid(iron,x,1.5,z,1.74,3,1.74);
     for(let k=0;k<4;k++)b(amber,x,1+k*.41,z,1.82,.19,1.82);
     girder(paint,[x,7,z],[x,14,z-i*6],.59,.54,true);
     girder(paint,[x,9,z],[x-j*5.4,15,z],.6,.52,true);
     crate(x+j*3,0,z+i*4.45,2.7);
     stash(x+j*5.8,0,z+i*1.5);
     stash(x,0,z+i*5.32);
     stash(x+j*5.5,0,z+i*8)
    }
    slab(iron,x,15.3,0,3.4,26,.65);stash(x,15.3,8);stash(x,15.3,-8);
    bridge(0,15.3,j*11,22.6,3.34,paint);
    for(let k=-2;k<=2;k++){
     const z=4*k;b(amber,x,14.87,z,3.6,.31,1.1)
    }
    // Corrugated stacks leave through lanes between them.
    for(let k=0;k<3;k++){
     const z=9*(k-1),u=j*(k===1?7:6);
     const n=1+((k+v+(j>0?1:0))%3);
     for(let a=0;a<n;a++){
      const color=[c,paint,0x49647b,0xb74547][(a+k+(j>0?1:0))%4],y=a*3.2;
      const cap=slab(color,u,y+3.2,z,4.23,7.1,3.2);
      for(const f of [-1,1]){
       for(let r=-4;r<=4;r++)b(color,u+2.15*f,y+1.6,z+r*.74,.12,2.96,.12);
       b(iron,u,y+1.6,z+f*3.58,3.84,2.78,.09);
       for(const i of [-1,1])b(amber,u+i*1.18,y+1.6,z+f*3.68,.12,2.74,.15)
      }
      cap.deck=false
     }
     stash(u,n*3.2,z);stash(k===1?j*10.8:u,0,z+(k===0?-5:k===1?3.9:5))
    }
    stairs(18*j,0,7,-1,3,12,6.4,13,iron);
    slab(c,18*j,6.4,-7,4,4);
    track([[18*j,6.78,-7],[20*j,9,-2],[18*j,14,1],[13*j,15.68,2]],mint)
   }
   for(const a of [-1,1]){
    b(rim,0,.044,a*17,18,.06,.15);shell(navy,0,14.2,11*a,6.16,1.62,.46);label('ДОКИ',0,14.2,11.25*a,5.8,1.42,a);
    for(let j=-3;j<=3;j++)b(amber,j*2.1,.04,a*18,.72,.059,1.7,null,0,0,.43);
    solid(iron,0,15.71,a*12.59,4,.92,.32);
   }
   for(const sign of [-1,1]){
    for(let i=-4;i<=4;i++){
     const z=i*2.4;
     girder(paint,[13*sign,13.28,z-1.2],[13*sign,15.11,z+1.2],.22,.21,true);
     b(iron,13*sign,13.28,z,1.23,.18,2.41)
    }
   }
   for(const a of [-1,1])for(const j of [-1,1]){
    girder(iron,[a*1.72,6.4,j*2.2],[a*.2,14.9,j*10.84],.075,.075);
   }
   slab(paint,0,6.4,0,4.52,6,.55);
   for(const k of [-1,1])b(iron,0,6.1,2.94*k,4.7,.29,.15);
   stash(0,6.4,0);stash(0,0,0);
   track([[0,.38,18],[-1,2.1,14],[-1.6,6.7,6],[0,6.78,2]],amber)
  }
  if(s.extra)Landmarks.construct(s,{b,lit,shell,solid,slab,collision,stash,stairs,bridge,stack,track,crate,label,girder,awning,crystal,geo,part,world,flat,bright,bay});
  else ({sky:city,mine:tunnels,bank:tunnels,farm:countryside,ruin:shrine,dock:freight})[kind]();
  if(ink.length){
   const a=new T.InterleavedBuffer(new Float32Array(ink),5),g=new T.BufferGeometry();
   g.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0));
   g.setAttribute('uv',new T.InterleavedBufferAttribute(a,2,3));near.add(new T.Mesh(g,signs))
  }
  bins.set('distant',{g:geo.cube,mat:flat,items:proxy,layer:far});
  for(const {g,mat,items,layer} of bins.values()){
   const m=new T.InstancedMesh(g,mat,items.length);
   for(let j=0;j<items.length;j++){
    const [matrix,c,ch]=items[j];
    m.setMatrixAt(j,matrix);m.setColorAt(j,white.set(c));
    if(ch)ch.parts.push([m,j])
   }
   InstanceBounds.register(m);m.receiveShadow=true;
   m.castShadow=layer===root&&g!==TownKit.panes;
   m.stableFacade=layer!==near||g===TownKit.panes;
   if(layer===far&&s.gate?.closed)s.gate.facade=m;
   layer.add(m)
  }
 }
 const padColors=[0xffa534,0xffd966,0xffefbc,0x5affbf];
 let cooldown=0,clock=0;
 function action(p){
  if(cooldown>0)return null;
  let best=null,d=2.12**2;
  for(const s of cells.get(key(p.x,p.z))||empty)for(const r of s.rails){
   if(Math.abs(r.a.y-p.y)>1.25)continue;
   const ds=r.a.distanceToSquared(p);
   if(ds<d){best=r;d=ds}
  }
  if(typeof Landmarks!=="undefined")for(const s of Landmarks.local(p.x,p.z))for(const r of s.rails){
   if(Math.abs(r.a.y-p.y)>1.25)continue;
   const ds=r.a.distanceToSquared(p);
   if(ds<d){best=r;d=ds}
  }
  return best
 }
 function board(){
  Travel.stopSlide();hvx=hvz=vy=coy=jb=0;pl.position.copy(zip.a)
 }
 function jump(){
  const r=zip;if(!r?.rail)return;
  zip=null;cooldown=.47;jb=coy=0;vy=7.2;
  const i=Math.max(1,Math.min(39,Math.round((r.dir===1?zt:1-zt)*40)));
  const a=r.pts[i-1],b=r.pts[i+1],k=r.dir*6/Math.max(.1,a.distanceTo(b));
  hvx=(b.x-a.x)*k;hvz=(b.z-a.z)*k;snd('jump',.38)
 }
 const tmp=new T.Vector3();
 function ride(dt){
  // Limit a single displacement to less than the thickness of a built wall.
  if(dt>1/90){
   const n=Math.ceil(dt*90);
   for(let i=0;i<n&&zip?.rail;i++)ride(dt/n);
   return
  }
  const r=zip;
  zt=Math.min(1,zt+dt*(16+7*Math.sin(zt*Math.PI))/r.len);
  const f=40*(r.dir===1?zt:1-zt),i=Math.min(39,Math.floor(f)),a=r.pts[i],b=r.pts[i+1];
  tmp.lerpVectors(a,b,f-i);
  // Player-built pieces can block a line after a match has started.
  for(const q of FrontierWorld.boxNear(tmp.x,tmp.z)){
   if(q.inactive||q.chunk&&!q[5]||tmp.x<q[0]-.14||tmp.x>q[1]+.14||tmp.z<q[2]-.14||tmp.z>q[3]+.14||tmp.y>=q[8]-.12||tmp.y+1.68<=q[7])continue;
   zip=null;cooldown=.58;vy=0;return
  }
  pl.position.copy(tmp);pl.rotation.y=Math.atan2((b.x-a.x)*r.dir,(b.z-a.z)*r.dir);walk+=dt*10;
  if(zt>=1){zip=null;cooldown=.47;vy=1.15;jb=0}
 }
 const hidden=new T.Matrix4().makeScale(0,0,0);
 function showDoor(g,visible){
  if(!g.facade)return;
  g.facade.setMatrixAt(g.slot,visible?g.closed:hidden);
  g.facade.instanceMatrix.needsUpdate=true
 }
 function unlatch(g){
  g.open=true;
  if(g.lasers)g.lasers.visible=false;
  say('Открыто! Забирай добычу');snd('pickup',.66)
 }
 function step(p,dt,onFoot){
  cooldown=Math.max(0,cooldown-dt);clock+=dt;
  for(const s of sites){
   const g=s.gate;
   if(!g)continue;
   if(g.open){
    if(g.lift<1){
     const f=g.lift=Math.min(1,g.lift+dt*1.66);
     g.group.position.y=g.at.y+4.15*f*f*(3-2*f);
     if(!g.clear&&g.group.position.y>=g.at.y+1.88){
      g.clear=true;showDoor(g,false);FrontierWorld.detachBox(g.box);BOT_NAV.ready=false
     }
     if(f>=1)g.group.visible=false
    }
    continue
   }
   const local=onFoot&&Math.abs(p.x-s.x)<22&&Math.abs(p.z-s.z)<22&&Math.abs(p.y-g.at.y)<2.45;
   if(g.lasers&&s.near.visible){
    const flash=(Math.sin(clock*2+s.v)+1)*.5;
    g.lasers.position.y=g.at.y+1.74*flash;
    if(local&&Math.abs(p.z-g.lasers.position.z)<.54&&Math.abs(p.x-s.x)<2.86&&
       p.y+1.72>g.lasers.position.y+.36&&p.y<g.lasers.position.y+1.59&&clock>(g.next||0)){
     g.next=clock+8;say('Тревога! Соперники услышали сигнал');snd('bell',.7);
     botHearGunshot(g.at.x,g.at.z,{boom:true})
    }
   }
   if(local&&!g.ritual&&p.z<s.z-8.4&&g.back[5]>0&&!g.warned){
    g.warned=true;say('Секретный вход · Разбей доски киркой')
   }else if(local&&!g.seen&&p.z>g.at.z){
    g.seen=true;say(g.ritual?'Наступи на оба золотых круга':'Стой на круге или разбей боковую стену')
   }
   for(const pad of g.pads){
    if(pad.done)continue;
    const hit=local&&pad.pos.distanceToSquared(p)<1.92**2&&p.y<pad.pos.y+.84;
    const a=pad.time;
    pad.time=hit?Math.min(1,a+dt/(g.ritual?.26:1.45)):Math.max(0,a-dt*1.24);
    if(a!==pad.time){
     pad.band.material.color.set(padColors[Math.floor(pad.time*3)]);
     pad.band.scale.x=pad.band.scale.y=3.66-pad.time*.83;
     if(pad.time===1){
      pad.done=true;
      if(g.pads.every(v=>v.done))unlatch(g);
      else {say('Один знак из двух · Найди второй круг');snd('pickup',.48)}
     }
    }
   }
  }
 }
 function reset(){
  clock=cooldown=0;
  for(const s of sites){
   const g=s.gate;if(!g)continue;
   if(g.clear){g.clear=false;showDoor(g,true);BOX.push(g.box);FrontierWorld.invalidateBoxes();BOT_NAV.ready=false}
   g.warned=g.open=g.seen=false;g.lift=g.next=0;g.group.position.copy(g.at);g.group.visible=true;
   if(g.lasers)g.lasers.visible=true;
   for(const p of g.pads){
    p.time=0;p.done=false;p.band.material.color.set(padColors[0]);p.band.scale.x=p.band.scale.y=3.66
   }
  }
 }
 function view(camera){
  if(typeof Landmarks!=="undefined")Landmarks.view(camera);
  const p=camera.position,range=DrawRanges.buildings||435;
  const detail=(55+55*DrawRanges.distance)*(camera.fov<49?1.45:1);
  for(const s of sites){
   const d=(s.x-p.x)**2+(s.z-p.z)**2;
   const present=d<(range+32+(s.root.visible||s.far.visible?12:0))**2;
   s.near.visible=s.root.visible=present&&d<(detail+26+(s.root.visible?16:0))**2;
   s.far.visible=present&&!s.root.visible;
   if(s.wheel&&s.near.visible)s.wheel.rotation.z=clock*.48
  }
 }
 function marker(ctx,name,q,big,detail){
  const s=byName.get(name);if(!s)return false;
  const r=big?6:4;
  ctx.save();ctx.translate(q[0],q[1]);ctx.rotate(.7854);
  ctx.fillStyle='#142543';ctx.fillRect(-r,-r,r*2,r*2);
  ctx.fillStyle=tints[s.kind];ctx.fillRect(1.6-r,1.6-r,2*r-3.2,2*r-3.2);
  ctx.restore();
  if(big&&(detail||s.v===0||Math.abs(pl.position.x-s.x)+Math.abs(pl.position.z-s.z)<165))islandLabel(ctx,name,q[0],q[1],tints[s.kind]);
  return true
 }
 return {nameSites,grade,tint:s=>tints[s.kind],replaces:i=>byId.has(i),reserved,build,action,board,jump,ride,view,step,reset,marker,sites}
})();
