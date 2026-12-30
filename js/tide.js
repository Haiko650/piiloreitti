/* Pathle 3.4. Shared rules for the board, map, medals and offline verification. */
(function(root){
'use strict';
const mod=(k,src)=>root?root[k]:require('./'+src+'.js');
const straits=mod('Straits','straits');
const series=mod('PathleTreasureReleaseV2','treasure-release-v2');
const generator=mod('PathleTreasureGenerator','treasure-generator');
const grades=mod('PathleTreasureGrading','treasure-grading');
const progress=mod('PathleTreasureProgressV2','treasure-progress-v2');
const bank=mod('PearlBank','pearl-bank');
const coast=mod('PathleCoast','coast33');
const charts=mod('PathleCharts','chart-levels');
const outfits=mod('PathleWardrobe','wardrobe');
const {levels,chapters,catalog}=series;
const names=['First pearl','Pearl trail','Coral lesson'];
const worlds=['Coral Coast','Tropical Islands','Open Ocean'];
const atSea=n=>n<=360?0:n<=720?1:2;
function dayKey(now=new Date()){
 return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
}
function geometry(b,wide){
 const turn=wide&&b.width!==b.height,W=b.width,H=b.height,cols=turn?H:W,rows=turn?W:H;
 const xy=k=>turn?[H-1-Math.floor(k/W),k%W]:[k%W,Math.floor(k/W)];
 const index=(x,y)=>x<0||y<0||x>=cols||y>=rows?-1:turn?(H-1-x)*W+y:y*W+x;
 return {cols,rows,xy,index,turn};
}
function game(board){
 if(board.type!=null&&board.id?.startsWith("strait-"))return straits.engine(board);
 const b=board,w=b.width,h=b.height,n=w*h,blocked=new Set(b.blocked);
 const bits=new Uint8Array(n);
 b.treasures.forEach((v,i)=>{bits[v]=1<<i});
 const key=b.key==null?0:1<<b.treasures.length;
 if(key)bits[b.key]=key;
 const all=(1<<b.treasures.length)-1,win=all|key,span=win+1;
 const adj=Array.from({length:n},(_,i)=>[i-w,(i%w)+1<w?i+1:-1,i+w,i%w?i-1:-1].filter(j=>j>=0&&j<n&&!blocked.has(j)));
 const period=b.patrol?.length||(b.tide==null?1:4);
 // The marker predicts the step about to be played. Moves 1, 4, 5, 8, 9… are open.
 const tideOpen=s=>((s.tick||0)+1)%4<2;
 const patrol=(s,n=0)=>b.patrol?.[((s.tick||0)+n)%period];
 const initial={at:b.start,mask:0,via:b.start,tick:0};
 const won=st=>st.at===b.goal&&st.mask===win;
 function advance(st,j){
  if(won(st)||!adj[st.at].includes(j)||(j===b.gate&&!(st.mask&key)))return null;
  if(b.patrol&&(j===patrol(st)||j===patrol(st,1)))return null;
  if(j===b.tide&&!tideOpen(st))return null;
  let at=j===b.flow?b.to:j;
  if(b.portals?.includes(j)){
   at=b.portals[1-b.portals.indexOf(j)];
   if(!Number.isInteger(at)||at<0||at>=n||at===j||blocked.has(at)||bits[at]||
      at===b.gate||at===b.goal||at===b.tide||at===b.flow||b.patrol?.includes(at))return null;
  }
  if(at===st.at||at===b.gate&&!(st.mask&key))return null;
  if(j===b.flow&&at!==j){
   const delta=at-j,step=(at%w===j%w?w:1)*Math.sign(delta);
   if(!Number.isInteger(at)||at<0||at>=n||Math.abs(delta/step)>3||
      (Math.abs(step)===1&&Math.floor(j/w)!==Math.floor(at/w)))return null;
   // Currents can never bypass gates, land on a reef or skip a pickup.
   for(let p=j+step;;p+=step){
    if(blocked.has(p)||p===b.gate||p===b.goal||p===b.tide||b.portals?.includes(p)||bits[p]||b.patrol?.includes(p))return null;
    if(p===at)break;
   }
  }
  return {at,mask:st.mask|bits[j]|bits[at],via:j,tick:((st.tick||0)+1)%period};
 }
 // A state includes all pearls and the key. A current costs the same as a normal step.
 function route(origin=initial){
  const code=s=>(s.at*span+s.mask)*period+(s.tick||0);
  let q=[origin],parents=[-1],seen=new Uint8Array(n*span*period);seen[code(origin)]=1;
  for(let i=0;i<q.length;i++){
   const st=q[i];
   if(won(st)){
    const moves=[];for(let p=i;p>0;p=parents[p])moves.push(q[p].via);
    return moves.reverse();
   }
   for(const j of adj[st.at]){
    const next=advance(st,j);if(!next)continue;
    const id=code(next);
    if(!seen[id]){seen[id]=1;q.push(next);parents.push(i)}
   }
  }
  return null;
 }
 return {initial,won,advance,route,bits,all,key,adj,win,patrol,tideOpen};
}
// Both the next-step marker and the absolute move number refer to the end of
// the draft. A jump changes the clock once, regardless of the travel distance.
function tideWindow(g,s,moves){
 const open=g.tideOpen(s);
 const same=g.tideOpen({tick:s.tick+1})===open;
 return {open,first:moves+(open?1:same?3:2),span:same?2:1};
}
function thresholds(opt,flow=false){
 const t=grades.getThresholds(opt);
 // Each ordinary move changes checkerboard colour. A current or a portal may break parity.
 return flow?t:{goldMaxMoves:t.goldMaxMoves-(t.goldMaxMoves-opt)%2,silverMaxMoves:t.silverMaxMoves-(t.silverMaxMoves-opt)%2};
}
function stage(mode,index,date=dayKey()){
 if(mode==='strait')return straits.stage(index);
 if(mode==='journey'){
  if(!Number.isInteger(index)||index<0||index>=levels.length)throw Error('Unknown dive');
  const n=index-2,patch=charts.journey[n],base=levels[index];
  const card=coast.load(n,base);
  if(card)return {mode,index,...card,title:card.name,region:0,label:'Dive '+n+' / 1,000'};
  const b=patch?{...base,...patch,blocked:base.blocked.concat(patch.wall||[]),revision:patch.flow!=null||patch.gate!=null||patch.patrol?3:1}:base;
  return {mode,index,b,opt:n<=0?[6,8,10][index]:bank.values[n-1][1],
   title:n<=0?names[index]:chapters[Math.floor((n-1)/60)],region:atSea(n),
   label:n<=0?'Training '+(index+1)+' / 3':'Dive '+n+' / 1,000'};
 }
 if(mode==='daily'){
  if(!Number.isInteger(index)||index<0||index>2)throw Error('Unknown daily dive');
  const b=generator.generateLevel([3,14,27][index],'Pathle-today-'+date);
  return {mode,index,date,b,opt:game(b).route().length,region:index,title:['Easy','Medium','Hard'][index],label:'Daily dive '+(index+1)+' / 3'};
 }
 if(mode!=='bonus'||index<1||index>200||!Number.isInteger(index))throw Error('Unknown challenge');
 const b=bonus(index);
 return {mode,index,b,opt:game(b).route().length,region:atSea(index*5),
  title:['Slipstream','Sunken key','Tidal gate'][(index-1)%3],label:'Bonus reef '+index+' / 200'};
}
function bonus(i){
 const b=charts.bonus[i];if(!b)throw Error('Missing reef '+i);
 return {...b,id:'reef-'+i,revision:3};
}
function profile(data){
 const p=data.extensions[progress.KEY]??progress.empty();
 if(!progress.validate(p,catalog).valid)throw Error('Invalid journey');
 const ext=data.extensions.ocean2??{};
 if(ext.v!==undefined&&ext.v!==1)throw Error('Unknown voyage version');
 const account=bank.summary(p.records);
 // Price every training board by the same rules as the adventure. Older
 // saves get their missing sales from existing best scores, exactly once.
 let extra=0;
 for(let i=0;i<3;i++){
  const best=p.records[levels[i].id]?.bestMoves;
  if(best)extra+=levels[i].treasures.length*grades.rateMoves(best,[6,8,10][i]).fins;
 }
 const coins=account.coins+extra,ticket=account.cleared===1000&&coins>=bank.fare;
 const completed=Object.keys(p.records).length;
 const dailyCount=(data.progress.chapters['ocean-01']?.completedDays||0)+(ext.days||0);
 const items=account.items.map((g,i)=>i===15?{...g,earned:ticket}:g);
 items.push({title:'Luminous Pearl',goal:7,earned:dailyCount>=7||!!data.collection.items.luminous_pearl});
 straits.addItems(items,account,ext);
 outfits.add(items,account.cleared,dailyCount,ext);
 // Derive pins from first clears, including those earned before 3.3.
 for(const pin of coast.pins)items.push({...pin,earned:account.cleared>=pin.goal,how:'Finish dive '+pin.goal});
 return {p,ext,coins,ticket,completed,dailyCount,items,cleared:account.cleared,pearls:account.pearls,fare:bank.fare,
  stars:Object.keys(ext.reefs||{}).length,upgrade:account.upgrade,gold:account.gold};
}
function unlocked(save,mode,index,date=dayKey()){
 const a=profile(save);
 if(mode==='journey')return index>=0&&index<=Math.min(a.completed,1002);
 if(!Number.isInteger(index))return false;
 if(mode==='strait')return index>0&&index<=40&&(index<=8||!!a.ext.straits?.[index-8]);
 if(mode==='bonus')return index>=1&&index*5<=a.cleared;
 if(mode==='daily')return index>=0&&index<3&&index<=(a.ext.daily?.date===date?a.ext.daily.scores.length:0);
 return false;
}
function change(data){
 const e=data.extensions.ocean2??={v:1,reefs:{},days:0};
 if(e.v!==1)throw Error('Unknown ocean save');
 return e;
}
// A temporary chapter outfit is never evidence that an accessory was earned.
const wardrobe=outfits.shelf;
function wearOutfit(data,choice){
 const k=Number(choice);
 if(choice!=='auto'&&choice!=='plain'&&
  (!outfits.gear(k)||!profile(data).items[k].earned))return false;
 const e=change(data);
 e.wear=Number.isInteger(k)?k:null;
 e.plain=choice==='plain';
 return true;
}
function dailyStatus(account,date=dayKey()){
 const run=account.ext.daily;
 const scores=run?.date===date?run.scores:[];
 return {date,scores,completed:scores.length,done:scores.length===3};
}
// The legacy best is a bank entry on old courses, never an actual time
// on a redesigned course. Compare personal records within a chart only.
function journeyBest(account,d){
 const entry=account.p.records[d.b.id];
 if(!entry)return {};
 if(!d.name)return {moves:entry.bestMoves,tier:grades.rateMoves(entry.bestMoves,d.opt).tier};
 const n=d.index-2,raw=account.ext.coast33?.[n];
 const moves=Number.isSafeInteger(raw)&&raw>=d.opt?raw:undefined;
 const tier=grades.rateMoves(entry.bestMoves,bank.values[n-1][1]).tier;
 return {moves,tier};
}
function finish(data,dive,steps){
 const {mode,index,date,opt,b}=dive;
 if(!unlocked(data,mode,index,date))throw Error('Dive locked');
 const before=profile(data),rating=grades.rateMoves(steps,opt);
 const ext=change(data);
 outfits.migrate(ext,before.cleared);
 let previous,first=false;
 if(mode==='journey'){
  let ledger=steps,baseOpt=opt;
  const n=index-2;
  if(dive.name){
   baseOpt=bank.values[n-1][1];
   const stored=before.p.records[b.id]?.bestMoves;
   previous=journeyBest(before,dive).moves;
   ledger=stored&&grades.rateMoves(stored,baseOpt).fins>=rating.fins
    ?stored:coast.legacyScore(rating,baseOpt,grades);
  }
  const r=progress.recordBest(before.p,catalog,b.id,ledger,baseOpt,(id,m)=>{
   const j=levels.findIndex(l=>l.id===id);
   return grades.rateMoves(m,j<3?[6,8,10][j]:bank.values[j-3][1]).fins;
  });
  data.extensions[progress.KEY]=r.progress;first=r.firstClear;
  if(dive.name){
   ext.coast33??={};
   ext.coast33[n]=Math.min(previous??Infinity,steps);
  }else previous=r.previousBest;
 }else if(mode==='strait'){
  ext.straits??={};previous=ext.straits[index];first=!previous;
  ext.straits[index]=Math.min(previous||Infinity,steps);
 }else if(mode==='bonus'){
  previous=ext.reefs[index];first=!previous;
  ext.reefs[index]=Math.min(previous||Infinity,steps);
 }else{
  if(ext.daily?.date>date)throw Error('A newer daily run is already saved.');
  if(ext.daily?.date!==date)ext.daily={date,scores:[]};
  const scores=ext.daily.scores;
  previous=scores[index];first=!previous;
  scores[index]=Math.min(previous||Infinity,steps);
  if(first&&index===2){
   ext.days=(ext.days||0)+1;
   ext.daily.prize=nextOutfit(before)?.id??null;
  }
 }
 const after=profile(data);
 return {first,previous,after,rating,improved:!!previous&&steps<previous,
  gain:after.coins-before.coins,newTicket:after.ticket&&!before.ticket,
  finds:after.items.map((g,i)=>g.earned&&!before.items[i].earned?i:-1).filter(i=>i>=0)};
}
function nextOutfit(a){
 const entry=outfits.entries.find(({id})=>!a.items[id].earned);
 return entry?{id:entry.id,...a.items[entry.id]}:null;
}
function canDouble(a,date=dayKey()){
 return dailyStatus(a,date).done&&a.ext.daily.prize!=null&&a.ext.daily.extra==null&&!!nextOutfit(a);
}
// The caller must receive adFinished. Recheck the day and the advertised
// item in the atomic save, also covering concurrent tabs and repeat callbacks.
function rewardAd(data,date,expectedId,today=dayKey()){
 const a=profile(data);
 if(date!==today||!canDouble(a,today)||nextOutfit(a)?.id!==expectedId)return false;
 const e=change(data);
 outfits.migrate(e,a.cleared).bonus++;
 e.daily.extra=expectedId;
 return true;
}
const api={coast,journeyBest,nextOutfit,canDouble,rewardAd,series,outfits,stage,profile,change,finish,dayKey,dailyStatus,wardrobe,wearOutfit,game,geometry,tideWindow,thresholds,worlds,atSea,unlocked,grades,bank};
if(root)root.Tide=api;else module.exports=api;
})(typeof window!=='undefined'?window:null);
