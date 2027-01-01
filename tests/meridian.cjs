// node tests/meridian.cjs — no external dependencies.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const T=require('../three.js'),source=read('meridian.js'),chest=(x,z,y=3)=>({open:false,g:{position:{x,y,z}}});
const env=vm.createContext({window:{},document:{addEventListener(){}},THREE:T,gameMode:'competition',pl:new T.Group(),H:(x,z)=>15+x*.12+z*.08,Hs:()=>3,playerRespawning:false,paused:false,riding:false,skyd:false,glide:false});
env.window=env;
const run=code=>vm.runInContext(code,env);
run(source.slice(source.indexOf('const MeridianChart'),source.indexOf('const MeridianCombat')));
const C=run('MeridianChart'),M=run('MeridianMeadow'),p={x:0,y:3,z:0},dir={x:0,z:-1};
for(const hz of [30,60,144]){
 const a=chest(-27,0),b=chest(12,0),c=chest(0,-6,14),high=chest(0,1,90),all=[a,b,c,high];
 const tracker=C.track();
 function step(n=1){let result;for(let i=0;i<n;i++)result=tracker.step(1/hz,p,dir,null,()=>all);return result}
 let s=step(hz);
 assert.equal(s.target,b);assert(Math.abs(s.turn-Math.PI/2)<.01);assert(s.fetch<5);
 b.open=true;s=step();assert.equal(s.target,a);assert.equal(s.count,0);
 assert.equal(s.note,'Новый ориентир');tracker.skip();assert.equal(step().target,c);
 tracker.collect(c);tracker.collect(c);tracker.collect(a);assert.equal(step().count,2);tracker.collect(b);
 assert(step().scan>.99);tracker.wait(13.5);assert(step().scan>0);assert.equal(step(hz).scan,0);
 const near=chest(.9,0),old=chest(1.85,.01);
 assert.equal(C.retained(near,old,.4,p,2.2,()=>true),old);
 assert.equal(C.retained(near,old,.4,p,2.2,()=>false),near);
 assert.equal(C.retained(near,old,.4,p,1.7,()=>true),near);
 const z=C.track(),inSafe=chest(0,-19),unsafe=chest(15,0);
 assert.equal(z.step(.2,p,dir,{x:0,z:-21,r:9},()=>[unsafe,inSafe]).target,inSafe)
}
const scene=new T.Scene(),garden=M.create(T,scene);
for(let i=0;i<140;i++)garden.step(.08,{x:i*.6,z:i*.38,y:13},false);
assert(scene.children.length>0&&scene.children.length<=25);const mesh=scene.children[0];
const shaders={...T.ShaderLib.basic,uniforms:{}};
mesh.material.onBeforeCompile(shaders);
assert(shaders.vertexShader.includes('heightOnStem'));assert(mesh.geometry.attributes.color.normalized);
let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);garden.clear();
assert.equal(scene.children.length,0);assert.equal(disposed,1);garden.dispose();
const drawing={width:72,height:48,getContext(){return{createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),putImageData(){},save(){},restore(){},moveTo(){},quadraticCurveTo(){},beginPath(){},stroke(){}}}};
let queries=0;
const chart=run(read('sea-chart.js')+';SeaChart');
chart.relief(drawing,(x,z)=>{queries++;return Math.sin(z*.04)*3},()=>30,()=>0x925dfa);
assert.equal(queries,drawing.width*drawing.height);
const water=new T.MeshStandardMaterial(),script={...T.ShaderLib.standard,uniforms:{}};
chart.water(water,T);water.onBeforeCompile(script);
assert(script.fragmentShader.includes('merFoam'));assert(script.vertexShader.includes('merSeaXZ'));
assert(script.uniforms.merCoast.value.image.data.some(x=>x>0));
const state={classList:{contains:()=>true},getBoundingClientRect:()=>({left:0,top:0,width:960,height:648})};
Object.assign(env,{$:()=>state,Battle:{},say(){},toggleMM(){},updMM(){}});
chart.press({button:0,clientX:520,clientY:324});
assert(chart.pinned);assert.equal(chart.manual(p,dir,.05).distance,100);
chart.manual({x:100,y:3,z:0},dir,.05);assert(chart.land());assert(!chart.pinned);
const log=run(read('voyage-log.js')+';VoyageLog');log.reset();
for(let i=0;i<9000;i++){
 env.pl.position.set(100*Math.sin(i*.031),3,200*Math.cos(i*.045));log.tick(.24,env.pl.position);
 if(i%62===0)log.mark(env.pl.position,0)
}
log.mark(env.pl.position,2);
const v=log.snapshot();assert(v.token&&v.path.length<=282&&v.marks.length<=96);
assert(log.valid(JSON.parse(JSON.stringify(v))));assert(!log.valid({path:[[NaN,1,2]],marks:[]}));log.reset();assert(!log.snapshot());
// The inventory should not rebuild all six buttons on each shot.
const ammo=source.slice(source.indexOf(' function ammo()'),source.indexOf(' function clickSound'));
const first={nodeType:3},count={},stock={textContent:'6'},slot={classList:{contains:()=>true},dataset:{name:'Лотос'},querySelector:s=>s==='b'?count:stock};
Object.assign(env,{sel:1,INV:[0,'petal'],IT:{petal:{am:'light',n:'Лотос'}},MAG:[0,8],reserve:()=>6,Windward:{paint(){}},id:k=>k==='inv'?{children:[{},slot]}:{querySelector:()=>true,firstChild:first}});
run(ammo);assert(run('ammo()'));assert.equal(count.textContent,'8');assert.equal(first.nodeValue,'8 ');
stock.textContent='44';assert(!run('ammo()'));
// Verify the coast distance cache and collision list against the old geometric query.
const grass=read('meadow.js'),spots=Array.from({length:1600},(_,i)=>[i%39*31-600,Math.floor(i/39)*22-430]);
env.STRUCTURE_CHEST_SPOTS=spots;
const test=run(grass.slice(grass.indexOf(' const chestCells='),grass.indexOf(' function bare('))+';reservedChest');
for(let i=0;i<1000;i++){
 if(i===333)spots.push([0,0]);
 const x=i%3?Math.cos(i*.11)*566:0,z=i%3?Math.sin(i*.9)*400:0,r=i%2?3.2:9.5;
 assert.equal(test(x,z,r),spots.some(([u,v])=>Math.hypot(u-x,v-z)<r))
}
console.log('Meridian OK: navigation 30/60/144 Hz, map, water, 25-tile cap, replay, ammo and 1000 spatial comparisons');
// Read a pre-Meridian career and keep older scores, inventory keys and settings.
const oldRecord={date:1710000000000,seconds:326,place:2,chests:17,score:4};
const saved={games:9,wins:1,equipped:2,bestTime:500,bestChests:19,bestScore:6,rides:['train'],history:[oldRecord]};
const store=new Map([['archipelago.career.2',JSON.stringify(saved)],['ptg','original'],['harbor.plunder.v1','original']]);
let quota=false;
const box=()=>({append(){},querySelectorAll(){return []}});
Object.assign(env,{document:{createElement:box,body:box()},$:box,coins:200,botKills:2,opened:3,
 localStorage:{getItem:k=>store.get(k)??null,setItem(k,s){if(quota&&s.includes('"route"'))throw Error('quota');store.set(k,s)}}});
