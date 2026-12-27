/* Pathle · Ocean Journey 2.0. No external calls, billing or ads in Basic Launch. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const T=window.Tide,store=window.PathleStorage,schema=window.PathleSaveSchema;
const board=$('board'),stage=$('stage'),panel=$('panel'),box=$('inside');
const undoBtn=document.querySelector('[data-go="undo"]');
const number=n=>n.toLocaleString('en-US');
const icon=(name,kind='')=>`<svg class="${kind}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const btn=(a,t,cls='',attrs='')=>`<button data-go="${a}" class="${cls}" ${attrs}>${t}</button>`;
const gift=i=>i===16?'<i class="pearl"></i>':`<i class="gift" style="background-position:${(i%4)*100/3}% ${Math.floor(i/4)*100/3}%"></i>`;
const react=()=>{const m=$('haiko').parentElement;m.classList.remove('yes');void m.offsetWidth;m.classList.add('yes')};
const tips=['Drag the fin to the pearl.','Collect both pearls, then reach X.','Swim around the coral.'];
const looks=[['Ocean','#c7fffa','0deg',0],['Mango','#ffd65d','185deg',1],['Jade','#74ffbf','-48deg',3],['Orchid','#ffafff','77deg',6],['Aurora','#c0f397','-90deg',15]];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let save,account,dive,b,engine,geo,trail,fin,cells,path=[],side,tip=null,pointer=null;
let memoryOnly=false,busy=false,view='',lastResult,toastTimer,screenTimers=[],attemptTimer;
let sfx,muted=false,saveError='',mapStart=1,match;
const later=(fn,ms)=>screenTimers.push(setTimeout(fn,ms));
function clearView(){screenTimers.forEach(clearTimeout);screenTimers=[];pointer=null}
function say(t){clearTimeout(toastTimer);$('toast').textContent=t;toastTimer=setTimeout(()=>$('toast').textContent='',1700)}
function note(hz,len=.19,delay=0,volume=.05){
 if(muted||document.hidden||!window.AudioContext)return;
 try{
  sfx??=new AudioContext();if(sfx.state!=='running')sfx.resume().catch(()=>{});
  const t=sfx.currentTime+delay,amp=sfx.createGain(),osc=sfx.createOscillator();
  osc.type='sine';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*1.03,t+len);
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(volume,t+.013);
  amp.gain.exponentialRampToValueAtTime(.0001,t+len);osc.connect(amp);amp.connect(sfx.destination);osc.start(t);osc.stop(t+len+.01);
 }catch{}
}
function chord(first=620){[1,1.25,1.5,2].forEach((a,i)=>note(first*a,.33,i*.069))}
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
function freezeRun(){
 clearTimeout(attemptTimer);
 if(!dive||!engine||memoryOnly)return;
 if(engine.won(path.at(-1))){writeLocal('run',null);return}
 const {mode,index,date}=dive;
 writeLocal('run',JSON.stringify({mode,index,date,steps:path.slice(1).map(s=>s.via)}));
}
function autosave(){clearTimeout(attemptTimer);attemptTimer=setTimeout(freezeRun,160)}
window.addEventListener('pagehide',freezeRun);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){freezeRun();if(sfx)sfx.suspend().catch(()=>{})}
});
function theme(){
 const option=looks[account.ext.look]||looks[0];
 board.style.setProperty('--wake',option[1]);board.style.setProperty('--tint',option[2]);
}
function position(el,i){
 const [x,y]=geo.xy(i);
 el.style.left=(x*side)+'px';el.style.top=(y*side)+'px';
}
function renderBoard(){
 if(!b)return;
 const w=Math.max(1,stage.clientWidth-28),h=Math.max(1,stage.clientHeight-39);
 geo=T.geometry(b,w>h);pointer=null;
 side=Math.max(1,Math.floor(Math.min(w/geo.cols,h/geo.rows)));
 board.style.width=(side*geo.cols)+'px';board.style.height=(side*geo.rows)+'px';
 board.style.setProperty('--s',side+'px');board.style.setProperty('--corner',side*.12+'px');
 board.innerHTML=`<svg id="trail" aria-hidden="true"><polyline fill="none" stroke-width="${Math.max(3,side*.12)}" stroke-linejoin="round" stroke-linecap="round" opacity=".92"/></svg>`;
 trail=board.querySelector('polyline');
 const rocks=new Set(b.blocked);
 cells=Array.from({length:b.width*b.height},(_,j)=>{
  const c=document.createElement('div');c.className='cell';position(c,j);
  if(rocks.has(j)){c.classList.add('rock',['coral','alt','fan'][(j+dive.region)%3]);c.innerHTML='<i class="piece"></i>'}
  if(j===b.goal||b.treasures.includes(j)){c.innerHTML='<i class="piece"></i>';if(j===b.goal)c.classList.add('exit')}
  if(j===b.flow){
   c.classList.add('flow');c.innerHTML=icon('flow');const [x,y]=geo.xy(j),[a,v]=geo.xy(b.to);
   c.firstChild.style.transform='rotate('+Math.atan2(v-y,a-x)+'rad)';
  }
  if(j===b.gate){c.classList.add('gate');c.innerHTML=icon('lock')}
  if(j===b.key)c.innerHTML=icon('key','key');
  board.append(c);return c;
 });
 fin=document.createElement('div');fin.id='fin';board.append(fin);theme();paint();
}
function instruction(current,pending){
 if(engine.won(current))return 'All aboard!';
 if(tip!==null)return 'Try the shining tile.';
 if(current.at===b.goal&&(pending||engine.key&&!(current.mask&engine.key)))return 'Come back with everything!';
 if(engine.key&&!(current.mask&engine.key))return 'Get the key to open the gate.';
 if(!pending)return 'Now reach the red X!';
 if(b.flow!=null&&path.length<=2)return 'Ride the current for a free step.';
 if(dive.mode==='journey'&&dive.index<3)return tips[dive.index];
 if(dive.mode==='journey'&&dive.index===3&&path.length===1)return 'Which pearl comes first?';
 return 'Collect all pearls, then reach X.';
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
  c.classList.toggle('tip',tip===j||(tip===null&&dive.mode==='journey'&&dive.index===0&&path.length===1&&j===13));
 });
 if(engine.key){
  const open=!!(cur.mask&engine.key);
  cells[b.key].firstChild.style.display=open?'none':'block';
  cells[b.gate].classList.toggle('open',open);cells[b.gate].innerHTML=icon(open?'check':'lock');
 }
 cells[b.goal].classList.toggle('ready',cur.mask===engine.win);
 position(fin,cur.at);
 const prev=path.at(-2);
 if(prev){
  const dx=geo.xy(cur.at)[0]-geo.xy(prev.at)[0];if(dx)fin.style.transform='scaleX('+Math.sign(dx)+')';
 }
 const points=[];
 for(const p of path){if(p.via!==p.at)points.push(p.via);points.push(p.at)}
 trail.setAttribute('points',points.map(i=>geo.xy(i).map(z=>(z+.5)*side).join(',')).join(' '));
 $('moves').textContent=path.length-1;
 $('pearls').textContent=(b.treasures.length-left)+'/'+b.treasures.length;
 const limit=T.thresholds(dive.opt,b.flow!=null).goldMaxMoves;
 $('target').textContent=limit;$('target').style.color=path.length-1>limit?'#ffc9ac':'';
 $('goal').textContent=instruction(cur,waiting);
 undoBtn.disabled=path.length===1;
}
function restoreFocus(){if(!panel.open)board.focus({preventScroll:true})}
function begin(mode,index,steps=[],day=T.dayKey()){
 if(!T.unlocked(save,mode,index,day))return;
 clearView();view='';panel.close();busy=false;
 dive=T.stage(mode,index,day);b=dive.b;engine=T.game(b);path=[engine.initial];tip=null;
 for(const j of steps.slice(0,10000)){
  const s=engine.advance(path.at(-1),j);if(!s||engine.won(s)){path=[engine.initial];break}
  path.push(s);
 }
 document.body.dataset.sea=String(dive.region);
 document.body.classList.toggle('large',b.width!==b.height);
 $('chapter').textContent=dive.label;$('where').textContent=dive.title;
 $('toast').textContent='';renderBoard();restoreFocus();freezeRun();
}
function onward(){
 if(account.ticket)return showLaunch();
 begin('journey',account.completed>=1003?account.upgrade?.index??1002:account.completed);
}
function resume(){
 if(engine.won(path.at(-1)))return onward();
 clearView();panel.close();view='';restoreFocus();
}
function doUndo(){
 if(path.length>1){path.pop();note(320);tip=null;paint();autosave()}
 restoreFocus();
}
function doHint(){
 const route=engine.route(path.at(-1));
 if(route&&route.length){tip=route[0];note(700);paint()}else say('Use Undo to return to the route.');
 restoreFocus();
}
function move(j){
 if(panel.open||busy||!engine)return false;
 const from=path.at(-1),to=engine.advance(from,j);
 if(!to)return false;
 tip=null;path.push(to);paint();autosave();
 if(to.mask!==from.mask){
  react();chord();
  const pop=document.createElement('span');pop.className='pick';pop.textContent=j===b.key?'Key':'+1';
  position(pop,to.at);board.append(pop);setTimeout(()=>pop.remove(),780);
 }else if(j===b.flow){note(550);note(800,.24,.085)}
 else note(190+(path.length%4)*23,.093,0,.024);
 if(engine.won(to)){
  pointer=null;busy=true;const moves=path.length-1;freezeRun();chord(472);
  const started=performance.now();
  persist(d=>T.finish(d,dive,moves)).then(result=>{
   lastResult=result;
   setTimeout(()=>{busy=false;victory(result)},Math.max(0,(reduce.matches?0:345)-(performance.now()-started)));
  }).catch(()=>{busy=false;message('Dive complete','The result could not be recorded. Your previous best is safe.',btn('continue','Continue','primary'))});
 }
 return true;
}
function locate(e){const r=board.getBoundingClientRect();return [(e.clientX-r.left)/side,(e.clientY-r.top)/side]}
board.onpointerdown=e=>{
 if(!b||busy||pointer||e.isPrimary===false||e.button!==0||panel.open)return;
 e.preventDefault();restoreFocus();board.setPointerCapture(e.pointerId);
 const [x,y]=locate(e);pointer={x,y,p:e.pointerId};
 move(geo.index(Math.floor(x),Math.floor(y)));
};
function drag(e){
 if(!pointer||e.pointerId!==pointer.p)return;
 const [x,y]=locate(e),a=pointer.x,c=pointer.y;
 const n=Math.min(300,Math.ceil(5*Math.hypot(x-a,y-c)));
 pointer.x=x;pointer.y=y;
 for(let k=1;k<=n&&pointer;k++)move(geo.index(Math.floor(a+(x-a)*k/n),Math.floor(c+(y-c)*k/n)));
}
board.onpointermove=drag;
board.onpointerup=e=>{if(pointer?.p===e.pointerId){drag(e);pointer=null}};
board.onpointercancel=board.onlostpointercapture=e=>{if(pointer?.p===e.pointerId)pointer=null};
document.addEventListener('keydown',e=>{
 if(panel.open||!b||busy||e.ctrlKey||e.altKey||e.metaKey||pointer)return;
 const dir={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]}[e.key];
 if(dir){
  e.preventDefault();const [x,y]=geo.xy(path.at(-1).at);move(geo.index(x+dir[0],y+dir[1]));return;
 }
 if(e.repeat)return;
 const a={z:'undo',r:'retry',h:'hint',m:'map',escape:'menu'}[e.key.toLowerCase()];
 if(a){e.preventDefault();action(a)}
});
new ResizeObserver(renderBoard).observe(stage);

function show(where,title,content,{kicker='',back='resume',cls='',close=true}={}){
 clearView();view=where;panel.className=cls;
 box.innerHTML=(close?btn(back,icon('close'),'close','aria-label="Close"'):'')+
  `<header>${kicker?'<div class="kicker">'+kicker+'</div>':''}<h2 id="heading">${title}</h2></header>${content}`;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
 (box.querySelector('button.primary:not(:disabled)')||box.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
}
function message(title,text,buttons){show('message',title,'<p>'+text+'</p><div class="stack">'+buttons+'</div>',{close:false})}
function bestFor(d){
 if(d.mode==='journey')return account.p.records[d.b.id]?.bestMoves;
 if(d.mode==='bonus')return account.ext.reefs?.[d.index];
 return account.ext.daily?.date===d.date?account.ext.daily.scores[d.index]:undefined;
}
function fins(n){
 return `<div class="fins tier${n}" aria-label="${n} fins">${[1,2,3].map(i=>`<i class="${i>n?'dim':''}"></i>`).join('')}</div>`;
}
function victory(result){
 const {first,previous,rating,improved,gain,finds,newTicket}=result;
 const {mode,index,opt}=dive,n=index-2;
 const done=account.cleared===1000;
 let lines='',actions='',label=['','Blue fin','Silver fins','Golden fins!'][rating.fins];
 if(mode==='journey'){
  if(index===0){
   label=first?'First pearl sold!':label;
   lines=`<div class="trade"><i class="pearl"></i><b>${gain?'+'+gain+(gain===1?' coin':' coins'):'Best sale banked'}</b></div>
    <div class="dream"><img src="images/haiko-swimming-menu.webp" alt="Haiko"><p>“I’m saving for a ticket to the Moon. Help me sell more pearls!”</p></div>`;
  }else if(index===1)lines='<p>Shorter routes pay more. Gold earns three coins per pearl.</p>';
  else if(index===2)lines='<p>Your first reef is open. Find two pearls for the merchant at Coral Coast.</p>';
  else{
   lines=`<div class="trade"><i class="pearl"></i><b>${gain?'+'+gain+' coins':'Best sale banked'}</b><span>${number(account.coins)} saved</span></div>`;
   if(index===3&&rating.fins<3)lines+='<p>Try the other pearl first. A better sale adds the difference.</p>';
   if(account.coins>=7000&&!done)lines+=`<p>Fare covered! ${1000-account.cleared} dives until launch.</p>`;
   if(!done&&first&&n%10===0)lines+=`<p>New rocket part fitted · ${n/10} / 100</p>`;
   if(!done&&first&&!finds.length&&n%5!==0&&account.coins<7000){
    const soon=account.items.slice(0,15).find(g=>!g.earned&&g.goal-n<=4);
    const nextStop=5-n%5;
    const goal=soon?soon.title+' in '+(soon.goal-n):'Next bonus reef in '+nextStop;
    const left=soon?soon.goal-n:nextStop;
    lines+='<p class="minor">'+goal+(left===1?' dive':' dives')+'</p>';
   }
   if(!done&&first&&n%60===0)lines+=`<p>New waters ahead · ${T.series.chapters[n/60]}</p>`;
  }
  if(done&&account.ticket){
   actions+=btn('launch','Fly to the Moon','primary');
   if(newTicket)lines+='<p>Moon ticket secured. Time for liftoff!</p>';
  }else if(done){
   lines+=`<p>All 1,000 dives complete! Earn ${number(7000-account.coins)} more coins by improving your routes.</p>`;
   actions+=btn('continue','Improve dive '+(account.upgrade.index-2),'primary');
  }else{
   const next=first?'play:'+(index+1):'continue';
   actions+=btn(next,index===2?'Dive into Coral Coast':first?'Next dive':'Continue journey','primary');
  }
  if(n>0&&n%5===0&&!newTicket)actions+=btn('bonus:'+n/5,icon('star')+'Bonus reef '+n/5,'bonusLink');
 }else if(mode==='bonus'){
  lines=`<div class="trade">${icon('star')}<b>${first?'Reef star earned!':'Reef star banked'}</b></div><p>${account.stars} / 200 stars · Colours unlock in the Hideout.</p>`;
  actions+=btn('continue','Continue journey','primary')+btn('hut','See colours');
 }else{
  const sum=account.ext.daily.scores.reduce((a,b)=>a+b,0);
  lines=`<p>${index===2?'Daily complete · '+sum+' moves. Come back tomorrow!':'Today’s total · '+sum+' moves'}</p>`;
  actions+=index<2&&dive.date===T.dayKey()?btn('daily:'+(index+1),'Next daily dive','primary'):btn('continue','Continue journey','primary');
 }
 if(finds.length&&!newTicket)lines+=btn('hut',gift(finds[0])+'Found · '+account.items[finds[0]].title,'found');
 if(improved)lines+=`<p class="minor">New record · ${previous-rating.score} fewer moves</p>`;
 show('result',label,`${fins(rating.fins)}
  <div class="resultScore">${rating.score} moves <em>·</em> ${rating.score===opt?'Perfect route':'Shortest '+opt}</div>
  ${lines}<div class="stack">${actions}<div class="row">${btn('retry','Try again')}${btn('map','Map')}</div></div>`,
  {kicker:dive.label,close:false,cls:'results'});
 if(newTicket)later(showLaunch,reduced()?500:2450);
}
function closePage(){
 if(view==='flight')return closeFlight();
 if(view==='result')return onward();
 if(engine.won(path.at(-1))&&lastResult)return victory({...lastResult,newTicket:false});
 resume();
}
function menu(){
 const n=account.cleared;
 show('menu','Ocean Journey',`<div class="row ledger"><span>${n} / 1,000 dives</span><span>${number(account.coins)} coins</span></div>
  <div class="stack">${btn('resume','Back to dive','primary')}
  ${dive.mode!=='journey'?btn('continue','Continue journey'):''}
  <div class="row">${btn('daily','Daily dives')}${btn('pairs','Pearl Pairs')}</div>
  <div class="row">${btn('map','Water World')}${btn('hut','Hideout')}</div>
  <div class="row">${btn('guide','How to play')}${btn('story','Haiko’s story')}</div>
  <div class="row">${btn('sound','Sound '+(muted?'off':'on'),'','aria-pressed="'+(!muted)+'"')}${btn('motion','Motion '+(reduced()?'low':'full'),'','aria-pressed="'+!reduced()+'"')}</div>
  </div><p class="minor">${memoryOnly?(saveError||'Session only. Progress cannot be saved here.'):'Progress saves automatically on this device.'}</p>`,
  {kicker:'Pathle'});
}
function guide(){
 show('guide','How to play',`<div class="guide">
 <p><img src="images/skins/haiko-fin.webp" alt="">Drag the fin, tap a neighbouring tile or use the arrow keys. You can cross your own wake.</p>
 <p><i class="pearl"></i>Collect every pearl. Avoid coral. Each step costs one move.</p>
 <p><i class="flag"></i>Reach the red X to finish. Match the gold target to get the best price.</p>
 <p>${icon('flow')}A current carries you one more tile for free. Find the key to open a gate.</p>
 <p>${icon('hint')}Hint shows the next step. Undo also returns any pearl you picked up.</p>
 </div><p class="minor">Z · Undo &nbsp; H · Hint &nbsp; R · Restart &nbsp; M · Map</p>
 ${btn('resume','Ready to dive','primary')}`,{back:'menu'});
}
function story(){
 show('story','One small fin…',`<div class="storyart"><img src="images/haiko-swimming-menu.webp" alt="Haiko"></div>
 <p>Every night at Coral Coast, Haiko wonders what it would be like to swim on the Moon.</p>
 <p>The dock merchant buys pearls. Blue earns one coin per pearl, silver two and gold three. A faster route pays the difference.</p>
 <p>The last ferry leaves after 1,000 dives. A ticket costs 7,000 coins. Haiko has already packed his sunglasses.</p>
 ${btn('resume','Let’s dive','primary')}`,{back:'menu',kicker:'Haiko’s dream'});
}
function daily(){
 const today=T.dayKey(),scores=account.ext.daily?.date===today?account.ext.daily.scores:[];
 const items=['Easy','Medium','Hard'].map((k,i)=>btn('daily:'+i,
  `<b>${k}</b> <span>${scores[i]?scores[i]+' moves':i===scores.length?'Dive in':'Locked'}</span>`,'dailyRow '+(i===scores.length?'primary':''),i>scores.length?'disabled':'')).join('');
 show('daily','Daily dives',`<p>Three new routes every day. Finish all three to add a day to your collection.</p>
 <div class="stack">${items}</div><div class="trade">${gift(16)}<b>${account.items[16].earned?'Luminous Pearl earned':account.dailyCount+' / 7 days'}</b></div>
 <p class="minor">${scores.length===3?'Best total · '+scores.reduce((a,b)=>a+b,0)+' moves. ':''}New dives at local midnight.</p>`,{kicker:today,back:'menu'});
}

function map(start){
 const focus=Math.min(account.cleared+1,1000);
 mapStart=Math.min(991,Math.max(1,1+Math.floor(((start??(dive.mode==='journey'&&dive.index>=3?dive.index-2:focus))-1)/10)*10));
 let section=Math.floor((mapStart-1)/60),sea=T.atSea(mapStart);
 const jump=T.series.chapters.map((name,i)=>`<option value="${1+i*60}" ${i===section?'selected':''}>${i*60+1}–${Math.min(1000,(i+1)*60)} · ${name}</option>`).join('');
 const backdrop=['lagoon','gardens','seagrass','shipwreck','rocky','gate'][(mapStart-1)%60/10];
 let nodes='',line='';
 for(let i=0;i<10;i++){
  const n=mapStart+i,x=[10,28,47,66,86,90,71,52,32,12][i],y=[37,20,34,21,30,70,80,65,81,69][i];
  const d=T.stage('journey',n+2),best=bestFor(d),lock=n>account.cleared+1||account.completed<3;
  const tier=best?T.grades.rateMoves(best,d.opt).tier:'';
  line+=(i?' L':'M')+x+' '+y;
  const info=lock?'locked':best?best+' moves · '+tier:'next dive';
  nodes+=btn('play:'+(n+2),String(n),'node '+tier+(n===focus&&!lock?' current':''),
    `style="left:${x}%;top:${y}%" title="Dive ${n} · ${info}" aria-label="Dive ${n} · ${info}" ${lock?'disabled':''}`);
 }
 const extras=[mapStart+4,mapStart+9].map(n=>btn('bonus:'+(n/5),icon('star')+(account.ext.reefs?.[n/5]?'Earned':'Bonus')+' · '+n,'bonusLink',n>account.cleared?'disabled':'')).join('');
 const next=account.completed<3?'Finish training':account.ticket?'Launch again':account.cleared===1000?'Improve dive '+(account.upgrade.index-2):'Continue dive '+focus;
 show('map',T.worlds[sea],`<div class="row jumper">${btn('prev','−10','','aria-label="Previous ten" '+(mapStart===1?'disabled':''))}<select id="jump" aria-label="Jump to chapter">${jump}</select>${btn('nextmap','+10','','aria-label="Next ten" '+(mapStart===991?'disabled':''))}</div>
 <div class="chart sea${sea}" data-art="${backdrop}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${line}" fill="none" stroke="#fff4bc" vector-effect="non-scaling-stroke" stroke-dasharray="3 9" stroke-width="4"/></svg>${nodes}</div>
 <div class="row extras">${extras}</div>
 <div class="row">${btn('continue',next,'primary')}${btn('lessons','Training')}</div>
 <p class="minor">${account.cleared} / 1,000 dives · Bonus reefs open every five dives.</p>`,{kicker:'Water World · Sea '+(sea+1)+' / 3',cls:'wide'});
 $('jump').onchange=e=>map(Number(e.target.value));
}
function lessons(){
 show('lessons','Training',`<div class="stack">${['First pearl','Pearl trail','Coral lesson'].map((name,i)=>btn('play:'+i,name,'',i>account.completed?'disabled':'')).join('')}</div>`,{back:'map'});
}
function hut(i=account.ext.show??0){

 const g=account.items[i],parts=Math.floor(account.cleared/10);
 const name=g.earned?'On display':i===16?'Complete daily dives on 7 days':i===15?'Finish 1,000 dives and save 7,000 coins':'Complete dive '+g.goal;
 const items=account.items.map((o,k)=>btn('item:'+k,gift(k),'relic '+(!o.earned?'sealed':''),`aria-label="${o.title}" aria-pressed="${i===k}"`)).join('');
 show('hut','Haiko’s Hideout',`<div class="fund">
 <div class="rocket" style="--built:${parts}%">${gift(14)}${gift(14)}</div>
 <div><h3>${account.ticket?'Ticket purchased!':number(account.coins)+' / 7,000 coins'}</h3>
 <progress value="${Math.min(account.coins,7000)}" max="7000" aria-label="Ticket fund"></progress>
 <p class="minor">${parts} / 100 rocket parts · ${parts===100?'Ready for flight':'Next at dive '+(parts+1)*10}</p></div></div>
 <div class="featured">${gift(i)}<div><h3>${g.title}</h3><span>${name}</span></div></div>
 <div class="shelf">${items}</div>
 <div class="row">${btn('colours','Fin colours · '+account.stars,'primary')}${btn(account.ticket?'launch':'daily',account.ticket?'Replay flight':'Daily dives')}</div>`,
 {kicker:account.items.filter(o=>o.earned).length+' / 17 treasures',cls:'wide'});
}
function colours(){
 show('colours','Fin colours',`<p>Win a star in each new bonus reef. Choose your fin and wake.</p>
 <div class="stack">${looks.map(([name,color,angle,stars],i)=>btn('look:'+i,`<img src="images/skins/haiko-fin.webp" alt="" style="filter:hue-rotate(${angle})"><b>${name}</b><span>${account.stars<stars?stars+' stars':(account.ext.look||0)===i?'Wearing':'Wear'}</span>`,'dailyRow',(account.stars<stars?'disabled':'')+' aria-pressed="'+((account.ext.look||0)===i)+'"')).join('')}</div>
 ${btn('resume','Back to dive','primary')}`,{back:'hut',kicker:account.stars+' reef stars'});
}
function pairs(k=6){
 let deck=Array.from({length:2*k},(_,j)=>j%k);
 for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 match={deck,k,picked:null,turns:0,found:0,wait:false};
 const cards=deck.map((v,i)=>btn('turn:'+i,'?','card','aria-label="Face-down shell '+(i+1)+'"')).join('');
 show('pairs','Pearl Pairs',`<div class="cards">${cards}</div><p id="pairInfo">Find ${k} pairs · Best ${account.ext['pairs'+k]||'–'}</p><div class="row">${btn('pairs:6','6 pairs')}${btn('pairs:8','8 pairs')}</div>`,{back:'menu',kicker:'The shell game'});
}
function turn(i){
 const m=match,el=box.querySelectorAll('.card')[i];
 if(m.wait||el.disabled||i===m.picked)return;
 const item=m.deck[i];note(470);
 el.innerHTML=gift(item);el.setAttribute('aria-label',account.items[item].title);
 if(m.picked===null){m.picked=i;return}
 const j=m.picked,a=box.querySelectorAll('.card')[j];
 m.picked=null;m.turns++;
 if(item===m.deck[j]){
  m.found++;el.disabled=a.disabled=true;chord(465);
 }else{
  m.wait=true;later(()=>{[el,a].forEach(t=>{t.textContent='?';t.setAttribute('aria-label','Face-down shell')});m.wait=false},740);
 }
 $('pairInfo').textContent=m.turns+' turns · '+m.found+' / '+m.k+' pairs';
 if(m.found===m.k){
  const key='pairs'+m.k;
  $('pairInfo').textContent='All found! '+m.turns+' turns · Best '+Math.min(account.ext[key]||Infinity,m.turns);
  persist(data=>{const ext=T.change(data);ext[key]=Math.min(ext[key]||Infinity,m.turns)});
 }
}
function reduced(){return reduce.matches||!!account?.ext.lowMotion}
function showLaunch(){
 if(!account.ticket)return;
 const lines=['1,000 dives. One ticket to the Moon!','Haiko, that’s the button for…','…random destination.','Welcome to Glimmer!','“Wrong planet. Nice water.”','Next voyage · The seas of Glimmer'];
 show('flight','Liftoff!',`<div class="stars"><div class="moon"></div></div><div class="world"></div><div class="ship"><i></i><div></div></div><div id="caption" role="status">${reduced()?'Haiko missed the Moon and landed on Glimmer. Wrong planet. Nice water!':lines[0]}</div>${btn('land',reduced()?'Continue':'Skip','primary','id="land"')}`,{close:false,cls:'flight'});
 if(!reduced()){
  chord(190);[2800,5000,8000,10400,13200].forEach((ms,i)=>later(()=>{
   $('caption').textContent=lines[i+1];if(i===2)chord(695);if(i===4)$('land').textContent='Continue';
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
 switch(cmd){
 case 'undo':doUndo();break;
 case 'hint':doHint();break;
 case 'retry':begin(dive.mode,dive.index,[],dive.date);break;
 case 'play':begin('journey',k);break;
 case 'bonus':begin('bonus',k);break;
 case 'resume':closePage();break;
 case 'continue':onward();break;
 case 'menu':menu();break;
 case 'guide':guide();break;
 case 'story':story();break;
 case 'map':map();break;
 case 'prev':map(mapStart-10);break;
 case 'nextmap':map(mapStart+10);break;
 case 'lessons':lessons();break;
 case 'daily':
  if(arg===undefined||!T.unlocked(save,'daily',k))daily();
  else begin('daily',k);
  break;
 case 'hut':hut();break;
 case 'item':
  hut(k);if(account.items[k].earned)await persist(data=>{T.change(data).show=k});break;
 case 'colours':colours();break;
 case 'look':
  if(account.stars>=looks[k][3]){
   await persist(data=>{T.change(data).look=k});theme();if(view==='colours')colours();
  }break;
 case 'pairs':pairs(k||6);break;
 case 'turn':turn(k);break;
 case 'sound':
  muted=!muted;if(!muted)chord(465);else if(sfx)sfx.suspend().catch(()=>{});
  {const sound=!muted;await persist(data=>{data.settings.sound=sound})}
  if(view==='menu')menu();break;
 case 'motion':
  await persist(data=>{const e=T.change(data);e.lowMotion=!e.lowMotion});
  document.body.classList.toggle('low',reduced());if(view==='menu')menu();break;
 case 'launch':showLaunch();break;
 case 'land':closeFlight();break;
 }
}
document.addEventListener('click',e=>{
 const item=e.target.closest('button[data-go]');
 if(item&&!item.disabled)action(item.dataset.go);
});
panel.oncancel=e=>{e.preventDefault();closePage()};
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
 muted=save.settings.sound===false;
 document.body.classList.toggle('low',reduced());
 try{
  const last=JSON.parse(readLocal('run'));
  if(!memoryOnly&&last&&Number.isInteger(last.index)&&Array.isArray(last.steps)&&
   (last.mode!=='daily'||last.date===T.dayKey())&&T.unlocked(save,last.mode,last.index)){
   begin(last.mode,last.index,last.steps,last.date);return;
  }
 }catch{}
 begin('journey',Math.min(account.completed,1002));
 if(account.ticket)hut(15);
}
boot().catch(()=>{ $('goal').textContent='Unable to open this dive. Reload to try again.' });
})();
