// Run with node tests/visibility.cjs. No WebGL driver is required.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),T=require('../three.js');
const sc=new T.Scene(),cam=new T.PerspectiveCamera(),other=new T.Scene(),events={},noop=()=>{},panel={style:{}};
let snapshot=[],fail=false;
const ren={shadowMap:{enabled:true},info:{render:{calls:5,triangles:1200}},render(s){
 // Same scene update gate as WebGLRenderer in the bundled Three revision.
 if(s.autoUpdate===true)s.updateMatrixWorld();
 if(fail)throw Error('driver failure');
 snapshot=[];s.traverseVisible(o=>snapshot.push(...o.matrixWorld.elements))
}};
const ctx=vm.createContext({sc,ren,THREE:T,performance,dl:{target:new T.Object3D(),shadow:{}},touchUI:false,
 addEventListener:(k,f)=>events[k]=f,document:{addEventListener:noop,createElement:()=>panel,body:{append:noop}}});
const key=(code,extra={})=>events.keydown({code,preventDefault:noop,...extra});
for(const file of ['instance-bounds','frame-meter','render-cache'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8'),ctx);
const meter=vm.runInContext('FrameMeter',ctx),distance=vm.runInContext('DrawRanges',ctx);
const group=new T.Group(),limb=new T.Group(),tool=new T.Mesh(),fixed=new T.Object3D();
sc.add(group);group.add(limb);limb.add(tool);sc.add(fixed);fixed.matrixAutoUpdate=false;fixed.matrix.makeTranslation(1,4,5);
let n=0;
const update=tool.updateMatrix;
tool.updateMatrix=function(){n++;update.call(this)};
function compare(){
 ren.render(sc,cam);assert.equal(sc.autoUpdate,true);
 const expected=[];sc.updateMatrixWorld();sc.traverseVisible(o=>expected.push(...o.matrixWorld.elements));
 assert.deepEqual(snapshot,expected)
}
key('F7');assert(meter.fast);key('F3');
for(let cycle=0;cycle<40;cycle++){
 group.visible=false;group.position.set(100,cycle,-12);limb.rotation.y=.4*cycle;tool.scale.setScalar(2);
 n=0;ren.render(sc,cam);assert.equal(n,0);
 group.visible=true;compare();
 limb.visible=false;tool.position.y=cycle;compare();limb.visible=true;compare();
 key('F7');assert(!meter.fast);group.visible=false;n=0;ren.render(sc,cam);assert.equal(n,1);
 key('F7');key('F7',{repeat:true});assert(meter.fast)
}
for(const scale of [1.5,2,1]){
 distance.update(cam);assert.equal(distance.trees,263*scale);
 key('F8')
}
for(let i=1;i<=150;i++){meter.sample(i*16.67);ren.render(sc,cam)}
assert.match(panel.textContent,/FPS/);assert.match(panel.textContent,/Матрицы/);
key('F3');assert(!meter.measuring);group.visible=true;compare();
other.add(new T.Group());other.children[0].visible=false;other.children[0].position.y=10;
ren.render(other,cam);assert.equal(other.children[0].matrixWorld.elements[13],10);
fail=true;assert.throws(()=>ren.render(sc,cam),/driver failure/);assert(sc.autoUpdate);
console.log('Visibility, re-entry, manual transforms, F3/F7/F8, alternate scene and error recovery OK');
