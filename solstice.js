// Shared lighting for the playable island. The sky is a single opaque pass at the far plane.
const Solstice=(()=>{
 const T=THREE,clock={value:0},field={value:null},twilight={value:0},overcast={value:0},night={value:0};
 const dusk=new T.Color(0xff8d57),moon=new T.Color(0x92baff),ash=new T.Color(0xf88967),storm=new T.Color(0x79d7ff);
 const cool=new T.Color(0x849edb),key=new T.Color(0xffe4bb),shade=new T.Color(0xc6e4ff);
 const ember={value:0},wind={value:0};
 let hemi,heat=0,gust=0;
 // Seamless periodic value noise. No random stream shared with spawns or gameplay.
 function atlas(){
  const N=256,b=new Uint8Array(N*N*4);let s=378412;
  for(let c=0;c<4;c++){
   const n=[8,16,32,64][c],r=new Float32Array(n*n);
   for(let j=0;j<r.length;j++)r[j]=(s=Math.imul(1664525,s)+1013904223>>>0)/4294967296;
   const values=(i,j)=>r[(j&(n-1))*n+(i&(n-1))];
   for(let y=0;y<N;y++){
    const v=y*n/N,j=v|0,fy=v-j,t=fy*fy*(3-2*fy);
    for(let x=0;x<N;x++){
     const u=x*n/N,i=u|0,fx=u-i,k=fx*fx*(3-2*fx);
     b[(y*N+x)*4+c]=255*((1-t)*((1-k)*values(i,j)+k*values(i+1,j))+t*((1-k)*values(i,j+1)+k*values(i+1,j+1)))
    }
   }
  }
  const a=new T.DataTexture(b,N,N,T.RGBAFormat);a.wrapS=a.wrapT=T.RepeatWrapping;
  a.generateMipmaps=true;a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter;a.needsUpdate=true;return a
 }
 function light(shader){
  shader.uniforms.isleTime=clock;shader.uniforms.isleSky=field;shader.uniforms.isleNight=night;
  shader.uniforms.isleDusk=twilight;shader.uniforms.isleHeat=ember;shader.uniforms.isleSquall=wind;
  shader.fragmentShader='uniform sampler2D isleSky;uniform float isleTime,isleNight,isleDusk,isleHeat,isleSquall;\n'+shader.fragmentShader
 }
 function prepare(s,scene){
  field.value=atlas();hemi=scene.children.find(q=>q.isHemisphereLight);
  const m=s.material;s.renderOrder=980;
  Object.assign(m.uniforms,{isleSky:field,isleTime:clock,dusk:twilight,storm:overcast,isleNight:night,isleHeat:ember,isleSquall:wind});
  m.vertexShader='varying vec3 vD; void main(){vD=position; gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}';
  m.fragmentShader=`
  varying vec3 vD; uniform vec3 top,hor,sun;
  uniform float flash,isleTime,dusk,storm,isleNight,isleHeat,isleSquall;
  uniform sampler2D isleSky;
  float bank(vec2 q){
    vec4 n=texture2D(isleSky,q);
    return dot(n,vec4(.52,.27,.145,.065))+.048*texture2D(isleSky,q*2.31).a;
  }
  void main(){
    vec3 d=normalize(vD);float h=max(0.,d.y);
    vec3 s=normalize(mix(sun,vec3(.73,.11,.52),dusk));
    float l=max(0.,dot(d,s));
    vec3 color=mix(hor,top,1.-exp(-h*3.36));
    float low=1.-smoothstep(0.,.45,h);
    float noon=(1.-isleNight)*(1.-storm)*(1.-dusk);
    color=mix(color,mix(vec3(.32,.87,1.),vec3(.095,.28,.79),smoothstep(.035,.84,h)),noon*.41*smoothstep(0.,.12,h));
    // Pearl band above the horizon.
    color+=vec3(.14,.065,.025)*noon*exp(-abs(h-.085)*26.);
    color+=vec3(.36,.18,.066)*low*pow(l,8.)*(.42+dusk);
    color+=vec3(1.,.88,.58)*(.31*pow(l,15.)+.62*pow(l,165.)+1.6*smoothstep(.9992,.99954,l))*(1.-storm);
    if(d.y>.001){
     vec2 q=d.xz/(h+.085)*.123+vec2(.0031,-.00095)*isleTime;
     vec2 high=q*vec2(.68,1.37)+.07;
     float veil=smoothstep(.6,.86,bank(high));
     color+=vec3(.10,.10,.08)*veil;
     vec2 st=d.xz/(h+1.)*142.;
     vec2 cell=floor(st),p=fract(st)-.5;
     float hash=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.54);
     color+=isleNight*smoothstep(.05,.42,h)*step(.963,hash)*(1.-smoothstep(.0,.17,length(p)))*(.68+.28*sin(isleTime*2.+hash*90.));
     float a=bank(q)+.14*low+.25*storm-.035*h;
     float mass=smoothstep(.553,.587,a)*smoothstep(.009,.105,h);
     float billow=bank(q+vec2(.015,.011))+.14*low+.25*storm;
     float light=clamp(.95-(a-.56)*1.64+4.25*(a-billow),0.,1.);
     vec3 shadow=mix(vec3(.43,.61,.91),vec3(.79,.46,.59),dusk);
     vec3 glow=mix(vec3(1.,.985,.90),vec3(1.,.73,.48),dusk);
     vec3 cloud=mix(shadow,glow,smoothstep(.23,.9,light));
     cloud+=smoothstep(.0,.07,a-billow)*vec3(.14,.11,.06);
     cloud=mix(cloud,vec3(.14,.235,.46)+light*.19,isleNight);
     cloud=mix(cloud,vec3(.19,.27,.42)+.25*light,storm*.88);
     color=mix(color,cloud,mass*(.73+.25*smoothstep(.08,.31,h)));
    }
    color=mix(color,vec3(.16,.3,.58),isleSquall*h*.52);
    color+=vec3(.33,.093,.012)*isleHeat*(1.-h);
    gl_FragColor=vec4(color+vec3(.69,.81,1.)*flash,1.);
  }`;
  m.needsUpdate=true
 }
 function signal(h,g=0){heat=Math.max(heat,h);gust=Math.max(gust,g)}
 function update(t,dt,f,stormy,mist,u){
  if(!field.value)return;
  const calm=window.TSMeridian?.calm,drift=calm?0:t;
  clock.value=drift;
  const n=Math.max(0,1-Math.abs(f-2)),d=1-Math.abs(1-(f%2));
  night.value=n*n*(3-2*n);twilight.value=d*d*(3-2*d);
  if(!t)heat=gust=wind.value=ember.value=0;
  ember.value+=(Math.min(1,heat)-ember.value)*(1-Math.exp(-dt*6));
  wind.value+=(Math.min(1,gust)-wind.value)*(1-Math.exp(-dt*3.5));
  heat=gust=0;
  overcast.value=stormy?1:mist?.46:wind.value*.38;
  const fire=ember.value*(calm?.29:1);
  u.hor.value.lerp(ash,fire*.35).lerp(cool,wind.value*.24);
  sc.fog.color.copy(u.hor.value);
  const air=DrawRanges.air,zoom=FrameMeter.distance;
  if(!mist){
   const span=zoom*(322+208*air);
   sc.fog.near=Math.min(span*.38,(58+112*air)*zoom);
   sc.fog.far=stormy?Math.min(586,span):span;
  }else sc.fog.near=35;
  sc.background.copy(sc.fog.color);
  dl.color.copy(key).lerp(dusk,.75*twilight.value).lerp(moon,.83*night.value).lerp(storm,wind.value*.45).lerp(ash,fire*.91);
  dl.intensity=dl.intensity*1.14+.28*fire;
  if(hemi){
   hemi.color.copy(shade).lerp(cool,night.value*.72+twilight.value*.36);
   hemi.groundColor.setHex(0x6d7789);hemi.intensity=.47-.10*night.value+.04*fire
  }
 }
 // Small projected ellipses give the feet and tyres a soft penumbra even
 // when real-time shadows are disabled. A single draw covers nearby actors.
 const basis=new T.Matrix4(),limit=48;
 let footprints,strength;
 function groundBatch(){
  const geo=new T.PlaneGeometry(2,2);
  strength=new T.InstancedBufferAttribute(new Float32Array(limit),1).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('shadeWeight',strength);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,
   polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:'attribute float shadeWeight;varying float weight;varying vec2 corner;void main(){weight=shadeWeight;corner=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying float weight;varying vec2 corner;void main(){float r=max(0.,1.-dot(corner,corner));gl_FragColor=vec4(.036,.059,.183,weight*r*r);}'});
  footprints=new T.InstancedMesh(geo,mat,limit);
  footprints.name='Solstice · contact';footprints.count=0;footprints.frustumCulled=false;
  footprints.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(footprints)
 }
 function project(actor,eye,car=false){
  const p=actor.position,dist=p.distanceToSquared(eye);
  if(dist>56*56||p.y<-.1||footprints.count>=limit)return;
  const {x,y,z}=p,ground=Hs(x,z,y),gap=Math.max(0,y-ground);
  if(ground<.03||gap>=2.2||ground>y+.49)return;
  const l=car?.82:.35;
  let dx=0,dz=0;
  if(Math.abs(ground-H(x,z))<.09){
   dx=(H(x+l,z)-H(x-l,z))/(2*l);dz=(H(x,z+l)-H(x,z-l))/(2*l)
  }
  const c=Math.cos(actor.rotation.y),s=Math.sin(actor.rotation.y);
  const r=(car?1.78:.745)+gap*.11,f=(car?3.38:.57)+gap*.09;
  const u=r*c,v=-r*s,m=-f*s,n=-f*c;
  basis.set(u,m,0,x,(dx*u+dz*v),dx*m+dz*n,1,ground+.049,v,n,0,z,0,0,0,1);
  const k=footprints.count++;
  footprints.setMatrixAt(k,basis);
  strength.array[k]=(car?.52:.42)*(1-gap/2.2)*Math.min(1,(3136-dist)/1350)
 }
 function contact(camera,hero,cars,rivals){
  if(!footprints)groundBatch();
  footprints.count=0;
  const eye=camera.position;
  if(hero)project(hero,eye);
  for(const q of rivals)if(q.active&&q.alive&&q.g.visible&&!q.car&&q.state!=='dropping')project(q.g,eye);
  for(const car of cars)if(car.parent&&car.visible)project(car,eye,true);
  footprints.visible=footprints.count>0;
  if(footprints.visible){strength.needsUpdate=true;footprints.instanceMatrix.needsUpdate=true}
 }
 return {prepare,update,light,signal,night,clock,contact}
})();
