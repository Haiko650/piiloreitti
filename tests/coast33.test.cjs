'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const T=require((require('node:fs').existsSync(path.join(__dirname,'../dist/js/tide.js'))?'../dist':'..')+'/js/tide.js');
const dive=n=>T.stage('journey',n+2);
const save=()=>({extensions:{},collection:{items:{}},progress:{chapters:{}}});
const complete=(data,n)=>{for(let i=-2;i<=n;i++){const d=dive(i);T.finish(data,d,d.opt)}};

test('50 distinct coast charts, successive lessons and a gentle handoff to Dive 51',()=>{
 const layouts=new Set(),names=new Set(),first={},pins=[];
 let prev=10,area=24;
 for(let n=1;n<=50;n++){
  const d=dive(n),{b}=d,g=T.game(b),route=g.route();
  assert.equal(d.opt,route.length);assert.equal(b.revision,33);
  assert.equal(b.id,T.series.levels[n+2].id);
  assert.equal(b.treasures.length,T.bank.values[n-1][0]);
  assert(d.opt<=prev+6,n+' sudden extra moves');
  assert(b.width*b.height<=area*1.35,n+' sudden change in board size');
  prev=d.opt;area=b.width*b.height;
  assert(b.start!==b.goal);names.add(d.name);
  layouts.add(JSON.stringify([b.width,b.blocked,b.start,b.goal,b.treasures]));
  const occupied=[...b.treasures,...b.blocked,b.start,b.goal,...new Set(b.patrol||[]),...[b.flow,b.to,b.key,b.gate].filter(Number.isInteger)];
  assert(occupied.every(j=>j>=0&&j<area));assert.equal(new Set(occupied).size,occupied.length);
  if(b.flow!=null){
   const distance=Math.abs(b.to-b.flow);
   first[distance%b.width||distance/b.width]??=n;
   if(b.turtle)first.turtle??=n;
   assert(route.includes(b.flow));
   assert(T.game({...b,flow:undefined,to:undefined}).route().length>d.opt);
  }
  if(b.gate!=null)first.gate??=n;
  if(b.patrol){
   first[b.animal]??=n;
   for(let j=0;j<b.patrol.length;j++)assert(g.adj[b.patrol[j]].includes(b.patrol[(j+1)%b.patrol.length]));
  }
  if(d.pin)pins.push(n);
 }
 assert.equal(layouts.size,50);assert.equal(names.size,50);
 assert.deepEqual(pins,[10,20,30,40,50]);
 assert.deepEqual(first,{1:5,2:10,gate:14,turtle:18,crab:22,3:26,jelly:31});
 assert(dive(35).b.patrol&&dive(35).b.flow!=null);
 assert(dive(40).b.patrol&&dive(40).b.gate!=null);
 for(const n of [45,50])assert(dive(n).b.patrol&&dive(n).b.gate!=null&&dive(n).b.turtle);
 assert.equal(dive(51).name,'Through the Blue');
 assert(Math.abs(dive(51).opt-prev)<5);
});

test('from every reachable state, including wrong turns, the exit is reachable without a restart',()=>{
 let count=0;
 for(let n=1;n<=100;n++){
  const {b}=dive(n),g=T.game(b);
  const code=s=>(s.mask*4+s.tick)*b.width*b.height+s.at;
  const queue=[g.initial],back=new Map([[code(g.initial),[]]]),canFinish=new Set();
  for(const s of queue){
   const from=code(s);
   if(g.won(s)){canFinish.add(from);continue}
   for(const j of g.adj[s.at]){
    const v=g.advance(s,j);if(!v)continue;
    const dest=code(v);
    if(!back.has(dest)){back.set(dest,[]);queue.push(v)}
    back.get(dest).push(from);
   }
  }
  for(const k of canFinish)for(const parent of back.get(k))canFinish.add(parent);
  assert.equal(canFinish.size,queue.length,'Trapped on dive '+n);
  count+=canFinish.size;
 }
 console.log('Coast 3.4 reachable and winnable states:',count);
});

