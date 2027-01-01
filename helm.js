// Match-only display. The wallet and rewards remain owned by Plunder.
window.Helm=(()=>{
 const node=id=>document.getElementById(id),root=node('helm'),strip=node('azStrip'),readout=node('azValue');
 const place=node('loc'),arrival=node('district'),goal=node('tokenGoal'),caption=goal.querySelector('span');
 const labels=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'];
 // The strip is double-ended so crossing north never animates backwards.
 for(let i=-6;i<=30;i++){
  const t=document.createElement('i');
  t.style.left=(i*100/9)+'%';
  if(i%3===0)t.textContent=labels[(i/3+8)%8];
  strip.append(t)
 }
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const calm=()=>reduced.matches||document.body.classList.contains('mer-calm');
 let tokens=0,lastAngle=-1,deadline=0,lastPlace='',nextEntry=0,airborne=false,first=true;
 function change(id,value,animate=true){
  const el=node(id),str=String(value);
  if(el.textContent===str)return;
  el.textContent=str;
  if(animate&&!calm())el.animate?.([{transform:'scale(1.26)',color:'#ffe36c'},{transform:'scale(1)'}],{duration:295,easing:'ease-out'})
 }
 function reset(){
  tokens=0;first=true;lastAngle=-1;deadline=nextEntry=0;lastPlace='';airborne=true;
  goal.classList.remove('secured');caption.textContent='Найди жетон';
  place.textContent='Остров';arrival.hidden=true;
  root.classList.add('inFlight');
  change('tally',0,false);change('ch',0,false)
 }
 function token(){
  tokens++;caption.textContent=tokens===1?'Жетон найден':'Жетоны × '+tokens;
  goal.classList.add('secured');
  if(!calm())goal.animate?.([{transform:'scale(.86)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],{duration:490})
 }
 function location(name,flying,now){
  place.textContent=name;
  place.classList.toggle('longName',name.length>17);
  deadline=flying?0:now+650
 }
 function tick(q,now,air){
  if(airborne!==air){
   airborne=air;root.classList.toggle('inFlight',air);
   if(!air)deadline=now+500
  }
  // Horizontal projection of the actual camera, including vehicle and dive overrides.
  const yaw=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y));
  const deg=(Math.round(-yaw*180/Math.PI)%360+360)%360;
  if(deg!==lastAngle){
   lastAngle=deg;strip.style.transform='translateX('+(-deg*100/135)+'%)';
   readout.textContent=deg+'°'
  }
  if(!deadline||air||now<deadline)return;
  deadline=0;
  if(lastPlace===place.textContent||now<nextEntry||node('mm').classList.contains('big'))return;
  lastPlace=place.textContent;nextEntry=now+5500;
  if(calm())return;
  arrival.textContent=lastPlace;arrival.hidden=false;
  const a=arrival.animate?.([{opacity:0,transform:'translate(-50%,10px) scale(.93)'},{opacity:1,transform:'translate(-50%,0)',offset:.16},{opacity:1,offset:.74},{opacity:0,transform:'translate(-50%,-6px)'}],{duration:2050,easing:'ease-out'});
  if(a)a.onfinish=()=>arrival.hidden=true;else arrival.hidden=true
 }
 return {reset,token,location,tick,score(alive,kills){change('rivals',alive,false);change('tally',kills)},loot(c,n){change('cn',c,!first);change('ch',n,!first);first=false}}
})();
