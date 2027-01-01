const SoundSlots=(()=>{
 function once(n,volume=.65,fallback=null,position=null){
  window.Resonance?.play(n,volume,{fallback,pos:position})
 }
 function world(n,pos,vol=.65,old){
  WorldAudio.play(n,pos,vol,old?()=>WorldAudio.play(old,pos,vol):null)
 }
 let wasMuted=false;
 function tick(){
  window.MatchMusic?.tick();
  const r=window.Resonance;if(!r)return;
  const muted=!!(document.hidden||window.mutedFX);
  if(muted){if(!wasMuted)r.stop();wasMuted=true;return}
  wasMuted=false;
  const live=!paused&&!Battle.ended&&!Battle.watching&&document.getElementById('start').classList.contains('hide')&&document.getElementById('shop').classList.contains('hide');
  r.tick(live);
  if(!live)return;
  const car=Rally.active,boat=Travel.mount?.type==='boat',c=Math.min(1,Math.abs(Rally.speed)/57),b=Math.min(1,Travel.boatSpeed/76);
  r.loop('car_engine_loop',car,.16+.14*c,.72+.85*c);
  r.loop('car_drift_loop',car&&Rally.sliding,.162,.89+.24*c);
  r.loop('boat_engine_loop',boat,.16+.17*b,.72+.78*b);
  r.loop('boat_wake_loop',boat&&b>.09||car&&Rally.wet>.22&&c>.08,boat?.054+.084*b:.11*c,.87+.28*(boat?b:c));
  const hot=typeof Caldera!=='undefined'?Caldera.heat:0;
  r.loop('lava_loop',hot>.003,hot);
  const v=Math.min(1,(Math.abs(vy)+Math.hypot(hvx,hvz))/47);
  r.loop('glider_wind_loop',!!(glide||skyd||riding||zip),riding?.06:.056+.104*v,glide?.79+.37*v:.96+.3*v);
  const moving=k.KeyW||k.KeyS||k.KeyA||k.KeyD||k.ArrowUp||k.ArrowDown||k.ArrowLeft||k.ArrowRight||Math.hypot(jx,jz)>.1;
  r.loop('swim_loop',Travel.swim&&!boat&&!car,moving?.074:.034,moving?1.07:.82)
 }
 return {once,world,tick,stop(){window.Resonance?.stop()}}
})();