test('any medal clears a milestone, a repeat cannot buy the same pearls or award a pin twice',()=>{
 const data=save();complete(data,0);
 for(let n=1;n<=50;n++){
  const d=dive(n),blue=T.finish(data,d,d.opt+40),gold=T.finish(data,d,d.opt);
  assert.equal(blue.gain,d.b.treasures.length);assert.equal(blue.rating.fins,1);
  assert.equal(gold.gain,2*blue.gain);assert(gold.improved);
  assert.equal(T.journeyBest(gold.after,d).moves,d.opt);
  if(d.pin)assert(blue.finds.includes(d.pin.id));
  assert.deepEqual(gold.finds,n===25?[58]:[]);
  const repeat=T.finish(data,d,d.opt+40);
  assert(!repeat.first&&!repeat.improved);assert.equal(repeat.gain,0);
 }
 const a=T.profile(JSON.parse(JSON.stringify(data)));
 assert.equal(a.items.length,161);assert.equal(a.items.filter(g=>g.slot!=null&&g.earned&&g.id>=156).length,5);
 assert.equal(T.wardrobe(a).owned,0);assert.equal(a.gold,50);assert.equal(a.cleared,50);
 assert(T.unlocked(data,'journey',53));assert(!T.unlocked(data,'journey',54));
});

test('a 3.2 save keeps old medals, funds, unlocked boards and clothes after a short new score',()=>{
 const data=save();complete(data,0);
 const old=data.extensions.treasureHuntV2.records;
 for(let i=1;i<=53;i++)old[dive(i).b.id]={bestMoves:T.bank.values[i-1][1]+(i===2?40:0)};
 const e=T.change(data);e.days=2;e.wear=43;
 const pre=T.profile(data);assert.equal(pre.cleared,53);assert.equal(pre.gold,52);
 assert(pre.items.slice(156).every(g=>g.earned));
 assert.equal(T.journeyBest(pre,dive(1)).moves,undefined);
 const retry=T.finish(data,dive(1),dive(1).opt+12);
 assert(!retry.first&&!retry.improved);assert.equal(retry.gain,0);
 assert.equal(T.journeyBest(retry.after,dive(1)).tier,'gold');
 assert.equal(T.finish(data,dive(1),dive(1).opt).gain,0);
 const silver=T.finish(data,dive(2),dive(2).opt+2);
 assert.equal(silver.rating.fins,2);assert.equal(silver.gain,2);
 const gold=T.finish(data,dive(2),dive(2).opt);assert.equal(gold.gain,2);
 const a=T.profile(JSON.parse(JSON.stringify(data)));
 assert.equal(a.coins,pre.coins+4);assert.equal(a.cleared,53);
 assert.equal(a.gold,53);assert.equal(T.wardrobe(a).selected,'43');
 assert.equal(T.journeyBest(a,dive(1)).moves,9);
 assert.equal(a.p.records[dive(1).b.id].bestMoves,19);
 assert.equal(T.bank.summary(a.p.records).cleared,53);
 assert.equal(T.finish(data,dive(10),dive(10).opt).finds.length,0);
});
test('multiple pearl orders work in all 50 dives and route choice matters from dive one',()=>{
 let hasLongerOrder=0;
 for(let n=1;n<=50;n++){
  const d=dive(n),g=T.game(d.b),b=d.b;
  const code=s=>(s.mask*4+s.tick)*b.width*b.height+s.at;
  // Constrain the first pearl, then find the shortest finish with that choice.
  const costs=b.treasures.map(first=>{
   const queue=[g.initial],depth=[0],seen=new Set([code(g.initial)]);
   for(let p=0;p<queue.length;p++){
    const s=queue[p];if(g.won(s))return depth[p];
    for(const j of g.adj[s.at]){
     if(!(s.mask&g.all)&&b.treasures.includes(j)&&j!==first)continue;
     const v=g.advance(s,j);if(!v||seen.has(code(v)))continue;
     seen.add(code(v));queue.push(v);depth.push(depth[p]+1);
    }
   }
   return null;
  }).filter(Number.isInteger);
  assert(costs.length>=2,'only one possible first pearl in dive '+n);
  assert.equal(Math.min(...costs),d.opt);
  if(n===1)assert.deepEqual(costs.sort((a,b)=>a-b),[9,21]);
  if(Math.max(...costs)>T.grades.getThresholds(d.opt).goldMaxMoves)hasLongerOrder++;
 }
 assert.equal(hasLongerOrder,49);
});
