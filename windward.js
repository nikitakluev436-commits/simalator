// Responsive cues for movement, changing surfaces and the magazine.
// Sample selection uses the shared mixer and never consumes gameplay RNG.
const Windward=window.WindwardHUD=(()=>{
 const by=id=>document.getElementById(id);
 let trail=0,left=false,live=false,pace=0,x=0,z=0,last=null,magKey='';
 function reset(){trail=pace=0;live=false;magKey='';last=null}
 function cue(type,pan=0,vol=1){window.Resonance?.step(type,pan,vol)}
 function meter(){
  const gun=sel&&IT[INV[sel]],bar=by('ammo');
  if(!bar)return;
  const now=gun?.am?MAG[sel]:0,stock=gun?.am?reserve(gun,sel):0;
  const key=sel+'-'+now+'-'+stock+'-'+!!RL+'-'+INV[sel];
  if(!gun?.am||build){
   if(magKey!=='off'){magKey='off';bar.classList.remove('mer-low','mer-out');delete bar.dataset.prompt}return
  }
  if(magKey===key&&last===by('inv').children[sel])return;
  magKey=key;last=by('inv').children[sel];
  const small=now<=Math.max(1,Math.floor(gun.mag*.22))&&now<gun.mag;
  bar.classList.toggle('mer-low',small&&!!stock);
  bar.classList.toggle('mer-out',!now&&!stock);
  const prompt=RL?'Перезарядка':small&&stock?(touchUI?'Пополнить':'R  ·  Перезарядить'):!now&&!stock?'Пусто':'';
  if(prompt&&!touchUI&&innerWidth>830)bar.dataset.prompt=prompt;else delete bar.dataset.prompt
 }
 function fill(d,i,gun){
  if(!gun?.am)return;
  const e=document.createElement('i');e.className='mer-mag';d.appendChild(e);paint(e,i,gun)
 }
 function paint(e,i,gun){
  if(!e||!gun?.mag)return;
  const amount=Math.min(1,Math.max(0,MAG[i]/gun.mag));
  e.style.setProperty('--rounds',String(amount));e.style.setProperty('--ink',amount<.24?'#ff865e':'#7dffe0')
 }
 function tick(dt,p){
  meter();
  if(riding||skyd||glide||Travel.mount||Travel.climbing||Travel.slide||inCan||zip||Pilot.active||Mayhem.riding||playerRespawning||!Travel.swim&&Math.abs(vy)>1.5){
   live=false;return
  }
  if(live){
   const d=Math.hypot(p.x-x,p.z-z);
   if(d<1.4&&d>.002){
    trail+=d;pace+=dt;
    const speed=d/Math.max(.006,dt);
    if(trail>(Travel.swim?3:speed>10?3.4:speed<5?1.65:2.44)&&pace>.16){
     trail=pace=0;left=!left;
     const h=H(p.x,p.z);
     const type=Travel.swim?'water':p.y-h>.85?'board':Trails.distance(p.x,p.z)<5.9?'road':h>39||p.z< -436?'snow':h<2.2||p.z>398?'sand':'earth';
     cue(type,left?-.19:.19,ads?.52:speed>10?1:.79)
    }
   }else if(d>=1.4){trail=pace=0}
  }
  x=p.x;z=p.z;live=true
 }
 function port(){
  const area=by('port');if(!area||by('mer-school'))return;
  const btn=document.createElement('button');btn.type='button';btn.id='mer-school';
  btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#082638" stroke="#ffcf64" stroke-width="4"/><circle cx="32" cy="32" r="23" fill="none" stroke="#9bbeca" stroke-width="3" stroke-dasharray="2 5.22"/><g class="mer-dial"><path fill="#5ce7c6" d="M12 52L24 25L40 40Z"/><path fill="#ffd45f" d="M24 25L52 12L40 40L32 31Z"/><circle cx="32" cy="32" r="4" fill="white"/></g></svg><span><small>МЕРИДИАН</small>Штурман</span>';
  btn.onclick=()=>window.TSMeridian?.settings();area.appendChild(btn);
  const sea=by('sea');if(!sea)return;
  const c=document.createElement('canvas');c.width=1056;c.height=220;c.id='mer-surf';c.setAttribute('aria-hidden','true');
  c.style.top='62%';c.style.height='38%';sea.appendChild(c);const g=c.getContext('2d');
  let active=false,at=0;
  function draw(t){
   if(!active)return;
   if(t-at>62){
    at=t;g.clearRect(0,0,1056,220);g.lineCap='round';
    for(let i=0;i<140;i++){
     const d=(i*73%147)/147,s=d*d,tide=i*.83+t*(.0007+s*.0007);
     const level=Math.sin(tide*2+i)*.5+.5;
     if(level<.58)continue;
     const x=(i*113%1069)-6+Math.cos(tide)*12,y=5+188*s+Math.sin(tide*.84)*3;
     const a=level*level*level;
     g.globalAlpha=a*(.56-.3*s);g.lineWidth=.69+s*1.38;g.strokeStyle=i%4?'#fff8d8':'#82ffed';
     g.beginPath();g.moveTo(x,y);g.lineTo(x+level*(4+s*21),y-.45);g.stroke()
    }
   }
   requestAnimationFrame(draw)
  }
  const check=()=>{
   const show=!document.hidden&&!by('start').classList.contains('hide')&&!document.body.classList.contains('mer-calm');
   if(show&&!active)requestAnimationFrame(draw);active=show
  };
  const mo=new MutationObserver(check);
  for(const o of [by('start'),document.body])mo.observe(o,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',check);check()
 }
 document.addEventListener('DOMContentLoaded',port,{once:true});
 return {reset,tick,cue,paint,fill}
})();
