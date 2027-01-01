// Motor roads are painted in world coordinates on the actual terrain triangles.
// The height grid is graded once, before placing homes, trees or chests.
const Trails=(()=>{
 const routes=[],segments=[],zones=new Map(),key=(x,z)=>Math.floor(x/32)+Math.floor(z/32)*1024;
 const W=401,D=271,N=W*D,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const h=new Float32Array(N),used=new Uint8Array(N),access=new Uint8Array(N);
 const coords=i=>[i%W*6-1200,Math.floor(i/W)*6-810];
 const g=new Float32Array(N),prev=new Int32Array(N),tags=new Int32Array(N);
 let tag=0,painted=0;
 function route(a,b){
  const cell=([x,z])=>{
   const i=Math.round((x+1200)/6)+W*Math.round((z+810)/6);
   if(access[i])return i;
   let best=Infinity,out=-1;
   for(let u=-6;u<=6;u++)for(let v=-6;v<=6;v++){
    const j=i+u+W*v;if(!access[j])continue;
    const d=u*u+v*v;if(d<best){best=d;out=j}
   }return out
  };
  const start=cell(a),end=cell(b);
  if(start<0||end<0||start===end)return null;
  const ex=end%W,ez=end/W|0,ids=[],scores=[];
  function push(i,f){
   let k=ids.length;
   while(k){const p=(k-1)>>1;if(scores[p]<=f)break;
    ids[k]=ids[p];scores[k]=scores[p];k=p}
   ids[k]=i;scores[k]=f
  }
  function pop(){
   const i=ids[0],last=ids.pop(),v=scores.pop(),n=ids.length;
   if(n){let k=0;while(2*k+1<n){
    let c=2*k+1;if(c+1<n&&scores[c+1]<scores[c])c++;
    if(scores[c]>=v)break;ids[k]=ids[c];scores[k]=scores[c];k=c
   }ids[k]=last;scores[k]=v}return i
  }
  const stamp=++tag;
  tags[start]=stamp;g[start]=0;prev[start]=-1;push(start,0);
  const steps=[1,-1,W,-W,W-1,W+1,-W+1,-W-1];
  let budget=4800;
  while(ids.length&&budget--){
   const i=pop();if(tags[i]<0)continue;tags[i]=-stamp;
   if(i===end){
    let pts=[];for(let j=i;j>=0;j=prev[j]){used[j]=1;pts.push(coords(j))}
    pts.reverse();
    for(let k=0;k<3;k++)pts=pts.map(([x,z],i)=>i===0||i===pts.length-1?[x,z]:
     [(pts[i-1][0]+2*x+pts[i+1][0])/4,(pts[i-1][1]+2*z+pts[i+1][1])/4]);
    return pts
   }
   for(let k=0;k<8;k++){
    const j=i+steps[k];if(!access[j]||tags[j]===-stamp)continue;
    const rise=Math.abs(h[i]-h[j]),len=k<4?1:1.414;
    const cost=g[i]+len*(used[j]?.72:1)+.17*rise+.27*rise*rise/len+Math.max(0,rise/len-2.1)**2*2.15+(h[j]<.2?1.8:0)+(prev[i]!==-1&&i-prev[i]!==steps[k]?.37:0);
    if(tags[j]===stamp&&g[j]<=cost)continue;
    g[j]=cost;prev[j]=i;tags[j]=stamp;
    push(j,cost+.91*Math.hypot(j%W-ex,(j/W|0)-ez))
   }
  }
  return null
 }
 function add(pts,width=11){
  if(!pts||pts.length<2)return;
  routes.push({pts,width});
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z,l2=dx*dx+dz*dz;
   if(l2<.001)continue;
   const s={x,z,dx,dz,l2,width,y:H(x,z),end:H(u,v)};
   for(let j=Math.floor((Math.min(x,u)-18)/32);j<=Math.floor((Math.max(x,u)+18)/32);j++)
    for(let k=Math.floor((Math.min(z,v)-18)/32);k<=Math.floor((Math.max(z,v)+18)/32);k++){
     const id=j+1024*k;if(!zones.has(id))zones.set(id,[]);zones.get(id).push(s)
    }
   segments.push(s)
  }
 }
 function distance(x,z){
  const list=zones.get(key(x,z));if(!list)return 60;
  let d=3600;
  for(const s of list){
   const u=x-s.x,v=z-s.z,k=clamp((u*s.dx+v*s.dz)/s.l2,0,1);
   const a=u-k*s.dx,b=v-k*s.dz;d=Math.min(d,a*a+b*b)
  }
  return Math.sqrt(d)
 }
 const spans=[],ramps=[];
 function crossings(){
  // Share each span between the construction meshes, the road profile and the car.
  for(const [z,left,right] of [[5,20,20],[117,24,24],[195,38,34]]){
   const x=river(z)-left,n=left+right,lo=Math.max(1.35,H(x,z)),hi=Math.max(1.35,H(x+n,z));
   const rise=z===195?2.45:1.75;
   const grade=i=>lo+.12+(hi-lo)*i/n+rise*Math.sin(Math.PI*i/n);
   spans.push({x,z,n,grade,dx:1,dz:0,west:H(x-21,z),east:H(x+n+21,z)});
   add([[x-8,z],[x,z]],10);add([[x+n,z],[x+n+8,z]],10)
  }
  for(const [x,z,dx,dz] of [[473,35,1,0],[578,35,-1,0],[-467,38,-1,0],[-592,38,1,0],
   [54,-302,0,-1],[54,-427,0,1],[60,299,0,1],[60,399,0,-1]]){
   const n=24,y=H(x,z),back=H(x-dx*n,z-dz*n);
   const h=Math.max(1.5,y,back-6.1);
   ramps.push({x,z,dx,dz,n,h,back})
  }
 }
 function profile(x,z,y){
  for(const r of ramps){
   const i=(r.x-x)*r.dx+(r.z-z)*r.dz,d=Math.abs((x-r.x)*r.dz-(z-r.z)*r.dx);
   if(d>13||i< -9||i>r.n+8)continue;
   const target=r.h+(r.back-r.h)*i/r.n;
   const k=(1-sm(5.2,13,d))*sm(-9,0,i)*(1-sm(r.n-4,r.n+8,i));
   y+=(target-y)*k
  }
  for(const s of spans){
   const d=Math.abs(z-s.z),i=x-s.x;
   if(d>13||i< -25||i>s.n+25)continue;
   const t=Math.max(0,Math.min(i,s.n)),h=s.grade(t)-.12,k=1-sm(5.3,13,d);
   const u=Math.min(i,s.n-i);
   // The river bed stays open. Only grade the two banks and trim earth above the deck.
   const end=i<=0?s.west:s.east;
   const bank=h+Math.max(0,-u)*(end-h)/21;
   const goal=u>=0?Math.min(h,y+(h-y)*(1-sm(1,8,u))):bank;
   y+=(goal-y)*k*sm(-25,-14,u)
  }
  return y
 }
 function init(){
  crossings();
  const nodes=POI.map((p,i)=>[p.x,p.z+(i>=frontierStart?33:Math.min(27,p.r+3))]);
  // Choose dry routes around settlements, protected sites and major cliffs.
  for(let i=0;i<N;i++){
   const x=i%W*6-1200,z=(i/W|0)*6-810,y=h[i]=H(x,z);
   if(y<1.12||x< -1170||x>1170||Math.abs(z)>780||Regions.reserved(x,z))continue;
   if(x>1012&&x<1060&&z> -83&&z< -26)continue;
   if(x< -84&&x> -140&&z> -125&&z< -70)continue;
   if(POI.some((p,j)=>Math.abs(p.x-x)<(j<frontierStart?29:30)&&Math.abs(p.z-z)<(j<frontierStart?24:30)))continue;
   if(Math.abs(x)<540&&Math.abs(z)<360&&Math.abs(x-river(z))<14&&z> -82)continue;
   if(spans.some(s=>Math.abs(z-s.z)<13&&x>s.x&&x<s.x+s.n))continue;
   if(x< -724&&x> -790&&z>69&&z<115)continue;
   if(Math.hypot(x+272,z+69)<9)continue;
   access[i]=1
  }
  const paired=new Set();
  for(let i=0;i<nodes.length;i++){
   const [x,z]=nodes[i];
   if(Regions.reserved(POI[i].x,POI[i].z)||POI[i].nf)continue;
   const around=nodes.map(([u,v],j)=>[j,Math.hypot(x-u,z-v)])
     .filter(([j,d])=>j!==i&&!POI[j].nf&&d<270&&(j<frontierStart)===(i<frontierStart)&&!Regions.reserved(POI[j].x,POI[j].z))
     .sort((a,b)=>a[1]-b[1]);
   for(const [j] of around.slice(0,i<frontierStart?2:3)){
    const k=Math.min(i,j)*128+Math.max(i,j);if(paired.has(k))continue;
    paired.add(k);add(route(nodes[i],nodes[j]),10.8)
   }
  }
  // Link the four bridges, city, mountain pass, palm coast and southern terraces.
  const drives=[
   [2,[453,35],[473,35]],[[578,35],[604,35],[624,35]],[[624,-50],[601,-50],44],
   [44,[745,-153],[851,-153],60],[60,[987,-122],[993,-61],[1020,24],[985,35]],
   [[985,92],[1045,103],[1020,165],[994,182]],[[988,-50],[994,-62]],
   [9,[-420,68],[-445,38]],[[-610,38],75,[-712,123],[-759,91]],
   [75,[-654,27],36], [36,42,50,40,61],[50,[-819,-17]], [40,[-968,25],[-995,111],64,72],
   [10,[54,-279]],[[54,-444],[40,-459],74],[[54,-444],[114,-464],46],[46,62,48],
   [21,[60,286]],[[60,399],[61,452],[69,536],73],[73,77,37,43,52],[73,55,80],
   [51,[-218,485],65,[-182,553]], [65,76,51,49], [68,79,45,47,46],
   [0,[-167,5],[-86,5]],[[-39,5],5],[14,[-104,117]],[[-45,117],7],
   [13,[-88,195]],[[-6,195],7], [6,33,4], [8,29,2], [15,2,3], [3,30,11]
  ];
  for(const path of drives){
   const pts=path.map(q=>typeof q==='number'?nodes[q]:q);
   for(let i=1;i<pts.length;i++)add(route(pts[i-1],pts[i]),12)
  }
  // Continue straight to the bridge decks and to the actual edge of the city lanes.
  for(const p of [[[451,35],[473,35]],[[578,35],[638,35]],[[606,-50],[638,-50]],
    [[968,-50],[1000,-50]],[[968,35],[1000,35]],[[968,92],[1000,92]],
    [[-467,38],[-445,38]],[[-610,38],[-592,38]],[[54,-302],[54,-279]],
    [[54,-444],[54,-427]],[[60,286],[60,299]],[[60,399],[60,420]]])add(p,10);
  // Bend the secondary paths around settlement footprints too. The former curves
  // began at the centre of each district, often running straight through a house.
  const aprons=new Map(POI.map((p,i)=>[p.x+','+p.z,nodes[i]]));
  for(let i=0;i<SEG.length;i+=2){
   const [x,z]=SEG[i],[,,u,v]=SEG[i+1];
   const from=aprons.get(x+','+z),to=aprons.get(u+','+v);
   if(from&&to)add(route(from,to),6.6)
  }
  // Branch from the closest open edge of each new plaza. Keep the existing
  // road network and elevation profile. These paths are painted on the terrain.
  if(typeof Landmarks!=="undefined"){
   const count=segments.length;
   for(const s of Landmarks.sites){
    if(s.air||s.wild)continue;
    const ends=[];
    for(const [x,z] of [[s.x,s.z+s.d*.5],[s.x+s.w*.5,s.z],[s.x-s.w*.5,s.z],[s.x,s.z-s.d*.5]]){
     let best=180*180,goal=null;
     for(let i=0;i<count;i++){
      const b=segments[i],n=(b.x-x)**2+(b.z-z)**2;
      if(n<best){goal=[b.x,b.z];best=n}
     }
     if(goal)ends.push({x,z,goal,best})
    }
    for(const e of ends.sort((a,b)=>a.best-b.best)){
     if(e.best<42)break;
     const pts=route([e.x,e.z],e.goal);
     if(!pts||pts.length<2||pts.length>54||pts.some(([x,z])=>H(x,z)<.91))continue;
     if(pts.some(([x,z])=>Landmarks.local(x,z).some(q=>!q.air&&q!==s&&Math.abs(x-q.x)<q.w/2+2&&Math.abs(z-q.z)<q.d/2+2)))continue;
     add(pts,7.2);s.accessPath=pts;break
    }
   }
  }
  // Centre lines baked from the terrain and obstacle grid. No per-match path search.
  // -1 joins two existing roads. A non-negative index begins at a plaza exit.
  if(typeof Landmarks!=='undefined'&&Landmarks.sites[30]?.wild){
   const forest=[
    [0,[[549,546],[549,541.2],[549,536.3],[549,530.9],[549,525],[549,519],[549,516]]],
    [0,[[486,603],[480,601.9],[474.5,598.8],[470.3,593.8],[468,588],[466.1,582],[463.4,576],[460.1,570],[455.6,564],[453,561]]],
    [1,[[-903,-312],[-901.9,-307.2],[-898.8,-302.3],[-893.9,-296.9],[-888.1,-291],[-882.7,-285],[-877.8,-279],[-872.7,-273],[-867,-267],[-861,-261.2],[-855,-256.2],[-849,-253.2],[-843,-252.2],[-837,-252],[-831,-252],[-825,-252],[-819,-252],[-816,-252]]],
    [2,[[-612,-489],[-606,-487.9],[-600,-484.8],[-594,-479.8],[-588,-474],[-582,-468],[-576,-462],[-570,-456.5],[-564,-452.4],[-558,-450.5],[-552,-450],[-546,-449.5],[-540,-447.7],[-534,-444],[-528,-440.3],[-522,-438.5],[-516,-438],[-510,-438],[-504,-438],[-498,-438],[-492,-438],[-486,-438],[-480,-438],[-474,-437.8],[-468,-436.9],[-462,-434.3],[-456,-431.2],[-450,-429.5],[-444,-429],[-438,-429],[-432,-429],[-426,-429],[-420,-429],[-414,-429],[-408,-429],[-402,-429],[-396,-429],[-390,-429],[-384,-429],[-378,-429],[-372,-429],[-366,-429],[-360,-429],[-354,-429],[-348,-429],[-342,-429],[-336,-429],[-330,-429],[-324,-429],[-318,-429],[-312,-429],[-306,-429],[-300,-429],[-294,-429],[-288,-429],[-282,-429],[-276,-429],[-270,-429],[-264,-429],[-258,-429],[-252,-429],[-246,-428.7],[-240,-427.8],[-234,-426.7],[-228,-426.1],[-222,-426],[-216,-426],[-210,-426],[-204,-426],[-198,-426],[-192,-426.1],[-186,-426.7],[-180,-427.8],[-174,-428.7],[-168,-429.4],[-162.5,-431.4],[-158.4,-435.5],[-156.5,-441],[-156,-447],[-155.9,-453],[-155.6,-459],[-155,-465],[-155,-471],[-155.6,-477],[-155.9,-483],[-156,-489],[-156,-495],[-156,-501],[-156,-504]]],
    [3,[[555,-483],[556,-489],[558,-495],[560,-501],[560.9,-507],[561,-513],[561,-519],[561,-525],[561,-531],[561,-537],[561,-543],[560.5,-549],[558.8,-555],[555.5,-561],[552,-567],[548,-572.8],[542.9,-577.9],[537,-581.3],[531,-584.2],[525,-588],[519,-591.7],[513,-594],[507,-596.3],[501,-600],[495,-603.8],[489,-606.7],[483,-610.1],[477,-615.2],[471,-621],[465,-627],[459,-632.5],[453,-636.8],[447,-639.2],[441,-640.8],[435,-641.7],[429,-642],[423,-642]]],
    [3,[[504,-441],[499.2,-441],[494.3,-441],[488.9,-441],[483,-441],[477,-441],[471,-441],[465,-440.8],[459,-439.9],[453,-437],[447,-433],[441,-430.1],[435,-429.2],[429,-429],[423,-429],[417,-429],[411,-429],[405,-429],[399,-429],[393,-429],[387,-429],[381,-429],[375,-429],[369,-429],[363,-429.2],[357,-430.2],[351,-433.2],[345.5,-438.2],[341.4,-444],[339.5,-450],[339,-456],[339.1,-462],[340,-468],[341.8,-474],[343.5,-480],[344.3,-486],[344.8,-492],[345,-498],[345,-504]]],
    [4,[[438,-87],[433.2,-86.3],[428.3,-85.1],[422.9,-83.6],[417,-82.2],[411,-81.3],[405,-81],[399,-81]]],
    [6,[[-105,36],[-105,31.2],[-105,26.3],[-105,20.9],[-105,15],[-105,9],[-105,6]]],
    [7,[[159,-42],[163.8,-42],[168.6,-42],[171,-42]]],
    [8,[[138,189],[133.2,190.1],[128.3,193.2],[122.9,198.1],[120,201]]],
    [9,[[408,-117],[406.9,-112.2],[403.9,-107.3],[399.2,-101.9],[394.3,-96],[390,-90]]],
    [10,[[261,228],[256.2,227.3],[251.3,226.2],[245.9,225.3],[240,225],[237,225]]],
    [11,[[-327,-201],[-323.3,-199.9],[-321.5,-196.8],[-321,-191.8],[-321,-186],[-321,-180],[-321,-174],[-321,-168],[-321,-162],[-321,-156],[-321,-150]]],
    [12,[[246,-57],[250.4,-55.9],[253.5,-52.8],[255.8,-47.8],[259.1,-42],[264,-36]]],
    [13,[[87,-246],[83.3,-247.1],[81.2,-250.2],[79.8,-255.2],[78.7,-261],[78.1,-267],[78,-270]]],
    [14,[[-465,6],[-463.9,10.8],[-461.6,15.7],[-459.4,21.1],[-458.8,27],[-458.9,33],[-459,36]]],
    [15,[[-375,75],[-376.1,79.5],[-379.2,83.5],[-384.2,87.8],[-390,93.1],[-393,96]]],
    [-1,[[-1050,240],[-1055.9,237.9],[-1061.4,235.1],[-1065.4,231.2],[-1068.2,226.8],[-1070.1,221.7],[-1070.9,216],[-1071,210],[-1071,204],[-1071,198],[-1071,192],[-1071,186],[-1071,180],[-1071,174],[-1071,168],[-1071,162],[-1071,156],[-1071,150],[-1071,144],[-1071,138],[-1071,132],[-1071,126],[-1071.5,120],[-1073,114],[-1075.2,108],[-1074.7,102],[-1070.7,96],[-1065.1,90],[-1060.2,84],[-1057.2,78],[-1056.2,72],[-1056,66],[-1056,60],[-1056,54],[-1056,48],[-1056,42],[-1056,36],[-1056,30],[-1056,24],[-1055.7,18],[-1054.7,12],[-1053,6],[-1051,0],[-1048.6,-6],[-1045.4,-12],[-1040.6,-18],[-1035,-24],[-1029,-30],[-1023,-36],[-1017,-42],[-1011,-47.9],[-1005,-53],[-999,-56.5],[-993,-58.6],[-987,-59.7],[-981,-60.1],[-975.5,-61.2],[-971.4,-64.2],[-969.5,-69.2],[-969,-75],[-969,-78]]],
    [-1,[[69,471],[63,471],[57,471],[51,471],[45,471],[39,471],[33,471],[27,470.9],[21,470.2],[15,468.5],[9,466.5],[3,465.3],[-3,465],[-9,465],[-15,465],[-21,464.8],[-27,463.8],[-33,460.9],[-39,456.3],[-45,451.9],[-51,448.3],[-57,444.7],[-63,442.1],[-69,441],[-75,440.3],[-81,439.2],[-87,438.3],[-93,438],[-99,438],[-105,438],[-111,438.2],[-117,439.2],[-123,442.1],[-129,446.7],[-135,450.7],[-141,452.5],[-147,453],[-153,453.2],[-159,454.2],[-165,457.1],[-171,462],[-177,466.9],[-183,469.9],[-189,471],[-195,472],[-201,474.5],[-207,478.4],[-213,483.3],[-216,486]]],
    [-1,[[48,-498],[54,-504],[60,-510],[66,-516],[72,-522],[78,-528],[84,-534],[90,-540],[96,-545.7],[102,-549.7],[108,-549.7],[114,-545.7],[119.5,-540],[123.6,-534],[125.5,-528],[126,-522],[126,-516],[126,-510],[126,-504],[126,-498],[126,-492],[126.5,-486],[128.3,-480],[132,-474],[135.7,-468],[137.7,-462],[139.1,-456],[142.2,-450.5],[147.2,-446.4],[153,-444.5],[159,-444],[165,-444],[171,-444],[177,-444],[183,-444],[189,-444],[195,-444],[201,-444],[207,-444],[213,-444],[219,-444],[225,-444],[231,-444.5],[236.5,-446.4],[240.6,-450.5],[242.2,-456],[241.8,-462],[240.7,-468],[240.1,-474],[240,-480]]],
    [-1,[[-189,-549],[-195,-543],[-201,-537.2],[-207,-532.2],[-213,-529.2],[-219,-528.2],[-225,-528],[-231,-528],[-237,-528.5],[-243,-530.3],[-249,-534],[-255,-537.8],[-260.5,-540.7],[-264.6,-544.1],[-266.5,-549.2],[-267.1,-555],[-267.7,-560.7],[-268.8,-564.7],[-269.7,-564.7],[-270,-560.7],[-270,-555],[-270,-549],[-269.5,-543.1],[-267.7,-538],[-264,-534],[-260.3,-530],[-258.5,-524.9],[-258,-519],[-258,-513],[-257.9,-507],[-257.6,-501],[-257.4,-495],[-257.6,-489],[-257.9,-483],[-258,-477],[-258,-471],[-258,-465],[-258,-459],[-258,-453],[-258.5,-447.2],[-260.4,-442.2],[-264.5,-439.1],[-270,-437.8],[-276,-436.4],[-282,-433.8],[-288,-431],[-294,-429.4],[-300,-429],[-306,-429],[-312,-429],[-318,-429],[-324,-429],[-330,-429],[-336,-429],[-342,-429],[-348,-429],[-351,-429]]],
    [-1,[[423,-651],[417,-651],[411,-651],[405,-651],[399,-651],[393,-651],[387,-651],[381,-651],[375,-651],[369.2,-651.5],[364.2,-653.4],[361.1,-657.5],[360,-663],[358.9,-668.5],[355.8,-672.6],[350.8,-674.5],[345,-674.9],[339,-674.6],[333,-673],[327,-669.8],[321,-665.7],[315,-662.2],[309.3,-660.3],[305.3,-658.9],[305.3,-655.8],[309.3,-650.8],[315,-645],[321,-639.5],[327,-635.2],[333,-632.3],[338.5,-628.9],[342.6,-623.8],[344.5,-618],[345,-612],[345,-606],[345,-600],[345,-594],[345,-588],[345,-582],[345,-576],[345,-570],[345,-564],[345,-558],[345,-552],[345,-546],[344.5,-540],[342.6,-534],[338.5,-528],[333,-522.3],[327,-517.2],[321,-512.3],[315,-506.9],[309,-501],[303,-495],[297,-489],[291,-483.5],[285,-479.3],[279,-477.3],[273,-475.9],[267,-472.8],[261,-467.8],[255,-462],[249,-456],[243,-450.5],[237,-446.4],[231,-444.5],[225,-444]]],
    [-1,[[-885,-288],[-891,-282],[-897,-276],[-903,-270],[-909,-264],[-914.7,-258],[-919.7,-252],[-923.7,-246.5],[-925.4,-242.4],[-923.1,-240.5],[-917.9,-240],[-912,-240],[-906,-240],[-900,-239.9],[-894,-239.3],[-888,-238.2],[-882,-237.2],[-876.2,-235.9],[-871.2,-232.8],[-868.2,-227.8],[-867.2,-222],[-867,-216],[-867,-210],[-867,-204],[-867,-198],[-867,-192],[-867,-186],[-867,-180],[-867,-174],[-867,-168],[-867,-162],[-867,-156],[-867.2,-150],[-868.2,-144.5],[-871.2,-140.4],[-876.2,-138.5],[-882,-138],[-888,-138],[-894,-138],[-900,-138],[-906,-138],[-912,-138],[-918,-138],[-924,-138],[-930,-138],[-936,-138],[-942,-138],[-948,-138],[-954,-138],[-960,-138]]],
    [-1,[[-72,-510],[-72,-504],[-72,-498],[-72,-492],[-72,-486],[-72,-480],[-72,-474],[-72,-468],[-72.2,-462],[-73.2,-456],[-76.2,-450],[-81.2,-444.2],[-87,-439.2],[-93,-436.1],[-99,-434.7],[-105,-432.7],[-111,-428.5],[-117,-423],[-123,-417.5],[-129,-413.4],[-135,-411.6],[-141,-412.2],[-147,-415.2],[-153,-420.2],[-159,-426],[-162,-429]]],
    [-1,[[237,-444],[243,-438],[249,-432],[255,-426],[261,-420.2],[267,-415.1],[273,-411.7],[279,-409.3],[285,-406.9],[291,-405.6],[297,-406.2],[303,-409.2],[309,-414.2],[315,-420],[321,-426],[327,-432],[333,-438],[339,-444]]],
    [-1,[[-420,522],[-420,528],[-420,534],[-420,540],[-420,546],[-420,552],[-420,558],[-420,564],[-420,570],[-420,575.7],[-419.5,579.7],[-417.6,579.7],[-413.5,575.7],[-408.1,570],[-403.1,564],[-400.1,558],[-398.7,552.2],[-396.7,547.2],[-392.5,544.2],[-387,543.2],[-381,543],[-375,543],[-369,543],[-363,543],[-357,543],[-351,543],[-345,543],[-339,543],[-333,543],[-327,543],[-321,543],[-315,543],[-309,543],[-303,543],[-297,543.2],[-291,544.2],[-285.1,547.2],[-279.7,552.2],[-274.8,558],[-269.7,564],[-264.4,570],[-260.4,576],[-258.5,582],[-258,588],[-258,594],[-258,600],[-258,606],[-257.7,612],[-256.8,618],[-255.4,624],[-253.8,630],[-252,636]]],
    [-1,[[99,-549],[93,-552.1],[87,-555.8],[81,-560],[75.1,-563],[69.9,-565],[67,-568.1],[66.6,-573.2],[65.8,-579],[62.8,-585],[59.5,-590.7],[57.5,-594.7],[55.3,-594.7],[51.7,-590.7],[48.4,-585],[46.7,-579],[45.6,-573],[44,-567],[42.4,-561],[41.2,-555],[39.5,-549.5],[35.5,-545.4],[30,-543.5],[24,-543],[18,-543],[12,-543],[6,-543],[0,-543],[-6,-543],[-12,-543],[-18,-543],[-24,-543],[-30,-543],[-36,-543],[-42,-543],[-47.8,-543.5],[-52.8,-545.4],[-55.8,-549.5],[-56.8,-555],[-57,-561],[-57,-564]]],
    [-1,[[72,507],[78,507],[84,507],[90,507],[96,507],[102,507],[108,507],[114,507],[120,507],[126,507.5],[132,509.4],[138,513.5],[144,518.9],[150,523.8],[156,526.8],[162,527.8],[168,528],[174,528],[180,528.1],[186,529],[192,531],[198,533.2],[201,534]]],
    [-1,[[-321,-201],[-317,-207],[-311.9,-213],[-306,-219],[-300,-225],[-294,-231],[-288,-237],[-282,-243],[-276,-248.5],[-270,-252.6],[-264,-254.4],[-258,-253.8],[-252,-251.3],[-246,-248],[-240,-245.3],[-234,-241.9],[-228,-236.8],[-222.5,-231],[-218.3,-225],[-216,-219],[-214.2,-213],[-211.9,-207],[-210.4,-201],[-209.6,-195.1],[-207.6,-189.8],[-203.5,-186.4],[-198,-185.3],[-192,-185.4],[-186,-185.8],[-180,-186],[-174,-186],[-168,-186],[-162,-186],[-159,-186]]],
    [-1,[[-951,216],[-954.7,222],[-956.7,228],[-958.1,234],[-961.2,240],[-966.2,245.7],[-972,250.2],[-978,252.1],[-984,252.2],[-990,252],[-996,252],[-1002,252],[-1008,252],[-1014,252],[-1020,252],[-1026,252.2],[-1032,252.8],[-1038,253.7],[-1044,254.5],[-1050,255]]],
    [-1,[[-768,-60],[-769,-54],[-771,-48],[-773.5,-42],[-776.2,-36.5],[-780.5,-32.4],[-786,-30.5],[-792,-30],[-798,-30],[-804,-30],[-810,-30],[-816,-30.1],[-822,-30.7],[-828,-31.8],[-834,-32.7],[-840,-33],[-846,-33],[-852,-33],[-858,-33],[-864,-33],[-870,-33],[-876,-33],[-882,-33],[-888,-33],[-894,-33],[-900,-33.4],[-906,-34.9],[-912,-37.1],[-918,-38.6],[-924,-39],[-930,-39],[-936,-39]]],
    [-1,[[-72,-453],[-66,-449.3],[-60,-447.5],[-54,-447],[-48,-446.5],[-42,-444.7],[-36.2,-441.5],[-31.1,-439.7],[-27.7,-441.9],[-25.1,-447.1],[-21.7,-453],[-17.3,-459],[-11.9,-465],[-6,-470.9],[0,-476.3],[6,-481.2],[12,-486]]],
    [-1,[[306,498],[306.8,504],[307.8,510],[306.9,516],[302.7,522],[297,528],[291,533.5],[285,537.6],[279,539.6],[273,540.6],[267,541.8],[261,542.8],[255.5,544.1],[251.4,547.2],[249.5,552.2],[249,558],[249,564],[249,570],[249,576],[249,582],[249,588],[249,594],[249,600],[249,603]]],
    [-1,[[138,-210],[144,-216],[150,-222],[156,-228],[162,-233.5],[168,-237.6],[174,-239.2],[180,-238.8],[186,-237.7],[192,-237.1],[198,-237],[204,-237],[210,-237],[216,-237],[222,-237],[228,-237],[234,-237],[240,-237],[246,-237],[252,-237],[258,-236.8],[264,-235.8],[270,-232.8],[275.8,-227.8],[280.8,-222],[283.9,-216],[285,-210],[285.7,-204],[286.8,-198],[288,-192]]],
    [-1,[[-696,-288],[-697.1,-282],[-699.7,-276],[-702.8,-270],[-704.7,-264.2],[-706.1,-259.2],[-709.2,-256.2],[-714.2,-255.2],[-720,-255],[-726,-255],[-732,-254.9],[-738,-254.3],[-744,-253.2],[-750,-252.3],[-756,-252],[-762,-252],[-768,-252],[-774,-252],[-780,-252]]],
    [-1,[[-1056,39],[-1050,38.4],[-1044,36.3],[-1038,32.4],[-1032.1,27],[-1026.9,21.5],[-1024.7,17.6],[-1026.8,16.2],[-1030.9,15],[-1033.9,11.4],[-1034.8,6],[-1035,-0],[-1035,-6],[-1035,-12],[-1034.5,-18],[-1032.6,-24],[-1028.5,-30],[-1023,-36],[-1020,-39]]],
    [-1,[[321,-426],[317,-432],[311.9,-438],[306,-443.5],[300,-447.6],[294,-449.1],[288,-448.1],[282,-445.9],[276,-444.4],[270,-444],[264,-444],[258,-444],[252,-444],[246,-444],[240,-444],[237,-444]]],
    [-1,[[174,-60],[168,-63.7],[162,-65.5],[156,-66],[150,-66],[144,-66],[138,-66],[132,-66],[126,-66],[120,-65.6],[114.2,-64.3],[109.2,-63],[106.1,-64.6],[105.1,-69.2],[104.5,-75],[103.3,-81],[100.5,-87],[96.2,-93],[92.3,-99],[90.5,-105],[90,-111],[90,-117]]],
    [-1,[[-153,-465],[-147,-467],[-141,-467.9],[-135,-468],[-129,-468],[-123,-468],[-117,-467.9],[-111,-467.5],[-105,-467.4],[-99,-469.5],[-93,-474.2],[-87,-480],[-81,-485.6],[-75,-490.1],[-72,-492]]],
    [5,[[108,-431],[109,-436],[112,-441],[117,-444],[124,-446],[130,-448],[136,-451],[142,-450.5]]]
   ];
   for(const [index,points] of forest){
    add(points,index>=0&&index<4?10.2:8.8);
    routes[routes.length-1].forest=true;
    if(index>=0){
     const s=Landmarks.sites[30+index];
     (s.exits||(s.exits=[])).push(points[0]);s.accessPath=points
    }
   }
  }
  // Smooth the centreline profile independently from the terrain on the shoulders.
  for(const {pts,width} of routes){
   if(width<8)continue;
   const heights=pts.map(([x,z])=>H(x,z));
   for(let k=0;k<11;k++){
    const old=heights.slice();
    for(let j=1;j<old.length-1;j++)heights[j]=.5*old[j]+.25*(old[j-1]+old[j+1])
   }
   for(let j=0;j<pts.length;j++){
    const [x,z]=pts[j];for(const s of zones.get(key(x,z))||[]){
     if(s.x===x&&s.z===z&&s.width===width)s.y=heights[j];
     if(Math.abs(s.x+s.dx-x)+Math.abs(s.z+s.dz-z)<.001&&s.width===width)s.end=heights[j]
    }
   }
  }
 }
 function grade(x,z,y){
  if(y<.3||Regions.reserved(x,z))return profile(x,z,y);
  const list=zones.get(key(x,z));if(!list)return profile(x,z,y);
  let sum=0,w=0,k=0;
  for(const s of list){
   if(s.width<8)continue;
   const dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)/s.l2,0,1);
   const dd=(dx-t*s.dx)**2+(dz-t*s.dz)**2;if(dd>256)continue;
   const f=1-sm(s.width*.44,15.9,Math.sqrt(dd)),wt=f*f/(12+dd);
   sum+=wt*(s.y+(s.end-s.y)*t);w+=wt;k=Math.max(k,f)
  }
  if(!w)return profile(x,z,y);
  for(const p of POI){
   const q=Math.max(Math.abs(x-p.x),Math.abs(z-p.z));
   if(q<35)k*=sm(21,34,q)
  }
  return profile(x,z,y+clamp(sum/w-y,-7,7)*k*.97*sm(.3,2,y))
 }
 // Relax neighbouring terrain vertices in the footprint of the wider roads.
 // The shoulders taper into the original hill. Each edge moves both of its
 // vertices unless one has to stay fixed (water, bridge seat, town or temple).
 function finishGrid(grid,nx,nz,step){
  const stride=nx+1,road=new Float32Array(grid.length),mobility=new Float32Array(grid.length),cells=[];
  for(const s of segments){
   if(s.width<8)continue;
   const lo=Math.floor((Math.min(s.x,s.x+s.dx)+1200-19)/step),hi=Math.ceil((Math.max(s.x,s.x+s.dx)+1200+19)/step);
   const low=Math.floor((Math.min(s.z,s.z+s.dz)+810-19)/step),high=Math.ceil((Math.max(s.z,s.z+s.dz)+810+19)/step);
   for(let j=Math.max(1,low);j<=Math.min(nz-1,high);j++)for(let i=Math.max(1,lo);i<=Math.min(nx-1,hi);i++){
    const u=i*step-1200-s.x,v=j*step-810-s.z,t=clamp((u*s.dx+v*s.dz)/s.l2,0,1);
    const dd=(u-s.dx*t)**2+(v-s.dz*t)**2;
    if(dd>=324)continue;
    const k=j*stride+i;
    if(road[k]===1)continue;
    road[k]=Math.max(road[k],1-sm(6,18,Math.sqrt(dd)))
   }
  }
  for(let k=0;k<road.length;k++){
   if(!road[k])continue;
   const x=k%stride*step-1200,z=(k/stride|0)*step-810;
   if(Regions.reserved(x,z)||grid[k]<.37)continue;
   if(spans.some(s=>Math.abs(s.z-z)<9&&x>s.x-4&&x<s.x+s.n+4))continue;
   if(ramps.some(s=>Math.abs((s.x-x)*s.dz-(s.z-z)*s.dx)<8&&Math.abs((s.x-x)*s.dx+(s.z-z)*s.dz)<7))continue;
   if(POI.some((p,i)=>Math.abs(x-p.x)<(i<frontierStart?21:24)&&Math.abs(z-p.z)<(i<frontierStart?16:25)))continue;
   mobility[k]=road[k]*sm(.34,2,grid[k]);cells.push(k)
  }
  const offsets=[1,stride,stride-1,stride+1],original=grid.slice();
  for(let n=0;n<86;n++)for(let c=0;c<cells.length;c++){
   const k=cells[n%2?cells.length-1-c:c],w=mobility[k];
   for(let j=0;j<4;j++){
    const m=k+offsets[j],v=mobility[m];if(!v)continue;
    const lim=(.247+.54*(1-Math.min(road[k],road[m])))*step*(j>1?1.414:1);
    const delta=grid[k]-grid[m],excess=Math.abs(delta)-lim;
    if(excess<.001)continue;
    const move=(delta>0?1:-1)*excess*.88/(w+v);
    grid[k]=clamp(grid[k]-w*move,original[k]-12*w,original[k]+12*w);
    grid[m]=clamp(grid[m]+v*move,original[m]-12*v,original[m]+12*v)
   }
  }
  for(const k of cells){
   if(grid[k]===original[k])continue;
   const x=k%stride*step-1200,z=(k/stride|0)*step-810;
   let keep=0;
   for(const s of spans){
    const dist=Math.max(0,s.x-x,x-s.x-s.n);
    keep=Math.max(keep,(1-sm(10,26,dist))*(1-sm(6,16,Math.abs(s.z-z))))
   }
   for(const r of ramps){
    const u=(x-r.x)*r.dx+(z-r.z)*r.dz,d=Math.abs((x-r.x)*r.dz-(z-r.z)*r.dx);
    keep=Math.max(keep,(1-sm(11,26,Math.abs(u)))*(1-sm(5,16,d)))
   }
   grid[k]+=(original[k]-grid[k])*keep
  }
 }
 // One low-resolution ground cover map marks pockets of moss, leaf litter and
 // weathered soil. The floor keeps its colour when a tree is felled.
 let cover;
 function woodland(items){
  if(!cover)return;
  const cv=cover.image,b=cv.getContext('2d'),stamp=document.createElement('canvas');
  stamp.width=stamp.height=64;
  const c=stamp.getContext('2d'),fade=c.createRadialGradient(32,32,1,32,32,32);
  fade.addColorStop(0,'rgba(255,255,255,.92)');fade.addColorStop(.4,'rgba(255,255,255,.54)');fade.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=fade;c.fillRect(0,0,64,64);
  b.save();b.fillStyle='#000';b.fillRect(0,0,cv.width,cv.height);b.scale(cv.width/2400,cv.height/1620);b.translate(1200,810);
  // Baked contact at the permanent foundation, independent of removable walls.
  const shade=(x,z,w,d)=>{
   for(let i=5;i>=0;i--){
    const t=.46*i;b.fillStyle='rgba(255,255,255,.098)';
    b.fillRect(x-w/2-t,z-d/2-t,w+2*t,d+2*t)
   }
  };
  if(typeof Districts!=='undefined')for(const h of Districts.buildings)shade(h.x,h.z,h.w,h.d);
  if(typeof HorizonWorld!=='undefined')for(const h of HorizonWorld.sites)if(h.r>6)shade(h.x,h.z,12,10);
  for(const q of items)if(!q.tuft){
   const r=(q.tree?5.15:q.rock?3.15:2.44)*q.size;
   b.drawImage(stamp,q.x-r*1.34,q.z-r*1.08,2.22*r,1.95*r)
  }
  b.restore();cover.needsUpdate=true
 }
 function surface(material){
  const T=THREE,cv=document.createElement('canvas'),len=Math.min(4096,ren.capabilities.maxTextureSize);
  cv.width=len;cv.height=Math.round(len*1620/2400);
  const floor=document.createElement('canvas');floor.width=Math.min(2048,len);floor.height=Math.round(floor.width*1620/2400);
  cover=new T.CanvasTexture(floor);cover.flipY=false;
  const a=cv.getContext('2d');a.scale(cv.width/2400,cv.height/1620);a.translate(1200,810);
  a.lineJoin=a.lineCap='round';
  for(const main of [false,true]){
   const all=routes.filter(r=>(r.width>=8)===main);
   const paint=(offset,color,dash=null)=>{
    a.setLineDash(dash||[]);
    for(const {pts,width} of all){
     a.beginPath();a.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)a.lineTo(...pts[i]);
     a.strokeStyle=color;a.lineWidth=offset>0?offset:width+offset;a.stroke()
    }
   };
   paint(0,'#80512d');paint(-.6,main?'#dca76e':'#d6a166');
   paint(-1.6,main?'#b78052':'#c79158');paint(-2.6,main?'#c79360':'#cd9b69');
   // Nested strokes make two compacted wheel tracks along bends.
   paint(-3.1,main?'#af714d':'#bd8551');
   paint(-4.2,main?'#dfa768':'#daad69');
   if(main){paint(-5.6,'#ce9059');paint(.36,'#ffedba',[2.7,4.2])}
  }
  // Leave the paved streets, the port and the centre of each block intact.
  a.clearRect(637,-135,331,274);
  for(const s of spans)a.clearRect(s.x,s.z-6,s.n,12);
  for(const [i,p] of POI.entries())if(i>=frontierStart)a.clearRect(p.x-22,p.z-22,44,45);
  const roadMap=new T.CanvasTexture(cv);roadMap.flipY=false;
  roadMap.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const b=tile.getContext('2d');let seed=50736;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  b.fillStyle='#b8b8b8';b.fillRect(0,0,512,512);
  for(let n=0;n<6800;n++){
   const x=rnd()*512,z=rnd()*512,size=n<570?3+rnd()*14:1+rnd()*3;
   const v=90+rnd()*160|0;b.fillStyle='rgba('+v+','+v+','+v+','+(n<570?.22:.6)+')';
   for(const u of [x,x-512,x+512])for(const w of [z,z-512,z+512]){
    if(u< -18||w< -18||u>530||w>530)continue;
    b.beginPath();b.ellipse(u,w,size,size*(.23+.6*rnd()),rnd()*3,0,6.29);b.fill()
   }
  }
  const noise=new T.CanvasTexture(tile);noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.anisotropy=roadMap.anisotropy;
  material.map=null;material.extensions={derivatives:true};
  material.customProgramCacheKey=()=> 'island-texture-surf';
  material.onBeforeCompile=s=>{
   Solstice.light(s);s.uniforms.groundCover={value:cover};s.uniforms.trailMap={value:roadMap};s.uniforms.islandGrain={value:noise};
   s.vertexShader='varying vec3 landXYZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlandXYZ=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader='varying vec3 landXYZ;uniform sampler2D trailMap;uniform sampler2D islandGrain;uniform sampler2D groundCover;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 L=landXYZ;
     vec2 U=L.xz;
     vec3 n=abs(normalize(cross(dFdx(L),dFdy(L))));
     float esc=smoothstep(.15,.55,1.-n.y);
     float stain=texture2D(islandGrain,U*.019).r-.70;
     float grains=texture2D(islandGrain,U*.127).r-.70;
     float cliffs=texture2D(islandGrain,vec2(L.x+L.z,L.y*1.7)*.09).r-.70;
     float groundPatch=sin(U.x*.22+cos(U.y*.13))*cos(U.y*.24+sin(U.x*.07));
     float strata=sin(L.y*2.35+sin(U.y*.8)+cos(U.x*.34));
     vec3 color=diffuseColor.rgb;
     float weave=texture2D(islandGrain,U*.051+vec2(.17,.73)).r-.70;
     vec4 tufts=texture2D(isleSky,U*.015);
     vec4 skyShade=texture2D(isleSky,U*.00125+vec2(.002,-.001)*isleTime);
     float cloudShade=smoothstep(.47,.76,dot(skyShade,vec4(.53,.25,.15,.07)));
     color=pow(max(color,vec3(.001)),vec3(1.68))*(.97+grains*.48+stain*.54+weave*.65+groundPatch*.068);
     float spring=smoothstep(.28,.7,dot(tufts,vec4(.52,.26,.13,.09)));
     float plantBand=smoothstep(.48,.55,tufts.z*.49+tufts.w*.28+tufts.x*.23);
     float grass=smoothstep(.02,.18,color.g-color.r);
     color*=mix(vec3(1.),mix(vec3(.48,.85,.94),vec3(1.28,1.07,.65),spring)*(.94+.085*plantBand),grass);
     float dune=smoothstep(.02,.36,color.r-color.g);
     float ripple=sin(dot(U,vec2(1.2,.75))+tufts.g*5.+tufts.r*2.);
     color*=1.+(ripple*.06+.12*(plantBand-.5))*dune;
     float snow=smoothstep(.34,.73,color.b)*(1.-grass);
     color*=mix(vec3(1.),mix(vec3(.58,.76,.98),vec3(1.,1.,1.),.37+.63*spring),snow);
     vec3 rock=mix(vec3(.33,.31,.32),vec3(.50,.37,.27),smoothstep(330.,520.,U.y));
     if(U.y< -385.)rock=vec3(.38,.47,.59);
     float strata2=smoothstep(.28,.54,cos(L.y*1.09+tufts.r*3.+tufts.g+tufts.b*.31));
     rock*=mix(vec3(.43,.51,.65),vec3(.91,.85,.82),spring*.62+.38*strata2);
     color=mix(color,rock*(1.+strata*.047+cliffs*.51+stain*.51),esc*.86);
     float beach=(1.-smoothstep(1.03,2.4,L.y+tufts.g*.37))*(1.-esc);
     color=mix(color,vec3(.93,.654,.304)*(.91+.17*spring+.11*tufts.a+grains*.5),beach*.92);
     vec2 localUV=U/vec2(2400.,1620.)+.5;
     float litter=texture2D(groundCover,localUV).r;
     color*=mix(vec3(1.),vec3(.15,.29,.32),litter);
     vec4 rd=texture2D(trailMap,localUV);
     float edge=4.*rd.a*(1.-rd.a);
     rd.a=clamp(rd.a+edge*(grains*1.1+weave*.93),0.,1.);
     float roadBlend=rd.a*smoothstep(-.1,.69,L.y)*(1.-smoothstep(.21,.39,1.-n.y));
     vec3 dust=pow(rd.rgb,vec3(1.78))*(.81+grains*.69+stain*.78+weave*.41+groundPatch*.052+plantBand*.047);
     // Long warm and cool swathes survive the flight view. Keep small flowers at ground level.
     float seasonBand=smoothstep(.34,.68,.5+.22*sin(U.x*.013+1.4*sin(U.y*.021))+.26*sin(U.y*.017+tufts.x*.45));
     float canopyBand=smoothstep(.24,.78,tufts.x*.71+tufts.y*.29);
     vec3 meadow=mix(vec3(.52,.93,1.26),vec3(1.38,1.08,.71),seasonBand);
     color=mix(color,color*meadow+vec3(.022,.042,.012)*canopyBand,grass*(1.-esc)*.87);
     color=mix(color,color*vec3(.88,.98,1.15),snow*.55);
     float sediment=smoothstep(.43,.56,.5+.5*sin(L.y*1.15+tufts.r*2.+U.x*.05));
     color*=mix(vec3(1.),mix(vec3(.73,.78,.97),vec3(1.14,1.04,.94),sediment),esc*.59);
     float swash=(1.-smoothstep(.05,.61,abs(L.y-.33+.12*sin(isleTime*1.2+U.x*.43+U.y*.28))))*beach;
     color=mix(color,vec3(.42,.89,.88),swash*.44);
     dust=mix(dust,vec3(.30,.185,.145),smoothstep(.43,.96,edge)*.32);
     diffuseColor.rgb=mix(color,dust,roadBlend);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.69,.89),cloudShade*(1.-.72*isleNight));
     diffuseColor.rgb*=.73+.27*smoothstep(.17,1.5,L.y);`);
  };
  material.needsUpdate=true;painted=routes.length
 }
 return {init,grade,finishGrid,woodland,distance,routes,segments,spans,surface,get painted(){return painted}}
})();
