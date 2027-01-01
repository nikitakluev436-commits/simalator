// A relief chart built from the real height field. Each geographical sample is read once.
const SeaChart=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let coast=null;
 let detail=false,goal=null,arrived=false,due=0,angle=0,prevGoal=null;
 const major=/Форт Шторма|Порт Ласточк|Рыбацкие мостки|Лагуна|Бухта палачей|Северная станция|Кости титана|Медный сад|Лазурный оазис|Замок ветров|Цветущие террасы|Вершина ветров|Лунная гавань|Розовый сад|Коралловый рынок|Осенний квартал/;
 function relief(canvas,height,dist,color){
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d'),im=ctx.createImageData(w,h),pixels=im.data;
  const elev=new Float32Array(w*h),depth=new Uint8Array(w*h),scale=2400/w;
  for(let i=0;i<elev.length;i++){
   const z=(i/w)|0,x=i-z*w;
   elev[i]=height(x*scale-1200,z*scale-810);
   if(elev[i]<.3)depth[i]=Math.min(66,(x?depth[i-1]:66)+1,(z?depth[i-w]:66)+1)
  }
  for(let i=elev.length-1;i>=0;i--){
   const t=elev[i],j=(i/w)|0,k=i-j*w,wx=k*scale-1200,wz=j*scale-810;
   let r,g,b;
   if(t<.3){
    const d=depth[i]=Math.min(depth[i],(k+1<w?depth[i+1]:66)+1,(j+1<h?depth[i+w]:66)+1);
    const wobble=1.5*Math.sin(.07*k+.1*j)+Math.cos(.21*k-.06*j);
    const shelf=Math.exp(-.074*Math.max(0,d+wobble-3));
    const ripple=((d+wobble*.7)|0)===8?10:0;
    r=15+shelf*21+ripple;g=87+shelf*99+ripple;b=139+shelf*52+ripple;
    if(d===1){r=168;g=245;b=224}
   }else{
    const rd=dist(wx,wz),NW=k&&j?elev[i-w-1]:t;
    let col=t<1.5?0xffdf97:t>43?0xe7f4ff:t>30?0x80969c:wz<-145?0x99c6ce:wx>252?0xe99153:wz>145?0x9ecd63:0x65bd7d;
    if(Math.abs(wx)>540||Math.abs(wz)>360)col=color(wx,wz,t);
    const hill=clamp((NW-t)*.057,-.23,.18),contour=t>4&&Math.floor(t/7)!==Math.floor((elev[i-1]||t)/7)?-.047:0;
    const shade=1+hill+contour;
    if(rd<5.5)col=rd>4.2?0xb78d54:0xffd998;
    r=(col>>16&255)*shade;g=(col>>8&255)*shade;b=(col&255)*shade
   }
   const idx=i*4;pixels[idx]=r;pixels[idx+1]=g;pixels[idx+2]=b;pixels[idx+3]=255
  }
  // The same measurements feed the water material. The distance channel
  // spans 80 metres, the height channel spans the first six metres of depth.
  const field=new Uint8Array(w*h*4);
  for(let i=0;i<depth.length;i++){
   const j=4*i;
   field[j]=Math.round(Math.min(1,depth[i]/24)*255);
   field[j+1]=Math.round(clamp(.5+elev[i]/12,0,1)*255);
   field[j+2]=Math.round(128+70*Math.sin((i%w)*.74+Math.floor(i/w)*.51)+50*Math.sin((i%w)*.27-Math.floor(i/w)*.43));
   field[j+3]=255
  }
  coast={field,w,h};
  ctx.putImageData(im,0,0);ctx.save();ctx.lineWidth=.78;ctx.strokeStyle='#cdfdf953';
  for(let y=9;y<h;y+=19)for(let x=4+(y*73)%43;x<w;x+=47){
   if(depth[y*w+x]<19)continue;
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+2,y-1.9,x+4,y);ctx.quadraticCurveTo(x+6,y+1.9,x+8,y);ctx.stroke()
  }
  ctx.restore()
 }
 function water(material,T){
  const tm={value:0};
  if(!coast||!material||!T?.DataTexture)return tm;
  const map=new T.DataTexture(coast.field,coast.w,coast.h,T.RGBAFormat,T.UnsignedByteType);
  map.generateMipmaps=false;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  material.customProgramCacheKey=()=> 'meridian-inlets-v1';
  material.onBeforeCompile=shader=>{
   if(!shader.vertexShader.includes('#include <begin_vertex>')||!shader.fragmentShader.includes('#include <color_fragment>'))return;
   if(typeof Solstice!=='undefined')Solstice.light(shader);
   else {
    shader.uniforms.isleSky={value:map};
    shader.fragmentShader='uniform sampler2D isleSky;const float isleDusk=0.,isleNight=0.;\n'+shader.fragmentShader
   }
   shader.uniforms.merSeaClock=tm;shader.uniforms.merCoast={value:map};
   shader.vertexShader='varying vec2 merSeaXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    merSeaXZ=vec2(position.x,-position.y);`);
   shader.fragmentShader='varying vec2 merSeaXZ; uniform sampler2D merCoast; uniform float merSeaClock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 merUV=merSeaXZ/vec2(2400.,1620.)+vec2(.5);
    vec3 merField=texture2D(merCoast,merUV+vec2(.5/720.,.5/486.)).rgb;
    float merMask=1.-smoothstep(.485,.50,max(abs(merUV.x-.5),abs(merUV.y-.5)));
    float merCove=merMask*(1.-smoothstep(.0,.62,merField.r));
    float merShore=merMask*smoothstep(.04,.505,merField.g);
    float merWave=sin(dot(merSeaXZ,vec2(.63,.27))+merSeaClock*1.18+merField.b*4.);
    float merEdge=merField.r*23.+merWave*.24+merField.b*.54;
    float merSurf=(1.-smoothstep(.06,.40,abs(merEdge-1.43-.36*sin(merSeaClock*1.5+merField.b))))*merCove;
    vec2 w=merSeaXZ*vec2(.026,.055);
    vec4 chop=texture2D(isleSky,w+vec2(.018,-.016)*merSeaClock);
    vec4 swell=texture2D(isleSky,w*.49+vec2(-.007,.014)*merSeaClock);
    float detail=1.-smoothstep(72.,330.,length(vViewPosition));
    float surf=merEdge+.54*(chop.g-.5)+.29*(swell.z-.5);
    float crest=smoothstep(.68,.83,dot(chop,vec4(.31,.34,.19,.16))*.74+swell.b*.26);
    float seam=1.-smoothstep(.05,.31,abs(surf-2.62-.36*sin(merSeaClock*1.5+merField.b-.95)));
    float merFoam=merSurf*(.39+.59*merField.b)+.41*seam*smoothstep(.32,.57,chop.r)*detail;
    diffuseColor.rgb=mix(vec3(.004,.099,.28),vec3(.014,.43,.53),merMask*(1.-smoothstep(.04,.93,merField.r)));
    diffuseColor.rgb*=.73+.3*swell.x+.28*chop.g;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.76,.64),merCove*.29+merShore*.45);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.096,.32),.49*isleDusk);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.037,.12),.83*isleNight);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,1.,.98),min(1.,merFoam+crest*detail*.91));
    diffuseColor.a=clamp(diffuseColor.a+.10-.17*merShore+.16*merFoam,.63,.98);`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
    float band=clamp(.51+chop.r*.6+.36*swell.z,0.,1.);
    vec3 reflected=mix(vec3(.45,.77,.95),vec3(1.,.55,.27),isleDusk);
    reflected=mix(reflected,vec3(.21,.41,.74),isleNight);
    float sunPath=pow(max(0.,dot(normalize(cameraPosition.xz-merSeaXZ+vec2(.0001)),vec2(.832,.555))),21.);
    float streak=smoothstep(.47,.83,chop.g*.56+swell.r*.32+chop.a*.12);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,reflected*(.29+.64*streak),.58*sunPath*(.37+isleDusk*.52)*band);
    gl_FragColor.rgb*=mix(vec3(.84,.96,1.),vec3(.78,.48,.61),.58*isleDusk);
    gl_FragColor.rgb+=vec3(.94,.44,.21)*sunPath*streak*isleDusk*.61;
    gl_FragColor.rgb*=1.-.48*isleNight;
    #include <tonemapping_fragment>`);
  };
  material.needsUpdate=true;
  return tm
 }
 function visible(name,x,z){
  return detail||major.test(name)||Math.hypot(x-pl.position.x,z-pl.position.z)<100
 }
 function schedule(n,big){
  if(n<due)return false;
  due=n+(big?116:66);return true
 }
 function rivals(ctx,tc,big,p,people){
  // In the small view, combine out-of-range signals into direction sectors.
  const w=tc.width,r=w*.5-10,cx=w*.5,cy=tc.height*.5,sides=new Array(16);
  for(const b of people){
   if(!b.alive||!b.active||b.state==='dropping')continue;
   const pos=b.g.position,dx=pos.x-p.x,dz=pos.z-p.z,d2=dx*dx+dz*dz;
   if(!big&&d2>212*212)continue;
   const q=tc(pos.x,pos.z);
   if(big||Math.hypot(q[0]-cx,q[1]-cy)<r){
    ctx.beginPath();ctx.arc(...q,big?3:4.3,0,6.284);
    ctx.fillStyle=big?b.colorHex:'#ff695b';ctx.fill();ctx.strokeStyle='#3e1c32';ctx.lineWidth=1.5;ctx.stroke()
   }else{
    const a=Math.atan2(dz,dx),id=(Math.round(a*8/Math.PI)+16)%16;
    if(!sides[id]||d2<sides[id].d2)sides[id]={a,d2}
   }
  }
  for(const side of sides)if(side){
   ctx.save();ctx.translate(cx,cy);ctx.rotate(side.a);
   ctx.beginPath();ctx.moveTo(r+6,0);ctx.lineTo(r-5,-5);ctx.lineTo(r-5,5);ctx.closePath();
   ctx.fillStyle='#ff8268';ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle='#512840';ctx.stroke();ctx.restore()
  }
 }
 function mark(ctx,tc,big,p){
  const w=tc.width,h=tc.height;
  ctx.save();
  if(big){
   ctx.strokeStyle='#ecffff20';ctx.lineWidth=1;
   ctx.beginPath();
   for(let i=1;i<9;i++){ctx.moveTo(i*w/9,0);ctx.lineTo(i*w/9,h)}
   for(let j=1;j<6;j++){ctx.moveTo(0,j*h/6);ctx.lineTo(w,j*h/6)}ctx.stroke();
  }
  const target=goal||window.TSMeridian?.focus();
  if(target){
   const [cx,cy]=tc(p.x,p.z),q=tc(target.x,target.z),dx=q[0]-cx,dy=q[1]-cy;
   const d=Math.hypot(dx,dy),f=big?1:Math.min(1,(w*.5-15)/Math.max(.01,d));
   const x=cx+f*dx,y=cy+f*dy;
   if(d>8){
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);
    ctx.setLineDash([6,5]);ctx.lineWidth=4;ctx.strokeStyle='#113353bc';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#fff4a2';ctx.stroke();ctx.setLineDash([]);
    ctx.translate(x,y);
    ctx.beginPath();ctx.moveTo(0,3);ctx.quadraticCurveTo(-10,-6,-10,-12);ctx.arc(0,-12,10,Math.PI,Math.PI*2);ctx.quadraticCurveTo(10,-6,0,3);
    ctx.fillStyle=goal?'#5ef8e2':'#ffda57';ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#082b42';ctx.stroke();
    ctx.beginPath();ctx.arc(0,-12,4,0,6.29);ctx.fillStyle='#113453';ctx.fill()
   }
  }
  ctx.restore();
  if(!big)return;
  ctx.save();ctx.fillStyle='#092a42ee';ctx.strokeStyle='#8ce2df';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.roundRect(12,12,235,44,13);ctx.fill();ctx.stroke();ctx.textAlign='center';ctx.font='18px Deck, sans-serif';
  ctx.fillStyle='#fff5db';ctx.fillText(detail?'Главные места':'Все названия',129,40,213);
  ctx.fillStyle='#0b2943f0';ctx.beginPath();ctx.roundRect(w-302,12,290,44,13);ctx.fill();ctx.stroke();
  ctx.fillStyle=goal?'#84ffdf':'#fff5db';ctx.fillText(goal?'Убрать метку':'Закрыть карту   ×',w-157,40,265);
  ctx.fillStyle='#092a42dd';ctx.beginPath();ctx.roundRect(12,h-57,267,42,13);ctx.fill();
  ctx.fillStyle='#a6fff0';ctx.fillText('Нажми на карту для метки',145,h-29,243);
  ctx.restore()
 }
 function press(e){
  const c=$('mm');
  if(!c.classList.contains('big')){toggleMM();return}
  if(Battle.ended||Battle.watching||paused)return;
  const r=c.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,0,1),y=clamp((e.clientY-r.top)/r.height,0,1);
  if(e.button===2){goal=null;toggleMM();return}
  if(y>.91&&x<.26)return;
  if(y<.088&&x<.24){detail=!detail;updMM();return}
  if(y<.088&&x>.71&&!goal){toggleMM();return}
  if(y<.088&&x>.71&&goal){goal=null;toggleMM();say('Метка снята');return}
  const point={x:x*2400-1200,z:y*1620-810};
  goal=goal&&Math.hypot(goal.x-point.x,goal.z-point.z)<32?null:point;
  arrived=false;toggleMM();say(goal?'Метка · '+Math.round(Math.hypot(point.x-pl.position.x,point.z-pl.position.z))+' м':'Метка снята')
 }
 function manual(p,front,dt){
  if(!goal)return;
  const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
  if(d<9&&!riding&&!skyd&&!glide&&Math.abs(p.y-Hs(p.x,p.z,p.y))<6){goal=null;arrived=true;return}
  const theta=Math.atan2(dz*front.x-dx*front.z,dx*front.x+dz*front.z);
  angle=goal!==prevGoal?theta:angle+Math.atan2(Math.sin(theta-angle),Math.cos(theta-angle))*(1-Math.exp(-dt*17));prevGoal=goal;
  return {distance:d,turn:angle,active:true,pins:[],note:'Моя метка',manual:true,frame:0,scan:0,count:0}
 }
 function reset(){goal=null;prevGoal=null;arrived=false;due=0}
 return {relief,water,visible,schedule,rivals,mark,press,manual,reset,get detail(){return detail},get pinned(){return !!goal},
 clear(){goal=null},land(){if(arrived){arrived=false;return true}return false}}
})();
