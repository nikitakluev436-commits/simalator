// Run with node tests/x2.cjs. Uses the same Three.js version as the game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../three.js'),read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
let seed=500382;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(72,1.75,.2,380),dl=new T.DirectionalLight();
dl.position.set(48,90,56);dl.target.position.set(48,0,12);dl.castShadow=true;
Object.assign(dl.shadow.camera,{left:-35,right:35,top:35,bottom:-35,far:200});
dl.shadow.camera.updateProjectionMatrix();sc.add(dl,dl.target);
const events={},panel={style:{}},ignore=()=>{};
const ren={shadowMap:{enabled:true,type:T.PCFSoftShadowMap,needsUpdate:true},info:{render:{}},render(){}};
const ctx=vm.createContext({performance,Float32Array,THREE:T,sc,ren,dl,touchUI:false,Trails:{distance:()=>100},BOX:[],COL:[],console,window:null,
 addEventListener:(k,cb)=>events[k]=cb,document:{createElement:()=>panel,body:{append:ignore},addEventListener:(k,cb)=>events[k]=cb}});
ctx.window=ctx;
const run=s=>vm.runInContext(s,ctx),key=code=>events.keydown({code,preventDefault:ignore});
for(const f of ['instance-bounds.js','frame-meter.js','frontier.js'])run(read(f));
const batch=run('VisibleInstances'),bounds=run('InstanceBounds'),meter=run('FrameMeter');
const mesh=new T.InstancedMesh(new T.BoxGeometry(3,5,4),new T.MeshLambertMaterial(),125);
const m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
for(let i=0;i<125;i++){
 p.set(rand()*210-105,rand()*7,rand()*160-80);
 s.set(rand()*2-1,rand()+1,rand()+.5);
 q.setFromEuler(new T.Euler(rand(),rand()*4,rand()));
 mesh.setMatrixAt(i,m.compose(p,q,s));mesh.setColorAt(i,new T.Color(i,0,1))
}
mesh.castShadow=true;bounds.register(mesh);sc.add(mesh);
const original=mesh.instanceMatrix,colors=mesh.instanceColor;
const eye=new T.Frustum(),v=new T.Vector3(),pos=mesh.geometry.attributes.position;
let trimmed=0,shadowOnly=0,covered=0;
for(let i=0;i<90;i++){
 cam.position.set(Math.cos(i*.7)*50,6,Math.sin(i*.5)*40);cam.lookAt(i%2?-35:55,3,1);
 mesh.rotation.y=i*.039;mesh.scale.set(1.2,.9,.85);mesh.position.x=i%13;
 if(i===20||i===40){mesh.setMatrixAt(4,m.makeTranslation(20,2,5));original.needsUpdate=true}
 mesh.count=i%3?125:64;
 sc.updateMatrixWorld();batch.begin(ren,cam,dl);
 eye.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 const light=dl.shadow.getFrustum(),n=mesh.count;
 const present=eye.intersectsObject(mesh),seen=new Set();
 if(present){
  const count=mesh.count;
  if(count<n)trimmed++;
  let last=-1;
  for(let j=0;j<count;j++){
   const id=mesh.instanceColor.getX(j);assert(id>last);last=id;
   assert.deepEqual(mesh.instanceMatrix.array.slice(j*16,j*16+16),original.array.slice(id*16,id*16+16));
   seen.add(id)
  }
  light.intersectsObject(mesh);assert.equal(mesh.count,count)
 }
 batch.end();
 assert.equal(mesh.count,n);assert.equal(mesh.instanceMatrix,original);assert.equal(mesh.instanceColor,colors);
 for(let j=0;j<n;j++){
  mesh.getMatrixAt(j,m);m.premultiply(mesh.matrixWorld);
  let direct=false,shade=false;
  for(let k=0;k<pos.count;k++){
   v.fromBufferAttribute(pos,k).applyMatrix4(m);
   direct||=eye.containsPoint(v);shade||=light.containsPoint(v)
  }
  if(direct||shade){covered++;assert(seen.has(j),'omitted visible component '+j)}
  if(!direct&&shade)shadowOnly++
 }
}
assert(trimmed>65&&covered>500&&shadowOnly>100);
// Mutation of an equal-sized spatial bucket must discard all its cached subcells.
const F=run('FrontierWorld'),blocks=ctx.BOX,rocks=ctx.COL;
for(let i=0;i<520;i++){
 const x=rand()*80-40,z=rand()*80-40;
 blocks.push([x,x+rand()*9,z,z+rand()*7,null,1,1,0,5]);
 rocks.push([x,z,rand()*3])
}
for(let i=0;i<3600;i++){
 const x=i%6?rand()*100-50:(i%20-10)*4,z=rand()*100-50;
 const a=F.navBoxes(x,z),b=F.navCircles(x,z);
 for(const w of blocks)if(x>w[0]-.42&&x<w[1]+.42&&z>w[2]-.42&&z<w[3]+.42)assert(a.includes(w));
 for(const w of rocks)if(!w.inactive&&Math.hypot(x-w[0],z-w[1])<w[2]+.48)assert(b.includes(w));
 if(i%50===0){
  const old=blocks[0];F.detachBox(old);blocks.push([x,x+1,z,z+1,null,1,1,0,5]);
  assert(F.navBoxes(x,z).includes(blocks.at(-1)));assert(!F.navBoxes(old[0],old[2]).includes(old));
  const c=rocks[i/50];F.retire(c);assert(!F.navCircles(c[0],c[1]).includes(c))
 }
}
// Benchmark runs A B B A. Focus changes and closing the meter must restore user choices.
key('F6');assert(meter.tuned);key('F3');key('F7');assert(!meter.fast);
key('F6');assert(meter.fast&&!meter.tuned);key('F8');assert(!meter.wide);
let t=0;
for(let i=0;i<950;i++){t+=meter.tuned?16:20;meter.sample(t)}
assert.match(panel.textContent,/50.0 → 62.5 FPS/);assert(!meter.fast&&meter.tuned);
key('F6');events.visibilitychange();assert(!meter.fast&&meter.tuned);
key('F6');events.blur();assert(!meter.fast&&meter.tuned);
key('F6');key('F3');assert(!meter.measuring&&!meter.fast&&meter.tuned);
console.log({trimmed,covered,shadowOnly,queries:3600,benchmark:'OK'});
// Compare the packed geometry with an independent expansion of every corner.
// The same impact must then deform and light both cars identically.
ctx.add=(g,m,x,y,z,p)=>{const o=new T.Mesh(g,m);p.add(o);return o};
const code=read('upgrade.js');
run(code.slice(code.indexOf('function batchParts(group){'),code.indexOf('window.mergeRally=')));
run(read('crash-fx.js'));
const crash=run('CrashFX'),paint=new T.MeshPhongMaterial(),body=new T.Group();
const raw={position:[],normal:[],uv:[]};
for(let i=0;i<8;i++){
 const piece=new T.Mesh(i%2?new T.SphereGeometry(.53,16,12):new T.BoxGeometry(.9,.21,.4),paint);
 piece.position.set(i%2?-.7:.7,.4,(i%4)*1.2-1.8);piece.rotation.set(i*.12,i*.08,-i*.27);
 piece.scale.set(1+i*.1,.3+i*.04,.96);piece.updateMatrix();body.add(piece);
 const flat=piece.geometry.toNonIndexed().applyMatrix4(piece.matrix);
 for(const k in raw)raw[k].push(...flat.attributes[k].array)
}
ctx.batchParts(body);
const baked=body.children[0].geometry;
assert.equal(body.children.length,1);assert(baked.index.count>baked.attributes.position.count);
const flat=baked.toNonIndexed();
for(const k in raw)assert.deepEqual([...flat.attributes[k].array],raw[k]);
const ref=new T.Group(),actual=new T.Group(),base=new T.Group();
ref.add(base);base.add(new T.Mesh(flat,paint));actual.add(body);
for(const car of [ref,actual]){
 crash.damage(car,37,{x:.12,z:1});
 crash.damage(car,73,{x:-1,z:.2})
}
const geo=o=>o.children[0].children[0].geometry;
assert.equal(geo(actual).index,null);
for(const k in raw)assert.deepEqual(geo(actual).attributes[k].array,geo(ref).attributes[k].array);
assert(baked.index);crash.reset();
console.log('Body seams and normals match after two impacts');
// Aborted rendering must not retain temporary visibility, counts or colours.
const off=new T.Group();off.position.set(17000,2000,0);off.renderRadius=20;sc.add(off);
cam.position.set(0,5,15);cam.lookAt(0,3,0);
ren.render=()=>{
 const f=new T.Frustum().setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 f.intersectsObject(mesh);assert(!off.visible);assert.notEqual(mesh.instanceMatrix,original);throw Error('interrupted')
};
run(read('render-cache.js'));key('F3');if(!meter.fast)key('F7');
const count=mesh.count;
assert.throws(()=>ren.render(sc,cam),/interrupted/);
assert(off.visible&&sc.autoUpdate);assert.equal(mesh.count,count);assert.equal(mesh.instanceMatrix,original);assert.equal(mesh.instanceColor,colors);
console.log('Render exception cleanup OK');
