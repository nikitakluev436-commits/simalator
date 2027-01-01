(()=>{
const $=id=>document.getElementById(id);
// Bounds of each drawing on the original 1254 px transparent sheet.
// The rows aren't uniform. Keep the alpha padding inside the icon box.
const uiBounds=[
 [45,67,318,333],[345,49,622,333],[638,66,908,335],[938,64,1219,340],
 [17,347,327,653],[348,350,602,651],[636,383,907,632],[925,390,1238,631],
 [32,684,326,936],[343,668,621,939],[645,646,892,944],[948,669,1211,923],
 [24,959,323,1207],[334,955,605,1225],[635,960,912,1217],[927,930,1235,1230]
];
const drawings=uiBounds.map(([left,top,right,bottom])=>{
 const w=right-left+4,h=bottom-top+4,unit=96/Math.max(w,h);
 const pct=x=>x.toFixed(5)+'%';
 return `<i class="bu" aria-hidden="true" style="--iw:${pct(w*unit)};--ih:${pct(h*unit)};--sheet:${pct(125400/w)} ${pct(125400/h)};--origin:${pct((left-2)*100/(1254-w))} ${pct((top-2)*100/(1254-h))}"></i>`
});
const ui=i=>drawings[i]||'';
const read=k=>{try{return localStorage.getItem('harbor.'+k)}catch{}},write=(k,v)=>{try{localStorage.setItem('harbor.'+k,v)}catch{}};
// The season loader can import v1 if v2 is missing. Remove both, but keep
// audio, graphics, game mode and any other projects sharing this origin.
const progressKeys=[
 'ptg','port-log-v1','archipelago.career.2','fleet.v1','ptg_lobby_daily_v1',
 'ptg_season_treasure_tide_v1','ptg_season_treasure_tide_v2','harbor.plunder.v1'
];
function clearProgress(){
 const store=window.localStorage;
 const saved=progressKeys.map(key=>[key,store.getItem(key)]).filter(([,value])=>value!==null);
 try{
  for(const [key] of saved)store.removeItem(key);
 }catch(error){
  for(const [key,value] of saved){
   try{if(store.getItem(key)===null)store.setItem(key,value)}catch{}
  }
  throw error
 }
}
// Plunder always creates this save on startup. Delete it last so another
// open tab reloads only after the rest of the profile has been cleared.
window.addEventListener('storage',e=>{
 if(e.key==='harbor.plunder.v1'&&e.newValue===null&&e.storageArea===window.localStorage)location.reload()
});
function confirmProgressReset(){
 if($('resetDialog'))return;
 const dialog=document.createElement('dialog');
 dialog.id='resetDialog';
 dialog.setAttribute('aria-labelledby','resetTitle');
 dialog.setAttribute('aria-describedby','resetDetails resetWarning');
 dialog.innerHTML=`
  <h2 id="resetTitle">Обнулить прогресс?</h2>
  <p id="resetDetails">В этом браузере ты потеряешь все жетоны, монеты, открытые предметы, достижения и статистику. Задания и боевой пропуск начнутся заново.</p>
  <p id="resetWarning">Настройки сохранятся. <strong>Отменить сброс нельзя.</strong></p>
  <p id="resetError" role="alert" hidden></p>
  <div><button type="button" id="resetCancel" autofocus>Отмена</button>
  <button type="button" id="resetConfirm" disabled>Да, обнулить</button></div>`;
 document.body.appendChild(dialog);
 const cancel=$('resetCancel'),confirm=$('resetConfirm');
 // Don't let a double tap on the settings button also confirm deletion.
 const arm=setTimeout(()=>{confirm.disabled=false},800);
 dialog.onclose=()=>{clearTimeout(arm);dialog.remove()};
 dialog.onkeydown=e=>e.stopPropagation();
 cancel.onclick=()=>dialog.close();
 confirm.onclick=()=>{
  if(!dialog.open||confirm.disabled)return;
  confirm.disabled=true;
  try{clearProgress()}catch{
   const error=$('resetError');
   error.textContent='Не удалось обнулить прогресс. Проверь доступ к хранилищу браузера и попробуй ещё раз.';
   error.hidden=false;confirm.disabled=false;cancel.focus();return
  }
  cancel.disabled=true;
  confirm.textContent='Готово!';
  location.reload()
 };
 dialog.showModal()
}
window.bayIcon=ui;
$('port').innerHTML=`<div id="sea"></div><div id="hero"></div>
<div id="bar"><button id="profile"><span id="face"></span><span>Капитан<small id="lobbyLevel"></small><progress id="pXP" max="350"></progress></span></button>
<button id="path" aria-label="Жетоны и путь капитана">${ui(5)}<b></b></button><button id="lobbyCoinShop">${ui(6)}<b id="lobbyCoins"></b></button><button id="lobbySettings" aria-label="Настройки">${ui(3)}</button></div>
<div id="rail">${['lobbyShop','locker','lobbyQuests'].map((id,i)=>'<button id="'+id+'">'+ui(i)+['Магазин','Гардероб','Задания'][i]+'</button>').join('')}</div>
<button id="legend">${ui(5)}<span>Найди пиратский жетон!</span></button>
<button id="lobbyDaily" title="Сундук дня" aria-label="Сундук дня">${ui(8)}</button>
<button id="lobbyPassTeaser"></button>
<div id="launch"><button id="surfBuild" title="Свободный поиск с высадкой у рынка"><strong>3.0</strong> СОЛНЕЧНЫЙ ПИРС <small>Свободный поиск ↗</small></button><button id="mode"></button><button id="lobbyPlay">ИГРАТЬ <b>▸</b></button></div>
<dialog id="modes"><button id="exitMode" aria-label="Закрыть">×</button><h2>Выбери режим</h2><div>
<button id="go"><i></i>Свободный поиск<small>Исследуй остров и ищи жетон в своём темпе</small></button>
<button id="goComp"><i></i>Королевская битва<small>Останься последним среди 150 соперников · Локальная игра</small></button></div></dialog>`;
window.refreshBay=()=>{
 const lv=seasonLevel(),{xp,ready}=passState(),o=Fleet.item(ready||Math.min(lv+1,40));
 $('path').lastChild.textContent=islandStats.wins;$('pXP').value=lv===40?350:xp;
 $('face').innerHTML=crewPortrait().includes('captain')?Fleet.icon(Fleet.current(0)):crewPortrait();
 window.Market?.refresh();
 $('lobbyPassTeaser').innerHTML=Fleet.icon(o)+'<span>Боевой пропуск · '+lv+'<small>'+(ready?'Забрать · ':lv===40?'Сезон завершён':'Далее · ')+(lv===40&&!ready?'':o.name)+'</small><progress max="350" value="'+(lv===40?350:xp)+'"></progress></span>';
 try{$('lobbyDaily').classList.toggle('taken',window.Plunder?.chestTaken()??(JSON.parse(localStorage.ptg_lobby_daily_v1||'{}').day===new Date().toLocaleDateString('en-CA')))}catch{}
};
let music=read('music')!=='0';window.mutedFX=read('fx')==='0';
// Two audio elements overlap at the loop boundary. Each scene starts at zero.
const tracks=[new Audio(),new Audio()];
window.Intermission?.watch(()=>tracks);

const overlap=a=>Math.min(8.5,a.duration*.12);
let level=Number(read('matchVolume')??22),active=0,crossing=false,starting=false,joining=false,blocked=false,failed=false,lastTime=0;
if(!Number.isFinite(level))level=22;
level=Math.max(0,Math.min(100,level));
for(const a of tracks){a.loop=true;a.preload='auto';a.volume=0;a.src='sfx/music.mp3'}
function applyMusicVolume(){
 const a=tracks[active],b=tracks[1-active],v=music ? .40*level/100*(window.DanceRadio?.background??1)*(window.rewardDucking??1) : 0;
 if(!crossing){a.volume=v;b.volume=0;return}
 const f=Math.max(0,Math.min(1,(a.currentTime-(a.duration-overlap(a)))/overlap(a)));
 a.volume=v*Math.cos(f*Math.PI/2);b.volume=v*Math.sin(f*Math.PI/2)
}
function suspend(){
 for(const a of tracks)if(!a.paused)a.pause();
 crossing=false;joining=false;applyMusicVolume()
}
let scene='port',epoch=0,lobby='sfx/music.mp3',song=0;
function switchTrack(next,src){
 ++epoch;scene=next;suspend();active=lastTime=0;failed=blocked=starting=false;
 for(const a of tracks){a.volume=0;if(src&&a.getAttribute('src')!==src){a.src=src;a.load()}a.currentTime=0}
 tickTrack()
}
function tickTrack(){
 window.DanceRadio?.tick(music?level:0);
 const gen=epoch;if(scene==='result'||!music||!level){suspend();return}
 const a=tracks[active],b=tracks[1-active];
 if(a.paused&&!starting&&!blocked&&!failed){
  starting=true;a.play().catch(e=>{if(gen!==epoch)return;if(e.name==='NotAllowedError')blocked=true;else if(e.name!=='AbortError')failed=true}).finally(()=>{if(gen===epoch)starting=false})
 }
 if(!a.paused&&Number.isFinite(a.duration)&&a.duration>3){
  const remain=a.duration-a.currentTime;
  if(remain<overlap(a)&&!crossing&&!joining){
   joining=true;try{b.currentTime=0}catch{}
   b.play().then(()=>{if(gen!==epoch)return;if(music&&level)crossing=true;else b.pause()}).catch(()=>{}).finally(()=>{if(gen===epoch)joining=false})
  }
  if(crossing&&(remain<.1||a.currentTime+0.2<lastTime)){
   a.pause();active=1-active;crossing=false;lastTime=b.currentTime;try{a.currentTime=0}catch{}
  }
  lastTime=tracks[active].currentTime;
 }
 applyMusicVolume()
}
window.MatchMusic={tick:tickTrack,reset(){switchTrack('result')},
 begin(){switchTrack('match','sfx/match'+(song++%2)+'.mp3')},
 port(){if(scene!=='port')switchTrack('port',lobby)},
 select(src){if(lobby===src)return;lobby=src;if(scene==='port')switchTrack('port',src)}
};
window.sfxLevel=Math.min(100,Math.max(0,Number(read('fxPercent')??65)))/100;
for(const evt of ['pointerdown','keydown'])document.addEventListener(evt,e=>{if(e.isTrusted){blocked=false;tickTrack()}},true);
window.softMenuTone=(start,end,len,gain)=>{
 if(window.mutedFX)return;
 const c=ac(),vol=gain*(window.Resonance?.fx??.86);
 if(!c||c.state!=='running'||vol<.0002)return;
 const a=c.createOscillator(),g=c.createGain(),t=c.currentTime;
 a.frequency.value=start;a.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 a.connect(g);g.connect(c.destination);a.onended=()=>{a.disconnect();g.disconnect()};a.start(t);a.stop(t+len+.01)
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||!e.isTrusted||b.id==='sound-test'||b.id==='fxOpt')return;
 if(b.closest('#claim,#wear,#lobbyDaily,#buyPick,#takeAll'))window.Resonance?.play('claim',.39);
 else window.softMenuTone?.(540,540,.09,.014)
},true);
document.addEventListener('DOMContentLoaded',()=>{
 $('locker').onclick=()=>Fleet.wardrobe();$('path').onclick=()=>Fleet.wardrobe(Array.from({length:6},(_,i)=>Fleet.trophy(i)).find(j=>!Fleet.owned(j))||Fleet.trophy(5),true);
 $('mode').onclick=()=>$('modes').showModal();$('exitMode').onclick=()=>$('modes').close();
 for(let id of ['go','goComp']){const btn=$(id),fn=btn.onclick;btn.onclick=()=>{fn();write('mode',id);$('mode').innerHTML=ui(id==='go'?10:9)+(id==='go'?'Свободный поиск':'Королевская битва')+'<b>⌃</b>';$('modes').close()}}
 $(read('mode')==='go'?'go':'goComp').click();
 const settings=$('lobbySettings').onclick;
 $('lobbySettings').onclick=()=>{
  settings();
  $('lobbyInfo').querySelector('h2').textContent='Настройки';
  const el=$('lobbyInfo').querySelector('.lobby-info-body');
  el.insertAdjacentHTML('afterbegin',`
   <button id="musicOpt"></button> <button id="fxOpt"></button>
   <p><label>Громкость эффектов <input type="range" min="0" max="100" id="fxSlider"> <output id="fxValue"></output></label></p>
   <p><label>Громкость музыки <input type="range" min="0" max="100" id="matchVolume"> <output id="matchPercent"></output></label></p>
   <div id="resonance-controls" role="group" aria-label="Звук игры"></div>
   <p><button id="navPanel" type="button">Штурман и эффекты</button></p><p><label>Графика <select id="qualityOpt" disabled><option value="low">Эконом</option></select></label></p>`);
  el.insertAdjacentHTML('beforeend',`
   <div class="resetRow"><button id="resetProgress" type="button" aria-haspopup="dialog">
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
     <path d="M3 4v6h6M3.4 10a9 9 0 1 1 1.2 7"/>
    </svg>Обнулить прогресс</button></div>`);
  window.Resonance?.panel(el);
  $('navPanel').onclick=()=>window.TSMeridian?.settings();
  $('resetProgress').onclick=confirmProgressReset;
  const effects=$('fxSlider');effects.value=Math.round(window.sfxLevel*100);$('fxValue').textContent=effects.value+'%';
  effects.oninput=()=>{window.sfxLevel=effects.value/100;write('fxPercent',effects.value);$('fxValue').textContent=effects.value+'%'};
  const slider=$('matchVolume');
  slider.value=level;
  slider.oninput=()=>{level=Number(slider.value);applyMusicVolume();write('matchVolume',level);$('matchPercent').textContent=level+'%'};
  $('matchPercent').textContent=level+'%';
  $('qualityOpt').value=window.gameQuality?.()||'auto';
  $('qualityOpt').onchange=e=>window.setGameQuality?.(e.target.value);
  function sync(){$('musicOpt').textContent='Музыка '+(music?'вкл':'выкл');$('fxOpt').textContent='Звуки '+(mutedFX?'выкл':'вкл')}
  sync();
  $('musicOpt').onclick=()=>{music=!music;write('music',+music);sync()};
  $('fxOpt').onclick=()=>{window.mutedFX=!mutedFX;write('fx',+!mutedFX);sync();
   if(mutedFX)window.Resonance?.stop();else{window.Resonance?.unlock();window.Resonance?.play('ui',.59)}
   const sample=$('sound-test');if(sample)sample.textContent='▶  Слушать'}
 };
 $('port').onpointermove=e=>$('sea').style.setProperty('--offset',(e.clientX/innerWidth-.5)*12+'px')
})
})();
