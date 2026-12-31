/* Haiko’s Path of Pearls 3.5.0 • Local soundtrack and Haiko B.
   This manifest is also used by the package builder. Times are in seconds. */
(function(root){
'use strict';
const themes=['reef','islands','deep'];
const files=Object.fromEntries(['fx35','sea',...themes,'vault','space'].map(k=>[k,'shore/audio/'+k+'.mp3']));
const cues={
 swim0:[0.115,0.69579],
 swim1:[0.88079,0.79758],
 swim2:[1.74838,0.79169],
 swim3:[2.61006,0.9101],
 key:[3.59017,1.1774],
 tide:[4.83756,1.9931],
 warp:[6.90067,2.09654],
 gate:[9.06721,1.03733],
 flow:[10.17454,1.48452],
 bad:[11.72906,0.82],
 coins:[12.61906,1.45727],
 chest:[14.14633,2.30798],
 gold:[16.52431,2.43085],
 pearl0:[19.02517,1.18031],
 pearl1:[20.27548,1.05027],
 pearl2:[21.39575,0.86794],
 pearl3:[22.33369,0.95458],
 pearl4:[23.35827,0.97623],
 bhi:[24.4045,1.37367],
 bfind:[25.84817,1.67246],
 bmiss:[27.59063,1.75883],
 bride:[29.41946,0.87708],
 bwin:[30.36654,1.83098],
 blaugh:[32.26752,1.90717]
};
const voices=new Set(['bhi','bfind','bmiss','bride','bwin','blaugh']);
const defaults={music:52,ambient:72,fx:88,voice:86};
function preferences(settings={},mix={}){
 const chosen={};
 for(const [k,value] of Object.entries(defaults)){
  const v=mix?.[k];
  chosen[k]=Number.isInteger(v)&&v>=0&&v<=100?v:value;
 }
 if(settings.music===false)chosen.music=0;
 if(settings.ambient===false)chosen.ambient=0;
 return chosen;
}
// A future area can reuse an existing theme by its key.
function themeFor(d){
 if(d.pin)return 'vault';
 if(d.music==='space'||d.music==='vault'||themes.includes(d.music))return d.music;
 return themes[d.region]||'reef';
}
function create(host=root){
 const levels={...defaults},buses={},cache=new Map(),oneShots=new Set();
 const now=()=>host.performance.now();
 let ctx,output,music,sea,theme='reef',enabled=false,away=false,inAd=false;
 let epoch=0,swims=0,lastSwim=-Infinity,lastMiss=-Infinity,lastVoice=-Infinity;
 let focus=1,hasGesture=false;
 const failures=new Set();
 const audible=()=>enabled&&!away&&!inAd&&!host.document.hidden;
 const fade=(node,value,time=.022)=>node.gain.setTargetAtTime(value,ctx.currentTime,time);
 function load(id){
  if(cache.has(id))return cache.get(id);
  const buffer=Promise.resolve().then(()=>host.fetch(files[id])).then(res=>{
   if(!res.ok)throw Error('Missing local track');
   return res.arrayBuffer();
  }).then(data=>ctx.decodeAudioData(data)).then(decoded=>{
   failures.delete(id);
   return decoded;
  }).catch(()=>{
   if(cache.get(id)===buffer)cache.delete(id);
   if(id==='fx35'||id==='sea'||id===theme)failures.add(id);
   return null;
  });
  cache.set(id,buffer);
  return buffer;
 }
 function stop(p,seconds=.045){
  if(!p||p.stopped)return;
  p.stopped=true;
  const t=ctx.currentTime;
  p.g.gain.cancelScheduledValues(t);
  if(seconds)fade(p.g,0,seconds/5);else p.g.gain.value=0;
  p.src.stop(t+seconds);
  oneShots.delete(p);
 }
 function play(buffer,bus,id,amp,delay=0){
  const src=ctx.createBufferSource(),g=ctx.createGain(),p={src,g,bus,id};
  const loop=bus==='music'||bus==='ambient';
  const start=ctx.currentTime+delay;
  src.buffer=buffer;src.loop=loop;
  g.gain.value=0;
  g.gain.setTargetAtTime(amp,start,loop ? .22 : .002);
  src.connect(g);g.connect(buses[bus]);
  src.onended=()=>{src.disconnect();g.disconnect();oneShots.delete(p)};
  if(loop)src.start(start);
  else{
   const [offset,length]=cues[id];
   src.start(start,offset,length);oneShots.add(p);
  }
  return p;
 }
 function bed(bus,id){
  const prior=bus==='music'?music:sea;
  if(!levels[bus]){
   stop(prior,.24);
   if(bus==='music')music=null;else sea=null;
   return;
  }
  if(prior?.id===id)return;
  load(id).then(buffer=>{
   if(!buffer||!audible()||!levels[bus])return;
   if(bus==='music'){
    if(theme!==id||music?.id===id)return;
    stop(music,.64);
    music=play(buffer,bus,id,1);
   }else if(!sea)sea=play(buffer,bus,id,1);
  }).catch(()=>{failures.add(id)});
 }
 function fill(){
  if(!ctx||!audible())return;
  if(levels.fx||levels.voice)load('fx35');
  bed('music',theme);
  bed('ambient','sea');
 }
 function activate(){
  if(!audible())return;
  hasGesture=true;
  try{
   if(!ctx){
    const Context=host.AudioContext||host.webkitAudioContext;
    if(!Context||!host.fetch){failures.add('device');return}
    const audio=new Context();
    const limiter=audio.createDynamicsCompressor();
    limiter.threshold.value=-5;limiter.knee.value=6;limiter.ratio.value=8;
    output=audio.createGain();output.gain.value=.93;
    output.connect(limiter);limiter.connect(audio.destination);
    for(const k in levels){
     const bus=audio.createGain();
     bus.gain.value=levels[k]/100*(k==='music'?focus:1);
     bus.connect(output);buses[k]=bus;
    }
    ctx=audio;failures.delete('device');
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   fill();
  }catch{failures.add('device')}
 }
 function cancel(immediate=false){
  ++epoch;
  for(const p of oneShots)stop(p,immediate?0:.045);
 }
 function sync(){
  if(!audible()){
   cancel(true);
   if(ctx){
    output.gain.value=0;
    ctx.suspend().then(()=>{if(audible())activate()}).catch(()=>{});
   }
  }else if(hasGesture){
   if(ctx)output.gain.value=.93;
   activate();
  }
 }
 function master(value){
  enabled=value;
  sync();
 }
 function level(bus,v){
  if(!Object.hasOwn(defaults,bus)||!Number.isFinite(v))return;
  levels[bus]=Math.min(100,Math.max(0,Math.round(v)));
  if(!ctx)return;
  fade(buses[bus],levels[bus]/100*(bus==='music'?focus:1));
  if(!levels[bus])for(const p of oneShots)if(p.bus===bus)stop(p);
  fill();
 }
 function setFocus(v){
  focus=v;
  if(ctx)fade(buses.music,focus*levels.music/100,.18);
 }
 function changeTheme(id){
  if(theme!==id){
   // Decoded stereo takes much more memory than the MP3. Keep only the active score.
   cache.delete(theme);failures.delete(theme);theme=id;
  }
  fill();
 }
 function shot(id,amp=1,delay=0){
  const bus=voices.has(id)?'voice':'fx';
  if(!ctx||!audible()||!levels[bus]||!cues[id])return;
  const token=epoch,asked=now();
  load('fx35').then(buffer=>{
   if(!buffer||!audible()||!levels[bus]||token!==epoch)return;
   const elapsed=(now()-asked)/1000;
   if(elapsed>delay+(bus==='voice'?1.5:.65))return;
   if(bus==='voice'||id==='warp'){
    for(const p of oneShots)if(bus==='voice'?p.bus==='voice':p.id===id)stop(p);
   }
   if(oneShots.size>=12)stop(oneShots.values().next().value);
   play(buffer,bus,id,amp,Math.max(0,delay-elapsed));
  }).catch(()=>{failures.add(id)});
 }
 function speak(id,delay=0,force=false){
  if(!ctx||!audible()||!levels.voice||(!force&&now()-lastVoice<6200))return;
  lastVoice=now()+delay*1000;
  shot('b'+id,1,delay);
 }
 function begin(d){
  cancel();swims=0;lastSwim=-Infinity;
  setFocus(1);changeTheme(themeFor(d));
 }
 function step(b,engine,from,to){
  const j=to.via,added=to.mask&~from.mask,won=engine.won(to),time=now();
  if(j===b.dive||b.portals?.includes(j)){
   shot('warp');
   if(!won)speak('ride',.93);
  }else if(j===b.flow&&j!==to.at)shot('flow');
  else if(j===b.tide)shot('tide',.83);
  else if(added&engine.key)shot('key');
  else if(j===b.gate)shot('gate');
  else if(!from.spent&&to.spent)shot('bad',.64);
  else if(!added&&!won&&time-lastSwim>=580){
   shot('swim'+(swims++%4),.84);lastSwim=time;
  }
  if(added&engine.all){
   const count=b.treasures.filter(k=>to.mask&engine.bits[k]).length;
   shot('pearl'+Math.min(4,count-1));
   if(count===1&&b.treasures.length>=3&&!won)speak('find',.14);
  }
 }
 function miss(){
  if(now()-lastMiss<1100)return;
  lastMiss=now();shot('bad',.69);speak('miss',.19);
 }
 function win(vault=false){
  setFocus(.54);
  shot(vault?'chest':'gold',.98,vault ? .06 : .17);
  speak('win',vault?1.69:1.55,true);
 }
 function flight(){
  cancel();setFocus(1);changeTheme('space');speak('ride',.36,true);
 }
 function sample(id){
  cancel();
  if(id==='pearl')for(let n=0;n<5;n++)shot('pearl'+n,1,.34*n);
  if(id==='warp')shot('warp');
  if(id==='win'){shot('gold');speak('win',1.55,true)}
  if(id==='voice')speak('hi',0,true);
 }
 return {activate,begin,step,miss,win,flight,shot,speak,sample,cancel,master,level,levels,
  init(settings,mix){
   Object.assign(levels,preferences(settings,mix));
   enabled=settings.sound!==false;
  },
  pauseAd(on){inAd=on;sync()},
  background(on){away=on;sync()},
  get muted(){return !enabled},
  get failed(){return failures.size>0},
  get theme(){return theme}
 };
}
const api={files,cues,themeFor,preferences,create};
if(root)root.PearlAudio=api;else module.exports=api;
})(typeof window==='undefined'?null:window);
