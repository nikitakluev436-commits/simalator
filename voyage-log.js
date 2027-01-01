// The voyage is an optional part of a match record. Coordinates are rounded
// to metres and times are measured in tenths of a second of live play.
const VoyageLog=(()=>{
 let path=[],marks=[],dt=0,clock=0,step=.72,dist=0,previous=null,token=false,active=false;
 let view=null,raf=0,epoch=0;
 function reset(){
  path=[];marks=[];dt=clock=dist=0;step=.72;previous=null;token=false;active=false
 }
 function sample(p){
  const q=[Math.round(p.x),Math.round(p.z),Math.round(clock*10)];
  if(path.length&&q[2]===path[path.length-1][2])path.pop();
  path.push(q);
  if(path.length>280){path=path.filter((_,j)=>j%2===0);step*=2}
 }
 function tick(delta,p){
  if(gameMode!=='competition'||riding||playerRespawning)return;
  active=true;clock+=delta;dt+=delta;
  if(!path.length||dt>=step){
   dt=0;
   const l=previous?Math.hypot(p.x-previous.x,p.z-previous.z):0;
   if(!previous||l>=3||clock-path.at(-1)[2]/10>6){
    dist+=l;sample(p);previous={x:p.x,z:p.z}
   }
  }
 }
 function mark(p,kind){
  if(gameMode!=='competition'||!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return;
  if(kind===2)token=true;
  if(marks.length>=96){
   if(kind!==2)return;
   marks.shift()
  }
  marks.push([Math.round(p.x),Math.round(p.z),Math.round(clock*10),kind])
 }
 function snapshot(){
  if(!active||!path.length)return;
  if(previous)dist+=Math.hypot(pl.position.x-previous.x,pl.position.z-previous.z);previous={x:pl.position.x,z:pl.position.z};sample(pl.position);
  return {path:path.slice(),marks:marks.slice(),m:Math.round(dist),token}
 }
 function valid(v){
  return v&&Array.isArray(v.path)&&v.path.length>0&&v.path.length<=282&&Array.isArray(v.marks)&&v.marks.length<=96&&Number.isFinite(v.m)&&
   v.path.concat(v.marks).every(q=>Array.isArray(q)&&q.length>=3&&q.every(Number.isFinite))
 }
 const format=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 function render(c,v,f){
  const x=c.getContext('2d'),w=c.width,h=c.height;
  let u=1200,j=-1200,k=810,l=-810;
  for(const p of v.path.concat(v.marks)){
   u=Math.min(u,p[0]);j=Math.max(j,p[0]);k=Math.min(k,p[1]);l=Math.max(l,p[1])
  }
  const span=Math.min(2400,Math.max(525,(j-u)*1.26,(l-k)*2400/1620*1.26)),depth=span*1620/2400;
  const left=Math.max(-1200,Math.min(1200-span,(j+u-span)*.5)),top=Math.max(-810,Math.min(810-depth,(l+k-depth)*.5));
  const X=p=>(p[0]-left)*w/span,Z=p=>(p[1]-top)*h/depth;
  x.drawImage(MMC,(left+1200)*.3,(top+810)*.3,span*.3,depth*.3,0,0,w,h);
  x.fillStyle='#09213e50';x.fillRect(0,0,w,h);
  x.strokeStyle='#dbfff92a';x.lineWidth=1;
  x.beginPath();for(let i=1;i<8;i++){x.moveTo(w*i/8,0);x.lineTo(w*i/8,h)}
  for(let i=1;i<6;i++){x.moveTo(0,h*i/6);x.lineTo(w,h*i/6)}x.stroke();
  const seconds=v.path.at(-1)[2]*f,first=v.path[0];
  let a=X(first),b=Z(first);
  x.beginPath();x.moveTo(a,b);
  for(let i=1;i<v.path.length;i++){
   const last=v.path[i-1],p=v.path[i],k=Math.max(0,Math.min(1,(seconds-last[2])/Math.max(.01,p[2]-last[2])));
   a=X(last)+(X(p)-X(last))*k;b=Z(last)+(Z(p)-Z(last))*k;
   x.lineTo(a,b);if(k<1)break
  }
  x.lineJoin=x.lineCap='round';x.strokeStyle='#082744';x.lineWidth=10;x.stroke();x.strokeStyle='#fff3a6';x.lineWidth=5;x.stroke();
  const circle=(u,v,r,c)=>{x.beginPath();x.arc(u,v,r,0,6.284);x.fillStyle=c;x.fill();x.strokeStyle='#072442';x.lineWidth=3;x.stroke()};
  circle(X(first),Z(first),8,'#64fcea');
  let prize=null,boxes=0,kills=0;
  for(const p of v.marks){
   if(p[2]>seconds+.001)break;
   if(p[3]===2){prize=p;continue}
   if(p[3]===1){kills++;circle(X(p),Z(p),6,'#ff8977');continue}
   boxes++;
   x.save();x.translate(X(p),Z(p));x.rotate(.7854);x.fillStyle='#ffc14a';x.strokeStyle='#172d40';x.lineWidth=2.5;x.fillRect(-5,-5,10,10);x.strokeRect(-5,-5,10,10);x.restore()
  }
  circle(a,b,10,'#fff');circle(a,b,5,'#1679aa');
  if(prize){
   const u=X(prize),y=Z(prize);
   circle(u,y-21,17,'#ffb731');circle(u,y-21,12,'#fff39c');
   x.fillStyle='#954320';x.beginPath();
   for(let j=0;j<10;j++){
    const t=Math.PI*.2*j,r=j%2?3.8:9;x.lineTo(u+Math.sin(t)*r,y-21-Math.cos(t)*r)
   }x.closePath();x.fill()
  }
  return {boxes,seconds:seconds/10,kills,prize}
 }
 function show(row){
  const v=row?.route;if(!valid(v))return;
  if(!view){
   view=document.createElement('dialog');view.id='mer-trip';document.body.appendChild(view);
   view.innerHTML='<header><div><small>ЖУРНАЛ КАПИТАНА</small><h2>Маршрут матча</h2></div><button type="button" aria-label="Закрыть маршрут">×</button></header><canvas width="1000" height="675"></canvas><div class="mer-legend"><span>Сундуки</span><span>Устранения</span><strong></strong></div><footer><button type="button">Повторить</button><input type="range" min="0" max="1000" step="1" aria-label="Время маршрута"><time></time></footer>';
   view.querySelector('header button').onclick=()=>view.close();
   view.addEventListener('close',()=>{cancelAnimationFrame(raf);epoch++});
   view.addEventListener('keydown',e=>e.stopPropagation())
  }
  if(view.open)return;
  const canvas=view.querySelector('canvas'),slider=view.querySelector('input'),btn=view.querySelector('footer button'),out=view.querySelector('time');
  view.querySelector('h2').textContent='Маршрут  ·  '+(v.m>=1000?(v.m/1000).toFixed(1).replace('.',',')+' км':v.m+' м');
  let f=0,playing=false,prev=0,paint=-Infinity;
  const duration=Math.min(12500,Math.max(3600,v.path.length*68)),id=++epoch;
  function draw(){
   const r=render(canvas,v,f);
   out.textContent=format(r.seconds);slider.value=Math.round(f*1000);
   const labels=view.querySelectorAll('.mer-legend span');
   labels[0].textContent='Сундуки · '+(f===1?row.chests:r.boxes);
   labels[1].textContent='Устранения · '+(f===1?row.score:r.kills);
   view.querySelector('strong').textContent=r.prize?'Жетон найден':'';
   btn.textContent=playing?'Пауза':f===1?'Сначала':'Смотреть'
  }
  function loop(n){
   if(!playing||!view.open||id!==epoch)return;
   if(prev&&!document.hidden)f=Math.min(1,f+Math.min(n-prev,100)/duration);
   prev=n;if(f===1)playing=false;
   if(n-paint>=40||!playing){draw();paint=n}
   if(playing)raf=requestAnimationFrame(loop)
  }
  function play(on){
   cancelAnimationFrame(raf);prev=0;playing=on;
   if(on&&f===1)f=0;
   draw();if(on)raf=requestAnimationFrame(loop)
  }
  slider.oninput=()=>{f=Number(slider.value)/1000;play(false)};
  btn.onclick=()=>play(!playing);view.showModal();f=1;play(false)
 }
 function bind(grid,history){
  grid.querySelectorAll('.s2history p').forEach((p,i)=>{
   if(!valid(history[i]?.route))return;
   const b=document.createElement('button');b.className='mer-log';b.textContent='Маршрут';b.onclick=()=>show(history[i]);p.appendChild(b)
  })
 }
 return {tick,mark,snapshot,show,bind,reset,render,valid,get open(){return !!view?.open}}
})();
