/* Haiko’s Path of Pearls 3.5.0. No external calls, billing or ads in Basic Launch. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const T=window.Tide,store=window.PathleStorage,schema=window.PathleSaveSchema;
const board=$('board'),stage=$('stage'),panel=$('panel'),box=$('inside');
const gameLogo=$('brand').querySelector('.logo').outerHTML;
const number=n=>n.toLocaleString('en-US');
const icon=(name,kind='')=>`<svg class="${kind}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const btn=(a,t,cls='',attrs='')=>`<button data-go="${a}" class="${cls}" ${attrs}>${t}</button>`;
// Coordinates are local to a single 627 × 627 portrait on Haiko's sheet.
// The glasses, the crown of the head and the neck have independent anchors.
const fittings=[
 {eyes:[353,176,-10],head:[308,107,-3],neck:[365,359,-5]},
 {eyes:[305,122,-18],head:[283,82,-12],neck:[344,327,-8]},
 {eyes:[320,172,-14],head:[289,111,-6],neck:[345,380,-3]},
 {eyes:[333,168,-11],head:[307,108,-4],neck:[346,380,-3]}
];
function posed(id,pose){
 const i=pose-4,at=fittings[i];
 if(!at)return art.goggles(id);
 const gear=art.goggles(id),kind=id>=60?(id-60)%24:-1;
 let [x,y,a]=at.head,dx=521,dy=93,scale=.84;
 const eyes=id===42||id===43;
 if(eyes){[x,y,a]=at.eyes;dx=605;dy=183;scale=.83;a-=7}
 if(id===48||kind===5||kind===1){
  [x,y,a]=at.neck;
  if(kind===1){dx=497;dy=337;scale=.72}
  else {dx=481;dy=295;a-=48;scale=.69}
 }
 if(id===49){[x,y,a]=at.eyes;dx=600;dy=169;scale=.91}
 if(kind===11){dx=312;dy=176;scale=.64;x-=85;y+=27}
 if(kind===21||kind===22){dx=334;dy=128;scale=.70;x-=30}
 if(id===47){y-=26;scale=.78}
 // A shared viewBox keeps both layers aligned in Poses, in the HUD and on prizes.
 const top=gear&&!eyes?75:0,h=627+top,vb='0 '+(-top)+' 627 '+h;
 const overlay=gear.replace('viewBox="0 0 840 430"','viewBox="'+vb+'"')
   .replace('</defs>','</defs><g transform="translate('+x+' '+y+') rotate('+a+') scale('+scale+') translate('+(-dx)+' '+(-dy)+')">')
   .replace('</svg>','</g></svg>');
 const px=i%2*627,py=Math.floor(i/2)*627;
 return `<svg class="poseArt" viewBox="${vb}" aria-hidden="true"><svg width="627" height="627" overflow="hidden"><image href="images/poses31.webp" x="-${px}" y="-${py}" width="1254" height="1254"/></svg></svg>${overlay}`;
}
const portrait=(id,pose=0)=>`<span class="fitSprite" data-pose="${pose}">${pose<4?'<img src="images/haiko-swimming-menu.webp" alt="">':''}${posed(id,pose)}</span>`;
const pinArt=p=>'<i aria-hidden="true" class="gift coastPin p'+p.slot+'"></i>';
const gift=i=>T.coast.pin(i)?pinArt(T.coast.pin(i)):T.outfits.gear(i)?'<i class="gift wearable">'+portrait(i)+'</i>':i>=17?'<i class="gift sigil">'+art.badge(i-17)+'</i>':i===16?'<i class="pearl"></i>':`<span class="gift" style="background-position:${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%"></span>`;
const react=()=>{const m=$('suit').parentElement;m.classList.remove('yes');void m.offsetWidth;m.classList.add('yes')};
const tips=['Draw through the pearl to X.','Get both pearls, then X.','Swim around the coral.'];
const looks=[['Ocean','#c7fffa','0deg',0],['Mango','#ffd65d','185deg',1],['Jade','#74ffbf','-48deg',3],['Orchid','#ffafff','77deg',6],['Aurora','#c0f397','-90deg',15],['Rose','#ffadca','128deg',0],['Mint','#7fffe5','-66deg',0]];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let save,account,dive,b,engine,geo,trail,fin,cells,path=[],side,pointer=null;
let memoryOnly=false,busy=false,view='',lastResult,toastTimer,screenTimers=[],attemptTimer;
let saveError='',mapStart=1;
const audio=window.PearlAudio.create();
// Mobile browsers may grant audio on release rather than on first contact.
for(const event of ['pointerdown','pointerup','keydown','click']){
 document.addEventListener(event,audio.activate,{capture:true,passive:true});
}
const ads=window.PathleAds.create({
 lock(on){
  busy=on;
  $('ocean').inert=on;
  box.inert=on;
  panel.classList.toggle('adWait',on);
  if(!panel.open)$('adNotice').hidden=!on;
 },
 pause:on=>audio.pauseAd(on)
});
const fullBuild=document.documentElement.dataset.crazygames==='full';
if(fullBuild)ads.connect(window.CrazyGames?.SDK,true);
function offer(){
 if(!ads.ready()||!T.canDouble(account))return '';
 const next=T.nextOutfit(account);
 return `<p class="minor">Optional bonus · ${next.title}</p><div class="row adOptions">${btn('video:'+next.id,'▶ Watch ad for outfit') }${btn('dailyBack','Continue without ad')}</div>`;
}
async function watch(id){
 if(view!=='daily'||dailyDate!==T.dayKey()||!T.canDouble(account)||id!==T.nextOutfit(account)?.id)return;
 const date=dailyDate;
 if(!await ads.request('rewarded')){
  daily('No video available. Your daily prize is safe.');return;
 }
 busy=true;
 try{
  const paid=await persist(data=>T.rewardAd(data,date,id));
  theme();
  daily(paid?'':'Your wardrobe is up to date.',paid?id:null);
  if(paid)audio.shot('chest');
 }finally{busy=false}
}

const later=(fn,ms)=>screenTimers.push(setTimeout(fn,ms));
let channelClock;
function clearView(){clearTimeout(channelClock);$('brand').classList.remove('dreaming');if(mapCleanup){mapCleanup();mapCleanup=null}pauseSwim();screenTimers.forEach(clearTimeout);screenTimers=[]}
function say(t){clearTimeout(toastTimer);$('toast').textContent=t;toastTimer=setTimeout(()=>$('toast').textContent='',1700)}
function temporary(reason=''){
 memoryOnly=true;saveError=reason;
 $('soundless').hidden=false;
}
function readLocal(k){try{return localStorage.getItem('pathle2.'+k)}catch{return null}}
function writeLocal(k,v){try{if(v===null)localStorage.removeItem('pathle2.'+k);else localStorage.setItem('pathle2.'+k,v)}catch{}}
async function persist(fn){
 if(!memoryOnly){
  try{
   let next,result;
   await store.update(data=>{T.profile(data);result=fn(data);next=data});
   save=next;account=T.profile(save);return result;
  }catch{temporary('The browser did not accept a save. This session will keep working.')}
 }
 const local=JSON.parse(JSON.stringify(save));
 const r=fn(local);save=local;account=T.profile(local);return r;
}
const S=window.Straits, art=window.ReefArt, P=window.SwimPlan;
let held=null,wasPlanning=false;
let timer=null,remaining=[],deferredLayout=false,menuBack='resume',mapCleanup=null;
const memory=new Map();
const boardKey=(mode,index,day)=>'route.'+mode+'.'+(mode==='daily'?day+'.':'')+index;
function recall(k){
 try{return JSON.parse(memory.get(k)??readLocal(k))}catch{return null}
}
function record(k,v){
 const str=v?JSON.stringify(v):null;
 if(str)memory.set(k,str);else memory.delete(k);
 if(!memoryOnly)writeLocal(k,str)
}
function currentRun(mode){
 const r=recall('last.'+mode);
 if(!r||r.mode!==mode||!Number.isInteger(r.index)||!Array.isArray(r.steps)||mode==='daily'&&r.date!==T.dayKey()||!T.unlocked(save,r.mode,r.index,r.date))return null;
 return r;
}
function freezeRun(){
 clearTimeout(attemptTimer);
 if(!dive||!engine)return;
 const {mode,index,date}=dive,key=boardKey(mode,index,date);
 if(engine.won(path.at(-1))){
  record(key,null);
  if(recall('last.'+mode)?.index===index)record('last.'+mode,null);
  record('run',null);return
 }
 const value={mode,index,date,revision:b.revision||1,steps:path.slice(1).map(s=>s.via)};
 if(remaining.length)value.pending=remaining.map(s=>s.via);
 else if(held)value.draft=P.encode(held);
 record(key,value);record('last.'+mode,value);record('run',value);
}
// Input, playback and presentation have different lifetimes. A resize only
// changes the projection. The remaining swim is always stored in board cells.
function releaseInput(){
 clearSwimTap();
 const hadPointer=!!pointer;pointer=null;
 if(deferredLayout)renderBoard(false);
 if(hadPointer)preview();
}
function pauseSwim(){
 clearTimeout(timer);timer=null;
 releaseInput();
}
function cancelSwim(){
 pauseSwim();remaining=[];preview();
}
function runStep(){
 if(timer!==null||!remaining.length||busy||panel.open||document.hidden)return;
 const step=remaining.shift(),pace=P.cadence(path,step,remaining[0],b.width);
 const portal=step.at!==step.via&&step.via!==b.flow;
 const duration=reduced()?8:portal?315:pace.ms;
 if(!move(step.via,duration,pace.bank)){cancelSwim();return}
 preview();
 if(!remaining.length||busy)return;
 timer=setTimeout(()=>{timer=null;runStep()},duration);
}
function queued(list){
 if(!Array.isArray(list)||!list.length||remaining.length||busy||panel.open)return;
 // Validate the entire input before accepting it, including a restored tail.
 // A jump is replayed via its entrance, not the distant landing tile.
 let at=path.at(-1);
 const route=[];
 for(const via of list){
  if(!Number.isInteger(via))return;
  at=engine.advance(at,via);if(!at)return;
  route.push(at);
 }
 remaining=route;
 runStep();
}
function runFrom(mode,index,day=T.dayKey()){
 const a=recall(boardKey(mode,index,day));
 const saved=a?.mode===mode&&a.index===index&&Array.isArray(a.steps)?a:null;
 begin(mode,index,saved?.steps,day,saved?.pending,saved?.revision,saved?.draft)
}
function resumeMode(mode){
 const a=currentRun(mode);
 if(a)return begin(mode,a.index,a.steps,a.date,a.pending,a.revision,a.draft);
 if(mode==='journey')return onward()
}
function preview(){
 const plan=$('plan');if(!plan||!path.length)return;
 const p=pointer||held,list=p?p.sketched:remaining,current=path.at(-1),end=p?P.tip(p):current;
 const bad=!!p?.blocked.length,active=!!p&&(bad||list.length>0);
 const total=path.length-1+(active?list.length:0);
 const perfect=active&&!bad&&engine.won(end)&&total<=goldLimit();
 board.classList.toggle('planning',active);
 board.classList.toggle('repair',bad);
 board.classList.toggle('goldPlan',perfect);
 $('dashboard').classList.toggle('planning',active);
 $('dashboard').classList.toggle('repair',bad);
 $('dashboard').classList.toggle('goldPlan',perfect);
 $('moveLabel').textContent=active?'Plan':'Moves';
 $('projected').textContent=active?total:'';
 // Hazards and timed gates use the end of the draft. The real fin, pearls
 // and score always belong to the committed state, until a valid release.
 if(active||wasPlanning){
  showObstacles(end);
  const legal=engine.adj[end.at].filter(j=>engine.advance(end,j));
  for(let i=0;i<cells.length;i++)cells[i].classList.toggle('legal',legal.includes(i));
  $('goal').textContent=bad?blockedMessage(end,p.blocked[0],total):perfect?'Gold route! Release to swim.':
    active&&engine.won(end)?'Release to finish.':
    p?.warp!=null?'Drag to ring or release.':instruction(end,engine.all&~end.mask,total);
 }
 wasPlanning=active;
 board.querySelectorAll('.planHop').forEach(el=>el.remove());
 const point=i=>geo.xy(i).map(z=>(z+.5)*side);
 const coords=i=>point(i).join(',');
 // The red tail never joins the executable polyline. Position annotations
 // in cell space so the exact same preview works after a screen rotation.
 const warning=$('blockedPath');
 warning.setAttribute('points',bad?[end.at,...p.blocked].map(coords).join(' '):'');
 if(bad){
  const [x,y]=point(p.blocked[0]);
  // Leave the warning symbol and the centre of the landing ring legible.
  const [u,v]=point(end.at),hole=(a,c,r)=>'M'+(a-r)+' '+(c-r)+'h'+2*r+'v'+2*r+'h-'+2*r+'Z';
  $('routeCutouts').setAttribute('d','M0 0H'+side*geo.cols+'V'+side*geo.rows+'H0Z'+
    hole(x,y,side*.33)+hole(u,v,side*.26));
 }
 const place=(id,j)=>$(id).setAttribute('transform','translate('+point(j).join(' ')+') scale('+side/100+')');
 if(active)place('destination',end.at);
 if(bad)place('barrier',p.blocked[0]);
 const marks=$('landings');marks.innerHTML='';
 if(!list.length){plan.setAttribute('points','');return}
 const segments=[[coords(current.at)]];
 for(const step of list){
  if(step.at!==step.via){
   segments.at(-1).push(coords(step.via));
   if(b.portals?.includes(step.via))segments.push([]);
   if(active&&step.at!==end.at){
    const [x,y]=point(step.at);
    marks.insertAdjacentHTML('beforeend','<circle cx="'+x+'" cy="'+y+'" r="'+side*.27+'"/>');
   }
  }
  segments.at(-1).push(coords(step.at));
 }
 plan.setAttribute('points',segments.shift().join(' '));
 for(const line of segments){
  const copy=plan.cloneNode();copy.removeAttribute('id');copy.classList.add('planHop');
  copy.setAttribute('points',line.join(' '));trail.parentElement.append(copy)
 }
}
function blockedMessage(at,j,moves){
 if((b.patrol&&[engine.patrol(at),engine.patrol(at,1)].includes(j))||
    (b.jelly&&[engine.jelly(at),engine.jelly(at,1)].includes(j)))return (b.animal==='crab'?'Crab':'Jelly')+' · Drag from ring';
 if(j===b.gate)return 'Locked · Drag from ring';
 if(j===b.tide&&!engine.tideOpen(at))return 'Opens on move '+T.tideWindow(engine,at,moves).first+' · Drag from ring';
 return 'Blocked · Drag from ring';
}
function goldLimit(){
 return dive.target??T.thresholds(dive.opt,b.flow!=null||dive.mode==='strait').goldMaxMoves
}
function autosave(){clearTimeout(attemptTimer);attemptTimer=setTimeout(freezeRun,160)}
function suspendDive(){
 ads.playing(false);
 pauseSwim();freezeRun();
 audio.background(true);
}
window.addEventListener('pagehide',suspendDive);
window.addEventListener('pageshow',()=>{audio.background(false);refreshToday();runStep()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)suspendDive();else{audio.background(false);refreshToday();runStep()}
});
// Only rotate through pieces the player actually owns.
function localLook(){
 const closet=T.wardrobe(account),owned=closet.items.filter(x=>x.earned);
 return owned.length?owned[dive.index%owned.length].id:null;
}
function clothes(){
 const {selected}=T.wardrobe(account);
 return selected==='auto'?localLook():selected==='plain'?null:Number(selected);
}
const seenInSession=new Set();let wardrobePage='colours',freshCards=new Set();
function refreshBadge(){
 const unread=T.wardrobe(account).unseen.some(id=>!seenInSession.has(id));
 $('wardrobeBadge').hidden=!unread;
 $('fitNotice').textContent=unread?'New outfits in Haiko’s wardrobe':'';
 $('dressHaiko').title=unread?'New outfits! (C)':'Haiko’s wardrobe (C)';
}
let firstWish=true,lastWish='';
// The little thought bubble plays a real six-cell course. No second clock or
// copy of the tide rules: every change in the drawing is a legal game move.
function channelTip(kind){
 const tide=kind===5;
 const demo=T.game({width:6,height:1,start:0,goal:5,treasures:[],
  ...(tide?{blocked:[],tide:4}:{blocked:[2,3],portals:[1,4]})});
 const route=demo.route();
 const title=tide?'Turning tide':'Whirlpools';
 const caption=tide?'Two moves open, two closed. Cross on green.':'Enter one spiral and pop out of the other in one move.';
 const tiles=Array.from({length:6},(_,i)=>{
  if(tide&&i===4)return '<i class="tidal">'+art.badge(5)+'</i>';
  if(!tide&&(i===1||i===4))return '<i class="spiral">'+art.badge(0)+'</i>';
  if(!tide&&(i===2||i===3))return '<i class="reefDemo"></i>';
  return '<i></i>';
 }).join('');
 const reminder=tide?'Swim out and back to change the tide.':'Keep drawing from the glowing ring.';
 show('channel',title,
  '<div class="thoughtSea"><div class="thoughtBoard" aria-hidden="true">'+tiles+
  '<span class="sampleFin"></span></div><b id="channelStep" aria-hidden="true"></b></div>'+
  '<div class="thoughtLead">'+portrait(clothes(),T.wardrobe(account).pose)+'<p>'+caption+'</p></div>'+
  '<p class="minor">'+reminder+'</p>'+btn('resume','Try it','primary'),
  {kicker:'Haiko’s tip',cls:'channelTip',close:false});
 const ship=box.querySelector('.sampleFin'),gate=box.querySelector('.tidal'),landing=box.querySelector('.thoughtBoard i:nth-child(5)');
 let state=demo.initial,step=0;
 function frame(){
  if(view!=='channel'||!panel.open)return;
  const jump=state.at!==state.via;
  if(gate)gate.classList.toggle('closed',!demo.tideOpen(state));
  else landing.classList.toggle('jumpHere',jump);
  const loc=n=>'translateX('+n*100+'%)';
  ship.style.transform=loc(state.at);
  if(!reduced()&&!account.ext.lite&&step){
   const stops=jump?[{transform:loc(0)},{transform:loc(1)+' scale(.25)',opacity:0,offset:.46},
    {transform:loc(4)+' scale(.25)',opacity:0,offset:.54},{transform:loc(4),opacity:1}]:
    [{transform:loc(state.at-1)},{transform:loc(state.at)}];
   ship.animate?.(stops,{duration:jump?640:270,easing:'ease-in-out'});
  }
  $('channelStep').textContent=tide?
   step===5?'Keep swimming':step===4?'Move 4 · Across!':('Move '+(step+1)+(demo.tideOpen(state)?' · Open':' · Closed')):
   step===0?'Swim into a spiral':jump?'1 move · Across the reef!':'Keep swimming';
  if(reduced())return;
  const end=step===route.length;
  // Replace rather than accumulate timers while the example is replaying.
  channelClock=setTimeout(()=>{
   state=end?demo.initial:demo.advance(state,route[step]);step=end?0:step+1;
   frame();
  },end?1320:tide?790:1200);
 }
 if(reduced())while(step<(tide?3:1))state=demo.advance(state,route[step++]);

 frame();
 if(dive.mode==='journey'&&dive.index===(tide?63:53))record('channel'+kind,true);
}

function dream(){
 const id=dive.mode+'.'+dive.index;
 const n=dive.index-2;
 const milestone=dive.mode==='journey'&&(n===1||n>0&&(n%60===1||n===1000));
 const show=firstWish||milestone&&lastWish!==id;
 firstWish=false;
 const brand=$('brand');
 brand.classList.remove('dreaming');
 if(show){
  lastWish=id;
  if(dive.pin)return;
  const left=account.fare-account.coins;
  $('wish').textContent=account.ticket?'I’ve got my Moon ticket!':left<=0?'My fare is saved! Next stop, Launch Lagoon.':
   account.cleared>0?number(left)+' more coins for my Moon ticket!':'I’ll sell pearls for a ticket to the Moon!';
  brand.classList.add('dreaming');
  later(()=>brand.classList.remove('dreaming'),10000);
 }
}
function refreshToday(){
 if(!dive)return;
 const {completed,done}=T.dailyStatus(account);
 const daily=dive.mode==='daily';
 const label=daily?'Back to previous dive':'Daily Challenge · '+completed+' of 3 complete';
 const button=$('today');
 button.title=label+' (D)';
 button.setAttribute('aria-label',label);
 button.dataset.progress=completed;
 button.classList.toggle('returning',daily);
 $('dailySymbol').setAttribute('href',daily?'#i-back':done?'#i-check':'#i-today');
 $('todayLabel').textContent=daily?'Back':'Daily Challenge';
}
let midnightTimer;
function updateDay(){
 clearTimeout(midnightTimer);
 refreshToday();
 if(view==='daily'&&dailyDate!==T.dayKey())daily();
 const now=new Date();
 midnightTimer=setTimeout(updateDay,new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)-now+250);
}
function theme(){
 const equipped=T.coast.pin(account.ext.pin);
 const pin=$('myPin');
 pin.hidden=!(equipped&&account.items[equipped.id]?.earned);
 pin.className='coastPin p'+(pin.hidden?0:equipped.slot);
 $('quick').classList.toggle('pinned',!pin.hidden);
 refreshBadge();refreshToday();
 const option=looks[account.ext.look]||looks[0];
 const ext=account.ext;
 document.body.classList.toggle('lite',!!ext.lite);
 document.body.classList.toggle('contrast',!!ext.contrast);
 const gear=clothes();
 $('suit').dataset.pose=T.wardrobe(account).pose;
 $('haiko').hidden=Number($('suit').dataset.pose)>=4;
 $('hat').innerHTML=posed(gear,Number($('suit').dataset.pose));
 $('hat').dataset.style=gear??'plain';
 $('suit').style.setProperty('--swatch',option[1]);
 board.style.setProperty('--wake',art.wake[ext.trail-50]||option[1]);board.style.setProperty('--tint',option[2]);
}
function position(el,i){
 const [x,y]=geo.xy(i);
 if(el===fin){
  // The sprite is composited separately. Never interpolate a portal jump.
  el.style.translate=(x*side)+'px '+(y*side)+'px';
  return;
 }
 el.style.left=(x*side)+'px';el.style.top=(y*side)+'px';
}
function boost(){
 return Math.abs(b.flow-b.to)%b.width||Math.abs(b.flow-b.to)/b.width;
}
function streamIcon(length){
 const path=Array.from({length},(_,i)=>'M'+(45-(length-1)*15+30*i)+' 15l23 25-23 25').join(' ');
 return `<svg class="jets" aria-hidden="true" viewBox="0 0 110 80"><path d="${path}" fill="none" stroke="#006a79" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#fffbb5" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
// The same medal and box appear in the goal, the reveal and the collection.
// The lower lip of the painted chest sits in front of the rising medal.
function treasureChest(pin){
 return '<span class="vaultChest" aria-hidden="true"><i class="vaultLight"></i>'+pinArt(pin)+
  '<i class="glint g1"></i><i class="glint g2"></i><i class="glint g3"></i></span>';
}
function finishReveal(){
 if(view!=='vault'||!lastResult)return;
 victory(lastResult);
}
function medalMoment(result){
 const pin=dive.pin;
 const earned=result.finds.includes(pin.id);
 const quiet=reduced()||account.ext.lite;
 const origin=cells[b.goal].getBoundingClientRect();
 const sparks=quiet?'':Array.from({length:26},(_,j)=>
  '<i style="--angle:'+Math.round(j*360/26)+'deg;--delay:'+(j%4)*58+'ms;--reach:'+(36+(j*13%25))+'%"></i>').join('');
 const sky='<span class="vaultStage" aria-hidden="true"><span class="vaultSun"></span>'+
  '<span class="vaultSpray">'+sparks+'</span>'+treasureChest(pin)+'</span>';
 show('vault',pin.title,btn('seeResults',sky+'<span class="vaultPrompt">Tap to continue</span>','vaultSkip','aria-label="Continue to results"'),
  {kicker:earned?'Medal unlocked':'Dive complete',close:false,cls:'vaultShow'+(quiet?' quickReveal':'')});
 // Start at the actual tile, also on a rotated board. Motion is
 // cosmetic only. Neither saving nor the results depend on animation events.
 const chest=box.querySelector('.vaultChest');
 if(!quiet&&chest.animate){
  const dest=chest.getBoundingClientRect();
  const dx=origin.left+origin.width/2-dest.left-dest.width/2;
  const dy=origin.top+origin.height/2-dest.top-dest.height/2;
  const scale=origin.width/dest.width;
  chest.animate([
   {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'},
   {transform:'translate('+(dx*.25)+'px,'+(dy*.45-28)+'px) scale(.8)',offset:.49},
   {transform:'translateY(4%) scale(1.05)',offset:.83},
   {transform:'none'}],{duration:570,easing:'cubic-bezier(.15,.55,.44,1)'});
 }
 audio.win(true);
 later(finishReveal,quiet?(earned?1450:850):(earned?3200:2400));
}

function renderBoard(force=true){
 if(!b)return;
 // Keep one coordinate system until the gesture is released. The next
 // projection can rotate the board without invalidating the accepted route.
 if(!force&&pointer){deferredLayout=true;return}
 deferredLayout=false;
 const w=Math.max(1,stage.clientWidth-28),h=Math.max(1,stage.clientHeight-39);
 const projection=T.geometry(b,w>h);
 const tile=Math.max(1,Math.floor(Math.min(w/projection.cols,h/projection.rows)));
 if(!force&&side===tile&&geo?.turn===projection.turn)return;
 geo=projection;side=tile;
 board.classList.toggle('turnVault',!!dive.pin&&geo.turn);
 board.style.width=(side*geo.cols)+'px';board.style.height=(side*geo.rows)+'px';
 board.style.setProperty('--s',side+'px');board.style.setProperty('--corner',side*.12+'px');
 board.innerHTML=`<svg id="trail" aria-hidden="true"><polyline fill="none" stroke-width="${Math.max(3,side*.12)}" stroke-linejoin="round" stroke-linecap="round" opacity=".92"/><polyline id="plan" fill="none" stroke="#aafffa" stroke-width="${Math.max(3,side*.12)}" stroke-dasharray="${side*.2} ${side*.12}" stroke-linecap="round"/></svg>
 <svg id="courseMarks" aria-hidden="true">
  <g id="landings" stroke-width="${Math.max(1.7,side*.055)}"></g>
  <defs><clipPath id="routeClip"><path id="routeCutouts" clip-rule="evenodd"/></clipPath></defs>
  <polyline clip-path="url(#routeClip)" id="blockedPath" stroke-width="${Math.max(4,side*.16)}" stroke-dasharray="${side*.19} ${side*.145}"/>
  <g id="destination"><circle r="40"/><circle r="40"/></g>
  <g id="barrier"><rect x="-45" y="-45" width="90" height="90" rx="18"/></g></svg>`;
 trail=board.querySelector('polyline');
 if(dive.pin)board.insertAdjacentHTML('beforeend','<div class="vaultTrim" aria-hidden="true"><i></i><i></i><i></i><i></i></div>');
 const land=b.blocked.slice().sort((i,j)=>((i*37+17)%157)-((j*37+17)%157));
 const scenery=dive.mode==='journey'&&dive.index<3?[]:land.slice(0,Math.max(2,Math.round(land.length*[.4,.75,.32][dive.region])));
 const rocks=new Set(b.blocked),dirs=[[1,0,'east'],[-1,0,'west'],[0,1,'south'],[0,-1,'north']];
 cells=Array.from({length:b.width*b.height},(_,j)=>{
  const c=document.createElement('div');c.className='cell';position(c,j);
  if(rocks.has(j)){c.classList.add('rock',['coral','alt','fan'][(j+dive.region)%3]);c.innerHTML='<i class="piece"></i>';
   const k=scenery.indexOf(j);
   if(dive.pin){
    const choices=[[0,1,10],[3,2,11],[4,5],[6,7],[8,9]][dive.pin.slot];
    const tile=choices[land.indexOf(j)%choices.length];
    c.innerHTML='<i class="vaultRock" aria-hidden="true"></i>';
    c.style.setProperty('--rockX',(tile%3*50)+'%');
    c.style.setProperty('--rockY',(Math.floor(tile/3)*100/3)+'%');
   }else if(k!==-1){
    const type=k%2?'boulder':'islet';
    c.classList.add(type);c.innerHTML='<i class="shore"></i>';

   }
   const [x,y]=geo.xy(j);for(const [dx,dy,dir] of dirs)if(rocks.has(geo.index(x+dx,y+dy)))c.classList.add(dir)
  }
  if(j===b.goal){
   c.classList.add('exit');
   c.innerHTML=dive.pin?treasureChest(dive.pin):'<i class="piece"></i>';
   if(dive.pin)c.title=dive.pin.title+' · Collect the pearls and swim here';
  }else if(b.treasures.includes(j))c.innerHTML='<i class="piece"></i>';
  if(j===b.flow){
   c.classList.add('flow');const [x,y]=geo.xy(j),[a,v]=geo.xy(b.to);
   const length=boost(),dir=['right','down','left','up'][Math.round(Math.atan2(v-y,a-x)*2/Math.PI+4)%4];
   c.dataset.boost=length;c.dataset.towards=dir;
   c.title=(b.turtle?'Turtle':'Current')+' · '+length+' '+dir;
   c.innerHTML=(b.turtle?'<i class="turtle"></i>':'')+streamIcon(length);
   c.style.setProperty('--bearing',Math.atan2(v-y,a-x)+'rad');
  }
  if(j===b.gate){c.classList.add('gate');c.title='Locked gate';c.innerHTML=icon('lock')}
  if(j===b.key)c.innerHTML=icon('key','key');
  board.append(c);return c;
 });
 fin=document.createElement('div');fin.id='fin';board.append(fin);theme();paint();preview();
}
function instruction(current,pending,moves=path.length-1){
 if(engine.won(current))return dive.pin?'Treasure found!':'All aboard!';
 if(dive.pin){
  if(current.at===b.goal)return pending?'Collect every pearl first.':'Find the key first.';
  if(!pending&&current.mask===engine.win)return 'Swim to the chest!';
  if(path.length===1&&current===engine.initial)return 'Pearls first, then the chest!';
 }
 if(current.at===b.goal&&(pending||engine.key&&!(current.mask&engine.key)))return 'Bring all pearls to X.';
 if(dive.mode==='daily'&&path.length===1&&pending&&!T.dailyStatus(account).done&&T.nextOutfit(account))return 'Win · '+T.nextOutfit(account).title;
 if(dive.mode==='journey'){
  if(b.tide!=null&&current.at!==b.tide){
   const near=engine.adj[current.at].includes(b.tide);
   if(near||pending&&!b.patrol&&!engine.key){
    const tide=T.tideWindow(engine,current,moves);
    if(!tide.open)return 'Tide opens on move '+tide.first+'.';
    return near?'Tide open · Cross now':tide.span===2?'Tide open · Next 2 moves':'Tide open · Next move';
   }
  }
  if(b.portals&&pending&&(moves===0||engine.adj[current.at].some(j=>b.portals.includes(j))))return 'Enter either spiral to jump.';
 }
 if(dive.mode==='strait'){
  if(b.anchor!=null&&!(current.mask&engine.key))return 'Anchor stops the flow.';
  if(b.tide!=null&&pending)return engine.tideOpen(current)?'Tide open · Cross now':'Tide closed. Move to wait.';
  if(b.jelly&&pending)return 'Avoid jelly and triangle.';
  if(b.fragile!=null&&current.spent&&pending&&!engine.route(current))return 'Reef gone. Restart.';
  if(b.dive!=null&&current.spent&&pending&&!engine.route(current))return 'Arch used. Restart.';
  if(b.clam!=null&&!(current.mask&engine.bits[b.clam]))return 'Follow the shell arrow.';
  if(b.twins&&(current.mask&engine.twins)!==engine.twins)return 'Pink pearls in a row.';
  if(b.portals&&pending)return 'Swim into a spiral.';
  if(b.dive!=null&&!current.spent)return 'Dive under the arch.';
  if(b.fragile!=null&&!current.spent)return 'Cracked reef breaks.';
 }

 if(engine.key&&!(current.mask&engine.key)&&b.patrol&&pending)return 'Find the key. Avoid the alert.';
 if(b.patrol&&pending)return b.animal==='crab'?'Avoid crab and triangle.':'Avoid jelly and triangle.';
 if(engine.key&&!(current.mask&engine.key))return 'Find the key for the gate.';
 if(!pending)return 'Now reach the red X!';
 if(b.flow!=null&&b.anchor==null)return (b.turtle?'Turtle':'Current')+' carries you '+boost()+(boost()===1?' tile.':' tiles.');
 if(dive.mode==='journey'&&dive.index<3)return tips[dive.index];
 if(dive.mode==='journey'&&dive.index===3&&path.length===1)return 'Which pearl comes first?';
 return dive.pin?'Pearls first, then the chest!':'Collect pearls, then X.';
}
function showObstacles(cur){
 if(b.key!=null){
  const open=!!(cur.mask&engine.key);
  cells[b.key].firstChild.style.display=open?'none':'block';
  cells[b.gate].title=open?'Open gate':'Locked gate';cells[b.gate].classList.toggle('open',open);cells[b.gate].innerHTML=icon(open?'check':'lock');
 }
 if(b.patrol){
  const at=engine.patrol(cur),next=engine.patrol(cur,1);
  for(const j of new Set(b.patrol)){
   const cell=cells[j];
   cell.classList.toggle('danger',j===at);
   cell.classList.toggle('forecast',j===next);
   cell.title=j===next?'Next patrol position':j===at?(b.animal==='crab'?'Crab':'Jellyfish'):'';
   if((j===at)!==!!cell.firstChild)cell.innerHTML=j!==at?'':b.animal==='crab'?'<i class="crab"></i>':art.badge(6);
  }
 }
 art.specials(b,cells,engine,cur,geo);
 cells[b.goal].classList.toggle('ready',cur.mask===engine.win);
}
function paint(){
 const cur=path.at(-1),legal=engine.adj[cur.at].filter(j=>engine.advance(cur,j));
 const waiting=engine.all&~cur.mask;
 let left=0;
 for(const j of b.treasures){
  const live=!!(waiting&engine.bits[j]);if(live)left++;
  cells[j].classList.toggle('gem',live);cells[j].firstChild.hidden=!live;
 }
 cells.forEach((c,j)=>{
  c.classList.toggle('activeFin',j===cur.at);
  c.classList.toggle('legal',legal.includes(j));
  c.classList.toggle('starter',dive.mode==='journey'&&dive.index===0&&path.length===1&&j===13);
 });
 showObstacles(cur);
 position(fin,cur.at);
 const prev=path.at(-2);
 if(prev){
  const ride=cur.via===b.flow&&cur.at!==cur.via;
  const [x,y]=geo.xy(ride?cur.at:cur.via),[xx,yy]=geo.xy(ride?cur.via:prev.at);
  fin.dataset.dir=x===xx?(y<yy?'up':'down'):x<xx?'left':'right';
 }else fin.dataset.dir='right';
 const pts=[];
 for(const p of path){if(p.via!==p.at)pts.push(p.via);pts.push(p.at)}
 const point=i=>geo.xy(i).map(z=>(z+.5)*side).join(',');
 // Split the wake at teleporters instead of drawing across impassable terrain.
 if(b.portals){
  const lines=[[]];for(const p of path){if(p.via!==p.at){lines.at(-1).push(p.via);if(b.portals.includes(p.via))lines.push([])}lines.at(-1).push(p.at)}
  trail.parentElement.querySelectorAll('.hopLine').forEach(l=>l.remove());
  trail.setAttribute('points',lines.shift().map(point).join(' '));
  for(const a of lines){const v=trail.cloneNode();v.classList.add('hopLine');v.setAttribute('points',a.map(point).join(' '));trail.parentElement.append(v)}
 }else trail.setAttribute('points',pts.map(point).join(' '));
 $('moves').textContent=path.length-1;
 $('pearls').textContent=(b.treasures.length-left)+'/'+b.treasures.length;
 const limit=goldLimit();
 $('target').textContent=limit;$('target').style.color=path.length-1>limit?'#ffc9ac':'';
 $('goal').textContent=instruction(cur,waiting);
}
function restoreFocus(){if(!panel.open)board.focus({preventScroll:true})}
function begin(mode,index,steps=[],day=T.dayKey(),pending=[],revision=1,draft=null){
 if(!T.unlocked(save,mode,index,day))return;
 if(dive&&mode==='daily'&&dive.mode!=='daily'&&!engine.won(path.at(-1))){
  record('beforeDaily',{mode:dive.mode,index:dive.index});
 }
 if(dive&&(dive.mode!==mode||dive.index!==index||mode==='daily'&&day!==dive.date))freezeRun();
 clearView();remaining=[];held=null;wasPlanning=false;view='';panel.close();busy=false;lastResult=null;
 dive=T.stage(mode,index,day);b=dive.b;engine=T.game(b);path=[engine.initial];
 audio.begin(dive);
 if((b.revision||1)!==revision){steps=[];pending=[];draft=null}
 for(const j of steps.slice(0,10000)){
  const s=engine.advance(path.at(-1),j);if(!s||engine.won(s)){path=[engine.initial];pending=[];break}
  path.push(s);
 }
 if(!pending?.length&&path.length===steps.length+1)held=P.restore(engine,b,path.at(-1),draft);
 document.body.dataset.sea=String(dive.region);
 document.body.dataset.milestone=dive.pin?String(dive.pin.goal):'';
 document.body.classList.toggle('coastVault',!!dive.pin);
 board.setAttribute('aria-label','Gather pearls and reach '+(dive.pin?'the '+dive.pin.title+' chest':'X')+'. Use arrows, drag a route, or tap along a row or column.');
 $('where').innerHTML=dive.pin?pinArt(dive.pin)+dive.title:'';
 if(!dive.pin)$('where').textContent=dive.title;
 $('where').title=dive.name?'Coral Coast · '+dive.name:dive.title;
 document.body.classList.toggle('large',b.width!==b.height);
 $('chapter').textContent=dive.label;
 $('toast').textContent='';renderBoard();
 const kind=mode==='journey'?(index===53?0:index===63?5:null):null;
 if(kind!=null&&path.length===1&&!held&&!pending?.length&&!recall('channel'+kind))channelTip(kind);
 else{dream();restoreFocus()}
 if(path.length===steps.length+1&&Array.isArray(pending)&&pending.length<=10000)queued(pending);
 freezeRun();
}
function onward(){
 if(account.ticket)return showLaunch();
 runFrom('journey',account.completed>=1003?account.upgrade?.index??1002:account.completed);
}
function resume(){
 if(engine.won(path.at(-1)))return onward();
 clearView();panel.close();view='';restoreFocus();runStep();
}
function move(j,duration=108,bank=0){
 if(panel.open||busy||!engine)return false;
 const from=path.at(-1),to=engine.advance(from,j);
 if(!to)return false;
 const warp=to.at!==to.via,ride=warp&&to.via===b.flow;
 fin.style.setProperty('--swim-time',(warp||reduced()?0:duration)+'ms');
 fin.style.setProperty('--swim-ease',bank?'cubic-bezier(.23,.36,.45,.93)':remaining.length?'linear':'cubic-bezier(.24,.38,.42,1)');
 ads.playing(true);
 path.push(to);paint();autosave();
 if(!reduced()&&!account.ext.lite){
  const loc=j=>geo.xy(j).map(t=>t*side+'px').join(' ');
  if(bank){
   const base=fin.dataset.dir==='left'?6:fin.dataset.dir==='right'?-6:0;
   fin.animate?.([{rotate:base+'deg'},{rotate:base+bank*17+'deg',offset:.72},{rotate:base+'deg'}],
     {duration:duration+48,easing:'ease-in-out'});
  }
  if(ride){
   fin.animate?.([{translate:loc(from.at)},{translate:loc(to.via),offset:.35},{translate:loc(to.at)}],{duration:duration,easing:'ease-in-out'});
  }else if(warp){
   // Fade out at the mouth, then emerge at the partner. Never fly across rocks.
   fin.animate?.([{translate:loc(from.at),opacity:1},{translate:loc(to.via),opacity:0,transform:'scale(.16)',offset:.47},
     {translate:loc(to.at),opacity:0,transform:'scale(.16)',offset:.53},{translate:loc(to.at),opacity:1}],
     {duration:Math.min(duration,315),easing:'ease-in-out'});
  }
  const wake=document.createElement('i');wake.className='splash'+(duration<95?' swift':'')+(bank?' bend':'');position(wake,warp?to.via:from.at);board.append(wake);
  setTimeout(()=>wake.remove(),500)
 }
 audio.step(b,engine,from,to);
 if(to.mask&~from.mask){
  react();
  const el=$('pearls');if(!reduced())el.animate?.([{color:'#fff389',scale:'1.24'},{color:'white',scale:'1'}],{duration:340});
 }
 if(engine.won(to)){
  ads.playing(false);pointer=null;busy=true;const moves=path.length-1;freezeRun();if(!dive.pin)audio.win();
  const started=performance.now();
  persist(d=>T.finish(d,dive,moves)).then(result=>{
   lastResult=result;
   setTimeout(()=>{busy=false;if(dive.pin)medalMoment(result);else victory(result)},Math.max(0,(reduced()?0:345)-(performance.now()-started)));
  }).catch(()=>{busy=false;message('Dive complete','The result could not be recorded. Your previous best is safe.',btn('continue','Continue','primary'))});
 }
 return true;
}
function locate(e,r=board.getBoundingClientRect()){return [(e.clientX-r.left)/side,(e.clientY-r.top)/side]}
function square(x,y){
 // The medal floats up to a quarter tile above the top edge. Accept that
 // part of the prize for taps and strokes, never a neighbouring board tile.
 const col=Math.floor(x);
 if(dive.pin&&!geo.turn&&y<0&&y>=-.35&&geo.index(col,0)===b.goal)return b.goal;
 return geo.index(col,Math.floor(y));
}
// A failed release keeps a separate, editable draft. A new gesture copies
// that draft, so a cancelled pointer can't accidentally start a partial run.
board.onpointerdown=e=>{
 if(!b||busy||pointer||remaining.length||e.isPrimary===false||e.button!==0||panel.open)return;
 e.preventDefault();restoreFocus();board.setPointerCapture(e.pointerId);
 const [x,y]=locate(e),j=square(x,y);
 pointer=Object.assign(P.press(engine,b,path.at(-1),j,held),{x,y,p:e.pointerId,start:j,moved:false});
 const end=P.tip(pointer);
 if(pointer.sketched.length&&b.portals?.includes(end.via)&&j!==end.at&&!pointer.blocked.length)pointer.warp=end.at;
 preview();
};
function traceSample(p,e,rect){
 const [x,y]=locate(e,rect),a=p.x,z=p.y,n=Math.min(300,Math.ceil(6*Math.hypot(x-a,y-z)));
 p.x=x;p.y=y;
 for(let k=1;k<=n;k++){
  const j=square(a+(x-a)*k/n,z+(y-z)*k/n);
  if(j<0||j===p.last)continue;
  if(j!==p.start)p.moved=true;
  // A dive or whirlpool can carry the fin right across the board. Ignore
  // intermediate touch samples on the way to its exit, never the next stroke.
  if(p.warp!=null){if(j===p.warp){p.warp=null;p.last=j;p.changed=true}continue}
  const before=P.tip(p);
  P.visit(p,engine,b,j);p.changed=true;
  const after=P.tip(p);
  if(before!==after&&after.via!==after.at&&after.via!==b.flow)p.warp=after.at;
 }
}
function drag(e){
 if(!pointer||e.pointerId!==pointer.p)return;
 const p=pointer,rect=board.getBoundingClientRect();
 for(const sample of e.getCoalescedEvents?.()||[])traceSample(p,sample,rect);
 traceSample(p,e,rect);
 if(p.changed){p.changed=false;preview()}
}
board.onpointermove=drag;
board.onpointerup=e=>{
 if(pointer?.p!==e.pointerId)return;
 drag(e);if(!pointer)return;
 const p=pointer;
 // Touching the ring to resume, then lifting without moving, leaves it
 // editable. Tap the original fin to clear an uncommitted draft.
 if(held&&!p.moved&&p.start!==p.origin.at&&held.sketched.some(s=>s.at===p.start)){
  releaseInput();return;
 }
 held=p.blocked.length?p:null;
 releaseInput();
 if(held){audio.miss();freezeRun();return}
 if(p.sketched.length)queued(p.sketched.map(s=>s.via));
 else freezeRun();
};
board.onpointercancel=board.onlostpointercapture=e=>{if(pointer?.p===e.pointerId)releaseInput()};
window.addEventListener('blur',releaseInput);
document.addEventListener('keydown',e=>{
 if((view==='opening'||view==='channel')&&panel.open&&/^Arrow/.test(e.key))resume();
 if(panel.open||!b||busy||e.ctrlKey||e.altKey||e.metaKey||pointer)return;
 const dir={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]}[e.key];
 if(dir){
  e.preventDefault();if(remaining.length)return;
  const [x,y]=geo.xy(held?P.tip(held).at:path.at(-1).at);
  const j=geo.index(x+dir[0],y+dir[1]);
  if(held){
   const next=engine.advance(P.tip(held),j);
   if(next){
    const steps=held.sketched.map(s=>s.via);steps.push(j);
    held=null;queued(steps);
   }
  }else if(!move(j)&&!e.repeat)audio.miss();
  return;
 }
 if(e.repeat)return;
 const a={r:'retry',m:'map',c:'style',d:'today',escape:'menu'}[e.key.toLowerCase()];
 if(a){e.preventDefault();action(a)}
});
new ResizeObserver(()=>renderBoard(false)).observe(stage);


function show(where,title,content,{kicker='',back='resume',cls='',close=true}={}){
 ads.playing(false);clearView();view=where;menuBack=back;panel.className=cls;
 if(!panel.open){freezeRun();guardBack()}
 box.innerHTML=(close?btn(back,back==='resume'?icon('close'):'‹','close',back==='resume'?'aria-label="Close"':'aria-label="Back"'):'')+
  `<header>${kicker?'<div class="kicker">'+kicker+'</div>':''}<h2 id="heading">${title}</h2></header>${content}`;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
 (box.querySelector('button.primary:not(:disabled)')||box.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
}
function message(title,text,buttons){show('message',title,'<p>'+text+'</p><div class="stack">'+buttons+'</div>',{close:false})}
function fins(n){
 return `<div class="fins tier${n}" aria-label="${n} fins">${[1,2,3].map(i=>`<i class="${i>n?'dim':''}"></i>`).join('')}</div>`;
}
function ticketCard(){
 const {coins,cleared,ticket,fare}=account;
 const progress=ticket?'Boarding pass ready':cleared===1000?'At Launch Lagoon':'Launch Lagoon · Dive 1,000';
 const note=ticket?'Ticket paid · '+number(coins-fare)+' left':coins>=fare?'Fare saved · '+number(1000-cleared)+' dives left':number(coins)+' / '+number(fare)+' coins';
 return `<div class="fund boarding"><div class="ticketIcon" aria-hidden="true">${gift(15)}</div><div>
 <h3>Moon ticket</h3><span>${note}</span>
 <progress aria-label="Moon ticket fund" max="${fare}" value="${Math.min(coins,fare)}"></progress>
 <p class="minor">${progress}</p></div></div>`;
}
function inkTrade(first,gain,rate){
 const pearls=b.treasures.length;
 const units=pearls+' pearl'+(pearls===1?'':'s');
 let receipt=units+' × '+rate+' coin'+(rate===1?'':'s');
 if(!first)receipt=gain?'Better price on '+units:'Best price already paid';
 return `<section class="shop" aria-label="Pearls to Money">
 <div class="vendor"><img src="images/ink.webp" class="buyer" alt="Ink, the pearl dealer" width="440" height="330">
 <i class="tokenTurn" aria-hidden="true"></i></div>
 <div class="counter"><small>INK’S</small><h3>Pearls to Money</h3>
 <div class="trade"><span>${receipt}</span><b>${gain?'+'+gain+(gain===1?' coin':' coins'):'No extra coins'}</b></div></div></section>`
}
function victory(result,returning=false){
 refreshToday();refreshBadge();
 const {first,previous,rating,improved,gain,finds,newTicket}=result;
 const {mode,index,opt}=dive,n=index-2;
 const done=account.cleared===1000;
 let lines='',actions='',label=['','Blue fin','Silver fins','Golden fins!'][rating.fins];
 if(mode==='journey'){
  if(index===0){
   label=first?'First pearl sold!':label;
   lines='<p class="quote">“I’ll sell my pearls for a ticket to the Moon!” <strong>Haiko</strong></p>';
  }else if(index===1&&first)lines='<p class="minor">Shorter routes pay more. Gold earns three coins per pearl.</p>';
  else if(index===2&&first)lines='<p class="minor">Follow the map to Launch Lagoon.</p>';
  else if(n>0&&first&&!done&&n%60===0)lines=`<p>New waters · ${T.series.chapters[n/60]}</p>`;
  else if(n===1&&rating.fins<3)lines='<p class="minor">A better sale pays the difference.</p>';
  if(done&&account.ticket){
   actions+=btn('launch','Fly to the Moon','primary');
   if(newTicket)lines+='<p>Moon ticket secured. Time for liftoff!</p>';
  }else if(done){
   lines+=`<p>All 1,000 dives complete! Earn ${number(account.fare-account.coins)} more coins by improving your routes.</p>`;
   actions+=btn('continue','Improve dive '+(account.upgrade.index-2),'primary');
  }else{
   const next=first?'play:'+(index+1):'continue';
   actions+=btn(next,index===2?'Dive into Coral Coast':first?'Next dive':'Continue journey','primary');
  }
  if(n>0&&n%5===0&&!account.ticket)actions+=btn('bonus:'+n/5,icon('star')+'Bonus reef '+n/5,'bonusLink');
 }else if(mode==='strait'){
  lines='<div class="trade">'+art.badge(b.type)+'<b>'+dive.title+' · '+(b.round+1)+' / 5</b></div>';
  actions+=index<=32?btn('lesson:'+(index+8),'Next crossing','primary'):btn('expeditions','More expeditions','primary');
  actions+=btn('journey','Continue adventure');
 }else if(mode==='bonus'){
  lines=`<div class="trade">${icon('star')}<b>${first?'Reef star earned!':'Reef star banked'}</b></div><p>${account.stars} / 200 stars · Tap Haiko for fin colours.</p>`;
  actions+=btn('continue','Continue journey','primary')+btn('finShop','See colours');
 }else{
  const sum=account.ext.daily.scores.reduce((a,b)=>a+b,0);
  lines=`<p>${index===2?'Daily complete · '+sum+' moves. Come back tomorrow!':'Today’s total · '+sum+' moves'}</p>`;
  const next=index<2&&dive.date===T.dayKey();
  if(next)lines+=dailyPrize();
  if(next)actions+=btn('daily:'+(index+1),'Next daily dive','primary');
  actions+=btn('dailyBack','Back to previous dive',next?'':'primary');
  if(!next)actions+=btn('daily',ads.ready()&&T.canDouble(account)?'Results & optional bonus':'Today’s results');
 }
 if(finds.length){
  // The ten-dive reward leads even when another treasure unlocks here.
  const sorted=dive.pin?[...finds].sort((a,b)=>Number(b===dive.pin.id)-Number(a===dive.pin.id)):finds;
  lines=celebrate(sorted)+lines;
 }
 if(improved)lines+=`<p class="minor">New record · ${previous-rating.score} fewer moves</p>`;
 const scene=mode==='journey'&&gain>0&&!returning&&!reduced()&&!account.ext.lite;
 const buttons=`<div class="stack resultActions">${actions}<div class="row">${btn('retry','Try again')}${btn('map','Map')}</div></div>`;
 const score=`<div class="resultScore">${rating.score} moves <em>·</em> ${rating.score===opt?'Perfect route':'Shortest '+opt}</div>`;
 if(mode==='journey'){
  const prize=dive.pin&&finds.includes(dive.pin.id);
  if(prize)label='Medal unlocked!';
  show('result',label,`${inkTrade(first,gain,rating.fins)}
   <div class="receipt">${fins(rating.fins)}${score}${prize?lines+ticketCard():ticketCard()+lines}</div>${buttons}`,
   {kicker:dive.label,close:false,cls:'results deal'+(prize?' pinReward':'')});
 }else{
  show('result',label,`${fins(rating.fins)}${score}${lines}${buttons}`,{kicker:dive.label,close:false,cls:'results'});
 }
 if(finds.length&&!returning)panel.classList.add('treasureMoment');
 if(scene){
  panel.classList.add('selling');
  later(()=>audio.shot('coins',.77),490);
  later(skipSale,1100);
 }
 if(newTicket)later(showLaunch,reduced()?500:2450);
}
function skipSale(){panel.classList.remove('selling')}
function closePage(){
 if(view==='flight')return closeFlight();
 if(view==='result'){
  if(dive.mode==='strait')return expeditions();
  if(dive.mode==='daily')return daily();
  return onward()
 }
 if(engine.won(path.at(-1))&&lastResult)return victory({...lastResult,newTicket:false},true);
 resume()
}
function menu(){
 show('menu',gameLogo,`${ticketCard()}
 <div class="stack"><div class="stack">${btn('resume','Continue · '+dive.title,'primary')}</div>
 ${dive.mode!=='journey'?btn('journey','Return to adventure'):''}
 <div class="row">${btn('map',icon('map')+'Adventure')}${btn('challenges',icon('star')+'Challenges')}</div>
 <div class="row">${btn('settings',icon('options')+'Settings')}${btn('guide',icon('guide')+'How to play')}</div></div>
 <p class="minor">${memoryOnly?(saveError||'Session only. Progress cannot be saved here.'):'Progress saves on this device.'}</p>`,{cls:'hub'});
}
function settings(){
 const e=account.ext;
 show('settings','Settings',`<div class="stack options">
 ${[['sound','Sound',!audio.muted],['motion','Reduce motion',reduced()],['lite','Low graphics',e.lite],['contrast','High contrast',e.contrast]].map(([k,label,value])=>btn(k,label+'<b>'+(value?'On':'Off')+'</b>','dailyRow','aria-pressed="'+!!value+'" '+(k==='motion'&&reduce.matches?'disabled':''))).join('')}
 ${btn('mix',icon('options')+'Sound mix','audioOpen')}
 <p>Draw from the fin. Release to swim. Red line? Drag again from the ring.</p>
 ${reduce.matches?'<p class="minor">Reduced motion follows your device.</p>':''}</div>
 ${btn('resume','Back to dive','primary')}`,{back:'menu'})
}
function mixPanel(){
 const labels={music:'Music',ambient:'Waves',fx:'Effects',voice:'Haiko'};
 const rows=Object.entries(labels).map(([key,title])=>{
  const v=audio.levels[key];
  return `<label class="volume"><span>${title}</span><input aria-label="${title}" type="range" min="0" max="100" step="1" value="${v}" data-level="${key}"><output>${v}%</output></label>`;
 }).join('');
 const samples=[['pearl','Pearls'],['warp','Whirlpool'],['win','Victory'],['voice','Haiko']];
 show('mix','Sound mix',`
 ${btn('sound','Sound<b>'+(audio.muted?'Off':'On')+'</b>','dailyRow','aria-pressed="'+!audio.muted+'"')}
 <div class="levels">${rows}</div>
 <div class="auditions"><h3>Listen</h3><div class="clips">
 ${samples.map(([key,title])=>btn('listen:'+key,'<span aria-hidden="true">▶</span>'+title)).join('')}
 </div><p class="minor" id="mixNote" role="status"></p></div>
 ${btn('resume','Back to dive','primary')}`,{back:'settings',cls:'mixPanel'});
 const refresh=()=>{
  const {fx,voice}=audio.levels;
  for(const [key] of samples)box.querySelector('[data-go="listen:'+key+'"]').disabled=
   audio.muted||!(key==='voice'?voice:key==='win'?voice||fx:fx);
  $('mixNote').textContent=audio.muted?'Sound is off.':audio.failed?'Some sounds are unavailable. Tap to try again.':'';
 };
 for(const slider of box.querySelectorAll('input[data-level]')){
  slider.oninput=()=>{
   audio.level(slider.dataset.level,slider.valueAsNumber);
   slider.nextElementSibling.textContent=slider.value+'%';refresh();
  };
  slider.onchange=()=>{
   const mix={...audio.levels};
   persist(data=>{
    T.change(data).mix35=mix;
    data.settings.music=mix.music>0;
    data.settings.ambient=mix.ambient>0;
   });
  };
 }
 refresh();
}
let challengeBack='menu',guideBack='menu';
function challenges(){
 const saved=['bonus','strait'].map(m=>currentRun(m)).filter(r=>r?.steps.length).map(r=>btn('slot:'+r.mode,'Resume · '+T.stage(r.mode,r.index,r.date).title+' · '+r.steps.length+(r.steps.length===1?' move':' moves'),'saved')).join('');
 show('challenges','Challenges',`<div class="stack">${saved}
 ${btn('expeditions','Expeditions · '+Object.keys(account.ext.straits||{}).length+' / 40','primary')}
 ${btn('reefs','Bonus reefs · '+account.stars+' / 200')}</div>
 <p class="minor">Learn new moves in Expeditions. Each five adventure dives open a bonus reef.</p>`,{back:challengeBack})
}
function reefList(pg){
 const count=Math.floor(account.cleared/5),p=Math.max(0,Math.min(9,pg||0));
 show('reefs','Bonus reefs',`<div class="row">${btn('reefs:'+(p-1),'Previous','',p?'':'disabled')}${btn('reefs:'+(p+1),'Next','',p===9?'disabled':'')}</div>
 <div class="reefList">${Array.from({length:20},(_,i)=>{const j=p*20+i+1;return btn('bonus:'+j,(account.ext.reefs?.[j]?'★ ':'')+j,'',j>count?'disabled':'')}).join('')}</div>
 <p>${count===200?'All reefs unlocked!':'Next reef at adventure dive '+(count+1)*5+'.'}</p>
 ${btn('journey','Continue adventure','primary')}`,{back:'challenges',kicker:count+' / 200 open'})
}
function expeditions(){
 show('expeditions','Expeditions',`<div class="missions">${S.names.map((name,i)=>{
 const n=Array.from({length:5},(_,k)=>account.ext.straits?.[i+1+8*k]).filter(Boolean).length;
 return btn('course:'+i,art.badge(i)+'<b>'+name+'</b><small>'+n+' / 5</small>','mission')
 }).join('')}</div><p class="minor">One new rule at a time. Win a medal for each first crossing.</p>`,{back:'challenges',cls:'wide'})
}
function course(i){
 const g=account.ext.straits||{};
 show('course',S.names[i],`<div class="lessonIcon">${art.badge(i)}</div><p>${S.guide[i]}</p>
 <div class="row">${Array.from({length:5},(_,j)=>{
  const k=i+1+j*8,ok=j===0||g[k-8];
  return btn('strait:'+k,(g[k]?'✓ ':'')+(j+1),ok&&!g[k]?'primary':'',ok?'':'disabled')
 }).join('')}</div>
 <p class="minor">Gather every pearl and finish on the red X.</p>`,{back:'expeditions',kicker:'Expeditions'})
}
function guide(){
 const rules=S.names.map((name,i)=>`<li>${art.badge(i)}<div><b>${name}</b><span>${S.guide[i]}</span></div></li>`);
 if(dive.mode==='strait')rules.unshift(...rules.splice(b.type,1));
 show('guide','How to play',`
 ${b.portals||b.tide!=null?'<div class="channelActions">'+
    (b.portals?btn('channel:0','Watch · Whirlpools'):'')+
    (b.tide!=null?btn('channel:5','Watch · Turning tide'):'')+'</div>':''}
 <div class="guide">
 <p><img src="images/skins/haiko-fin.webp" alt="">Draw through pearls to the ${dive.pin?'treasure chest':'red X'}. Release to swim. Tap a distant tile in the same row or column for a straight swim.</p>
 <p><i class="pearl"></i>${b.tide!=null||b.patrol||b.jelly?'Moving back counts as a move.':'Drag back to edit.'} A red route stays put. Drag from the ring to fix it, or tap the fin to clear your plan.</p>
 <p>${dive.pin?'<i class="guideChest"></i>Finish here for the '+dive.pin.title+' medal. '+dive.pin.hint:'<i class="flag"></i>Corals, islands and rocks block movement.'} Plan shows total moves. Finish within Target for a golden route.</p>
 <p>${icon('flow')}Each chevron carries you one tile. A ring marks your landing. Turtles give the same ride. Find the key before the gate.</p>
 <p><i class="crab"></i>Watch the crab or jelly as you draw. The triangle warns where it moves next.</p>
 </div>
 ${btn('resume','Back to dive','primary')}
 <details class="rules" ${dive.mode==='strait'?'open':''}><summary>Expedition tiles</summary><ul>${rules.join('')}</ul></details>
 <p class="minor">Arrows to swim · R Restart · M Map · C Wardrobe · D Daily</p>
 ${btn('story','Haiko’s story')}`,{back:guideBack});
}
let storyBack='guide';
function story(){
 show('story','A ticket to the Moon',`<div class="wishScene"><span class="wishHaiko">${portrait(clothes(),T.wardrobe(account).pose)}</span><img src="images/moon-dream.webp" alt="A rocket flying to the Moon"></div>
 <p>“Every night I see the Moon in the water. I want to swim up there!”</p>
 <div class="storyInk"><img src="images/ink.webp" alt="Ink the pearl dealer"><p>“Psst! Bring me pearls, kid. One coin each for blue, two for silver, three for gold.”</p></div>
 <p>Haiko sells pearls to Ink to buy a Moon ticket. The rocket leaves from Launch Lagoon at dive 1,000.</p>
 ${ticketCard()}
 <div class="row">${btn('replayOpen','Watch intro')}${btn('resume','Let’s dive','primary')}</div>`,{back:storyBack,kicker:'Haiko’s dream',cls:'moonStory'});
}
// A short, skippable first dive. Both sentences also work without motion.
function opening(){
 show('opening','A ticket to the Moon',`<div class="nightSky">
   <div class="starlight"></div><img class="moonshot" src="images/moon-dream.webp" alt="Rocket heading to the Moon">
   <div class="smallDream">${portrait(null,7)}<p>“I want to swim among the stars!”</p></div>
   <div class="dealDream"><p>“Sell me your pearls, Haiko. You’ll have your Moon ticket in no time!” <b>Ink</b></p><img src="images/ink.webp" alt="Ink the pearl dealer"></div>
  </div>${btn('goDive','Let’s dive','primary')}`,{kicker:gameLogo,back:'goDive',cls:'prologue',close:false});
 if(!reduced())later(()=>{if(view==='opening')leaveOpening()},7800);
}
function leaveOpening(){
 resume();
 firstWish=true;dream();audio.speak('hi');
}
function dailyPrize(){
 const state=T.dailyStatus(account);
 const prize=account.ext.daily?.prize;
 const next=T.nextOutfit(account);
 if(state.done&&prize!=null)return `<div class="dailyGift">${gift(prize)}<b>Today’s outfit · ${account.items[prize].title}</b></div>`;
 return next?`<div class="dailyGift">${gift(next.id)}<b>${state.done?'Next outfit':'Finish all three for'} · ${next.title}</b></div>`:'<p>Wardrobe complete · Beat your best daily score!</p>';
}
let dailyDate='';
function startDaily(){
 if(dive.mode==='daily')return leaveDaily();
 const {done,completed,date}=T.dailyStatus(account);
 const existing=currentRun('daily');
 if(existing?.steps.length||existing?.pending?.length||existing?.draft)return resumeMode('daily');
 if(done)return daily();
 runFrom('daily',completed,date);
}
function leaveDaily(){
 const prior=recall('beforeDaily');
 if(prior&&['journey','strait','bonus'].includes(prior.mode)&&Number.isInteger(prior.index)&&T.unlocked(save,prior.mode,prior.index)){
  return runFrom(prior.mode,prior.index);
 }
 resumeMode('journey');
}
function daily(notice='',bonus=null){
 const {date,scores,completed,done}=T.dailyStatus(account);
 dailyDate=date;
 const items=['Easy','Medium','Hard'].map((k,i)=>btn('daily:'+i,
  `<b>${k}</b> <span>${scores[i]?scores[i]+' moves':i===completed?'Dive in':'Locked'}</span>`,'dailyRow '+(i===completed?'primary':''),i>completed?'disabled':'')).join('');
 show('daily','Daily Challenge',`${bonus!=null?celebrate([bonus]):dailyPrize()}${notice?'<p role="status">'+notice+'</p>':''}
 <div class="stack">${items}</div><div class="trade">${gift(16)}<b>${account.items[16].earned?'Luminous Pearl earned':account.dailyCount+' / 7 days'}</b></div>
 <p class="minor">${done?'Best total · '+scores.reduce((a,b)=>a+b,0)+' moves. ':''}New dives at local midnight.</p>
 ${(done&&offer())||btn(dive.mode==='daily'?'dailyBack':'resume','Back to dive',done?'primary':'')}`,{kicker:date,back:dive.mode==='daily'?'dailyBack':'resume',cls:'dayCard'+(bonus!=null?' treasureMoment':'')});
}
function map(start){
 const focus=Math.min(account.cleared+1,1000),at=Math.max(1,Math.min(start??focus,1000));
 const jump=T.worlds.map((world,w)=>{
  const end=Math.min(1000,360*(w+1));
  const options=T.series.chapters.slice(6*w,6*w+6).map((name,k)=>{
   const n=(6*w+k)*60;
   return '<option value="'+(n+1)+'">'+(n+1)+'–'+Math.min(1000,n+60)+' · '+name+'</option>'
  }).join('');
  return '<optgroup label="'+world+' · '+(360*w+1)+'–'+end+'">'+options+'</optgroup>';
 }).join('');
 const next=account.completed<3?'Finish training':account.ticket?'Replay flight':account.cleared===1000?'Improve dive '+(account.upgrade.index-2):'Dive '+focus;
 show('map','Water World',`<div class="row jumper"><select id="jump" aria-label="Jump to chapter">${jump}</select>${btn('lessons','Training')}</div>
 <div id="vista" data-sea="0"><i class="horizon islands"></i><i class="horizon abyss"></i>
 <div id="atlas" tabindex="0" aria-label="Adventure chart"><div id="routeStrip"></div></div></div>
 <div class="row compass">${btn('here','Find Haiko')}${btn('continue',next,'primary')}</div>`,{kicker:account.cleared+' / 1,000 dives',cls:'wide atlas',back:mapBack});
 const sc=$('atlas'),vista=$('vista'),strip=$('routeStrip'),select=$('jump'),H=680,slot=68,cache=new Map();
 const bar=document.createElement('progress');bar.max=1000;bar.value=account.cleared;bar.setAttribute('aria-label','Adventure progress');box.querySelector('header').append(bar);
 strip.style.height=H*100+'px';
 const offset=n=>(1000.5-n)*slot;
 const x=n=>50+18*Math.sin(n*Math.PI/2.5);

 function segment(i){
  const first=i*10+1,el=document.createElement('section');
  el.className='strip';el.style.top=(99-i)*H+'px';
  const base=(99-i)*H,pts=[];
  // Every section samples the same continuous curve. Adjacent sections
  // share exactly one endpoint, including when the map viewport is resized.
  for(let j=i?0:5;j<=(i<99?100:95);j++){
   const n=first-.5+j/10;
   pts.push(x(n).toFixed(3)+','+(H-j*H/100).toFixed(2));
  }
  let html='';
  for(let n=first;n<first+10;n++){
   const y=offset(n)-base,locked=n>focus||account.completed<3,d=T.stage('journey',n+2);
   const {moves:score,tier=''}=T.journeyBest(account,d);
   const medal=d.pin?pinArt(d.pin):'';
   const label='Dive '+n+(locked?', locked':score?', '+score+' moves, '+tier:tier?', previous medal '+tier:', next dive')+
    (d.pin?', '+d.title+' · '+d.pin.title:'');
   html+=btn('play:'+(n+2),n+medal+(n===focus?'<img src="images/haiko-map-upright.webp" alt="">':score?'<i></i>':''),
     'node '+tier+(d.pin?' milestoneNode':'')+(n===focus?' current':''),'aria-label="'+label+'" style="left:'+x(n)+'%;top:'+y+'px" '+(locked?'disabled':''));
   if(n%5===0)html+=btn('bonus:'+n/5,icon('star')+(account.ext.reefs?.[n/5]?'✓':n/5),'reefDot','aria-label="Bonus reef '+n/5+'" style="top:'+y+'px" '+(n>account.cleared?'disabled':''));
  }
  el.innerHTML='<svg class="pathline" viewBox="0 0 100 '+H+'" preserveAspectRatio="none"><polyline points="'+pts.join(' ')+'" vector-effect="non-scaling-stroke" /></svg>'+html;
  strip.append(el);cache.set(i,el);
 }
 function refresh(){
  const center=Math.max(0,Math.min(99,99-Math.floor((sc.scrollTop+sc.clientHeight/2)/H)));
  for(const [i,el] of cache)if(Math.abs(center-i)>1){cache.delete(i);el.remove()}
  for(let i=Math.max(0,center-1);i<=Math.min(99,center+1);i++)if(!cache.has(i))segment(i);
  const c=Math.max(0,Math.min(16,Math.floor(center/6)));select.selectedIndex=c;
  const sea=T.atSea(center*10+1);
  vista.dataset.sea=String(sea);
  mapStart=center*10+1;
 }
 const go=(n)=>{sc.scrollTop=offset(n)-sc.clientHeight*.5;refresh()};
 sc.onscroll=refresh;select.onchange=()=>go(+select.value);
 box.querySelector('[data-go="here"]').onclick=()=>go(focus);
 go(at);let r=new ResizeObserver(()=>refresh());r.observe(sc);
 mapCleanup=()=>{r.disconnect();sc.onscroll=null};
}

function lessons(){
 show('lessons','Training',`<div class="stack">${['First pearl','Pearl trail','Coral lesson'].map((name,i)=>btn('play:'+i,name,'',i>account.completed?'disabled':'')).join('')}</div>`,{back:'map'});
}
const range=(start,end)=>Array.from({length:end-start},(_,i)=>start+i);
const collections=[
 ['Journey',range(0,16).concat(range(25,42))],
 ['Medals',[...T.coast.pins.map(p=>p.id),16,...range(17,25),...range(56,60)]],
 ['Trails',range(50,56)],
 ['Outfits',T.outfits.entries.map(v=>v.id)]
];
function prizeLine(i){
 const g=account.items[i],wear=T.outfits.gear(i),trail=i>=50&&i<56;
 if(!g.earned)return g.how||(i===16?'Complete 7 Daily Challenges':i===15?'Finish 1,000 dives and save 7,000 coins':'Finish dive '+g.goal);
 if(T.coast.pin(i))return account.ext.pin===i?'Pinned · Tap to remove':'Tap to pin to Hideout';
 if(wear||trail)return account.ext[wear?'wear':'trail']===i?'Wearing':'Tap to wear';
 return i===14?'Launch Lagoon souvenir':'Collected';
}
function hut(i=account.ext.show){
 const pick=account.items.findIndex(g=>g.earned);
 if(!Number.isInteger(i)||!account.items[i])i=pick===-1?0:pick;
 const section=collections.findIndex(([,ids])=>ids.includes(i));
 const ids=collections[section][1],g=account.items[i];
 const tabs=collections.map(([label,group],j)=>{
  const n=group.filter(k=>account.items[k].earned).length;
  return btn('collection:'+j,label+'<small>'+n+' / '+group.length+'</small>','vaultTab','aria-pressed="'+(j===section)+'"');
 }).join('');
 const rows=[...ids].sort((a,b)=>+account.items[b].earned-+account.items[a].earned);
 const items=rows.map(k=>{
  const item=account.items[k],state=item.earned?'collected':'sealed';
  return btn('item:'+k,gift(k)+'<span><b>'+item.title+'</b><small>'+prizeLine(k)+'</small></span>'+(item.earned?icon('check'):icon('lock')),
   'vaultItem '+state,'aria-pressed="'+(i===k)+'" aria-label="'+item.title+', '+prizeLine(k)+'"')
 }).join('');
 const earned=account.items.filter(o=>o.earned).length;
 const shortcut=section===3?btn('colours','Wardrobe','primary'):account.ticket?btn('launch','Replay flight','primary'):'';
 show('hut','Haiko’s Hideout',`<div class="vaultTabs">${tabs}</div>
  <div class="showpiece">${gift(i)}<div><small>${g.earned?'In your collection':'How to unlock'}</small><h3>${g.title}</h3><span>${prizeLine(i)}</span></div>${shortcut}</div>
  <div class="vaultList" role="group" aria-label="${collections[section][0]} rewards">${items}</div>`,
  {kicker:earned+' / '+account.items.length+' treasures',cls:'wide vault',back:hutBack});
 selected=i;
 const card=box.querySelector('.vaultItem[aria-pressed="true"]');
 if(card)card.scrollIntoView({block:'nearest'});
}
function collectTab(k){
 const ids=collections[k]?.[1];
 if(ids)hut(ids.find(i=>account.items[i].earned)??ids[0]);
}
function pinReward(i,stars){
 const badge=T.coast.pin(i),pinned=account.ext.pin===i;
 return btn('pinPrize:'+i,'<span class="reveal">'+stars+treasureChest(badge)+'</span><span><small>Coast medals · '+(badge.slot+1)+' / 5</small><b>'+badge.title+'</b><small>'+(pinned?'Pinned to Hideout':'Tap to pin to Hideout')+'</small></span>',
  'reward31 pinCard','aria-pressed="'+pinned+'"');
}
function celebrate(ids){
 if(!ids.length)return '';
 const stars=Array.from({length:10},(_,i)=>'<i style="--ray:'+i*36+'deg"></i>').join('');
 return '<div class="prizes">'+ids.map(i=>T.coast.pin(i)?pinReward(i,stars):btn(T.outfits.gear(i)?'wearPrize:'+i:'found:'+i,
  '<span class="reveal">'+stars+gift(i)+'</span><span><small>'+(T.outfits.gear(i)?account.ext.wear===i?'Wearing · Wardrobe':'New outfit · Wear it':'Treasure unlocked')+'</small><b>'+account.items[i].title+'</b></span><strong aria-hidden="true">›</strong>','reward31')).join('')+'</div>';
}
let selected=0,mapBack='resume',hutBack='resume';


let styleBack='resume',fitPage=0;
function openWardrobe(back,tab){
 styleBack=back;
 const closet=T.wardrobe(account);
 freshCards=new Set(closet.unseen.filter(id=>!seenInSession.has(id)));
 const target=[...freshCards].at(-1)??Number(closet.selected);
 fitPage=Math.max(0,Math.floor(closet.items.findIndex(c=>c.id===target)/8));
 wardrobe(tab||(freshCards.size?'outfits':wardrobePage));
}
function wardrobe(tab){
 const tabs=['colours','outfits','poses'];
 if(!tabs.includes(tab))return;
 const isGear=tab==='outfits',switching=view==='colours';
 wardrobePage=tab;
 const {items,owned,selected,pose}=T.wardrobe(account);
 const pages=Math.ceil(items.length/8),start=fitPage*8,visible=items.slice(start,start+8);
 const unread=items.filter(c=>freshCards.has(c.id)&&!seenInSession.has(c.id));
 const chosen=account.ext.look||0;
 const options=[0,5,6,1,2,3,4].map(i=>{
  const [name,,angle,stars]=looks[i],locked=account.stars<stars;
  return btn('look:'+i,`<img src="images/skins/haiko-fin.webp" alt="" style="filter:hue-rotate(${angle})"><b>${name}</b>${locked?'<small>'+stars+' ★</small>':''}`,'finOpt',(locked?'disabled ':'')+'aria-pressed="'+(chosen===i)+'"');
 }).join('');
 const names=['Fin colours','Outfits','Pose'];
 const header=tabs.map((key,i)=>{
  const active=tab===key,spark=key==='outfits'&&!isGear&&unread.length?'<i class="tabSpark">!</i>':'';
  return btn('styleTab:'+key,names[i]+spark,'styleTab',`id="tab-${key}" role="tab" aria-selected="${active}" tabindex="${active?0:-1}" aria-controls="pane-${key}"`);
 }).join('');
 const fitOption=(id,title)=>btn('outfit:'+id,title,'fitMode','aria-pressed="'+(selected===id)+'"');
 let content;
 if(isGear){
  const gear=visible.map(item=>{
   const {id,goal,earned}=item,newItem=freshCards.has(id);
   const subtitle=selected===String(id)?'Wearing':newItem?'New':!earned?(goal-owned===1?'Next':(goal-owned)+' days'):'Owned';
   return btn('outfit:'+id,`${portrait(id,pose)}<b>${item.title}</b><small>${!earned?icon('lock'):''}${subtitle}</small>`,
    'fitCard'+(newItem?' fresh':''),(earned?'':'disabled ')+'aria-pressed="'+(selected===String(id))+'"');
  }).join('');
  const choices=Array.from({length:pages},(_,i)=>{
   const group=items.slice(i*8,(i+1)*8),label='Outfits '+group[0].goal+'–'+group.at(-1).goal;
   const alert=group.some(o=>unread.some(u=>u.id===o.id))&&i!==fitPage;
   return '<option value="'+i+'"'+(i===fitPage?' selected':'')+'>'+label+(alert?' · New':'')+'</option>';
  }).join('');
  content=`<div class="fitModes">${fitOption('auto','By level') }${fitOption('plain','Classic')}</div>
  <div class="clothesPager">${btn('fitPage:'+((fitPage+pages-1)%pages),'‹','','aria-label="Previous outfits"')}<select id="closetJump" aria-label="Outfits by daily reward">${choices}</select>${btn('fitPage:'+((fitPage+1)%pages),'›','','aria-label="Next outfits"')}</div>
  <div class="fitGrid">${gear}</div>
  <p class="minor">${owned} / ${items.length} · ${owned===items.length?'All outfits collected!':'Finish a Daily Challenge for each new outfit.'}</p>`;
 }else if(tab==='poses'){
  content='<div class="poses">'+[4,5,6,7,0,1,2,3].map(i=>btn('pose:'+i,portrait(clothes(),i)+'<b>'+T.outfits.poses[i]+'</b>','poseOption','aria-pressed="'+(i===pose)+'"')).join('')+'</div><p class="minor">Choose how Haiko swims. Your fin follows the route.</p>';
 }else{
  content=`<div class="finPicker">${options}</div><p class="minor">Earn colours on bonus reefs · ${account.stars} ★</p>`;
 }
 const scopes=tabs.map(key=>`<div id="pane-${key}" role="tabpanel" aria-labelledby="tab-${key}"${tab===key?'':' hidden'}>${tab===key?content:''}</div>`).join('');
 show('colours','Haiko’s wardrobe',`<div role="tablist" aria-label="Haiko’s wardrobe" class="styleTabs">${header}</div>${scopes}`,{back:styleBack,cls:'closet '+(isGear?'fitting':'palette')});
 if(isGear)$('closetJump').onchange=e=>action('fitPage:'+e.target.value);
 $('tab-'+tab).focus({preventScroll:true});
 if(switching)panel.scrollTop=0;
 const acknowledge=visible.filter(c=>unread.some(u=>u.id===c.id)).map(c=>c.id);
 if(isGear&&acknowledge.length){
  acknowledge.forEach(id=>seenInSession.add(id));
  refreshBadge();
  persist(data=>T.outfits.mark(T.change(data),acknowledge));
 }
}
box.addEventListener('keydown',e=>{
 if(view!=='colours'||e.target.getAttribute('role')!=='tab')return;
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 const tabs=['colours','outfits','poses'],delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?2:1;
 wardrobe(e.key==='Home'?'colours':e.key==='End'?'poses':tabs[(tabs.indexOf(wardrobePage)+delta)%3]);
});

function finishStyle(){
 theme();
 if(view!=='colours')return;
 if(styleBack==='hut')hut(selected);
 else closePage();
}
function reduced(){return reduce.matches||!!account?.ext.lowMotion}
function showLaunch(){
 if(!account.ticket)return;
 const lines=['1,000 dives. One ticket to the Moon!','Haiko, that’s the button for…','…random destination.','Welcome to Glimmer!','“Wrong planet. Nice water.”','Next voyage · The seas of Glimmer'];
 show('flight','Liftoff!',`<div class="stars"><div class="moon"></div></div><div class="world"></div><div class="ship"><i></i><div></div></div><div id="caption" role="status">${reduced()?'Haiko missed the Moon and landed on Glimmer. Wrong planet. Nice water!':lines[0]}</div>${btn('land',reduced()?'Continue':'Skip','primary','id="land"')}`,{close:false,cls:'flight'});
 audio.flight();
 if(!reduced()){
  [2800,5000,8000,10400,13200].forEach((ms,i)=>later(()=>{
   $('caption').textContent=lines[i+1];if(i===2)audio.speak('laugh');if(i===4)$('land').textContent='Continue';
  },ms));
 }
}
function closeFlight(){
 begin('journey',1002);
 show('ending','The seas of Glimmer',`<div class="storyart"><img src="images/haiko-swimming-menu.webp" alt="Haiko"></div><p>Haiko made it to space. The Moon will have to wait!</p><div class="stack">${btn('map','Explore Water World','primary')}${btn('hut','See treasures')}${btn('daily','Daily dives')}</div>`,{});
}

async function action(key){
 if(busy||!dive)return;
 const [cmd,arg]=key.split(':'),k=Number(arg);
 if(view==='result'&&dive.mode==='journey'&&lastResult?.first&&cmd==='play'&&k===dive.index+1&&ads.between(dive.index-2)){
  await ads.request('midgame');
 }
 switch(cmd){
 case 'seeResults':finishReveal();break;
 case 'goDive':leaveOpening();break;
 case 'replayOpen':opening();break;
 case 'video':await watch(k);break;
 case 'retry':begin(dive.mode,dive.index,[],dive.date);break;
 case 'play':runFrom('journey',k);break;
 case 'bonus':runFrom('bonus',k);break;
 case 'slot':resumeMode(arg);break;
 case 'journey':resumeMode('journey');break;
 case 'resume':if(view==='mix')audio.cancel();closePage();break;
 case 'continue':onward();break;
 case 'menu':menu();break;
 case 'channel':channelTip(k);break;
 case 'guide':if(view!=='story')guideBack='menu';guide();break;
 case 'story':storyBack='guide';story();break;
 case 'dream':storyBack='resume';story();break;
 case 'today':startDaily();break;
 case 'dailyBack':leaveDaily();break;
 case 'chart':mapBack='resume';map();break;
 case 'home':hutBack='resume';hut();break;
 case 'rules':guideBack='resume';guide();break;
 case 'style':openWardrobe('resume');audio.speak('hi');break;
 case 'styleTab':wardrobe(arg);break;
 case 'fitPage':
  if(Number.isInteger(k)&&k>=0&&k*8<T.outfits.entries.length){
   fitPage=k;wardrobe('outfits');
  }break;
 case 'pose':
  if(Number.isInteger(k)&&T.outfits.poses[k]){
   await persist(data=>{T.change(data).pose=k});finishStyle();
  }break;
 case 'wearPrize':{
  if(!T.outfits.gear(k)||!account.items[k]?.earned||!['daily','result'].includes(view))break;
  if(account.ext.wear===k){openWardrobe('resume','outfits');break}
  const picked=view;
  busy=true;
  try{
   await persist(data=>{T.wearOutfit(data,String(k));T.outfits.mark(T.change(data),[k])});
   theme();audio.shot('pearl3');
   if(picked==='result')victory({...lastResult,newTicket:false},true);
   else daily('Wearing '+account.items[k].title+'.');
  }finally{busy=false}
  break;
 }
 case 'finShop':openWardrobe('resume','colours');break;
 case 'settings':if(view==='mix')audio.cancel();settings();break;
 case 'mix':mixPanel();break;
 case 'listen':if(view==='mix')audio.sample(arg);break;
 case 'lite':case 'contrast':await toggleOption(cmd);break;
 case 'challenges':if(view==='menu')challengeBack='menu';challenges();break;
 case 'reefs':reefList(k);break;
 case 'expeditions':expeditions();break;
 case 'course':course(k);break;
 case 'strait':runFrom('strait',k);break;
 case 'lesson':firstExpedition(k);break;
 case 'map':
  if(view!=='lessons')mapBack=view==='menu'?'menu':'resume';
  map(view==='lessons'?mapStart:undefined);break;
 case 'lessons':lessons();break;
 case 'daily':
  if(arg===undefined||view==='daily'&&dailyDate!==T.dayKey()||!T.unlocked(save,'daily',k))daily();
  else runFrom('daily',k);
  break;
 case 'hut':
  if(view!=='colours')hutBack=view==='menu'?'menu':'resume';
  hut();break;
 case 'found':hutBack='resume';hut(k);break;
 case 'collection':collectTab(k);break;
 case 'pinPrize':
  if(view!=='result'||!T.coast.pin(k)||!lastResult?.finds.includes(k))break;
  return action('equip:'+k);
 case 'item':{
  if(!account.items[k])break;
  if(account.items[k].earned&&(T.coast.pin(k)||T.outfits.gear(k)||k>=50&&k<56))return action('equip:'+k);
  hut(k);
  if(account.items[k].earned)await persist(data=>{T.change(data).show=k});break;
 }
 case 'equip':
  if(account.items[k]?.earned&&(T.coast.pin(k)||T.outfits.gear(k)||k>=50&&k<56)){
   await persist(data=>{
    const e=T.change(data);
    if(T.coast.pin(k))e.pin=e.pin===k?null:k;
    else if(T.outfits.gear(k))T.wearOutfit(data,e.wear===k?'auto':String(k));
    else e.trail=e.trail===k?null:k;
    e.show=k;
   });
   theme();if(view==='hut')hut(k);
   else if(view==='result'&&T.coast.pin(k)){
    const card=box.querySelector('.pinCard');
    if(card){
     const pinned=account.ext.pin===k;
     card.setAttribute('aria-pressed',String(pinned));
     card.querySelector('small:last-child').textContent=pinned?'Pinned to Hideout':'Tap to pin to Hideout';
    }
   }
  }break;
 case 'colours':openWardrobe('hut');break;
 case 'look':
  if(looks[k]&&account.stars>=looks[k][3]){
   await persist(data=>{T.change(data).look=k});
   finishStyle();
  }break;
 case 'outfit':
  if(arg==='auto'||arg==='plain'||(T.outfits.gear(k)&&account.items[k]?.earned)){
   await persist(data=>T.wearOutfit(data,arg));
   finishStyle();
  }break;
 case 'sound':{
  const sound=audio.muted;
  audio.master(sound);
  if(sound){audio.activate();audio.shot('pearl1',.84)}
  const control=box.querySelector('[data-go="sound"]');
  if(control)control.disabled=true;
  await persist(data=>{data.settings.sound=sound});
  if(view==='settings')settings();else if(view==='mix')mixPanel();
  break;
 }
 case 'motion':
  await persist(data=>{const e=T.change(data);e.lowMotion=!e.lowMotion});
  document.body.classList.toggle('low',reduced());if(view==='settings')settings();break;
 case 'launch':showLaunch();break;
 case 'land':closeFlight();break;
 }
}
// Chromium may send down/up but suppress the click immediately after a swipe.
// Leave native clicks in charge. Recover only a stationary, single-finger tap
// on the same swim or result control, with the same view still open.
let swimTap=null;
function clearSwimTap(){
 if(swimTap)clearTimeout(swimTap.timeout);
 swimTap=null;
}
document.addEventListener('pointerdown',e=>{
 clearSwimTap();
 if(e.pointerType!=='touch'||!e.isPrimary||e.button!==0||busy)return;
 const button=e.target.closest('button');
 if(!button||button.disabled)return;
 const inResult=view==='result'&&panel.open&&panel.contains(button)&&
  (button.classList.contains('pinCard')||button.closest('.resultActions'));
 if(!inResult&&view!=='vault'&&button.id!=='pause'&&!(panel.open&&button.dataset.go==='resume'&&remaining.length))return;
 swimTap={id:e.pointerId,x:e.clientX,y:e.clientY,button,open:panel.open};
},true);
function checkSwimTap(e){
 const tap=swimTap;
 if(!tap||tap.id!==e.pointerId)return;
 if(Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)clearSwimTap();
}
document.addEventListener('pointermove',checkSwimTap,true);
document.addEventListener('pointercancel',clearSwimTap,true);
document.addEventListener('click',clearSwimTap,true);
document.addEventListener('pointerup',e=>{
 checkSwimTap(e);
 const tap=swimTap;
 if(!tap||tap.id!==e.pointerId)return;
 const {button,open}=tap;
 if(!button.contains(document.elementFromPoint(e.clientX,e.clientY)))return clearSwimTap();
 tap.timeout=setTimeout(()=>{
  if(swimTap!==tap)return;
  clearSwimTap();
  if(!document.hidden&&!busy&&panel.open===open&&button.isConnected&&!button.disabled)button.click();
 },380);
},true);
document.addEventListener('click',e=>{
 const item=e.target.closest('button[data-go]');
 if(item&&!item.disabled)action(item.dataset.go);else if(panel.classList.contains('selling'))skipSale();
});
panel.oncancel=e=>{e.preventDefault();backOne()};
function guardBack(){
 try{if(!history.state?.pathlePanel)history.pushState({pathlePanel:1},'')}catch{}
}
function backOne(){
 if(busy||!panel.open)return;
 if(view==='vault')finishReveal();
 else if(view==='flight'||view==='result'||view==='ending')closePage();
 else if(menuBack==='resume')closePage();
 else action(menuBack)
}
window.addEventListener('popstate',()=>{
 if(panel.open){backOne();if(panel.open)guardBack()}
 else if(!busy&&b)menu()
});
function firstExpedition(k){
 const d=T.stage('strait',k),i=d.b.type;
 show('intro',d.title,`<div class="lessonIcon">${art.badge(i)}</div><p>${S.guide[i]}</p>${btn('strait:'+k,'Dive in','primary')}`,{back:'course:'+i,kicker:d.label})
}
async function toggleOption(k){
 await persist(data=>{const e=T.change(data);e[k]=!e[k]});
 theme();if(view==='settings')settings()
}


function ready(){
 for(let n=0;n<18;n++){
  const bubble=document.createElement('i');
  bubble.style.cssText=`--d:${5+(n*31)%17}px;--time:${11+n%9}s;left:${(n*47)%100}%;animation-delay:-${(n*3.47)%17}s`;
  $('bubbles').append(bubble);
 }
}
async function boot(){
 ready();
 let timeout;
 try{
  const snapshot=await Promise.race([store.load(),new Promise((_,no)=>{timeout=setTimeout(()=>no(Error('Storage timed out')),2400)})]);
  save=snapshot?snapshot.data:schema.createEmptySave();account=T.profile(save);
  if(!snapshot)await store.save(save);
 }catch{
  temporary('Storage unavailable. Any earlier save has been left intact.');
  save=schema.createEmptySave();account=T.profile(save);
 }finally{clearTimeout(timeout)}
 const first=!account.ext.opened31&&!account.completed&&!account.dailyCount&&!Object.keys(account.ext.straits||{}).length&&!readLocal('run')&&!readLocal('intro31');
 if(!account.ext.dailyStyle||!account.ext.opened31){
  await persist(data=>{const e=T.change(data);T.outfits.migrate(e,T.profile(data).cleared);e.opened31=true});
 }
 if(first)writeLocal('intro31','1');
 updateDay();
 audio.init(save.settings,account.ext.mix35);
 document.body.classList.toggle('low',reduced());
 try{
  const last=JSON.parse(readLocal('run'));
  if(!memoryOnly&&last&&Number.isInteger(last.index)&&Array.isArray(last.steps)&&
   (last.mode!=='daily'||last.date===T.dayKey())&&T.unlocked(save,last.mode,last.index)){
   begin(last.mode,last.index,last.steps,last.date,last.pending,last.revision,last.draft);return;
  }
 }catch{}
 runFrom('journey',Math.min(account.completed,1002));
 if(account.ticket)hut(15);else if(first)opening();
}
boot().catch(()=>{ $('goal').textContent='Unable to open this dive. Reload to try again.' });
})();
