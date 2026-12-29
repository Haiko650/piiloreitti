/* Optional CrazyGames SDK v3 integration. Basic Launch is entirely offline.
   Only the explicit --full package includes the SDK and enables this adapter. */
(function(root){
'use strict';
function create({clock=()=>Date.now(),pause=()=>{},lock=()=>{},timeout=120000}={}){
 let sdk=null,active=false,busy=false,disabled=false,started=0,played=0,until=0;
 function playing(on){
  on=!!on&&!busy;
  if(on===active)return;
  active=on;
  if(on)started=clock();else played+=Math.max(0,clock()-started);
  try{sdk?.game?.[on?'gameplayStart':'gameplayStop']()}catch{}
 }
 async function connect(api,enabled=false){
  if(!enabled||!api||sdk)return false;
  try{
   await api.init();
   if(api.environment!=='crazygames'||typeof api.ad?.requestAd!=='function')return false;
   if(await api.ad.hasAdblock?.())return false;
   sdk=api;
   if(active)sdk.game?.gameplayStart();
   return true;
  }catch{sdk=null;return false}
 }
 function ready(){return !!sdk&&!busy&&!disabled&&clock()>=until}
 function between(n){
  return n>=5&&n%5===0&&played>=240000&&ready();
 }
 function request(kind){
  if(!ready()||active||!['midgame','rewarded'].includes(kind))return Promise.resolve(false);
  busy=true;
  lock(true);
  return new Promise(resolve=>{
   let settled=false,showing=false;
   const watchdog=setTimeout(()=>end(false,{code:'timeout'}),timeout);
   function end(ok,error){
    if(settled)return;
    settled=true;clearTimeout(watchdog);
    if(error?.code==='adsDisabled'||error?.code==='adblock'||error?.code==='timeout')disabled=true;
    until=clock()+(ok||showing?180000:60000);
    if(showing)pause(false);
    busy=false;lock(false);
    resolve(ok);
   }
   const callbacks={
    adStarted(){if(!settled&&!showing){showing=true;pause(true)}},
    adFinished(){end(true)},
    adError(error){end(false,error)}
   };
   try{sdk.ad.requestAd(kind,callbacks)?.catch?.(callbacks.adError)}
   catch(error){callbacks.adError(error)}
  });
 }
 return {playing,ready,between,connect,request};
}
if(root)root.PathleAds={create};else module.exports={create};
})(typeof window==='undefined'?null:window);
