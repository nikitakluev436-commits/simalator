// Material-specific, tileable construction finishes.
const BuildFinish=(()=>{
 const T=THREE,cache=new Map(),previews=new Map();
 const palettes=[
  ['#8d4031','#bc6248','#512b28','#e09171','#e6ba85'],
  ['#2679ae','#4297ca','#16446b','#71c5ef','#badfff'],
  ['#75449c','#9964bd','#432967','#c593e3','#e1c3fa'],
  ['#a47324','#ce9b43','#624311','#ebc66d','#ffeba6'],
  ['#078372','#2caf92','#064346','#85fbd9','#ffef9b'],
  ['#bd2779','#f35da3','#63184f','#ff9dcf','#fff7af'],
 ];
 const natural=['#93887b','#b1a799','#574e47','#d3c8b7','#e8dfd2'];
 function texture(kind,colors){
  const [base,light,dark,edge,accent]=colors,c=document.createElement('canvas');
  c.width=c.height=256;const g=c.getContext('2d');let seed=1871+['wood','stone','concrete','metal'].indexOf(kind)*173;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const line=(color,w,points)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
  rect(base,0,0,256,256);
  if(kind==='wood'){
   for(let row=0;row<4;row++){
    const y=row*64;rect(row%2?base:light,0,y,256,64);
    for(let j=0;j<19;j++){
     const yy=y+5+j*3,phase=random()*6.28,amp=1+random()*2.5,pts=[];
     for(let x=0;x<=256;x+=8)pts.push([x,yy+Math.sin(x*Math.PI/64+phase)*amp]);
     g.globalAlpha=.25+random()*.32;line(j%3?dark:edge,.6+random()*1.2,pts)
    }g.globalAlpha=1;
    const joint=(row%2?178:72);rect(dark,joint,y,3,64);rect(edge,joint+3,y+2,1,60);
    const kx=(row*67+112)%230+12,ky=y+29;
    for(let r=3;r<13;r+=3){g.strokeStyle=dark;g.globalAlpha=.5;g.lineWidth=1;g.beginPath();g.ellipse(kx,ky,r*1.7,r*.48,0,0,Math.PI*2);g.stroke()}g.globalAlpha=1;
    rect(dark,0,y,256,4);rect(edge,0,y+4,256,2);
    for(const x of [8,248,joint-6,joint+10]){g.fillStyle=dark;g.beginPath();g.arc(x,y+10,2.1,0,6.29);g.fill();rect(accent,x-1,y+8,1.5,1)}
   }
  }else if(kind==='stone'){
   rect(dark,0,0,256,256);
   for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
    const x=col*76+(row%2?38:0),y=row*64,w=74,h=61;
    const points=[[x+5,y+2],[x+w-5,y+2],[x+w,y+8],[x+w-2,y+h-5],[x+w-8,y+h],[x+5,y+h-1],[x+1,y+h-7],[x+2,y+8]];
    g.fillStyle=(row+col+8)%3===0?light:base;g.beginPath();points.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();g.fill();
    line(edge,2,[[x+3,y+9],[x+6,y+4],[x+w-6,y+4]]);line(dark,2,[[x+6,y+h-2],[x+w-6,y+h-2],[x+w-2,y+h-7]]);
    for(let j=0;j<8;j++){const u=x+7+random()*(w-14),v=y+8+random()*(h-16);g.globalAlpha=.24;line(j%2?edge:dark,1,[[u,v],[u+3+random()*8,v-2]])}g.globalAlpha=1
   }
  }else if(kind==='concrete'){
   rect(base,0,0,256,256);
   for(let row=0;row<2;row++)for(let col=0;col<2;col++){
    const x=col*128,y=row*128;rect((row+col)%2?base:light,x+2,y+2,124,124);
    rect(dark,x,y,128,3);rect(dark,x,y,3,128);rect(edge,x+3,y+3,123,1);rect(edge,x+3,y+3,1,123);
    for(const dx of [13,115])for(const dy of [13,115]){
     g.fillStyle=dark;g.beginPath();g.arc(x+dx,y+dy,3.2,0,6.29);g.fill();
     g.strokeStyle=edge;g.lineWidth=1;g.beginPath();g.arc(x+dx+.6,y+dy+.6,3.5,0,3);g.stroke()
    }
   }
  }else{
   for(let x=0;x<256;x+=32){rect(dark,x,0,4,256);rect(light,x+4,0,6,256);rect(edge,x+5,0,1,256)}
   for(let y of [5,251]){rect(dark,0,y,256,3);for(let x=14;x<256;x+=32){g.fillStyle=accent;g.beginPath();g.arc(x,y+1,2,0,6.29);g.fill()}}
  }
  // Fine, deterministic surface grain keeps large panels from looking flat.
  const pixels=g.getImageData(0,0,256,256),a=pixels.data;
  for(let i=0;i<a.length;i+=4){const n=(random()-.5)*(kind==='concrete'?18:9);for(let j=0;j<3;j++)a[i+j]=Math.max(0,Math.min(255,a[i+j]+n))}
  g.putImageData(pixels,0,0);
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;if(T.sRGBEncoding)tex.encoding=T.sRGBEncoding;return tex
 }
 function surface(kind,colors,v){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');g.scale(2,2);g.lineJoin=g.lineCap='round';
  const [base,light,dark,edge,accent]=colors;
  let seed=907+v*83;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function grad(x,y,u,w,...cols){
   const f=g.createLinearGradient(x,y,u,w);cols.forEach((a,i)=>f.addColorStop(i/(cols.length-1),a));return f
  }
  function box(a,x,y,w,h){g.fillStyle=a;g.fillRect(x,y,w,h)}
  function stroke(a,w){g.strokeStyle=a;g.lineWidth=w;g.stroke()}
  function fill(a){g.fillStyle=a;g.fill()}
  function path(p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1])}
  function line(a,w,...p){path(p);stroke(a,w)}
  function poly(a,...p){path(p);g.closePath();fill(a)}
  function oval(a,x,y,r,h=r){g.beginPath();g.ellipse(x,y,r,h,0,0,6.284);fill(a)}
  function bolt(x,y,r=3){
   oval('#02051d99',x,y+1,r+1);oval(grad(x,y-r,x,y+r,'white',edge,dark),x,y,r);line(dark,.85,x-1,y+1,x+1,y-1)
  }
  const gold=grad(0,40,0,210,'#ff9323','#fff490','#ffc337','#fff4ae','#ed841b');
  box(dark,0,0,256,256);
  if(kind==='wood'){
   for(let j=0;j<5;j++){
    const y=j*51.2;
    box(grad(0,y,0,y+50,edge,j%2?light:base,base,dark),0,y+1,256,49);
    const cx=30+rnd()*190;
    for(let k=0;k<20;k++){
     g.beginPath();const yy=k*2.2+4;
     for(let x=0;x<=256;x+=4)g.lineTo(x,y+yy+Math.sin(x/18+k*.5+j)*1.45+Math.sign(yy-25)*7*Math.exp(-((x-cx)**2/470+(yy-25)**2/92)));
     stroke(k%4?dark+'66':edge+'88',.5+rnd())
    }
    oval(dark,cx,y+25,9,3);oval(light,cx-2,y+25,4,1.4);
    line(edge,1.6,0,y+2,256,y+2)
   }
   for(const x of [4,233]){
    box('#0004',x-3,0,25,256);box(grad(x,0,x+19,0,edge,base,light,base,dark),x,0,19,256);
    for(let j=0;j<6;j++)line(dark+'66',.8,x+3+j*2,0,x+5+j*2,120,x+3+j*2,256);
    for(const y of [16,126,240])bolt(x+9,y,3.6)
   }
  }else if(kind==='stone'){
   for(let j=0;j<5;j++)for(let i=-1;i<4;i++){
    const x=i*85.33+(j%2)*42.66,y=j*51.2,a=4+rnd()*7,b=5+rnd()*6;
    poly(grad(x,y,x+15,y+50,edge,light,rnd()<.5?base:light,base),x+2,y+a,x+a,y+2,x+78,y+2,x+84,y+8,x+83,y+49-b,x+84-b,y+49,x+7,y+49,x+2,y+43);
    line(accent,1.8,x+3,y+a,x+a,y+3,x+76,y+3);
    poly(dark+'77',x+4,y+39,x+13,y+44,x+77,y+43,x+82,y+35,x+82,y+40,x+74,y+49,x+8,y+49);
    for(let n=0;n<12;n++){const u=x+8+rnd()*61,w=y+6+rnd()*34;poly(n%2?dark+'30':accent+'35',u,w,u+3+rnd()*8,w-2,u+3,w+3)}
    if(rnd()<.54)line(dark+'aa',1.2,x+27,y+3,x+32,y+10,x+29,y+13,x+37,y+19)
   }
  }else if(kind==='metal'){
   for(let x=0;x<256;x+=32){
    box(grad(x,0,x+32,0,dark,base,light,edge,base,dark),x,0,31,256);
    box(edge,x+9,0,2,256);box(dark,x+24,0,3,256)
   }
   for(const s of [-1,1]){
    g.save();g.translate(128,128);g.rotate(s*.7854);
    box('#08092188',-12,-190,29,380);box(grad(-11,0,11,0,accent,light,base,dark),-11,-190,22,380);
    line(edge,1,7,-180,7,180);for(let j=-3;j<=3;j++)bolt(0,j*43);g.restore()
   }
   for(const y of [0,232]){
    box(grad(0,y,0,y+24,edge,light,base,dark),0,y,256,24);
    for(let x=16;x<256;x+=32)bolt(x,y+11,4)
   }
   poly(dark,128,80,176,128,128,176,80,128);poly(base,128,85,171,128,128,171,85,128)
  }else{
   for(const x of [0,128])for(const y of [0,128]){
    box(grad(x,y,x+95,y+125,edge,light,base),x+1,y+1,126,126);
    line(accent,1.5,x+3,y+124,x+3,y+3,x+124,y+3);
    for(let n=0;n<630;n++)oval(n%4?dark+'42':accent+'66',x+4+rnd()*120,y+4+rnd()*120,rnd()**3*1.35+.13);
    for(let u of [14,114])for(let w of [14,114]){
     oval(edge,x+u,y+w+1,4.5);oval(dark,x+u,y+w,4.4);oval(base,x+u,y+w+1,2.9)
    }
    line(dark+'88',1,x+94,y+126,x+89,y+112,x+95,y+103,x+86,y+90)
   }
  }
  // One design language per skin, with separate placement for each substrate.
  function emblem(x,y,s){
   g.save();g.translate(x,y);g.scale(s,s);
   const enamel=grad(-15,-46,14,46,'#fffbd2','#ffbc21','#fff89b','#fa8a17');
   function trim(w=6,col=enamel){stroke('#230c32aa',w+4);stroke(col,w);stroke('#fff9c2aa',1)}
   if(v===0||v===3){
    g.beginPath();g.arc(0,v===0?6:-31,v===0?25:8,0,6.284);trim(v===0?9:6,v===0?grad(0,-21,0,34,'#fff4d3','#716272','#302a42','#c6b5a6'):enamel);
    if(v===0){box(dark,-11,-43,22,32);box(enamel,-8,-40,16,26);bolt(0,-32)}
    else{
     g.beginPath();g.moveTo(-34,7);g.bezierCurveTo(-26,42,26,42,34,7);g.moveTo(0,36);g.lineTo(0,-21);g.moveTo(-19,-12);g.lineTo(19,-12);trim(7);
     for(const d of [-1,1])poly(enamel,d*38,-4,d*19,9,d*40,17)
    }
   }else if(v===2){
    g.shadowColor='#ff61ff';g.shadowBlur=18;g.beginPath();g.arc(0,0,32,0,6.284);trim(3,'#ffabff');
    for(let j=0;j<4;j++){
     g.rotate(Math.PI/2);poly('#ffdeff',0,-51,14,-14,0,0,-14,-14);
     poly('#fd6eff',0,-43,11,-11,0,0);poly('#8923da',0,-43,-11,-11,0,0)
    }g.shadowBlur=0;oval('#fff',0,0,4)
   }else if(v===4){
    g.beginPath();g.moveTo(-45,17);g.bezierCurveTo(-19,20,6,-53,35,-24);g.bezierCurveTo(52,-7,19,8,23,-11);trim();
    g.beginPath();g.moveTo(-39,31);g.bezierCurveTo(-6,28,7,-10,12,3);g.bezierCurveTo(18,22,30,20,43,10);trim(4)
   }else if(v===5){
    g.beginPath();g.moveTo(0,38);g.bezierCurveTo(-70,-9,-23,-53,0,-17);g.bezierCurveTo(23,-53,70,-9,0,38);trim();
    for(const d of [-1,1]){g.beginPath();g.moveTo(0,21);g.bezierCurveTo(d*43,-5,d*12,-27,d*12,-6);trim(3)}
   }
   g.restore()
  }
  if(v===1){
   const ice=grad(0,0,0,65,'white','#b2faff','#2998ef','#b3feff');
   const n={wood:7,stone:11,metal:5,concrete:8}[kind];
   for(let i=0;i<n;i++){
    const x=(i+.36+rnd()*.3)*256/n,y=(kind==='metal'?25:11)+rnd()*41,w=4+rnd()*7;
    poly(dark+'88',x-w,6,x+3,y+5,x+w+4,6);
    poly(ice,x-w,6,x-w*.54,y*.76,x,y,x+w,6);poly('#ffffffcd',x-w*.7,9,x,y*.88,x-1,9)
   }
   for(let i=0;i<26;i++){
    const h=6+rnd()*7;oval('#82caff',i*10,3,14,h+3);oval('#efffff',i*10,2,14,h)
   }
   for(let j=0;j<7;j++){
    const x=22+rnd()*210,y=59+rnd()*181,r=2+rnd()*6;
    poly('white',x,y-r,x+1,y-1,x+r,y,x+1,y+1,x,y+r,x-1,y+1,x-r,y,x-1,y-1)
   }
  }else{
   if(v===0){
    for(let j=1;j<=4;j++){
     const d=j*24;g.beginPath();g.moveTo(0,d);g.quadraticCurveTo(d*.87,d*.8,d,0);stroke('#492519',6);stroke('#eca862',4);g.setLineDash([2,4]);stroke('#fff0ac',3);g.setLineDash([])
    }
    for(let i=1;i<4;i++)line('#ffd285',3,i*24,0,i*18,59,i*12,87)
   }
   if(kind==='concrete'){emblem(64,65,.68);emblem(192,192,.68)}
   else if(kind==='metal')emblem(128,128,.76);
   else if(v===0)emblem(192,138,1);
   else emblem(128,131,kind==='wood'?1.36:1.14);
   if(v>=2)for(const x of [0,256])for(const y of [0,256]){
    g.save();g.translate(x,y);g.scale(x?-1:1,y?-1:1);
    poly(v===2?'#cd7aff':gold,0,0,41,0,0,41);bolt(11,11,4);g.restore()
   }
  }
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t
 }
 function get(kind,skin=null){
  const key=kind+':'+(skin?.id??'base');if(cache.has(key))return cache.get(key);
  const colors=skin?palettes[skin.v]||palettes[1]:natural,relief=texture(kind,colors),map=skin?surface(kind,colors,skin.v):relief;
  const mat=new T.MeshStandardMaterial({map,bumpMap:relief,bumpScale:kind==='stone'?.055:.025,
   roughness:kind==='metal'?.46:.84,metalness:kind==='metal'?.32:.025});
  cache.set(key,mat);return mat
 }
 function preview(kind,skin,fallback){
  const key=kind+':'+(skin?.id??'base');
  if(!previews.has(key)){
   const m=(skin?get(kind,skin):fallback||get(kind)).clone();
   m.transparent=true;m.opacity=.52;m.depthWrite=false;previews.set(key,m)
  }
  return previews.get(key)
 }
 return {get,preview}
})();
