// Match-local, bounded elimination history. No network or profile changes.
const KillLog=(()=>{
 let host=null,last=new WeakMap();
 function reset(){host?.remove();host=null;last=new WeakMap()}
 function name(o){
  if(o==='player'||o==='player_bullet')return 'Ты';
  if(o==='storm')return 'Зона';
  if(o==='lava')return 'Лава';
  if(o?.id!=null)return BOT_LABELS[o.id-1]||'Соперник';
  return 'Остров'
 }
 function record(from,to,weapon){
  if(gameMode!=='competition')return;
  if(!host){host=document.createElement('div');host.id='matchFeed';host.setAttribute('aria-live','polite');document.body.append(host)}
  const r=document.createElement('div'),a=document.createElement('strong'),b=document.createElement('strong');
  a.textContent=name(from);b.textContent=name(to);const item=IT[weapon];
  const w=document.createElement(item?.img?'img':'span');
  if(item?.img){w.src=item.img;w.alt=item.n}
  else w.textContent=weapon==='car'?'Авто':from==='storm'||from==='lava'||!from?'›':'Кирка';
  if(a.textContent==='Ты'||to==='player')r.className='mine';
  r.append(a,w,b);
  if(host.children.length>=5)(Array.from(host.children).find(x=>x.className!=='mine')||host.children[0]).remove();
  host.append(r);setTimeout(()=>r.remove(),4650)
 }
 function bump(c,vx,vz,dt){
  const p=c.position,s=Math.hypot(vx,vz),u=Math.sin(c.rotation.y),v=Math.cos(c.rotation.y);
  for(const b of competitors){
   if(!b.active||!b.alive||b.car||b.state==='dropping'||(last.get(b)??-2)+1.35>competitionClock)continue;
   const q=b.g.position,dx=q.x-p.x,dz=q.z-p.z;
   if(Math.abs(dx)>4||Math.abs(dz)>4||Math.abs(q.y-p.y)>1.45||dx*vx+dz*vz<0)continue;
   if(Math.abs(dx*u+dz*v)>2.45||Math.abs(dx*v-dz*u)>1.31)continue;
   const test=q.clone();test.y+=.85;
   if(!GameSpace.clear(new THREE.Vector3(p.x,p.y+.85,p.z),test))continue;
   last.set(b,competitionClock);const side=dx*v-dz*u>0?1:-1;
   const d=Math.min(2.2,.6+s*.048);
   b.knock={x:vx/s*d+side*v*.85,z:vz/s*d-side*u*.85,time:0};
   hitBot(b,Math.min(22,Math.round(s*.52)),'player','car');
   SoundSlots.once('car_crash',.32)
  }
 }
 function slide(b,dt){
  const r=b.knock,p=b.g.position;
  const f=1-r.time/.32;r.time=Math.min(.32,r.time+dt);const k=f*f-(1-r.time/.32)**2;
  const x=p.x,z=p.z;p.x+=r.x*k;p.z+=r.z*k;Scenery.walk(p,x,z);
  if(!b.airborne)p.y=Scenery.floor(p);if(r.time>=.32)b.knock=null
 }
 return {record,reset,bump,slide}
})();
