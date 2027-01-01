const fs=require('fs'),vm=require('vm'),T=require('../three.js'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(__dirname+'/../'+n+'.js','utf8'),noop=()=>{};
const context=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createImageData:()=>({data:new Uint8Array(256*256*4)})},{get:(o,k)=>o[k]||noop});
const ctx=vm.createContext({THREE:T,console,performance,sc:new T.Scene(),Trails:{distance:()=>20},PADS:[],BOX:[],COL:[],PLAT:[],window:null,document:{createElement:()=>({getContext:()=>context}),body:{append:noop}},addEventListener:noop,Travel:{contact:()=>false,stopSlide:noop},toolShape:()=>new T.Group(),Forge:{idle:noop}});
ctx.window=ctx;const run=s=>vm.runInContext(s,ctx);
for(const n of ['terrain2','frontier','town-kit','instance-bounds','harbor-world','sunpier','scenery','stride','breakers','hurdle'])run(read(n));
run('FrontierTerrain.init(()=>3);function H(x,z){return FrontierTerrain.sample(x,z)};function Hs(x,z,y){let h=H(x,z);for(const [a,b,c,d,t] of PLAT)if(x>=a&&x<=b&&z>=c&&z<=d&&y>=t-.65)h=Math.max(h,t);return h}');
const pier=run('SunPier'),scenery=run('Scenery');
pier.reset();const count=ctx.BOX.length,groups=ctx.sc.children.length;
assert.equal(pier.spots.length,8);pier.reset();assert.equal(ctx.BOX.length,count);assert.equal(ctx.sc.children.length,groups);
for(const [x,z,y] of pier.spots){
 const p=new T.Vector3(x,y,z);
 assert(Math.abs(scenery.floor(p)-y)<.01,'chest unsupported');
 assert(!ctx.BOX.some(q=>x>q[0]&&x<q[1]&&z>q[2]&&z<q[3]&&q[8]>y+.1&&q[7]<y+1.24))
}
const [x,back,y]=pier.spots[7],z=back+20,p=new T.Vector3(x+3,y,z+5);
for(let i=0;i<175;i++){const prev=p.z;p.z-=.1;scenery.walk(p,x+3,prev);p.y=scenery.floor(p)}
assert(Math.abs(p.z-(z-12.5))<.001);
const fx=run('Breakers');fx.reset();fx.reset();assert.equal(ctx.sc.children.length,groups+1);
console.log('Pier',x,z-8,'solids',count,'floors',ctx.PLAT.length,'8 chests, central route and pool reuse OK');

const rail=ctx.BOX.find(q=>q[0]===x-2&&Math.abs(q[2]-z+7.21)<.01);
assert(rail);
ctx.nearChests=()=>[];
const vault=run('Hurdle');
for(let hz of [20,30,60,120]){
 const a=new T.Vector3(x,y,z-5.8),route=vault.plan(a,rail,0,-1);
 assert(route);let peak=0;
 for(let j=1;j<=hz;j++){assert(vault.move(route,j/hz,a));peak=Math.max(peak,a.y)}
 assert(peak>rail[8]&&a.z<rail[2]&&Math.abs(a.y-y)<.01)
}
const a=new T.Vector3(x,y,z-5.8),path=vault.plan(a,rail,0,-1);
ctx.BOX.push([x-1,x+1,z-8,z-6,null,9,9,y+2,y+3]);run('FrontierWorld.invalidate()');
assert(!vault.plan(a,rail,0,-1));assert(!vault.move(path,1,a));
assert.equal(ctx.PADS.length,1);
let jumped=0,wing=0;
Object.assign(ctx,{pl:new T.Group(),riding:true,paused:false,Battle:{},safe:new T.Vector3(),openGlide(){wing++},say:noop});
ctx.document.getElementById=()=>({classList:{contains:()=>false}});
ctx.jumpBus=()=>{ctx.riding=false;jumped++};
pier.jump();pier.jump();
assert.equal(jumped,1);assert.equal(wing,1);assert(pier.inside(ctx.pl.position));
assert.equal(ctx.pl.position.y,ctx.safe.y+7.95);
const controls={surfBuild:{},lobbyPlay:{},start:{classList:{contains:()=>true}}};
let calls=0;
const lobby=read('lobby');
vm.runInNewContext(lobby.slice(lobby.indexOf("$('surfBuild').onclick"),lobby.indexOf('chooseMode(\'competition\');',lobby.indexOf("$('surfBuild').onclick"))),{$:id=>controls[id],document:{getElementById:()=>null},bootFinished:true,queueRace:(mode,fn)=>{assert.equal(mode,'sandbox');fn()},window:{start:()=>calls++},SunPier:{jump:()=>calls++}});
controls.surfBuild.onclick();assert.equal(calls,2);
