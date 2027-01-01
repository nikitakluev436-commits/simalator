// Match meshes share the wardrobe silhouette and skeleton, with fewer surfaces.
const CaptainLite=(()=>{
 function build(root,body,head,p,kind,a,h){
  const {T,group,mesh,ball,surface,interp}=h,pi=Math.PI,S=Math.sin,C=Math.cos,V=T.Vector3;
  const small=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry(1,1,1);
  function b(g,c,x,y,z,w,hh=w,d=w,f='cloth',tilt=0){return ball(g,c,x,y,z,w,hh,d,f,tilt,small)}
  function box(g,c,x,y,z,w,hh,d,f='cloth'){
   const m=mesh(g,cube,c,x,y,z,f);m.scale.set(w,hh,d);return m
  }
  // Trim uses the same joints as the garment. Low segment counts for details
  // allow every gameplay skin to keep its insignia at normal camera distance.
  function gem(g,c,x,y,z,w,h,d){
   const m=mesh(g,facet,c,x,y,z,'metal');m.scale.set(w,h,d);return m
  }
  const facet=new T.OctahedronGeometry(1);
  function bead(g,c,x,y,z,r){
   const o=mesh(g,facet,c,x,y,z,'metal');o.scale.setScalar(r);return o
  }
  function border(g,c,pts,r){
   const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(k=>new V(...k))),Math.max(4,pts.length*2),r,4,false);
   return mesh(g,geo,c,0,0,0,'metal')
  }
  function loop(g,c,x,y,z,r,w){
   return mesh(g,new T.TorusGeometry(r,w,4,14),c,x,y,z,'metal')
  }
  function loft(g,c,rows,f='cloth',n=18){
   return surface(g,c,n,(rows.length-1)*2,(u,v)=>{
    const [y,w,d,z=0]=interp(rows,v),t=u*2*pi;return [w*S(t),y,z+d*C(t)]
   },f)
  }
  function sweep(g,c,pts,w,d,f='hair'){
   const curve=new T.CatmullRomCurve3(pts.map(q=>new V(...q)));
   return surface(g,c,8,10,(u,v)=>{
    const q=curve.getPointAt(v),t=curve.getTangentAt(v),n=new V(q.x,(q.y-.03)*.4,q.z+.035);
    n.addScaledVector(t,-n.dot(t)).normalize();if(n.lengthSq()<.01)n.set(0,0,1);
    const side=new V().crossVectors(t,n).normalize(),r=w*Math.pow(Math.max(.0001,S(pi*(.16+.84*v))),.72);
    q.addScaledVector(side,r*C(u*2*pi)).addScaledVector(n,r*d*S(u*2*pi));return q.toArray()
   },f)
  }
  loft(body,p.coat,[[-.15,.285,.19,0],[.05,.245,.172,0],[.22,.26,.18,0],[.39,.31,.19,0],[.5,.11,.12,0]]);
  for(const s of [-1,1]){
   surface(body,p.coat,16,5,(u,v)=>{
    const t=s*(.70+u*2.40),r=.25+.15*v,back=(1-C(t))*.5;
    return [r*S(t),.06-v*(.23+.25*back),r*C(t)-.084*v]
   });
   const edge=[];
   for(let j=0;j<=8;j++){
    const t=s*(.70+j*.3);
    edge.push([.401*S(t),.06-(.23+.125*(1-C(t))),.401*C(t)-.084])
   }
   border(body,p.trim,edge,.011);
   for(let j=1;j<=4;j++){
    const t=s*(1.22+.412*j);
    gem(body,p.trim,.392*S(t),.105-(.23+.125*(1-C(t))),.392*C(t)-.083,.021,.038,.021)
   }
   // Folded lapels and trim.
   surface(body,p.dark,8,4,(u,v)=>[
    s*(.065+.15*u+.05*v*S(pi*u)),.18+.28*u-.025*v,.188-.048*u+.018*S(pi*v)
   ]);
   sweep(body,p.trim,[[s*.068,.18,.19],[s*.12,.34,.202],[s*.20,.47,.14]],.014,.65,'metal');
   for(let j=0;j<3;j++)b(body,p.trim,s*(.13+j*.018),.16+j*.083,.182-j*.006,.021,.021,.012,'metal')
  }
  loft(body,0xffe4b1,[[.10,.07,.045,.145],[.29,.12,.052,.151],[.48,.10,.05,.10]]);
  loft(body,0x603348,[[-.005,.25,.183,0],[.035,.26,.19,0],[.12,.244,.177,0]]);
  b(body,p.trim,0,.062,.208,.088,.061,.025,'metal');b(body,p.accent,0,.062,.23,.044,.035,.012,'metal');
  loft(body,p.dark,[[.43,.16,.15,0],[.53,.19,.18,-.025],[.63,.23,.22,-.04]]);
  loft(body,p.accent,[[.44,.15,.15,0],[.49,.17,.16,0],[.52,.14,.14,0]]);
  sweep(body,0x603348,[[-.25,.46,.11],[-.13,.34,.20],[.03,.20,.21],[.22,.10,.14]],.04,.72,'cloth');
  if(!['octopus','gold'].includes(kind))for(const s of [-1,1])
   sweep(body,p.accent,[[s*.05,.49,-.13],[s*.10,.43,-.24],[s*.19,.23,-.30]],.05,.34,'cloth');
  for(const s of [-1,1]){
   const leg=group(root,'leg'+s,s*.144,.665,0),shin=group(leg,'shin'+s,0,-.30,0);
   loft(leg,p.dark,[[-.32,.09,.09,0],[-.19,.12,.13,0],[-.04,.13,.145,0],[.03,.12,.13,0]],'cloth',14);
   const ankle=group(shin,'ankle'+s,0,-.21,0),shoe=group(ankle,'',0,.21,0);
   loft(shin,0x392638,[[-.26,.103,.112,0],[-.156,.11,.117,0],[.02,.10,.10,0]],'cloth',14);
   loft(shoe,0x392638,[[-.35,.12,.19,.06],[-.29,.13,.20,.06],[-.18,.11,.12,0],[-.132,.107,.105,0]],'cloth',14);
   loft(shoe,0x222338,[[-.365,.12,.19,.06],[-.34,.14,.21,.06],[-.32,.13,.20,.06]],'cloth',14);
   loft(shin,0x603348,[[-.12,.12,.12,0],[-.10,.14,.14,0],[.03,.12,.12,0]],'cloth',14);
   loft(shin,p.trim,[[-.09,.142,.142,0],[-.074,.142,.142,0]],'metal',14);
   const arm=group(body,'arm'+s,s*.291,.391,0),fore=group(arm,'fore'+s,0,-.255,0);
   loft(arm,p.coat,[[-.27,.07,.07,0],[-.16,.092,.094,0],[-.04,.11,.115,0],[.06,.075,.085,0]],'cloth',14);
   b(arm,p.dark,0,.026,0,.144,.075,.16);
   loft(arm,p.trim,[[-.02,.14,.15,0],[.018,.15,.16,0]],'metal',14);
   loft(fore,p.coat,[[-.25,.065,.07,0],[-.12,.088,.09,0],[.02,.071,.072,0]],'cloth',14);
   loft(fore,0x603348,[[-.25,.088,.09,0],[-.15,.108,.11,0]],'cloth',14);
   loft(fore,p.trim,[[-.17,.109,.11,0],[-.155,.109,.11,0]],'metal',14);
   b(fore,0x603348,0,-.278,.008,.069,.091,.074);
   for(let j=-2;j<=2;j++){
    const q=j*.49;
    box(arm,p.trim,s*.145*C(q),-.039,.148*S(q),.019,.085-.007*Math.abs(j),.022,'metal')
   }
   gem(arm,p.accent,s*.137,.044,0,.016,.033,.044);
   gem(fore,p.trim,s*.10,-.211,0,.016,.033,.032);
   gem(shoe,p.trim,0,-.227,.196,.039,.036,.016);
  }
  const hat=group(head,'hat',0,.18,0);hat.rotation.z=a[0]?.id===0?-.115:kind==='abyss'?.1:0;
  loft(hat,p.dark,[[0,.345,.329,0],[.14,.35,.33,0],[.27,.29,.27,-.006],[.34,.06,.06,-.01]],'cloth',20);
  function brim(u,v,under=0){
   const t=u*2*pi,front=Math.pow(Math.max(0,C(t)),8),lobe=.5+.5*C(3*t),r=.91+.09*C(3*t),
    edge=.105+.125*lobe-.07*front+.13*front*Math.exp(-Math.pow((Math.abs(S(t))-.34)/.22,2));
   return [(.307*(1-v)+.635*r*v)*S(t),.018+(edge-.018)*v*v-under,(.30*(1-v)+.635*r*v)*C(t)]
  }
  surface(hat,p.coat,40,5,(u,v)=>brim(u,v),'cloth');
  surface(hat,p.trim,48,2,(u,v)=>brim(u,.932+v*.072,-.009),'metal');
  surface(hat,p.trim,48,1,(u,v)=>brim(u,1.004,-.009+.026*v),'metal');
  surface(hat,p.dark,40,1,(u,v)=>brim(u,.89+.11*v,.018),'cloth');
  for(let j=0;j<26;j++)bead(hat,p.trim,...brim(j/26,.867,-.009),.012);
  border(hat,p.trim,[[-.349,.156,-.047],[-.245,.166,-.243],[0,.174,-.338],[.245,.166,-.243],[.349,.156,-.047]],.013);
  for(const s of [-1,1]){
   for(let i=1;i<=3;i++)bead(hat,p.trim,s*.052*i,.115,-.328+i*i*.004,.014);
   if(kind==='gold'||kind==='sea')for(let j=0;j<2;j++)gem(hat,p.trim,s*(.12+.127*j),.323-.035*j,-.005,.067,.133-j*.026,.074)
  }
  if(kind==='gold'||kind==='sea')gem(hat,p.trim,0,.35,0,.067,.17,.07);
  gem(hat,p.trim,0,.174,-.346,.083,.088,.017);
  gem(hat,p.accent,0,.174,-.361,.047,.058,.019);
  loft(hat,0x603348,[[.012,.35,.34,0],[.06,.36,.345,0]],'cloth',20);
  b(hat,p.trim,0,.17,.63,.067,.076,.018,'metal');
  b(hat,p.accent,0,.17,.646,.031,.043,.012,'metal');
  loop(hat,p.trim,0,.171,.651,.074,.011);
  if(['ghost','octopus'].includes(kind)){
   for(const s of [-1,1])for(let j=0;j<2;j++){
    const f=.02*j;
    border(hat,p.trim,[[s*.037,.149+f,.65],[s*.106,.142+f*2,.633],[s*.144,.115+f*3,.605],[s*.17,.125+f*4,.581]],.011)
   }
  }else if(kind!=='gold'){
   const plume=group(hat,'plume',-.285,.16,.045);
   const w=kind==='abyss'?1.25:1;
   for(let j=0;j<2;j++){
    const l=w*(1-.28*j);
    surface(plume,j?p.trim:p.accent,16,3,(u,v)=>{
     const h=(v-.5)*.21*l*Math.pow(Math.max(.0001,S(u*pi)),.72)*(1-((Math.round(u*16)%4===2&&v<.15)?.42:0));
     return [-.53*l*u+h*.25,.31*l*S(u*2.08)-.111*j*u+h,-.44*l*u+.044*S(v*pi)-.1*j*u]
    },'hair')
   }
   border(plume,p.trim,[[0,0,0],[-.18*w,.196*w,-.15*w],[-.36*w,.309*w,-.29*w],[-.53*w,.269*w,-.44*w]],.008)
  }
  const locks=group(head,'locks');
  b(head,p.hair,0,.02,-.115,.323,.317,.255,'hair');
  for(let j=0;j<7;j++){
   const t=.92+j*4.4/6,s=S(t),c=C(t),len=kind==='ghost'||kind==='abyss'?.46:kind==='gold'?.43:.28;
   sweep(locks,p.hair,[[s*.20,.20,c*.17-.035],[s*.31,.06,c*.28-.035],[s*.37,-len*.8,c*.28-.06]],.082,.63)
  }
  if(kind!=='octopus')for(let j=0;j<4;j++){
   const x=-.24+j*.13;
   sweep(locks,p.hair,[[x-.03,.23,.15],[x,.23,.23],[x+.06,.16,.28],[x+.08,.13,.26]],.072,.52)
  }
  const lady=kind==='abyss'||p.coat===0x245ccb;
  if(lady)for(const s of [-1,1]){
   sweep(locks,p.hair,[[s*.22,.19,.1],[s*.34,.02,.1],[s*.3,-.17,.12],[s*.39,-.305,.07],[s*.31,-.49,.09]],.087,.76);
   if(kind==='abyss'){
    for(let j=0;j<2;j++)sweep(locks,p.hair,[[s*.209,.1,.09],[s*.345,-.15,.065],[s*.436,-.28-.113*j,.027],[s*.556,-.27-.113*j,.048],[s*.57,-.20-.113*j,.031]],.091,.83);
    b(head,0xcdeeff,s*.27,-.235,.219,.029,.054,.022,'metal')
   }else b(head,p.trim,s*.29,-.198,.169,.021,.049,.018,'metal')
  }
  if(kind==='gold'){
   surface(head,p.trim,20,16,(u,v)=>{
    const t=2*u-1,y=-.32+v*.54,w=.025+.23*Math.sin(pi*v*.82);
    return [t*w,y,.355-.11*Math.pow(Math.abs(t),1.6)-.045*(1-v)]
   },'metal');
   for(const s of [-1,1])b(head,0x27243a,s*.13,.033,.323,.091,.030,.012,'eye',s*.17)
  }else{
   loft(head,p.skin,[[-.34,.045,.06,.06],[-.29,.17,.18,.04],[-.18,.25,.25,.01],[-.035,.29,.28,-.006],[.13,.27,.26,-.014],[.24,.16,.16,-.02],[.27,.01,.01,-.02]],'face',24);
   if(kind!=='octopus'){
    b(head,p.skin,0,-.111,.263,.043,.059,.044,'face');
    b(head,p.skin,0,-.135,.296,.051,.033,.035,'face');
    if(kind==='human'||lady)surface(head,lady?0x74355f:0x632c32,10,1,(u,v)=>{
     const x=u*2-1;return [x*.089,-.21+.018*x*x+.008*x+.017*S(pi*u)*v,.244-.014*x*x]
    },'face')
   }
   for(const s of [-1,1]){
    b(head,p.skin,s*.296,-.08,0,.062,.09,.044,'face');
    const eye=group(head,'eye'+s,s*.128,-.038,0);
    if(lady)b(eye,0x171334,s*.021,.023,.266,.089,.009,.014,'hair',s*.13);
    if(kind==='abyss'){
     b(eye,0x21e3ff,0,0,.262,.086,.033,.025,'eye',s*.2);
     b(eye,0xc6ffff,0,0,.281,.034,.024,.012,'eye');
     b(head,p.hair,s*.135,.056,.27,.09,.013,.025,'hair',s*.21);
     continue
    }
    const exotic=kind==='ghost'||kind==='octopus';
    eye.rotation.y=s*.175;
    eye.position.x-=s*.046;
    b(eye,0x2a1531,0,.007,.264,.09,.056,.027,'hair',s*.156);
    b(eye,exotic?(kind==='ghost'?0x52eeed:0xffbc35):0xfff9de,0,.001,.268,.082,.052,.027,'eye',s*.121);
    b(eye,exotic?0x2b285e:0x6c341c,-s*.006,.003,.282,.046,.050,.023,'eye');
    b(eye,0x181329,-s*.006,.009,.297,.031,.038,.013,'eye');
    b(eye,0xffffff,-.018,.027,.309,.012,.013,.006,'eye');
    b(head,p.hair,s*.132,.062,.252,.101,.021,.032,'hair',s*.195);
   }
  }
  const beard=group(head,'beard',0,-.19,.218);
  if(['ghost','sea','octopus'].includes(kind))for(let j=-2;j<=2;j++){
   const x=j*.081;
   if(kind!=='sea'){
    const h=(kind==='ghost'?.391:.353)-Math.abs(x)*.47,s=Math.sign(x)||1;
    sweep(beard,p.hair,[[x,.04,.01],[x,-.077,.075],[x*1.11,-h*.69,.103],[x*1.24,-h,.074],[x*1.24+s*.054,-h+.009,.038],[x*1.24+s*.065,-h+(kind==='ghost'?.03:.081),.021]],.078,.85);continue
   }
   sweep(beard,p.hair,[[x,.035,.01],[x*1.12,-.08,.10],[x*1.25,-(kind==='ghost'?.33:.22),.075],[x*1.35,-(kind==='ghost'?.35:.23),.03]],.061,.8)
  }
  if(a[1]){
   const bag=group(body,'satchel',0,.24,-.30);bag.rotation.y=pi;
   const v=a[1].v,colors=[0x834333,0x147a80,0x67409a,0x694322,0x1b9272,0xb62231];
   const color=colors[v]||colors[0],gold=0xffbe44;
   if(a[1].id===46){
    b(bag,0x17495a,0,0,.062,.252,.237,.158);
    loop(bag,0x8df5dd,0,0,.157,.204,.023);
    b(bag,0x53e9ef,0,.041,.204,.119,.133,.043);
    for(let i=-1;i<2;i++)gem(bag,0x53e9ef,.067*i,-.06,.205,.052,.089,.023);
    for(const s of [-1,1])b(bag,0x103350,s*.044,.05,.242,.023,.037,.014,'eye')
   }else if(v===1){
    b(bag,0x173c59,0,0,.066,.269,.268,.193);
    for(let j=0;j<7;j++){
     const x=j===6?0:.139*S(j*pi/3),y=j===6?0:.145*C(j*pi/3);
     gem(bag,j%2?0x29c0a0:0x3e9dae,x,y,j===6?.258:.206,.106,.105,.069);
    }
    loop(bag,gold,0,0,.123,.25,.016)
   }else if(v===2){
    b(bag,color,0,.029,.091,.208,.21,.178);
    for(let j=-2;j<3;j++){
     const x=j*.085;
     sweep(bag,color,[[x,0,.18],[x,-.14,.117],[x*1.24,-.226,.159],[x*1.47,-.187,.23]],.049,.86)
    }
    for(const s of [-1,1]){
     b(bag,0xffcc58,s*.087,.035,.251,.053,.049,.019,'eye');
     b(bag,0x201736,s*.087,.035,.271,.019,.03,.011,'eye')
    }
   }else if(v===3||v===4){
    b(bag,color,0,0,.046,.26,.26,.15);
    loop(bag,gold,0,0,.143,.229,.022);
    for(let i=0;i<8;i++){
     const u=i*pi/4;
     const tip=gem(bag,i%2?0xffe591:0xffad34,.151*S(u),.151*C(u),.183,.049,i%2?.073:.151,.041);tip.rotation.z=-u
    }
    if(v===4)gem(bag,0x11fda1,0,0,.216,.088,.111,.04);
    else{
     b(bag,0xffefd1,0,0,.208,.103,.103,.024);
     loop(bag,0xf7ad29,0,0,.212,.105,.016);
     gem(bag,0xe42539,0,0,.24,.031,.09,.015).rotation.z=-.53
    }
   }else if(v===5){
    b(bag,0x751b45,0,.005,.028,.177,.195,.134);
    for(const s of [-1,1])for(let j=0;j<3;j++){
     const wing=gem(bag,j%2?0xff5341:0xae0c3a,s*(.16+.063*j),.12-.104*j,.136,.248,.076,.084);
     wing.rotation.z=s*(.74-.26*j)
    }
    gem(bag,gold,0,0,.212,.115,.18,.06);gem(bag,0xff163a,0,0,.261,.069,.116,.056)
   }else{
    box(bag,color,0,-.037,.061,.50,.296,.26);
    b(bag,color,0,.088,.058,.26,.17,.134);
    box(bag,0x4a2130,0,.029,.204,.512,.032,.041);
    for(const s of [-1,1]){
     box(bag,gold,s*.173,-.021,.206,.041,.351,.039,'metal');
     box(bag,gold,0,s*.134-.017,.212,.493,.032,.031,'metal');
     for(let j=0;j<3;j++)bead(bag,0xffda84,s*.174,.09-.099*j,.234,.014)
    }
    box(bag,gold,0,.011,.242,.107,.124,.051,'metal');
    gem(bag,0x4a2130,0,.015,.272,.023,.036,.016)
   }
  }
  const coin=group(root,'coin',-.58,1.27,.16);
  return {hat,locks,beard,coin}
 }
 return {build}
})();
