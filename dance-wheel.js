// Port and island share the actual locker entries. No shadow inventory.
const DanceDeck=(()=>{
 const by=id=>document.getElementById(id),TAU=Math.PI*2;
 const sequence=[4,1,7,5,8,6,9,11,0,10,2,12,3,13,14,15];
 let current=null,context='',panel,disc,inspector,home,quick,note,noticeTimer,lastHP=0;
 let opened=false,pending=false,hold=0,keyHeld=false,page=0,hover=-1,basis='',index=[],pointer,oldFocus;
 let travelX=0,travelY=0,blockClick=0,lastPage=-1e5,pressed=null;
 const poses=[
  [31,14,29,41,14,29,7,37,52,25,48,10,20,50,11,64,43,52,51,67],
  [32,15,32,43,12,38,37,33,52,37,27,30,22,53,14,65,44,46,55,45],
  [35,15,29,41,18,31,33,38,49,33,36,23,14,52,9,66,43,49,36,65],
  [32,15,32,41,16,22,7,6,48,22,56,5,17,54,6,46,46,54,56,45],
  [36,13,30,40,14,31,10,44,51,36,56,22,11,43,18,55,42,50,35,65],
  [31,15,33,41,15,18,6,26,48,34,57,22,22,54,12,65,46,53,53,64],
  [32,14,32,40,16,20,6,11,48,20,57,10,18,49,7,58,46,49,57,58],
  [30,15,33,43,11,25,11,39,51,27,51,12,22,53,24,65,45,53,45,66],
  [35,15,29,42,14,37,25,41,49,18,56,5,18,52,10,65,44,54,40,65],
  [40,14,30,42,17,36,10,45,55,26,40,18,17,53,7,64,42,55,51,65],
  [25,18,31,43,12,30,6,16,44,26,50,11,24,54,24,66,45,39,58,29],
  [30,18,34,43,13,25,9,11,45,9,33,4,21,53,28,65,46,51,53,61],
  [32,22,29,50,15,44,34,38,48,43,27,35,16,54,25,66,45,49,59,47],
  [27,16,30,43,10,35,14,19,43,30,58,24,20,52,13,65,47,50,53,61],
  [39,15,29,42,17,29,5,19,52,33,59,45,15,42,5,34,32,54,33,66],
  [30,16,34,42,13,20,21,6,51,24,46,9,23,53,13,47,46,51,55,62]
 ];
 const lock='<svg viewBox="0 0 30 34" fill="none" aria-hidden="true"><path d="M7 15V10a8 8 0 1 1 16 0v5" stroke="#f9fbff" stroke-width="4"/><rect x="1" y="13" width="28" height="20" rx="6" fill="#ffdd63"/><path d="M15 20v6" stroke="#43255d" stroke-width="4" stroke-linecap="round"/></svg>';
 function figure(v){
  const [x,y,h,k,l,m,n,o,p,q,r,s,a,b,c,d,e,f,g,i]=poses[v],sx=(x*2+h)/3,sy=y+11;
  const leg='M'+c+' '+d+'L'+a+' '+b+' '+(h-3)+' '+k+'M'+(h+3)+' '+k+'L'+e+' '+f+' '+g+' '+i;
  const arm='M'+n+' '+o+'L'+l+' '+m+' '+(sx-5)+' '+sy+'H'+(sx+5)+'L'+p+' '+q+' '+r+' '+s;
  return '<svg class="df" viewBox="-2 -1 68 74" aria-hidden="true" fill="currentColor"><g stroke="currentColor" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="'+leg+'"/><path d="M'+c+' '+d+'l-5 1M'+g+' '+i+'l5 1"/><path d="'+arm+'"/><path d="M'+sx+' '+sy+'L'+h+' '+k+'" stroke-width="14"/></g><g transform="translate('+x+' '+y+')"><circle r="8.5"/><path d="M-7 -4Q-18 -12 -19 -3L-9 -1 -18 4 -6 2"/><path d="M-8 -3L8 -5" stroke="var(--band,#116ab5)" stroke-width="2.6"/></g></svg>'
 }
 const hex=v=>'#'+DanceMotion.colors[v].toString(16).padStart(6,'0');
 function art(o){return '<span class="beatArt" style="--art-tone:'+hex(o.v)+'">'+figure(o.v)+'</span>'}
 const owned=o=>!!o&&!!window.Plunder?.owned(o.id);
 const inPort=()=>!by('start').classList.contains('hide');
 function canPlay(place){
  if(globalThis.Elixirs?.drinking||!window.Plunder||document.hidden||!Fleet.overlay.hidden||window.Raid?.busy||(typeof PrizeShow!=='undefined'&&PrizeShow.active)||window.Showcase?.busy||by('matchQueue')||by('modes')?.open||by('resetDialog')?.open)return false;
  if(place==='port')return inPort()&&(!by('bootScreen')||by('bootScreen').classList.contains('done'))&&!by('lobbyInfo')?.offsetWidth&&!by('seasonPanel')?.offsetWidth&&!startingGame;
  return !inPort()&&!paused&&!Battle.ended&&!Battle.watching&&!playerRespawning&&hp>0&&!riding&&!skyd&&!glide&&!inCan&&!zip&&!Pilot.active&&!Travel.mount&&!Travel.swim&&!Travel.slide&&!Travel.climbing&&!Mayhem.riding&&!build&&!RL&&!adsIn&&!lmb&&!(swing>0)&&!by('mm').classList.contains('big')&&Math.abs(vy)<1.01
 }
 const place=()=>inPort()?'port':'match';
 function tell(text,closed=false){
  clearTimeout(noticeTimer);note.textContent=text;note.classList.toggle('locked',closed);note.hidden=false;
  noticeTimer=setTimeout(()=>note.hidden=true,closed?2250:1500)
 }
 function stop(){
  if(current){globalThis.DanceRadio?.stop();current=null;context='';home?.classList.remove('performing');quick?.classList.remove('performing');note.hidden=true}
 }
 function play(o,where){
  if(!o||!canPlay(where))return;
  if(!owned(o)){globalThis.Resonance?.play('empty',.38);tell('Под замком  ·  «'+o.name+'»  ·  Танцы и музыка',true);return}
  if(current===o&&context===where){stop();return}
  current=o;context=where;globalThis.DanceRadio?.start(o.v,where);lastHP=hp+Survival.shield;
  if(where==='match'){drag=null;adsIn=lmb=0}
  (where==='port'?home:quick).classList.add('performing');
  tell(o.name+'   •   B — стоп')
 }
 function shortcut(){
  if(current)return stop();
  const o=Fleet.current(7);
  play(owned(o)?o:index.find(owned),place())
 }
 function match(movement){
  if(!current||context!=='match')return -1;
  const health=hp+Survival.shield;
  if(!canPlay('match')||health<lastHP||movement>.08||jb>0||prog>0||Math.abs(jx)+Math.abs(jz)>.13||bS||bJ||eP||k.KeyW||k.KeyS||k.KeyA||k.KeyD||k.Space){stop();return -1}
  lastHP=health;return current.v
 }
 function port(){
  if(!current||context!=='port')return -1;
  if(!canPlay('port')){stop();return -1}
  return current.v
 }
 function polar(r,a){return [300+Math.sin(a)*r,300-Math.cos(a)*r].join(' ')}
 function slice(i){
  const a=TAU*i/8,b=a-Math.PI/8+.013,c=a+Math.PI/8-.013;
  return 'M'+polar(288,b)+'A288 288 0 0 1 '+polar(288,c)+'L'+polar(143,c-.009)+'A143 143 0 0 0 '+polar(143,b+.009)+'Z'
 }
 const at=i=>i<0?null:index[page*8+i];
 function layout(){
  hover=-1;
  const equipped=Fleet.current(7)?.id??index[0].id;
  let bg='<svg class="beatDial" viewBox="0 0 600 600" aria-hidden="true"><defs>';
  for(const [name,a,b] of [['open','#1679c6','#134682'],['lock','#264675','#172e54'],['gold','#fff88c','#ffae18'],['ice','#67f4ff','#188bdf']])
   bg+='<radialGradient id="beat'+name+'" cx=".45" cy="0" r="1.1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></radialGradient>';
  bg+='</defs><circle cx="300" cy="300" r="295" fill="#061937" stroke="#4bdfff" stroke-width="3"/><circle cx="300" cy="300" r="299" fill="none" stroke="#bbf8ff" stroke-opacity=".65" stroke-width="2" stroke-dasharray="2 12.68"/>';
  let body='';
  for(let i=0;i<8;i++){
   const angle=i*TAU/8,o=at(i),yes=owned(o),fav=equipped===o.id,cl='beatPart '+(yes?'ready':'sealed');
   bg+='<path class="'+cl+'" d="'+slice(i)+'"/>';
   const left=50+35.3*Math.sin(angle),top=50-35.3*Math.cos(angle);
   body+='<button type="button" tabindex="-1" data-seat="'+i+'" class="beatSeat '+(yes?'':'sealed')+'" style="left:'+left+'%;top:'+top+'%;--tint:'+hex(o.v)+'" aria-label="'+(i+1)+' · '+o.name+(yes?'':' · Заблокировано')+'" aria-disabled="'+!yes+'">'+figure(o.v)+'<i>'+(i+1)+'</i>'+(yes?fav?'<b>★</b>':'':'<em>'+lock+'</em>')+'</button>'
  }
  disc.innerHTML=bg+'</svg>'+body+'<section id="beatHub" aria-live="polite"></section><i id="beatPointer" hidden></i>';
  inspector=by('beatHub');updateText();by('beatPage').textContent=(page+1)+' / 2';
  travelX=travelY=0;pointer=by('beatPointer');disc.dataset.page=page
 }
 function updateText(){
  const o=at(hover),unlocked=owned(o);
  inspector.className=!o?'':unlocked?'ok':'denied';
  const hint=!o?'Выбери танец':!unlocked?'Под замком':current===o?'Стоп':keyHeld?'Отпусти B':'Выбрать';
  const tag=!o?'ТАНЦЫ':o.name;
  const line=!o?index.filter(owned).length+' из 16 открыто':unlocked?'Танцы':'Танцы и музыка';
  inspector.innerHTML='<small>'+line+'</small><strong>'+tag+'</strong><span>'+hint+'</span>'
 }
 function select(i){
  if(i===hover)return;
  disc.querySelectorAll('.beatPart,.beatSeat').forEach((el,j)=>el.classList.toggle('hot',j%8===i));
  hover=i;updateText()
 }
 function turn(n){page=(page+n+2)%2;layout()}
 function point(e){
  const rect=disc.getBoundingClientRect(),radius=rect.width/2;
  let x=e.clientX-rect.left-radius,y=e.clientY-rect.top-radius;
  if(document.pointerLockElement&&e.type==='pointermove'){
   x=travelX+e.movementX*1.48;y=travelY+e.movementY*1.48
  }
  const d=Math.hypot(x,y),cap=Math.min(1,radius*.85/Math.max(1,d));
  travelX=x*cap;travelY=y*cap;
  const neutral=d<radius*(document.pointerLockElement ? .12 : .455);
  const i=neutral||(!keyHeld&&!document.pointerLockElement&&d>radius*1.025)?-1:Math.round(Math.atan2(x,-y)*8/TAU+8)%8;
  select(i);pointer.style.transform='translate3d('+travelX+'px,'+travelY+'px,0)';
  pointer.hidden=!document.pointerLockElement||neutral
 }
 function capture(e){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
 function clean(){
  home?.classList.remove('winding');quick?.classList.remove('winding');
  clearTimeout(hold);keyHeld=pending=false;hold=0;pressed=null;
  if(!opened)return;
  opened=false;panel.hidden=true;document.body.classList.remove('choosingBeat');
  if(oldFocus?.isConnected)oldFocus.focus?.({preventScroll:true});oldFocus=null
 }
 function choose(i){const choice=at(i),where=basis;clean();if(choice)play(choice,where)}
 function open(held=false){
  const where=place();
  if(!canPlay(where)){clean();return}
  home.classList.remove('winding');quick.classList.remove('winding');
  pending=false;keyHeld=held;opened=true;globalThis.Resonance?.play('swing',.45);basis=where;
  if(where==='match'){drag=null;lmb=adsIn=0}
  if(!index.slice(page*8,page*8+8).some(owned))page=0;
  oldFocus=document.activeElement;panel.hidden=false;note.hidden=true;
  document.body.classList.add('choosingBeat');
  layout();panel.focus({preventScroll:true});guard()
 }
 function guard(){
  if(!opened)return;
  if(!canPlay(basis)){clean();return}
  requestAnimationFrame(guard)
 }
 function reset(){clean();stop();if(note)note.hidden=true}
 function keys(e){
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable)return;
  if(e.code==='KeyB'){
   if(!opened&&!pending&&!current&&!canPlay(place()))return;
   capture(e);if(e.repeat||pending||keyHeld)return;
   if(opened){clean();return}
   (inPort()?home:quick).classList.add("winding");pending=true;hold=setTimeout(()=>{if(pending){pending=false;open(true)}},145);
   return
  }
  if(opened||pending){
   if(e.code==='Escape'){capture(e);clean();return}
   if(pending&&/^(Digit[1-8]|Arrow|Page)/.test(e.code)){clearTimeout(hold);open(true)}
   if(opened){
    capture(e);
    if(/^Digit[1-8]$/.test(e.code)){select(+e.code.at(-1)-1);return}
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){select(hover<0?0:(hover+(e.code==='ArrowLeft'?7:1))%8);return}
    if(['PageDown','PageUp','ArrowUp','ArrowDown','Tab'].includes(e.code)){if(!e.repeat)turn(1);return}
    if(e.code==='Enter'||e.code==='Space')choose(hover);
    return
   }
   clean()
  }
  if(current&&(e.code==='Escape'||context==='match'&&/^(Key[WASDFEQRTXZCVY]|Space|Digit|Shift|Control|Arrow)/.test(e.code)))stop()
 }
 function release(e){
  if(e.code!=='KeyB'||(!pending&&!keyHeld))return;
  capture(e);
  if(pending){clean();shortcut()}else if(opened)choose(hover);else clean()
 }
 function button(){
  if(opened){clean();return}
  if(!inPort()&&!paused&&!canPlay('match')){
   if(!Battle.ended&&!Battle.watching)tell('Встань на землю и закончи действие');
   return
  }
  open(false)
 }
 function setup(){
  index=sequence.map(v=>Fleet.list.find(o=>o.cat===7&&o.v===v));
  const trigger='<span>'+figure(8)+'</span><span class="danceWords"><strong>Танцы</strong><small>Зажми <kbd>B</kbd></small></span>';
  home=document.createElement('button');home.id='beatHome';home.type='button';by('port').append(home);
  quick=by('dance');
  for(const el of [home,quick]){
   el.innerHTML=trigger;el.title='Удерживай B для выбора танца';el.setAttribute('aria-label','Танцы · Зажми B или нажми эту кнопку');
   el.setAttribute('aria-haspopup','dialog');el.onclick=button
  }
  note=document.createElement('div');note.id='beatNotice';note.hidden=true;note.setAttribute('role','status');document.body.append(note);
  panel=document.createElement('div');panel.id='beatOverlay';panel.hidden=true;panel.tabIndex=-1;
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Выбери танец');
  panel.innerHTML='<div class="beatWrap"><div id="beatCircle"></div><button type="button" id="beatClose" aria-label="Закрыть">×</button><div class="beatPages"><button type="button" id="beatPrev" aria-label="Назад">‹</button><b id="beatPage"></b><button type="button" id="beatNext" aria-label="Далее">›</button></div><p class="beatHelp">Колесо мыши — листать　·　Esc — закрыть</p></div>';
  document.body.append(panel);disc=by('beatCircle');
  const listen=(event,cb)=>window.addEventListener(event,cb,{capture:true,passive:false});
  listen('keydown',keys);listen('keyup',release);
  listen('wheel',e=>{
   if(!opened)return;capture(e);
   if(Math.abs(e.deltaY)>0&&performance.now()-lastPage>235){lastPage=performance.now();turn(Math.sign(e.deltaY))}
  });
  listen('pointermove',e=>{if(opened){capture(e);point(e)}});
  function special(target){
   if(target?.id==='beatClose'){clean();return true}
   if(target?.id==='beatNext'||target?.id==='beatPrev'){pressed=null;turn(1);return true}
   return false
  }
  listen('pointerdown',e=>{
   if(!opened){
    if(current&&context==='match'&&e.target!==quick&&!quick.contains(e.target))stop();
    return
   }
   capture(e);pressed=e.pointerId;blockClick=performance.now()+390;
   if(e.button===2){clean();return}
   if(!document.pointerLockElement&&!special(e.target.closest?.('button')))point(e)
  });
  listen('pointerup',e=>{
   if(!opened||e.pointerId!==pressed)return;
   capture(e);pressed=null;blockClick=performance.now()+320;
   if(!document.pointerLockElement)point(e);
   choose(hover)
  });
  listen('pointercancel',()=>{pressed=null;if(opened)clean()});
  for(const name of ['click','mousedown','mouseup','contextmenu'])listen(name,e=>{
   if(opened||performance.now()<blockClick&&name==='click'&&(e.target===cv||panel.contains(e.target)||e.target===document.body)){
    capture(e);
    if(opened&&name==='click'&&e.detail===0){
     const btn=e.target.closest?.('button');
     if(!special(btn)&&btn?.dataset.seat!=null)choose(+btn.dataset.seat)
    }
   }
  });
  listen('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  document.addEventListener('pointerlockchange',()=>{if(opened)clean()});
  new MutationObserver(()=>{
   if(!inPort()&&context==='port'||inPort()&&context==='match'||opened&&basis!==place())reset()
  }).observe(by('start'),{attributes:true,attributeFilter:['class']})
 }
 return {match,port,setup,art,reset,stop,get active(){return current},get opened(){return opened}}
})();
