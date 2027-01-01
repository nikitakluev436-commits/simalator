// node tests/dance.cjs — no browser, networking or persistent profile needed
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const T=require('../three.js');
const motion=vm.runInNewContext(read('dance-motion.js')+';DanceMotion',{THREE:T});
const ids=new Set();
let maxAngle=0;
for (const game of [false,true]){
 for(let v=0;v<16;v++){
  const period=480/motion.beat[v],p=motion.channels(),start=motion.state();
  let a=motion.state(),b=motion.state();
  motion.sample(v,0,p,start,game);
  const trace=[];
  for(let n=0;n<=720;n++){
   motion.sample(v,n*period/720,p,a,game);
   for(let j=0;j<a.q.length;j++){
    const q=a.q[j];
    assert(Math.abs(q.length()-1)<1e-5,'bad quaternion for dance '+v);
    if(n)maxAngle=Math.max(maxAngle,q.angleTo(b.q[j]));
    if(n===720)assert(q.angleTo(start.q[j])<1e-5,'loop seam '+v);
   }
   for(const pt of a.xyz)assert(Number.isFinite(pt.length()));
   if(n%72===18)trace.push(a.xyz[0].y.toFixed(4),a.q[5].x.toFixed(4));
   [a,b]=[b,a]
  }
  if(!game)ids.add(trace.join('/'))
 }
}
assert.equal(ids.size,16);assert(maxAngle<.3,'joint discontinuity '+maxAngle);
console.log('16 unique cyclic dances, both rigs. Max angular step at 720 samples per cycle',maxAngle);
function part(){return new T.Group()}
for(const game of [false,true]){
 const root=part(),body=part(),head=part();
 const limbs=[-1,1].map(k=>({k,leg:part(),shin:part(),ankle:part(),arm:part(),fore:part()}));
 const ctrl=motion.controller(root,body,head,limbs,game);
 for(let v=0;v<16;v++)for(let n=0;n<30;n++)ctrl.frame(v,1/60);
 assert(ctrl.active);assert.equal(root.children.length,1);
 assert.equal(root.children[0].count,game?26:40);
 for(let n=0;n<24;n++){
  body.position.set(0,.661,0);body.rotation.set(0,0,0);
  ctrl.frame(-1,1/60)
 }
 assert(!ctrl.active);assert(!root.children[0].visible);
 assert.equal(body.position.y,.661);assert.equal(body.position.x,0);
 ctrl.dispose();assert.equal(root.children.length,0)
}
console.log('Switch, release and single FX batch across transitions OK');
