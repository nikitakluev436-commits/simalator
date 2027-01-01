const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),T=require('../three.js');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),html=read('index.html'),nodes={};
function make(){
 const set=new Set();
 return {style:{},hidden:false,children:[],textContent:'',classList:{add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k),toggle:(k,b)=>b?set.add(k):set.delete(k)},
 append(c){this.children.push(c)},querySelector(){return this.caption??=make()},animate(){return this.anim={}}}
}
const document={body:make(),createElement:make,getElementById(id){assert.equal(html.split('id="'+id+'"').length,2,id);return nodes[id]??=make()}};
const ctx={document,window:{},matchMedia:()=>({matches:false})};vm.runInNewContext(read('helm.js'),ctx);
const h=ctx.window.Helm;h.reset();h.loot(2440,0);h.score(150,0);
assert.equal(nodes.rivals.textContent,'150');assert.equal(nodes.cn.textContent,'2440');assert.equal(nodes.ch.textContent,'0');
const tick=(yaw,t,air)=>h.tick(new T.Quaternion().setFromEuler(new T.Euler(.34,yaw,0,'YXZ')),t,air);
h.location('Вода',true,0);
for(let i=-360;i<=360;i++){tick(i*Math.PI/180,500+i,true);assert.equal(nodes.azValue.textContent,((360-i)%360)+'°')}
assert(nodes.district.hidden);tick(0,1000,false);tick(0,1501,false);assert.equal(nodes.district.textContent,'Вода');
h.loot(2459,3);h.score(116,2);assert.equal(nodes.tally.textContent,'2');assert.equal(nodes.ch.textContent,'3');
h.token();assert.equal(nodes.tokenGoal.caption.textContent,'Жетон найден');h.token();assert.equal(nodes.tokenGoal.caption.textContent,'Жетоны × 2');
h.reset();assert.equal(nodes.tally.textContent,'0');assert.equal(nodes.ch.textContent,'0');assert.equal(nodes.tokenGoal.caption.textContent,'Найди жетон');
assert(!nodes.tokenGoal.classList.contains('secured'));assert(nodes.district.hidden);
console.log('Helm OK: 721 bearings, landing, personal counts, rewards and replay');
