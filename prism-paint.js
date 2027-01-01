// Local-space UVs survive suspension travel, reloading and crash deformation.
// No per-frame canvas painting. Each finish has one lazily generated texture.
const PrismPaint=(()=>{
 const T=THREE,cache=new Map(),icons=new Map(),kits=new Map(),coated=new WeakMap(),panels=new WeakMap();
 const projected=new WeakMap(),jobs=new Set(),drivers=new WeakMap();
 const swatches=[
  ['#260e1c','#ab1b21','#ff5121','#ffb52d','#fff19a'],
  ['#0a2873','#1350c5','#32c5ef','#9afffb','#f6fdff'],
  ['#230f58','#5027ad','#a04aed','#f891ff','#fff0b5'],
  ['#4d211b','#c56c13','#efad23','#ffe074','#fffacc'],
  ['#062447','#075e91','#00baa9','#7ffddb','#faffe3'],
  ['#4b1038','#a8124b','#fa3678','#ff8ca6','#fff0b3'],
  ['#271c62','#3e479e','#b47b3d','#ffda7a','#fefbd0']
 ];
 const paints=[
  ['#3c102a','#c41b33','#ff4b23','#ffbb18','#fff49f'],
  ['#041c53','#14378b','#168ede','#50f6f4','#f9ffff'],
  ['#180b42','#50208a','#c244df','#ff73ab','#ffc783'],
  ['#062533','#005d64','#00c694','#82ffa8','#ffe698']
 ];
 function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
 function pattern(o){
  const car=o.kind==='car',key=(car?'c':'w')+o.id;if(cache.has(key))return cache.get(key);
  const v=car?o.v:o.id===41?6:o.v,p=(car?paints:swatches)[v],rnd=random(435+v*132);
  const c=surface(car?1024:512,512),b=c.getContext('2d');
  b.scale(c.width/512,1);
  function path(color,points,width){
   b.beginPath();b.moveTo(...points[0]);for(let i=1;i<points.length;i++)b.lineTo(...points[i]);
   if(width){b.strokeStyle=color;b.lineWidth=width;b.stroke()}else{b.closePath();b.fillStyle=color;b.fill()}
  }
  function dot(x,y,r,col){b.beginPath();b.arc(x,y,r,0,Math.PI*2);b.fillStyle=col;b.fill()}
  function star(x,y,r,col){path(col,[[x-r,y],[x-r*.18,y-r*.18],[x,y-r*1.55],[x+r*.18,y-r*.18],[x+r,y],[x+r*.18,y+r*.18],[x,y+r*1.55],[x-r*.18,y+r*.18]])}
  const bg=b.createLinearGradient(0,0,450,248);
  [0,1,2,1].forEach((j,i)=>bg.addColorStop(i/3,p[j]));b.fillStyle=bg;b.fillRect(0,0,512,512);
  if(!car&&(v===0||v===1||v===2||v===3)){
   // A connected triangular mosaic, with long veins crossing the facets.
   const rows=[],s=[48,68,57,91][v];
   for(let j=0;j<16;j++){
    const row=[];rows.push(row);
    for(let i=0;i<15;i++){
     const a=[(i-1+rnd()*.62)*s,(j-1+rnd()*.64)*s*.87];row.push(a);
     if(i&&j){
      const l=row[i-1],r=rows[j-1][i],k=rows[j-1][i-1];
      path(p[rnd()<.18?0:1+Math.floor(rnd()*2)],[a,r,l]);
      path(p[1+Math.floor(rnd()*3)],[k,r,l]);
      const edge=[k,l,a];path(v===0?p[2]:'#ffffff55',edge,v===0?6:1.2);
      if(rnd()<.24)path(p[4],edge,v===0?2.8:1.8)
     }
    }
   }
   if(v===0){b.fillStyle='#22041989';b.fillRect(0,0,512,512)}
   if(v===2||v===3)for(let i=0;i<13;i++){
    const x=rnd()*512,y=rnd()*512,w=7+rnd()*20;
    path(p[0],[[x,y-w*2],[x+w,y],[x,y+w*2],[x-w,y]]);
    path(p[4],[[x,y-w*1.4],[x+w*.7,y],[x,y+w*1.4],[x-w*.7,y],[x,y-w*1.4]],2)
   }
  }else if(!car){
   for(let i=-3;i<16;i++){
    const wave=[];for(let x=-2;x<517;x+=3)wave.push([x,i*43+Math.sin(x/41+i*.64)*22+10*Math.sin(x/17+i*.64)]);
    path(p[i%2?2:3],wave,v===6?7:27);path(p[4],wave,2.8)
   }
   if(v===5)for(let i=0;i<44;i++){
    const x=rnd()*512,y=rnd()*512;
    dot(x,y,13,p[0]);dot(x,y,10,p[2]);dot(x+3,y-3,4,p[4])
   }
   if(v===6)for(let i=0;i<8;i++)for(let j=0;j<6;j++){
    const x=80*i,y=j*105;path(p[4],[[x-22,y-30],[x+22,y-30],[x-22,y+30],[x+22,y+30],[x-22,y-30]],4)
   }
  }else{
   // Mirrored flanks and a separate centre motif over the roof and bonnet.
   for(const side of [1,-1]){
    b.save();if(side<0){b.translate(0,512);b.scale(1,-1)}
    if(v===0){
     for(let i=0;i<9;i++){
      const y=12+29*i,x=205+rnd()*273;
      path(p[0],[[0,y-22],[x,y-12],[x-102,y+22],[x-78,y+4],[0,y+28]]);
      path(p[i%2?3:2],[[0,y-14],[x-14,y-10],[x-110,y+14],[x-86,y],[0,y+19]]);
      path(p[4],[[0,y-11],[x-28,y-9],[x-90,y+3]],3)
     }
    }else if(v===1){
     for(let i=0;i<17;i++){
      const x=i*32,y=115+rnd()*112;
      path(p[i%3+1],[[x-90,0],[x+57,0],[x+116,y],[x+26,y*.44]]);
      path(p[4],[[x+8,0],[x+116,y],[x+38,y*.4]],3)
     }
     for(let j=0;j<2;j++)path(p[3+j],[[0,205-j*19],[205,180-j*19],[333,219-j*19],[512,165-j*19]],9-j*5)
    }else if(v===2){
     const sun=b.createLinearGradient(0,44,0,180);sun.addColorStop(0,'#fffdb9');sun.addColorStop(1,'#ff2d8a');dot(237,114,77,sun);
     for(let i=0;i<8;i++)path(p[1],[[135,113+i*10],[351,113+i*10]],2+i*.65);
     path(p[0],[[0,0],[0,159],[94,130],[141,165],[215,106],[269,144],[347,88],[413,132],[512,82],[512,0]]);
     for(let j=0;j<11;j++)path('#53ecff',[[203+(j-5)*23,91],[(j-2)*88,0]],2);
     for(let j=0;j<6;j++)path(p[3],[[0,j*j*3.6],[512,j*j*3.6]],2);
     for(let j=0;j<3;j++)path(p[2+j],[[0,233-14*j],[219,196-14*j],[512,236-14*j]],8)
    }else{
     for(let j=0;j<7;j++)for(let i=-1;i<12;i++){
      const x=52*i+(j%2?26:0),y=j*38-8;
      path(p[0],[[x-27,y],[x,y+36],[x+27,y],[x,y-12]]);
      path(p[(i+2*j+3)%3+1],[[x-24,y],[x,y+31],[x+24,y],[x,y+8]]);
      path(p[4],[[x-24,y],[x,y+31],[x+24,y]],2.1)
     }
     path(p[0],[[0,124],[139,95],[290,139],[416,84],[512,135]],17);
     path(p[4],[[0,124],[139,95],[290,139],[416,84],[512,135]],4)
    }
    b.restore()
   }
   for(const side of [-1,1]){
    const y=256+side*15;
    path(p[0],[[0,y],[130,y],[245,y+side*21],[355,y],[512,y]],17);
    path(p[4],[[0,y],[130,y],[245,y+side*21],[355,y],[512,y]],5)
   }
   for(let j=0;j<3;j++)path(p[4],[[385+28*j,214],[411+28*j,256],[385+28*j,298]],8)
  }
  for(let i=0;i<105;i++)star(rnd()*512,rnd()*512,rnd()**4*9+1,'#ffffebb0');
  const tex=new T.CanvasTexture(c);tex.anisotropy=4;
  if(!car)tex.wrapS=tex.wrapT=T.RepeatWrapping;
  cache.set(key,tex);return tex
 }
 function icon(o){
  if(!icons.has(o.id)){
   const c=surface(280,280),b=c.getContext('2d'),art=pattern(o).image;
   const bg=b.createRadialGradient(150,125,6,125,132,180);
   bg.addColorStop(0,'#7a8fd1');bg.addColorStop(1,'#0c1341');b.fillStyle=bg;b.fillRect(0,0,280,280);
   b.save();b.translate(140,140);b.rotate(-.49);b.translate(-140,-140);
   b.fillStyle='#111530';b.fillRect(25,99,206,59);b.fillRect(179,108,93,32);b.fillRect(55,134,33,76);b.fillRect(113,131,39,59);b.fillRect(35,86,114,26);
   b.drawImage(art,29,103,169,50);b.drawImage(art,119,156,27,28);
   for(let j=0;j<3;j++){b.fillStyle='#aefaff';b.fillRect(197+17*j,103,8,43);b.fillStyle='#2c1442';b.fillRect(46+19*j,116,10,24)}
   b.fillStyle='#fff8ba';b.fillRect(40,91,64,5);b.fillRect(251,107,7,34);b.restore();
   b.save();b.translate(222,216);b.rotate(.7854);b.fillStyle='#fff4cf';b.fillRect(-32,-32,64,64);b.drawImage(art,-28,-28,56,56);b.restore();
   icons.set(o.id,c.toDataURL())
  }
  return '<img class="skinPortrait" alt="" src="'+icons.get(o.id)+'">'
 }
 function weapon(g,o){
  const id=o?.id??-1;if(coated.get(g)===id)return;coated.set(g,id);
  g.traverse(m=>{
   if(!m.isMesh)return;
   if(!panels.has(m)){
    const src=m.material,h=src.color?.getHex();
    if(!src.isMeshStandardMaterial||[0x1b1d22,0xc79a4a,0x1d6fff].includes(h))return;
    panels.set(m,{src,geo:m.geometry})
   }
   const {src,geo}=panels.get(m);
   if(!o){m.material=src;m.geometry=geo;return}
   // Preserve the seams and mirrored faces of each separate gun component.
   m.updateMatrix();
   if(!projected.has(geo))projected.set(geo,new Map());
   const table=projected.get(geo),key=m.matrix.elements.join(',');
   if(!table.has(key)){
    const copy=geo.clone(),a=copy.attributes.position,uv=[],v=new T.Vector3();
    for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i).applyMatrix4(m.matrix);
     uv.push(v.x*.94+v.z*.28+.12,v.y*1.03+v.z*.84+.45)
    }
    copy.setAttribute('uv',new T.Float32BufferAttribute(uv,2));table.set(key,copy)
   }
   m.geometry=table.get(key);
   const shade=src.color.getHex()===0x2a2f38,key2=id*2+Number(shade);
   if(!kits.has(key2)){
    const map=pattern(o);
    kits.set(key2,new T.MeshStandardMaterial({color:shade?0x544b75:0xffffff,map,roughness:.35,metalness:.25,emissiveMap:map,emissive:shade?0x15111e:0x322441}))
   }
   m.material=kits.get(key2)
  })
 }
 // UVs are baked before any dents, on shared models just once.
 function prepare(body,base){
  for(const m of body.children)if(m.isMesh&&m.material.color?.getHex()===base&&!m.material.transparent){
   m.userData.enamel=true;
   const a=m.geometry.attributes.position,uv=[];
   for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
    uv.push(.5+z/4.8,.5+(x+Math.sign(x)*Math.max(0,1.06-y)*1.54)/5.04)
   }
   m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
 }
 const tracks=new WeakMap();
 function coat(mat,s){
  tracks.set(mat,s);
  mat.customProgramCacheKey=()=> 'prism-coat-v1';
  mat.onBeforeCompile=shader=>{
   shader.uniforms.finishTime=s.time;
   shader.uniforms.baseCoat=s.base;
   shader.fragmentShader='uniform float finishTime;\nuniform vec3 baseCoat;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
    '#include <map_fragment>',
    'float wave = finishTime * 1.27 - 1.12 + vUv.x + .036*sin(25.*vUv.y + finishTime*5.);',
    'float cover = smoothstep(-.105,.105,wave);',
    'float lightBand = 1. - smoothstep(.002,.054,abs(wave));',
    'diffuseColor.rgb = mix(baseCoat * diffuse, diffuseColor.rgb, cover) + lightBand*vec3(.44,1.15,1.42);'
   ].join('\n'))
  };mat.needsUpdate=true
 }
 function transfer(m,old){const s=tracks.get(old);if(s){coat(m,s);old.dispose()}}
 function board(car,o,instant=false){
  if(!o||drivers.has(car))return;
  const body=car.children[0],job={time:{value:instant?1:0},base:{value:new T.Color(body.userData.basePaint)}};
  for(const m of body.children)if(m.userData.enamel){
   const src=m.material,mat=src.clone(),wear=Math.min(1,src.color.getHex()===body.userData.basePaint?1:.43);
   mat.map=pattern(o);mat.color.setScalar(wear);mat.shininess=76;mat.specular.setHex(0xaaaacc);
   coat(mat,job);m.material=mat
  }
  drivers.set(car,o.id);
  if(!instant)jobs.add(job)
 }
 function tick(dt){for(const j of jobs){const t=j.time;t.value=Math.min(1,t.value+dt/1.18);if(t.value===1)jobs.delete(j)}}
 function reset(cars){
  jobs.clear();
  for(const car of cars)if(drivers.has(car)&&!car.userData.wear)for(const m of car.children[0].children)if(m.userData.enamel)m.material.dispose()
 }
 return {prepare,transfer,board,weapon,icon,tick,reset,pattern}
})();
