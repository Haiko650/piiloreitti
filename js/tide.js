/* Pathle 2.8. Shared rules for the board, hints, medals and offline verification. */
(function(root){
'use strict';
const mod=(k,src)=>root?root[k]:require('./'+src+'.js');
const straits=mod('Straits','straits');
const series=mod('PathleTreasureReleaseV2','treasure-release-v2');
const generator=mod('PathleTreasureGenerator','treasure-generator');
const grades=mod('PathleTreasureGrading','treasure-grading');
const progress=mod('PathleTreasureProgressV2','treasure-progress-v2');
const bank=mod('PearlBank','pearl-bank');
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
 const initial={at:b.start,mask:0,via:b.start};
 const won=st=>st.at===b.goal&&st.mask===win;
 function advance(st,j){
  if(won(st)||!adj[st.at].includes(j)||(j===b.gate&&!(st.mask&key)))return null;
  let at=j===b.flow?b.to:j;
  if(at===st.at||at===b.gate&&!(st.mask&key))return null;
  return {at,mask:st.mask|bits[j]|bits[at],via:j};
 }
 // A state includes all pearls and the key. A current costs the same as a normal step.
 function route(origin=initial){
  let q=[origin],parents=[-1],seen=new Uint8Array(n*span);seen[origin.at*span+origin.mask]=1;
  for(let i=0;i<q.length;i++){
   const st=q[i];
   if(won(st)){
    const moves=[];for(let p=i;p>0;p=parents[p])moves.push(q[p].via);
    return moves.reverse();
   }
   for(const j of adj[st.at]){
    const next=advance(st,j);if(!next)continue;
    const id=next.at*span+next.mask;
    if(!seen[id]){seen[id]=1;q.push(next);parents.push(i)}
   }
  }
  return null;
 }
 return {initial,won,advance,route,bits,all,key,adj,win};
}
function thresholds(opt,flow=false){
 const t=grades.getThresholds(opt);
 // Each ordinary move changes checkerboard colour. A current breaks this parity.
 return flow?t:{goldMaxMoves:t.goldMaxMoves-(t.goldMaxMoves-opt)%2,silverMaxMoves:t.silverMaxMoves-(t.silverMaxMoves-opt)%2};
}
function stage(mode,index,date=dayKey()){
 if(mode==='strait')return straits.stage(index);
 if(mode==='journey'){
  if(!Number.isInteger(index)||index<0||index>=levels.length)throw Error('Unknown dive');
  const b=levels[index],n=index-2;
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
 const type=(i-1)%3;
 // Keep the 1,000 historical IDs intact. Special puzzles have a separate seed and ledger.
 for(let trial=0;trial<80;trial++){
  const base=generator.generateLevel(i%4===0?12:4,'reef-v2-'+i+'-'+trial);
  const b={...base,id:'reef-'+i};
  const reserved=new Set([b.start,b.goal,...b.blocked,...b.treasures]);
  const normal=game(b),line=normal.route(),slots=line.filter(k=>!reserved.has(k));
  if(type!==0){
   b.gate=slots.at(-1);if(b.gate==null)continue;
   const near=normal.adj[b.gate];
   const options=Array.from({length:b.width*b.height},(_,x)=>x).filter(k=>!reserved.has(k)&&!line.includes(k)&&!near.includes(k));
   if(!options.length)continue;
   b.key=options[(i+trial)%options.length];reserved.add(b.gate);reserved.add(b.key);
  }
  const route=game(b).route();if(!route)continue;
  if(type!==1){
   const k=route.findIndex((v,j)=>j>0&&j<route.length-1&&!reserved.has(v)&&!reserved.has(route[j+1])&&route[j+1]!==route[j-1]&&route.indexOf(v)===route.lastIndexOf(v));
   if(k<0)continue;
   b.flow=route[k];b.to=route[k+1];
   // The current tile may never isolate any reachable pearl or player position.
   const seen=new Set([b.start]);
   for(const v of seen)for(const t of normal.adj[v])if(t!==b.flow&&t!==b.gate)seen.add(t);
   if(seen.size!==b.width*b.height-b.blocked.length-1-(b.gate==null?0:1))continue;
  }
  const result=game(b).route();
  if(result && (b.flow==null||result.includes(b.flow)) && (b.gate==null||result.includes(b.gate)))return b;
 }
 throw Error('Could not generate reef '+i);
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
function wardrobe(account){
 const items=account.items.slice(42,50);
 let owned=0;
 items.forEach((g,i)=>{if(g.earned)owned|=1<<i});
 const seen=Number.isInteger(account.ext.seenOutfits)?account.ext.seenOutfits:0;
 const wear=account.ext.wear;
 const selected=Number.isInteger(wear)&&items[wear-42]?.earned?String(wear):account.ext.plain?'plain':'auto';
 return {items,owned,unseen:owned&~seen,selected};
}
function wearOutfit(data,choice){
 const k=Number(choice);
 if(choice!=='auto'&&choice!=='plain'&&
  (!Number.isInteger(k)||k<42||k>49||!profile(data).items[k].earned))return false;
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
function finish(data,dive,steps){
 const {mode,index,date,opt,b}=dive;
 if(!unlocked(data,mode,index,date))throw Error('Dive locked');
 const before=profile(data),rating=grades.rateMoves(steps,opt);
 const ext=change(data);
 let previous,first=false;
 if(mode==='journey'){
  const r=progress.recordBest(before.p,catalog,b.id,steps,opt,(id,m)=>{
   const j=levels.findIndex(l=>l.id===id);
   return grades.rateMoves(m,j<3?[6,8,10][j]:bank.values[j-3][1]).fins;
  });
  data.extensions[progress.KEY]=r.progress;previous=r.previousBest;first=r.firstClear;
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
  if(first&&index===2)ext.days++;
 }
 const after=profile(data);
 return {first,previous,after,rating,improved:!!previous&&steps<previous,
  gain:after.coins-before.coins,newTicket:after.ticket&&!before.ticket,
  finds:after.items.map((g,i)=>g.earned&&!before.items[i].earned?i:-1).filter(i=>i>=0)};
}
const api={series,stage,profile,change,finish,dayKey,dailyStatus,wardrobe,wearOutfit,game,geometry,thresholds,worlds,atSea,unlocked,grades,bank};
if(root)root.Tide=api;else module.exports=api;
})(typeof window!=='undefined'?window:null);
