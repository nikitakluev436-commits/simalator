// Only an actual performance or the visible fitting-room rig can own a track.
const DanceRadio=window.DanceRadio=(()=>{
 let song=null,style=-1,source='',blend=0,last=0,expires=0,old=null,retry=false;
 function silence(a){if(a){a.pause();a.removeAttribute('src');a.load()}}
 function select(v,place){
  if(v===style&&source===place)return;
  silence(old);old=song;song=null;style=v;source=place;retry=false;
  if(v<0)return;
  const a=song=new Audio();a.loop=true;a.volume=0;a.src='sfx/dances/'+v+'.mp3';
  a.onerror=()=>{if(song===a)stop()};
  a.play().catch(()=>{if(song===a)retry=true})
 }
 window.Intermission?.watch(()=>[song,old]);
function stop(){if(song)select(-1,'')}
 function start(v,place){expires=performance.now()+600;select(v,place)}
 function trial(v){
  if(source==='port'||source==='match')return;
  if(v>=0){expires=performance.now()+260;select(v,'trial')}
  else stop()
 }
 function resume(){if(retry&&song){retry=false;const a=song;a.play().catch(()=>{if(a===song)retry=true})}}
 for(const kind of ['keydown','pointerdown'])document.addEventListener(kind,resume,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();silence(old);old=null;blend=0}});
 function tick(level){
  const now=performance.now(),dt=Math.min(.12,(now-last)/1000);last=now;
  if(source==='match'&&(Battle.ended||Battle.watching||paused)||source==='port'&&document.getElementById('matchQueue')||source==='trial'&&now>expires||document.hidden)stop();
  const target=song&&!song.paused&&song.readyState>=2&&level>0?1:0;
  blend+=(target-blend)*(1-Math.exp(-dt*(target?17:6)));
  if(old){
   old.volume*=Math.exp(-dt*20);
   if(old.volume<.001){silence(old);old=null}
  }
  if(song){
   const gain=Math.min(.82,level*.008)*(source==='trial'?.77:1)*(window.rewardDucking??1);
   song.volume=level?Math.max(0,Math.min(1,song.volume+(gain-song.volume)*(1-Math.exp(-dt*18)))):0
  }
 }
 function phase(v,fallback){
  if(v!==style||!song||song.paused||song.readyState<2)return fallback;
  return song.currentTime
 }
 return {start,trial,stop,tick,phase,get background(){return 1-.98*blend}}
})();
