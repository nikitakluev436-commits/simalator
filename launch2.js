window.Logbook=Logbook;
WorldStream.build();LivingColor.build();HarborWorld.build();HorizonWorld.build();DesertWorld.build();Travel.build();Tides2.build();Meadow.build();Scenery.build();Grove.build();TokenBeacon.warm();
const AtlasMenu=(()=>{
 const list=document.createElement('aside'),stops=[[804,35],[777,200],[-488,-575],[-450,-486],[-858,78],[-81,559],[-102,646],[681,119]]
  .concat(DesertWorld.sites.map(s=>[s.x,s.z+15]));
 const labels=Regions.areas.map(a=>a[0]).concat(DesertWorld.sites.map(s=>s.name));
 const oldCount=labels.length;
 const added=typeof Crossroads==='undefined'?[]:Crossroads.sites;
 for(const q of added){
  stops.push([q.x,q.z+22]);labels.push(q.name)
 }
 const start16=labels.length,newSites=typeof Landmarks==="undefined"?[]:Landmarks.sites;
 for(const s of newSites){stops.push([s.x,s.z+s.entry,s.y]);labels.push(s.name)}
 list.id='atlasMenu' ;list.hidden=true;document.body.append(list);
 function close(){const c=$('mm');list.hidden=true;c.classList.remove('big');c.width=c.height=240}
 function refresh(){list.hidden=gameMode!=='sandbox'||!$('mm').classList.contains('big')||Battle.ended||Battle.watching}
 function teleport(i){
  if(gameMode!=='sandbox'||Battle.ended||paused||!stops[i])return;
  if(Pilot.active||Rally.active||Mayhem.riding||Travel.mount||Travel.climbing){say('Сначала выйди из транспорта или закончи подъём');return}
  const target=i<start16?null:Landmarks.land(newSites[i-start16]);
  if(i>=start16&&!target){say('Выход перекрыт');return}
  if(typeof Landmarks!=='undefined')Landmarks.touchGround();
  if(riding)jumpBus();diveAge=99;closeGlide();Travel.stopSlide();zip=inCan=null;skyd=vy=hvx=hvz=jb=0;near=nl=null;prog=0;
  const [x,z,y]=stops[i];if(target)pl.position.copy(target);else pl.position.set(x,y??Math.max(-.68,Hs(x,z)),z);safe.copy(pl.position);yaw=i===1?Math.PI:i===2||i===5?-Math.PI/2:0;pitch=.25;
  close();if(!touchUI)lock();say(labels[i])
 }
 // Surface one route per family first. Keep the existing teleport IDs and camera yaw.
 const order=labels.map((_,i)=>i);
 const rank=i=>i>=start16?(newSites[i-start16].wild?(newSites[i-start16].small?-1:-4):i<start16+6?-3:i>=start16+24?-2:-1):i<oldCount?2:added[i-oldCount].v===0?0:1;
 order.sort((a,b)=>rank(a)-rank(b)||a-b);
 list.setAttribute('aria-label','Перемещение по острову');
 const entries=[];
 if(newSites.length){
  const tabs=document.createElement('nav');
  const groups=[['Большие районы',i=>i>=start16&&!newSites[i-start16].small&&!newSites[i-start16].air],['В небе',i=>!!newSites[i-start16]?.air],['У дорог',i=>!!newSites[i-start16]?.small],['Все места',()=>true]];
  for(const [label,select] of groups){
   const t=document.createElement('button');
   t.type='button';t.textContent=label;t.setAttribute('aria-pressed',String(label==='Все места'));
   t.onclick=()=>{
    for(const [i,el] of entries)el.hidden=!select(i);
    for(const el of tabs.children)el.setAttribute('aria-pressed',String(el===t));
    list.scrollTop=0
   };
   tabs.append(t)
  }
  list.append(tabs)
 }
 for(const i of order){
  const b=document.createElement('button');b.textContent=labels[i];b.onclick=()=>teleport(i);
  if(i>=start16)b.style.borderLeft='4px solid '+newSites[i-start16].tint;else if(i>=oldCount)b.style.borderLeft='4px solid '+Crossroads.tint(added[i-oldCount]);
  entries.push([i,b]);list.append(b)
 }
 return {close,refresh,teleport}
})();
