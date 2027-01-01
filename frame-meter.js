// Optional presentation timer. F6 alternates only the new render filters.
// Both modes run the same simulation, graphics profile, shadows and draw distance.
const FrameMeter=(()=>{
 let panel,active=false,previous=0,elapsed=0,fast=true,distance=1.5;
 let frames=0,ms=0,triangles=0,calls=0,trial=null,result='';
 const order=[false,true,true,false],warm=750,span=3000,intervals=[];
 function record(t,info){
  frames++;ms+=t;triangles+=info.triangles||0;calls+=info.calls||0
 }
 function status(){return (fast?'Оптимизация вкл.':'Оптимизация выкл.')+'  ·  Дальность ×'+distance}
 function fresh(){frames=ms=triangles=calls=0;intervals.length=0;elapsed=0}
 function reset(){
  if(trial){fast=trial.saved;trial=null;result='';if(panel)panel.textContent='Замер прерван. F6 — начать заново'}
  previous=0;fresh()
 }
 function p95(data){data.sort((a,b)=>a-b);return data[Math.ceil(data.length*.95)-1]}
 function showTrial(){
  panel.textContent='Сравнение отрисовки  '+(trial.index+1)+'/4  ·  '+(order[trial.index]?'X2':'База')+
   '\nДержи камеру неподвижно  ·  F6 — отменить'
 }
 function trialFrame(dt){
  const q=trial;q.time+=dt;
  if(q.time-dt<warm)return;
  const b=Number(order[q.index]);
  q.data[b].push(dt);q.total[b]+=dt;q.partTime+=dt;q.count++;
  if(q.time<warm+span)return;
  q.rates.push(1000*q.count/q.partTime);
  q.time=q.partTime=q.count=0;
  if(++q.index<order.length){showTrial();return}
  const fps=q.total.map((t,i)=>1000*q.data[i].length/t);
  const tail=q.data.map(p95);
  const consistent=q.rates[1]>q.rates[0]&&q.rates[2]>q.rates[3];
  const delta=(fps[1]/fps[0]-1)*100;
  result='Отрисовка, база → X2  ·  '+fps[0].toFixed(1)+' → '+fps[1].toFixed(1)+' FPS ('+
    (delta>0?'+':'')+delta.toFixed(1)+'%)\nP95 '+tail[0].toFixed(1)+' → '+tail[1].toFixed(1)+' мс  ·  '+
    (consistent&&delta>=2?'Рост в обеих парах':'Повтори для проверки');
  fast=q.saved;trial=null;panel.textContent=result;fresh();previous=0
 }
 function sample(now){
  if(!active)return;
  if(previous){
   const dt=now-previous;
   if(trial){previous=now;trialFrame(dt);return}
   intervals.push(dt);elapsed+=dt;
   if(elapsed>=2000){
    const fps=intervals.length*1000/elapsed;
    let lines=Math.round(fps)+' FPS · '+(1000/fps).toFixed(1)+' мс · P95 '+p95(intervals).toFixed(1)+' мс';
    lines+='\n'+status()+'  ·  Матрицы '+(ms/Math.max(1,frames)).toFixed(2)+' мс';
    if(calls&&frames)lines+='\n'+Math.round(calls/frames)+' вызовов  ·  '+Math.round(triangles/(1000*frames))+' тыс. треугольников';
    panel.textContent=lines+'\n'+(result||'F6 — сравнить отрисовку за 15 секунд');
    fresh()
   }
  }
  previous=now
 }
 addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const code=event.code;
  if(active&&(code==='F6'||code==='F7'||code==='F8')){
   event.preventDefault();if(event.repeat)return;
   if(code==='F6'){
    if(trial){reset();return}
    reset();result='';
    trial={saved:fast,index:0,time:0,partTime:0,count:0,rates:[],data:[[],[]],total:[0,0]};
    fast=true;showTrial();return
   }
   if(trial)return;
   if(code==='F7')fast=!fast;else distance=distance===2?1:distance+.5;
   reset();result='';panel.textContent=status()+'\nЗамер FPS…';return
  }
  if(code!=='F3')return;
  event.preventDefault();if(event.repeat)return;
  active=!active;
  if(!panel){
   panel=document.createElement('output');
   panel.style.cssText='position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:1000;background:#13283de8;color:#fff;padding:3px 8px;border-radius:4px;white-space:pre-line;text-align:center;line-height:1.4;font:600 12px/1.4 system-ui;pointer-events:none';
   document.body.append(panel)
  }
  reset();result='';panel.hidden=!active;
  panel.textContent=status()+'\nF6 — сравнить отрисовку за 15 секунд'
 });
 document.addEventListener('visibilitychange',reset);
 addEventListener('blur',reset);
 addEventListener('resize',reset);
 return {sample,reset,record,get fast(){return fast},get tuned(){return !trial||order[trial.index]},
  get testing(){return !!trial},get measuring(){return active},get wide(){return distance===2},get distance(){return distance}};
})();
