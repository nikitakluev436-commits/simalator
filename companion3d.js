// Eight original companion rigs. +Z is forward. The origin is the contact
// point with the floor. Mesh parts are baked into one vertex-colour mesh
// per animated joint. Only the currently worn companion has a world rig.
const Companion3D=(()=>{
 const T=THREE,V=T.Vector3,{sin:S,cos:C,PI:P,abs,max,min}=Math,tau=2*P;
 const ink=0x241738,eye=0x150f2b,cream=0xffefc7,white=0xfffafe,gold=0xffbd32,honey=0xffec78,rose=0xff6989;
 const cache=new Map(),paints=new Map();
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.035,side:T.DoubleSide});
 const field=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 function paint(c){if(!paints.has(c))paints.set(c,new T.Color(c).convertSRGBToLinear());return paints.get(c)}
 function joint(g,name,x=0,y=0,z=0){
  const m=new T.Group();m.name=name;m.position.set(x,y,z);if(g)g.add(m);return m
 }
 function make(v,lite){
  const root=joint(null,'pet'),body=joint(root,'coat'),parts=new Map();
  const size=lite?12:34,
   sphere=new T.SphereGeometry(1,size,lite?8:22),bead=new T.SphereGeometry(1,lite?8:18,lite?5:12);
  const vec=new V(),normal=new V(),matrix=new T.Matrix4(),rot=new T.Quaternion(),eul=new T.Euler(),N=new T.Matrix3(),scale=new V();
  // Soft vertical shading and deliberately brighter tips, even at game LOD.
  function put(g,geo,c,x=0,y=0,z=0,w=1,h=1,d=1,rz=0,rx=0,ry=0,shine=false){
   if(!parts.has(g))parts.set(g,[null,null]);
   const group=parts.get(g),buf=group[+shine]??={p:[],n:[],i:[],c:[]};
   const offset=buf.p.length/3,attrs=geo.attributes,tone=paint(c);
   matrix.compose(vec.set(x,y,z),rot.setFromEuler(eul.set(rx,ry,rz,'YXZ')),scale.set(w,h,d));N.getNormalMatrix(matrix);
   for(let j=0;j<attrs.position.count;j++){
    vec.fromBufferAttribute(attrs.position,j).applyMatrix4(matrix);normal.fromBufferAttribute(attrs.normal,j).applyNormalMatrix(N).normalize();
    buf.p.push(vec.x,vec.y,vec.z);buf.n.push(normal.x,normal.y,normal.z);
    const l=shine?1:.835+.206*normal.y+.044*normal.z;
    buf.c.push(tone.r*l,tone.g*l,tone.b*l)
   }
   if(geo.index)for(const k of geo.index.array)buf.i.push(k+offset);
   else for(let k=0;k<attrs.position.count;k++)buf.i.push(k+offset)
  }
  function ball(g,c,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0,shine=false){
   put(g,max(w,h,d)<.093?bead:sphere,c,x,y,z,w,h,d,rz,rx,ry,shine)
  }
  function gem(g,c,x,y,z,w,h=w,d=w,rz=0,shine=false){
   put(g,new T.OctahedronGeometry(1),c,x,y,z,w,h,d,rz,0,0,shine)
  }
  function loop(g,c,x,y,z,r,t,rx=0,sx=1,sy=1){
   put(g,new T.TorusGeometry(r,t,lite?5:9,lite?18:36),c,x,y,z,sx,sy,1,0,rx)
  }
  // Sweep a variable-width cross-section along the curve. Parallel transport
  // keeps flattened ears, quills and fins from twisting on tight turns.
  function sweep(g,c,pts,radii,flat=1,shine=false){
   const path=new T.CatmullRomCurve3(pts.map(q=>new V(...q)),false,'centripetal'),n=(pts.length-1)*(lite?3:6),m=lite?7:12;
   const a=[],idx=[],t=path.getTangent(0),u=new V(),b=new V(),q=new V(),o=new V(),dir=new V();
   u.set(0,0,1);if(abs(t.z)>.83)u.set(0,1,0);
   u.addScaledVector(t,-t.dot(u)).normalize();
   for(let j=0;j<=n;j++){
    const f=j/n;path.getPoint(f,o);path.getTangent(f,dir);
    u.addScaledVector(dir,-dir.dot(u)).normalize();b.crossVectors(dir,u).normalize();
    const h=f*(radii.length-1),l=Math.min(radii.length-2,Math.floor(h)),r=Math.max(.00035,radii[l]+(radii[l+1]-radii[l])*(h-l));
    for(let k=0;k<m;k++){
     const ang=k*tau/m;
     q.copy(o).addScaledVector(u,flat*r*C(ang)).addScaledVector(b,r*S(ang));a.push(q.x,q.y,q.z);
     if(j){const x=(j-1)*m+k,y=(j-1)*m+(k+1)%m;idx.push(x,y,x+m,y,y+m,x+m)}
    }
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setIndex(idx);geo.computeVertexNormals();
   put(g,geo,c,0,0,0,1,1,1,0,0,0,shine)
  }
  const line=(g,c,pts,r)=>sweep(g,c,pts,[.001,r,r,.001]);
  const bird=v===0,turtle=v===1,squid=v===2||v===7,spirit=v===7,cat=v===3||v===5,ax=v===4,dragon=v===6;
  const [coat,dark,light,iris]=[
   [0xf33843,0xb91842,0xff9341,0x4ecff8],[0x97d738,0x24796b,0xd6f962,0x37e5b1],
   [0xb554fa,0x6220bd,0xff94e8,0x7bb7ff],[0xff9535,0xb84427,0xffc450,0x36e6b3],
   [0xff9ac3,0xf93e87,0xffcee0,0x9446bd],[0xffb548,0xb5481d,0xffce64,0x42e8b8],
   [0x2cdaa1,0x087578,0x8dffb4,0x33e2d0],[0x34dfd3,0x17639c,0xa4fff2,0xa0f6ff]
  ][v];
  const face=joint(body,'face',0,turtle?.342:ax?.36:squid?.38:bird?.51:.477,turtle?.246:squid?0:bird?.085:.139);
  const tail=joint(body,'tail',0,turtle?.17:.218,-.18);
  const sides=[-1,1];
  function eyes(x,y,z,r){
   for(const s of sides){
    if(v===3&&s<0)continue;
    const e=joint(face,'eye'+s,s*x,y,z);e.rotation.y=s*.27;
    ball(e,ink,0,0,0,r*1.08,r*1.19,r*.56);
    ball(e,iris,0,-.005,r*.14,r*.954,r*1.02,r*.53);
    ball(e,eye,0,r*.112,r*.36,r*.875,r*.94,r*.43);
    ball(e,white,-r*.29,r*.52,r*.72,r*.29,r*.35,r*.14,0,0,0,true);
    for(let i=0;i<5;i++){
     const a=.44+i*.54;
     ball(e,iris,r*.63*C(a),-r*.66*S(a),r*.62,.0016,.0021,.0018,0,0,0,true)
    }
    ball(e,white,r*.34,-r*.31,r*.754,r*.128,r*.133,r*.091,0,0,0,true)
   }
  }
  // One indexed sculpt with a continuous jaw. Cross sections run through
  // both lips. Their colour and indentation are part of the skin itself.
  function sculptHead(w,h,d,y=0,mouth=0){
   const side=lite?7:21,n=lite?12:32,chin=lite?6:16,lip=lite?6:11,top=lite?7:20,back=lite?8:23;
   const rows=chin+lip+top+back,cols=side*2+n,geo=new T.BufferGeometry();
   const pts=[],idx=[],tints=[],shade=new T.Color(),saturate=x=>min(1,max(0,x));
   const bell=(a,b)=>Math.exp(-a*a-b*b),width=mouth||.071;
   for(let i=0;i<=cols;i++){
    const end=Math.asin(width/w);
    const phi=i<=side?-P/2+(P/2-end)*i/side:i>=n+side?end+(P/2-end)*(i-side-n)/side:Math.asin(width/w*((i-side)*2/n-1));
    const x=w*S(phi),q=max(.00005,C(phi)),u=x/width,u2=min(1,u*u);
    const arc=Math.sqrt(max(0,1-u2)),blend=saturate((1-abs(x/w))/.55);
    const lower=(y+width*(.22*u2+.04-.64*arc))*blend,upper=(y+width*(.22*u2+.04+.22*arc))*blend;
    const mid=Math.asin(max(-.86,min(.86,(upper+lower)*.5/(h*q))));
    const a=min(mid-.007,Math.asin(max(-.94,min(.94,lower/(h*q))))),b=max(mid+.007,Math.asin(max(-.94,min(.94,upper/(h*q)))));
    for(let j=0;j<rows;j++){
     const v=(j-chin)/lip;
     const t=j<=chin?-P/2+(a+P/2)*j/chin:v<=1?a+(b-a)*v:j<chin+lip+top?b+(P/2-b)*(j-chin-lip)/top:P/2+P*(j-chin-lip-top)/back;
     const yy=h*q*S(t),front=max(0,C(t)),s=abs(x);
     let zz=d*q*C(t);
     const mask=cat?bell((s-.071)/.123,(yy+.079)/.085):
       bird?bell((s-.11)/.107,(yy+.014)/.115):
       dragon?bell(x/.173,(yy+.059)/.084):
       turtle?bell(x/.19,(yy+.037)/.09):
       ax?bell(x/.218,(yy+.06)/.109):bell(x/.18,(yy+.134)/.082);
     const cheeks=mask*saturate(front*3)*saturate(q*4);
     zz+=cheeks*(cat?.05:bird?.034:dragon?.109:turtle?.049:ax?.031:.018);
     shade.copy(paint(coat)).lerp(paint(light),.19*saturate(.56+yy/h));
     const amt=saturate((cheeks-(cat?.22:bird?.28:.14))*(cat||bird?5:2));
     shade.lerp(paint(bird||cat?cream:light),amt);
     if(dragon||turtle)shade.lerp(paint(cream),amt*saturate((-yy-.067)*24));
     if(cat||ax||turtle)shade.lerp(paint(rose),.49*bell((s-(turtle?.132:.159))/.038,(yy+.048)/.023)*front);
     if(!bird&&v>=0&&v<=1&&i>side&&i<side+n){
      const u1=saturate(min(v,1-v)*lip);
      zz-=.009*arc*u1;
      shade.lerp(paint(v<.39-u2*.52?0xff6c8c:v>.72?0x391331:0x711837),u1)
     }
     pts.push(x,yy,zz);tints.push(shade.r,shade.g,shade.b);
     if(i){
      const p=(i-1)*rows+j,r=(i-1)*rows+(j+1)%rows;
      if(i>1)idx.push(p,p+rows,r);
      if(i<cols)idx.push(r,p+rows,r+rows)
     }
    }
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
   put(face,geo,coat);
   const buf=parts.get(face)[0],start=buf.c.length-tints.length;
   for(let i=0;i<tints.length;i+=3){
    const k=start+i,f=.89+.115*buf.n[k+1]+.054*buf.n[k+2];
    for(let j=0;j<3;j++)buf.c[k+j]=tints[i+j]*f
   }
  }
  function hat(f,high,red){
   const cap=joint(f,'cap',0,high,-.008);cap.rotation.z=red?-.13:.14;
   const blue=red?0x54203d:0x202249;
   ball(cap,blue,0,.062,-.032,.227,.12,.188);
   ball(cap,blue,0,.018,0,.30,.044,.231);
   loop(cap,gold,0,.023,0,.232,.009,P/2,1.286);
   const edge=[[-.30,.035,.035],[-.211,.076,.166],[-.108,.165,.194],[0,.2,.197],[.108,.165,.194],[.211,.076,.166],[.30,.035,.035]];
   const pos=[],idx=[];
   for(let j=0;j<edge.length;j++){
    const [x,y,z]=edge[j];pos.push(x,y,z,x,.012,z+.015);
    let i=j*2;if(j)idx.push(i-2,i-1,i,i-1,i+1,i)
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();put(cap,geo,blue);
   line(cap,gold,edge,.014);
   for(const s of sides){
    line(cap,cream,[[s*.07,.073,.215],[s*.034,.046,.218],[-s*.071,.029,.216]],.009);
    ball(cap,white,s*.069,.073,.214,.012)
   }
   ball(cap,cream,0,.113,.214,.05,.045,.014);ball(cap,cream,0,.081,.216,.033,.022,.012);
   for(const s of sides)ball(cap,ink,s*.019,.113,.227,.011,.014,.005);
   sweep(cap,red?0xffcb36:0xff305a,[[-.18,.058,-.06],[-.25,.157,-.045],[-.325,.204,-.08],[-.377,.188,-.075]],[.013,.043,.028,.001],.36)
  }
  function collar(col,medal=true){
   loop(body,col,0,.332,.051,bird?.158:.163,bird?.024:.036,P/2,1.04,1.12);
   if(medal){
    ball(body,gold,0,.234,.254,.060,.067,.026);
    gem(body,iris,0,.236,.279,.042,.054,.022,0,true);
    ball(body,honey,-.014,.255,.297,.009)
   }
  }
  function paw(g,x,z,r,col){
   ball(g,col,x,-.145,z,r,.061,r*1.25);
   for(let j=-1;j<=1;j++)ball(g,cream,x+j*r*.53,-.173,z+r*.78,r*.38,.033,r*.48)
  }
  if(!squid){
   const cy=bird?.318:turtle?.20:ax?.178:.239;
   ball(body,coat,0,cy,-.045,.202,bird?.219:turtle?.128:ax?.111:.162,bird?.19:.284);
   ball(body,cream,0,cy-.043,bird?.064:.01,.172,bird?.164:.118,bird?.131:.238);
   for(const s of sides)for(let j=0;j<(bird?1:2);j++){
    const g=joint(root,'leg'+s+':'+j,s*(bird?.085:turtle?.169:.123),bird?.177:turtle||ax?.138:.206,bird?.024:j?-.18:.103);
    const h=g.position.y;
    if(bird){
     ball(g,0xe07828,0,-.071,0,.032,.08,.032);
     for(let i=-1;i<=1;i++)sweep(g,0xffb322,[[0,-.102,0],[.022*i,-.135,.067],[.043*i,-.156,.101]],[.019,.023,.003])
    }else if(turtle||ax){
     ball(g,coat,s*.044,-.029,0,.077,.069,.093,-s*.63);
     ball(g,ax?light:coat,s*.072,-h+.044,.018,.079,.044,.109,-s*.12,0,s*.36);
     for(let i=-1;i<=1;i++)ball(g,ax?light:cream,s*.078+i*.042,-h+.032,.102,.021,.022,.034);
     if(turtle)for(let i=0;i<3;i++)ball(g,dark,s*.106,-h+.074,.047*i-.053,.026,.013,.022,-s*.25)
    }else{
     ball(g,coat,0,-.043,-.009,j?.09:.072,.109,j?.105:.079);
     paw(g,0,.016,.075,cream);
     if(cat)ball(g,dark,s*.054,-.072,-.007,.02,.015,.059);
     else ball(g,light,s*.056,-.059,.025,.019,.02,.038)
    }
   }
  }
  if(bird){
   sculptHead(.237,.225,.209);
   for(const s of sides){
 
    for(let j=0;j<2;j++)line(face,light,[[s*.172,-.04-.027*j,.187],[s*.14,-.051-.027*j,.201],[s*.115,-.052-.028*j,.207]],.005);
    const w=joint(body,'wing'+s,s*.163,.373,-.037);
    ball(w,coat,.035*s,-.032,-.014,.08,.134,.129,-s*.30);
    for(let i=0;i<5;i++){
     const x=s*(.046+.021*i),z=-.14+.052*i;
     sweep(w,i<2?0x1560b9:0x108cf2,[[.035*s,0,z*.46],[x,-.109,z-.02],[x+s*.035,-.208+.014*i,z-.068]],[.026,.051,.001],.65);
     ball(w,i%2?gold:light,x,-.067,z,.039,.075,.043,s*.19,.32)
    }
   }
   eyes(.119,.018,.19,.055);
   ball(face,ink,0,-.082,.205,.069,.062,.061);
   sweep(face,gold,[[0,.028,.16],[0,-.016,.245],[0,-.071,.283],[0,-.11,.25]],[.06,.078,.047,.003]);
   for(const s of sides)ball(face,0x9b3e24,s*.034,.004,.277,.008,.007,.007);
   for(let i=-2;i<=2;i++)sweep(tail,abs(i)===2?0x1686f7:i?gold:coat,[[0,.04,.025],[i*.042,.01,-.112],[i*.072,-.063,-.259+abs(i)*.044]],[.025,.057,.002],.48);
   for(let j=-2;j<=2;j++){
    const x=j*.053;
    sweep(body,j%2?dark:0xe02236,[[x,.434,-.149],[x,.361,-.238+.03*abs(j)],[x,.28,-.232+.027*abs(j)]],[.006,.032,.001],.68)
   }
   hat(face,.154,true);collar(0x225798,false)
  }
  if(turtle){
   ball(body,0x1f6262,0,.205,-.104,.294,.189,.327);
   ball(body,cream,0,.16,-.099,.303,.081,.337);
   loop(body,0xf2ad41,0,.209,-.102,.296,.016,P/2,1,1.125);
   for(let row=0;row<2;row++){
    const n=row?10:6,ang=row?1.17:.64;
    for(let j=0;j<n;j++){
     const a=j*tau/n+row*.26,x=.288*C(a)*S(ang),y=.215+.186*C(ang),z=-.1+.327*S(a)*S(ang);
     const tile=new T.CylinderGeometry(row?.085:.106,row?.096:.116,.033,6);
     const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(x,(y-.215)*2.14,z+.10).normalize());
     tile.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));put(body,tile,[0x20b580,0x39c57c,0x188559][j%3],x,y,z)
    }
   }
   put(body,new T.CylinderGeometry(.109,.117,.052,6),0x53d78b,0,.399,-.1);
   gem(body,honey,0,.43,-.1,.058,.016,.071);
   sculptHead(.20,.165,.183,-.063,.062);

   eyes(.104,.031,.155,.058);
   for(const s of sides){
    ball(face,dark,s*.029,-.001,.215,.008,.006,.007);
    for(let j=0;j<3;j++)ball(face,dark,s*(.166+j*.009),.017-j*.027,.092-j*.019,.017,.015,.016)
   }
   for(let j=-1;j<=1;j++)ball(face,0x629e31,j*.063,.15-abs(j)*.013,.027,.033,.012,.037);
   sweep(tail,coat,[[0,0,-.079],[0,-.025,-.226],[0,.018,-.307]],[.059,.038,.002])
  }
  if(squid){
   sculptHead(.267,.245,.247,-.056,.057);

   for(let j=0;j<8;j++){
    const a=j*tau/8+P/8,g=joint(root,'arm'+j,S(a)*.12,.2,C(a)*.12);
    g.rotation.y=a;
    sweep(g,j%2?coat:dark,[[0,.046,-.04],[0,-.055,.026],[.012,-.123,.117],[-.01,-.102,.216],[0,-.039,.239],[.018,-.023,.2]],[.062,.082,.079,.055,.032,.003]);
    for(let n=0;n<4;n++)ball(g,spirit?0x81fff4:0xffaddc,0,-.174+.013*n*n,.09+.047*n,.028-n*.002,.016,.022,0,-.26*n)
   }
   for(let j=-4;j<=4;j++){
    const a=j*.33,y=.106+.044*C(j*1.57),r=Math.sqrt(1-(y/.245)**2),x=.265*r*S(a),z=-.246*r*C(a);
    ball(face,j%2?dark:light,x,y,z,.025,.024,.018,0,0,-a);
    ball(face,light,x*1.08,y-.061,z*1.08,.012,.012,.012)
   }
   eyes(.124,.01,.211,.061);
   for(const s of sides){
    ball(face,rose,s*.171,-.055,.179,.042,.017,.012,0,0,s*.72);
    for(let j=0;j<4;j++)ball(face,j%2?dark:light,s*(.178-j*.043),.135+.025*(j%2),.125+.022*j,.019,.017,.017)
   }
   if(spirit){
    loop(face,gold,0,.198,0,.143,.017,P/2);
    for(let j=0;j<7;j++){
     const a=j*tau/7;
     gem(face,j%2?light:honey,.139*S(a),.23,.139*C(a),.041,j===0?.117:.078,.041,0,true)
    }
    for(const s of sides)sweep(face,0x8dfff0,[[s*.18,.08,0],[s*.288,.11,-.026],[s*.333,.245,-.061]],[.038,.058,0],.39,true);
    gem(face,white,0,.137,.209,.035,.061,.015,0,true)
   }else{
    loop(face,0x7c23a4,0,.214,0,.117,.018,P/2);
    for(let j=-1;j<=1;j++)ball(face,0xff96ce,.057*j,.229,-.017,.046,.041,.046);
    gem(face,honey,0,.194,.152,.029,.041,.019)
   }
  }
  if(cat){
   sculptHead(.258,.224,.221,-.081,.047);
   for(const s of sides){
    const ear=joint(face,'ear'+s,s*.136,.119,-.016);
    sweep(ear,coat,[[0,-.033,0],[s*.046,.05,-.012],[s*.08,.168,-.041]],[.108,.09,.012],.59);
    sweep(ear,0xff9281,[[s*.018,-.011,.056],[s*.049,.045,.046],[s*.076,.129,-.007]],[.056,.055,.001],.23);
 
    for(let j=0;j<2;j++){
     sweep(face,cream,[[s*.128,-.052-.032*j,.113],[s*.2,-.08-.031*j,.117],[s*(.27-.014*j),-.077-.056*j,.08]],[.037,.044,0],.65);
     sweep(face,dark,[[s*.219,.052-.052*j,.011],[s*.241,.033-.051*j,.079],[s*.195,.009-.05*j,.133]],[.006,.022,.001],.68);
     line(face,0xfff6de,[[s*.092,-.079-.025*j,.219],[s*.166,-.075-.039*j,.227],[s*.262,-.061-.06*j,.218]],.004)
    }
    for(let j=0;j<3;j++)ball(face,0xba623b,s*(.067+j*.015),-.077+(j===1?.012:0),.235-j*.003,.005);

    for(let j=0;j<2;j++)sweep(body,dark,[[s*.112,.348,-.14+j*.092],[s*.18,.294,-.13+j*.092],[s*.199,.239,-.12+j*.098]],[.004,.022,.002],.83)
   }
   for(let j=-1;j<=1;j++)sweep(face,dark,[[j*.072,.208,.021],[j*.059,.18,.121],[j*.042,.115+abs(j)*.023,.19]],[.003,.025,.001],.62);
   for(let j=-1;j<=1;j++){
    const x=j*.092;
    sweep(face,dark,[[x,.192,-.077],[x,.134,-.173+.016*abs(j)],[x,.064,-.211+.014*abs(j)],[x,.002+.025*abs(j),-.218+.014*abs(j)]],[.002,.026,.017,.001],.64)
   }
   for(let j=0;j<2;j++){
    const z=-.16-.074*j;
    sweep(body,dark,[[-.134,.342-.027*j,z],[0,.394-.032*j,z],[.134,.342-.027*j,z]],[.001,.024,.001],.65)
   }
   eyes(.113,.021,.196,.063);


   ball(face,0x7b2c3a,0,-.038,.249,.03,.019,.015);
   ball(face,0xff9192,0,-.032,.261,.019,.009,.008);
   sweep(tail,coat,[[0,0,.009],[.086,-.052,-.119],[.196,-.009,-.198],[.27,.13,-.21],[.233,.254,-.149]],[.044,.062,.068,.075,.054]);
   ball(tail,cream,.23,.245,-.155,.073,.084,.068,.25,-.25);
   for(let i=0;i<3;i++)ball(tail,dark,.231+i*.019,.022+i*.062,-.206,.078,.021,.078,-.62+i*.25);
   if(v===3){
    hat(face,.18,false);
    line(face,ink,[[-.247,-.045,.024],[-.175,.006,.179],[0,.095,.211],[.166,.156,.097]],.016);
    ball(face,ink,-.115,.023,.196,.089,.085,.037,.11,0,-.29);
    line(face,0x624366,[[-.17,.057,.214],[-.114,.078,.222],[-.054,.061,.233]],.006);
    collar(0xed2848,false);
    for(let j=0;j<2;j++)sweep(body,j?0xff3c43:0xbd153d,[[-.1,.327,-.04],[-.231,.32,-.159],[-.317+j*.074,.345-j*.067,-.252]],[.031,.06,.004],.54)
   }else{
    collar(0x0e917a);
    for(const s of sides)for(let j=0;j<4;j++)ball(body,gold,s*(.06+.035*j),.298,.221-j*.029,.019);
    for(let i=0;i<3;i++)sweep(face,light,[[-.08+i*.051,.186,.015],[-.031+i*.05,.227,.026],[.038+i*.047,.242,.038]],[.022,.028,.001])
   }
  }
  if(ax){
   sculptHead(.276,.205,.212,-.041,.077);

   for(const s of sides){
    const ear=joint(face,'ear'+s,s*.201,.008,-.02);
    for(let j=-1;j<=1;j++){
     const end=s*(.202-.033*abs(j));
     sweep(ear,dark,[[0,j*.043,0],[s*.094,j*.092,.003],[end,j*.177,-.017]],[.032,.034,.013],.87);
     for(let i=0;i<5;i++){
      const u=(i+1)/6,x=end*u,y=j*(.042+u*.135);
      for(const k of sides)ball(ear,i%2?0xff4884:0xff689e,x-.017*j*k*s,y+.028*k,.01,.014,.03,.018,s*j*.62-s*k*.29)
     }
     ball(ear,0xff4e96,end,j*.177,-.017,.026,.031,.025);
     ball(ear,0xffc2e5,end-.01,j*.177+.011,.003,.008)
    }
    ball(face,rose,s*.163,-.043,.184,.049,.021,.012,0,0,s*.46);
    for(let j=0;j<3;j++)ball(face,white,s*(.142+j*.016),-.04+j*.004,.205-j*.007,.005)
   }
   for(let j=-2;j<=2;j++){
    const x=j*.071;
    ball(face,j%2?light:0xfa6196,x,.102-.023*abs(j),-.182+.006*abs(j),.019,.018,.016);
    ball(body,light,x,.27-.017*abs(j),-.17,.023,.015,.024)
   }
   eyes(.125,.012,.195,.047);
   for(let j=-2;j<=2;j++)ball(face,0xffc6d9,.043*j,.103+abs(j)*.02,.187-abs(j)*.027,.011,.01,.011);
   sweep(tail,0xff669c,[[0,0,.019],[.092,-.014,-.137],[.191,.042,-.226],[.217,.106,-.356]],[.055,.107,.083,.001],.43);
   sweep(tail,light,[[0,.008,.03],[.114,-.01,-.117],[.222,.049,-.218],[.217,.106,-.356]],[.039,.068,.041,.001],.74)
  }
  if(dragon){
   sculptHead(.239,.212,.211,-.096,.076);


   eyes(.124,.041,.162,.066);
   for(const s of sides){
    ball(face,dark,s*.056,-.017,.284,.014,.009,.009);
    sweep(face,gold,[[s*.126,.117,-.054],[s*.184,.227,-.09],[s*.198,.248,-.17],[s*.205,.294,-.194]],[.067,.047,.028,0]);
    const ear=joint(face,'ear'+s,s*.175,.068,-.021);
    sweep(ear,dark,[[0,0,0],[s*.073,.017,-.046],[s*.133,.126,-.122]],[.045,.066,.001],.44);
    sweep(ear,light,[[0,.001,.012],[s*.076,.018,-.016],[s*.122,.115,-.104]],[.021,.033,.001],.39);
    for(let j=0;j<3;j++)ball(face,light,s*(.18+j*.013),-.025-.014*j,.134-j*.016,.012);
    const wing=joint(body,'wing'+s,s*.123,.31,-.135);
    const first=[0,0,0],el=[s*.148,.189,-.078],tips=[[s*.344,.226,-.16],[s*.327,.044,-.189],[s*.258,-.047,-.207],[s*.124,-.105,-.187],[0,-.07,-.084]];
    // Scalloped membranes suspended between five finger bones.
    for(let j=0;j<4;j++){
     const a=tips[j],b=tips[j+1],pos=[],idx=[];
     for(let i=0;i<=8;i++){
      const h=i/8,f=.29*S(P*h);
      pos.push(...el,...a.map((x,l)=>(x+(b[l]-x)*h)*(1-f)+el[l]*f));
      if(i)idx.push(i*2,i*2-1,i*2+1)
     }
     const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
     put(wing,geo,j%2?0x20b987:0x10937e);
     sweep(wing,light,[el,a],[.018,.005])
    }
    sweep(wing,coat,[first,el,tips[0]],[.041,.033,.004]);
    gem(wing,gold,el[0],el[1],el[2],.027,.045,.031,-s*.33)
   }
   for(let j=0;j<4;j++)gem(face,j?dark:gold,0,.203-.018*j*j,.034-j*.067,.043,.061,.065);
   sweep(tail,coat,[[0,0,.021],[.05,-.025,-.142],[.145,.017,-.264],[.196,.113,-.335]],[.095,.065,.04,.008]);
   gem(tail,gold,.196,.113,-.335,.048,.081,.044,-.36);
   for(let j=0;j<3;j++)gem(tail,dark,.013+j*.043,.076-j*.017,-j*.097,.025,.049,.048);
   loop(body,gold,0,.322,.025,.173,.014,P/2,1,1.23)
  }
  // These details use the existing joint buffers, including on the island.
  for(const s of sides){
   if(cat){
    for(let j=0;j<(lite?1:3);j++){
     const y=-.059-.019*j;
     sweep(face,cream,[[s*.12,y,.203],[s*.21,y+.008,.18],[s*(.307-j*.013),y+.027-j*.016,.113]],[.004,.003,.0004])
    }
    gem(face,honey,s*.20,.198,.003,.014,.026,.011,.23*s);
   }
   if(ax||squid){
    for(let j=0;j<3;j++)gem(face,j===1?white:light,s*(.091+.036*j),.089+.021*S(j*2),.187-.023*j,.009,.014,.008,s*.3)
   }
   if(dragon){
    for(let j=0;j<4;j++)gem(tail,j%2?gold:light,.04+.034*j,.077+.002*j,-.054-.063*j,.018,.045,.018)
    if(!lite)gem(face,honey,s*.071,.148,.128,.012,.019,.009,s*.27)
   }
   if(bird)for(let j=0;j<(lite?1:4);j++){
    const wing=body.getObjectByName('wing'+s);
    sweep(wing,j%2?0x1167c7:0x44c7ed,[[s*.045,-.029,.031],[s*.083,-.078-j*.018,-.03],[s*.084,-.12-j*.022,-.155+j*.043]],[.01,.029,.001],.62)
   }
  }
  if(turtle){
   for(let j=0;j<8;j++){
    const a=P*j/4;
    gem(body,j%2?honey:0x35f1cb,.067*C(a),.433,-.1+.067*S(a),.016,.011,.016)
   }
   if(!lite)for(let j=0;j<20;j++)ball(body,honey,.294*C(j*P/10),.224,-.102+.334*S(j*P/10),.012)
  }
  if(squid&&!lite)for(let j=0;j<8;j++){
   const tent=root.getObjectByName('arm'+j);
   for(let i=0;i<3;i++)ball(tent,spirit?white:light,0,-.052-i*.033,.051+i*.014,.014-i*.002)
  }
  if(!lite&&ax)for(let j=0;j<5;j++)gem(tail,cream,.11+.027*j,.079+.012*j,-.132-.046*j,.009,.019,.009);
  for(const [g,sets] of parts)for(let k=0;k<2;k++){
   const b=sets[k];if(!b)continue;
   const geo=new T.BufferGeometry();
   for(const [name,data] of [['position',b.p],['normal',b.n],['color',b.c]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
   geo.setIndex(b.i);geo.computeBoundingSphere();g.add(new T.Mesh(geo,k?glow:lite?field:material))
  }
  return root
 }
 function create(item,lite=false){
  const v=item.id===43?7:item.v,key=v*2+Number(lite);
  if(!cache.has(key))cache.set(key,make(v,lite));
  const root=cache.get(key).clone(true),node=n=>root.getObjectByName(n);
  const body=node('coat'),face=node('face'),tail=node('tail'),hat=node('cap'),parts=[];
  const squid=v===2||v===7,bird=v===0;
  for(const s of [-1,1])parts.push({s,eye:node('eye'+s),ear:node('ear'+s),wing:node('wing'+s),front:node('leg'+s+':0'),back:node('leg'+s+':1')});
  const tentacles=squid?Array.from({length:8},(_,i)=>node('arm'+i)):[];
  const h=face.position.y,base=body.position.y;
  function pose(time,stride=0,run=0,joy=0,hide=0,swim=0,curious=0,dance=0){
   const phase=time*3.35+v*.72,sway=S(phase),step=S(stride),bounce=step*step,excite=joy*joy;
   const beat=S(time*7.4)*dance,lift=(bird?.058:.036)*bounce*run;
   body.position.y=base+.006*sway+lift+.048*abs(beat)+.024*excite;
   body.scale.y=1-.21*hide+.04*excite+.025*swim*sway;
   body.rotation.set(.075*run+.091*hide+.07*excite,.056*step*run,.046*step*run+.085*beat);
   face.position.y=h+.005*S(phase-.6)-.014*hide;
   face.rotation.set(-.068*sway-.18*curious-.24*excite+.23*hide-.06*run,.23*S(phase*.5)*curious+.085*S(phase*.78),.15*S(phase*.66)*curious+.092*beat+.126*S(time*17)*joy);
   tail.rotation.set(.12+.14*S(phase*1.3)+.17*run-.31*hide,(.21+.36*run+.45*joy)*S(time*(joy>0?14:6))-.21,.08*step);
   if(hat)hat.rotation.x=.045*S(phase-.4)+.09*joy;
   const calm=(1-run)*(1-hide)*(1-joy)*(1-swim)*(1-dance);
   const look=calm*max(0,S(time*1.16+v*2.7))**5;
   face.rotation.z+=look*.23*C(time*.62+v);
   face.rotation.y+=look*.32*S(time*.91+v);
   face.rotation.x-=look*.096;
   body.rotation.y+=.048*calm*S(phase*.64);
   body.scale.y+=.012*calm*S(phase+.53)-.012*run*C(stride*2);
   tail.rotation.x+=.12*look+.13*swim*S(time*9);
   const cycle=(time+v*.31)%(3.63+v*.116);
   const blink=1-.956*max(0,1-abs(cycle-1.8)/.091,look*(1-abs(cycle-2.08)/.075));
   for(const l of parts){
    const s=l.s;
    if(l.eye)l.eye.scale.y=max(.048,blink*(1-.50*joy+.05*hide));
    if(l.ear)l.ear.rotation.z=s*(.32*calm*max(0,S(time*2.39+s*2+v))**24-.9*hide+.21*joy+.074*S(phase*1.7+s)+.10*run*step);
    if(l.wing){
     const flap=.30+.22*run+.52*joy+.25*swim;
     l.wing.rotation.set(.16*S(phase)+.14*step*run, s*(v===6?-.48-.21*hide:.08),
      s*(v===6?-.24+.19*sway+.32*joy*S(time*17):.05+flap*(.5+.5*S(time*14))-.09*hide))
    }
    for(let i=0;i<2;i++){
     const foot=i?l.back:l.front;if(!foot)continue;
     const wave=s*(i?-1:1),travel=step*wave;
     foot.position.z=(bird?.024:i?-.18:.103)+.089*travel*run;
     foot.position.y=(bird?.177:v===1||v===4?.138:.206)+max(0,C(stride)*wave)*.079*run+.02*abs(beat);
     foot.rotation.x=.21*travel*run+swim*(.75+travel*.64)+.12*joy;
     foot.rotation.z=s*(.17*abs(beat)+.2*joy+.22*swim)
    }
   }
   for(let j=0;j<tentacles.length;j++){
    const l=tentacles[j],f=S(stride-j*1.8),a=.095*S(phase+j*2.4);
    l.position.y=.2+.027*max(0,f)*run+.031*joy;
    l.rotation.set(-.10-a-.19*max(0,f)*run-.49*joy+.08*hide,tau*j/8+P/8+.124*f*run+a,.094*f,'YXZ')
   }
  }
  const box=new T.Box3().setFromObject(root),height=box.max.y;
  return {root,pose,height,v,span:max(box.max.x,-box.min.x,box.max.z,-box.min.z)}
 }
 return {create}
})();
