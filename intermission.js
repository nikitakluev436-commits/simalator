// Independent causes may overlap, e.g. an ad while the page is hidden.
window.Intermission=(()=>{
 const sources=new Set(),readers=[],muted=new Map();
 let context=null,audio=()=>null,release=()=>{};
 function gate(){
  if(sources.size){
   for(const read of readers)for(const a of read()){
    if(!a||muted.has(a))continue;
    muted.set(a,a.muted);a.muted=true
   }
   const AC=audio();if(AC?.state==='running'){
    context=AC;context.suspend().catch(console.warn)
   }
  }else{
   for(const [a,old] of muted)a.muted=old;
   muted.clear();
   if(context){context.resume().catch(console.warn);context=null}
  }
 }
 function set(key,hold){
  const was=sources.size;
  if(hold)sources.add(key);else sources.delete(key);
  if(!was&&sources.size)release();
  gate()
 }
 document.addEventListener('visibilitychange',()=>set('page',document.hidden));
 window.addEventListener('pagehide',()=>set('history',true));
 window.addEventListener('pageshow',()=>set('history',false));
 if(document.hidden)sources.add('page');
 return {set,gate,bind(a,r){audio=a;release=r;gate()},watch(read){readers.push(read);gate()},get held(){return sources.size>0}}
})();
