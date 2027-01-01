const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs'),T=require('../three.js');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8'),noop=()=>{},el=()=>({style:{},dataset:{},classList:{toggle:noop}});
let hits=0;
const c=vm.createContext({THREE:T,sc:new T.Scene(),pl:new T.Group(),VOLC:44,shake:0,window:null,mutedFX:true,
 H:()=>5,Hs:()=>5,botPointBlocked:()=>false,competitors:[],riding:false,Battle:{},WorldAudio:{play:noop},hurt:noop,
 burst:()=>hits++,GameSpace:{blastNear:()=>true},document:{createElement:el,body:{append:noop}},touchUI:false});
c.window=c;const run=s=>vm.runInContext(s,c);
const zone={x:654,z:130,r:90},cal=run(read('caldera.js')+';Caldera');
for(let i=0;i<2;i++){
 cal.reset();cal.tick(.02,zone,zone);assert.equal(cal.vent.x,-210);assert.equal(cal.vent.z,125);
 assert.equal(cal.floor(-210,125,44),44);
 for(let t=0;t<2800;t++)cal.tick(.02,zone,zone);
 assert.equal(hits,7*(i+1));assert.equal(c.sc.children.length,0)
}
const ranges=run(read('instance-bounds.js')+';DrawRanges');
ranges.update({position:{y:1}});assert.equal(ranges.buildings,290);assert.equal(ranges.trees,263);
ranges.update({position:{y:240}},true);assert.equal(ranges.buildings,418);assert.equal(ranges.trees,438);
const html=read('index.html'),elements={};c.$=id=>elements[id]??=el();
run(html.slice(html.indexOf('function paintVital'),html.indexOf('function updHP')));
c.paintVital(false,100);c.paintVital(false,69.2);assert.equal(c.$('hpt').textContent,70);
c.paintVital(true,50);c.paintVital(true,0);assert.equal(c.$('armorValue').textContent,0);assert.equal(c.$('armorNow').style.width,'0%');
console.log('Crater origin, 14 landings across two matches, cleanup, visibility limits and both HUD bars OK');
