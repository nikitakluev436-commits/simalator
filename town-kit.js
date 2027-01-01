// One shared surface per finish. Sample in metres, even on narrow window jambs.
const TownKit=(()=>{
 const T=THREE,finishes=new Map(),walls=Array.from({length:4},()=>new T.BoxGeometry()),panes=new T.BoxGeometry();
 let seed=90421;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function paint(type){
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const c=cv.getContext('2d'),rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function line(x,y,u,v,color,size){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=size;c.strokeStyle=color;c.stroke()
  }
  if(type===5){
   rect(0,0,512,512,'#f8f6ef');
   for(let j=0;j<8;j++){
    const y=j*64;
    rect(0,y,512,64,'rgba(132,91,66,'+rand()*.075+')');
    rect(0,y,512,2,'#54403438');rect(0,y+2,512,2,'#ffffffda');
    const x=32+Math.floor(rand()*440);
    rect(x,y,2,64,'#51353038');
    for(let i=0;i<57;i++){
     const u=rand()*512,v=y+rand()*64;
     line(u,v,u+rand()*73,v+rand()*1.3,'#83593512',rand()*2)
    }
   }
   for(let i=0;i<3200;i++)rect(rand()*512,rand()*512,rand()*3,1,'#8563471c')
  }else if(type===4){
   const sky=c.createLinearGradient(0,0,0,512);
   sky.addColorStop(0,'#145ba9c5');sky.addColorStop(.65,'#58cde984');sky.addColorStop(1,'#1675acb6');
   rect(0,0,512,512,sky);
   for(const [k,width] of [[110,24],[157,9],[412,82],[490,10],[540,22]])
    line(k,-10,k-315,522,'#e5ffff80',width);
   c.lineWidth=16;c.strokeStyle='#17365b8a';c.strokeRect(1,1,510,510);
   c.lineWidth=5;c.strokeStyle='#eeffffeb';c.strokeRect(10,10,492,492);
   rect(0,149,512,7,'#174066dd');rect(0,156,512,3,'#e5ffffe6');
   rect(253,0,7,512,'#194467dd');rect(260,0,3,512,'#eeffffef')
  }else{
   const brick=type===1,plank=type===0||type===3;
   rect(0,0,512,512,brick?'#fffbec':'#f9f5f0');
   if(brick||plank){
    const rows=brick?12:type===0?10:8,step=512/rows,width=brick?128:256;
    for(let j=0;j<rows;j++){
     const y=j*step;
     for(let k=-1;k<512/width;k++){
      const x=k*width+(j%2)*width/2,x0=x+1,y0=y+1;
      const tint=brick?189+Math.floor(rand()*47):221+Math.floor(rand()*30);
      rect(x0,y0,width-2,step-2,'rgb('+tint+','+(tint-3)+','+(tint-5)+')');
      if(brick){
       rect(x+2,y+1,width-4,3,'#643a2638');rect(x+3,y+step-6,width-6,4,'#ffffff85');
       for(let l=0;l<7;l++)rect(x+7+rand()*(width-20),y+5+rand()*(step-12),4+rand()*10,2.5,'#fff4d530')
      }else{
       rect(x,y,width,5,'#45354d56');rect(x,y+5,width,3,'#75525224');rect(x+1,y+step-4,width-2,4,'#ffffffd4');
       rect(x,y+1,2,step-1,'#35294e47');
       for(let l=0;l<13;l++){
        const a=x+rand()*174,b=y+9+rand()*(step-16);
        line(a,b,a+rand()*62,b+rand()*3,rand()<.4?'#ffffff8a':'#59364118',.6+rand()*1.5)
       }
       for(const a of [x+8,x+width-8])rect(a,y+step*.56,3,3,'#382d4a64')
      }
     }
    }
   }
   for(let i=0;i<(type===2?12500:2800);i++){
    const x=rand()*512,y=rand()*512;
    rect(x,y,1+rand()*5,1+rand()*3,rand()>.4?'#6144531a':'#ffffff59')
   }
   if(type===2)for(let j=0;j<4;j++){
    rect(0,j*128,512,3,'#4b364439');rect(0,j*128+3,512,3,'#fffeec');
    rect((j%2)*256,j*128,3,128,'#41345132')
   }
  }
  const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;
  if(type!==4){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8}
  return t
 }
 function material(g,fallback){
  if(finishes.has(g))return finishes.get(g);
  const k=g===panes?4:walls.includes(g)?walls.indexOf(g):g.isBoxGeometry||g.type==="BoxGeometry"?5:-1;
  if(k<0)return fallback;
  const m=k===4?new T.MeshBasicMaterial({map:paint(k),transparent:true,depthWrite:false}):
   new T.MeshLambertMaterial({map:paint(k)});
  if(k!==4){m.side=T.DoubleSide;m.depthWrite=true;m.transparent=false}
  if(k>=0&&k<4){m.polygonOffset=true;m.polygonOffsetFactor=.45;m.polygonOffsetUnits=1}
  if(k===4&&typeof Solstice!=='undefined')m.onBeforeCompile=s=>{
   s.uniforms.paneNight=Solstice.night;
   s.fragmentShader='uniform float paneNight;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 cell=fract(vUv*vec2(2.,1.42));
    float pane=smoothstep(.025,.09,min(cell.x,1.-cell.x))*smoothstep(.04,.12,min(cell.y,1.-cell.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.455,.093),paneNight*pane*.64);
    diffuseColor.a+=.09*paneNight*pane;`)
  };
  if(k!==4)m.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #ifdef USE_INSTANCING
     vec3 wp=(instanceMatrix*vec4(position,1.)).xyz;
     vUv=(abs(normal.y)>.5?wp.xz:vec2(abs(normal.x)>.5?wp.z:wp.x,wp.y))*.25;
    #endif`)
  };
  if(k!==4){
   const before=m.onBeforeCompile;
   m.customProgramCacheKey=()=> 'island-coat-'+k;
   m.onBeforeCompile=s=>{
    before(s);
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 enamel=clamp(diffuseColor.rgb,0.,1.);
     diffuseColor.rgb*=mix(vec3(.24),vec3(1.03),enamel);
     diffuseColor.rgb*=.93+.07*smoothstep(0.,.19,fract(vUv.y*2.));`)
   }
  }
  finishes.set(g,m);return m
 }
 function windowAt(put,x,y,z,width,height,axis,owner=null){
  const w=axis ? .15 : width,d=axis ? width : .15;
  const ch={parts:[],cols:[],pane:true,axis,x,y,z,width,height};
  const col=[x-w/2,x+w/2,z-d/2,z+d/2,null,1,1,y-height/2,y+height/2,'glass'];
  col.chunk=ch;col.pane=true;ch.cols.push(col);BOX.push(col);Districts.register(ch);
  if(owner)owner.window=col;
  put(panes,0xffffff,x,y,z,w,height,d,0,0,0,ch);
  return col
 }
 // Punched opening for small outlying homes and the city shopfronts.
 function shopfront(put,solid,x,y,z,span,h,axis,w,low,high,color,style){
  function part(u,v,width,height){
   const cx=axis?x:x+u,cz=axis?z+u:z,a=axis?.32:width,b=axis?width:.32;
   put(walls[style],color,cx,y+v,cz,a,height,b);solid(cx,y+v,cz,a,height,b)
  }
  part(0,low/2,span,low);part(0,(h+high)/2,span,h-high);
  const pier=(span-w)/2;
  for(const sign of [-1,1])part(sign*(w+pier)/2,(low+high)/2,pier,high-low);
  windowAt(put,x,y+(high+low)/2,z,w,high-low,axis)
 }
 return {material,walls,panes,windowAt,shopfront}
})();

// Billboards share one crack drawing and a pool of facets for all nearby windows.
const PaneFX=(()=>{
 const T=THREE,tmp=new T.Object3D(),active=[],axis=new T.Vector3(0,0,1),turn=new T.Quaternion();
 let cracks,shards;
 function build(){
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
  const shine=g.createRadialGradient(256,256,3,256,256,240);
  shine.addColorStop(0,'#ffffff');shine.addColorStop(.2,'#8dfbff76');shine.addColorStop(1,'#6adaff00');
  g.fillStyle=shine;g.fillRect(0,0,512,512);g.translate(256,256);
  for(let j=0;j<17;j++){
   g.rotate(Math.PI*2/17);g.beginPath();g.moveTo(0,0);
   const d=25*Math.sin(j*7.3);
   g.lineTo(65,d);g.lineTo(100,2*d);g.lineTo(157,-d);g.lineTo(191+42*Math.cos(j*5),d);
   g.moveTo(100,2*d);g.lineTo(81,38);g.lineTo(92,51);
   g.lineWidth=j%3?2:5;g.strokeStyle='#edffff';g.stroke()
  }
  const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
  cracks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),8);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([-.58,-.28,0,.68,-.34,0,.22,.66,0,-.58,-.28,0,.22,.66,0,-.35,.38,0],3));
  geo.setAttribute('color',new T.Float32BufferAttribute([.29,.81,1,.95,1,1,.24,.59,.95,1,1,1,.69,1,1,1,1,1],3));
  shards=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.91,depthWrite:false}),8*26);
  for(const m of [cracks,shards]){
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.frustumCulled=false;m.visible=false;m.renderOrder=3;sc.add(m)
  }
 }
 function hit(q){
  if(cam.position.distanceToSquared(q)>150*150)return;
  if(!shards)build();
  if(active.length>=8)active.shift();
  const side=Math.sign(q.axis?cam.position.x-q.x:cam.position.z-q.z)||1;
  active.push({q,side,t:0});WorldAudio.play('glass',q,.65)
 }
 function tick(dt){
  if(!active.length)return;
  let i=0,k=0;
  for(let j=active.length-1;j>=0;j--){
   const fx=active[j],{q,side}=fx,t=fx.t+=dt;
   if(t>.87){active.splice(j,1);continue}
   if(t<.21){
    tmp.position.set(q.x,q.y,q.z);tmp.quaternion.copy(cam.quaternion);
    tmp.scale.setScalar(Math.min(q.width,q.height)*(.73+1.5*t)*(1-Math.max(0,t-.135)/.075));tmp.updateMatrix();cracks.setMatrixAt(k++,tmp.matrix)
   }
   for(let l=0;l<26;l++){
    const a=2.4*l,r=.19+(l*17%23)/72,dx=Math.cos(a)*r*q.width*(.74+1.51*t),
     dz=side*(.1+t*(l%5-.9)),dy=r*q.height*Math.sin(a)+t*(1+l%6)-10*t*t;
    const scale=(.09+(l%7)*.032)*Math.min(1,(.87-t)*3);
    tmp.position.set(q.x+(q.axis?dz:dx),q.y+dy,q.z+(q.axis?dx:dz));
    tmp.quaternion.copy(cam.quaternion).multiply(turn.setFromAxisAngle(axis,a+t*(l%2?9:-7)));
    tmp.scale.set(scale*(.14+.86*Math.abs(Math.sin(t*11+l))),scale*1.47,1);
    tmp.updateMatrix();shards.setMatrixAt(i++,tmp.matrix)
   }
  }
  for(const m of [shards,cracks]){m.count=m===shards?i:k;m.visible=!!m.count;if(m.count)m.instanceMatrix.needsUpdate=true}
 }
 function reset(){active.length=0;if(shards)shards.visible=cracks.visible=false}
 return {hit,tick,reset}
})();