const book=run(read('logbook.js')+';Logbook');
assert.equal(book.data.games,9);assert.equal(book.data.equipped,2);
for(let n=0;n<13;n++){
 book.reset();for(let t=0;t<20;t++){env.pl.position.x+=5;book.tick(.8)}
 book.complete(8);book.complete(8)
}
const recent=JSON.parse(store.get('archipelago.career.2'));
assert.equal(recent.games,22);assert.equal(recent.equipped,2);assert.equal(recent.bestTime,500);
assert.deepEqual(recent.history.at(-1),oldRecord);
assert.equal(recent.history.filter(h=>h.route).length,10);assert.equal(store.get('ptg'),'original');assert.equal(store.get('harbor.plunder.v1'),'original');
quota=true;book.reset();book.tick(1);book.complete(1);const fallback=JSON.parse(store.get('archipelago.career.2'));
assert(!fallback.history[0].route);assert.equal(fallback.wins,2);
console.log('Legacy career, route cap, idempotent match end and quota fallback OK');
const html=read('index.html'),cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const pile=[80,49,9,13,2,6].map(d=>chest(d,0));
const actors=[{g:{position:p},id:1},{g:{position:p},id:2}];
Object.assign(env,{actors,pile,competitionClock:0,nearChests:()=>pile,Battle:{outside:()=>false},FieldLoot:{line:()=>true},botRoute:(x,z,tx,tz)=>[{x:tx,z:tz}]});
run(cut('function retryLater','function botReleaseGoal')+cut('function botFindReachableChest','function botFindLootGoal'));
assert.equal(run('botFindReachableChest(actors[0])'),pile[4]);
run('retryLater(actors[0],pile[4],8)');
assert.equal(run('botFindReachableChest(actors[0])'),pile[5]);
assert.equal(run('botFindReachableChest(actors[1])'),pile[4]);
run('competitionClock=8.1');assert.equal(run('botFindReachableChest(actors[0])'),pile[4]);
console.log('Rival-specific cooldown, expiration and closest-three selection OK');
