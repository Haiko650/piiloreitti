'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const base=path.join(__dirname,require('fs').existsSync(path.join(__dirname,'../dist/js/tide.js'))?'../dist':'..');
const T=require(base+'/js/tide.js');
const oldSolver=require(base+'/js/treasure-solver.js');
const saved=()=>({extensions:{},collection:{items:{}},progress:{chapters:{}}});
const optimum=saved(),poor=saved();
let total=0,moves=0,parity=0;
function play(d){
 const g=T.game(d.b),route=g.route();
 assert.equal(route.length,d.opt);
 const b=d.b;
 for(const landscape of [false,true]){
  const geo=T.geometry(b,landscape);
  assert.equal(geo.index(geo.cols,0),-1);
  assert.equal(geo.index(0,-1),-1);
  for(let i=0;i<b.width*b.height;i++)assert.equal(geo.index(...geo.xy(i)),i);
  let live=g.initial;
  assert.equal(g.advance(live,live.at),null);
  for(const j of route){
   const [x,y]=geo.xy(live.at),[u,v]=geo.xy(j);
   assert.equal(Math.abs(x-u)+Math.abs(y-v),1);
   assert(!b.blocked.includes(j));
   if(j===b.gate)assert(live.mask&g.key);
   const next=g.advance(live,j);assert(next);
   if(j===b.flow)assert.equal(next.at,b.to);
   live=next;moves++;
  }
  assert(g.won(live));assert.equal(g.route(live).length,0);
 }
 total++;
}
assert.throws(()=>T.finish(optimum,T.stage('journey',4),18));
for(let i=0;i<1003;i++){
 const d=T.stage('journey',i);
 play(d);
 // The independent original solver only understands the unmodified board.
 assert.equal(oldSolver.solve(T.series.levels[i]).optimalMoves,i<3?d.opt:T.bank.values[i-3][1]);
 if(i>=3&&T.thresholds(d.opt).goldMaxMoves===d.opt)parity++;
 const win=T.finish(optimum,d,d.opt);
 if(i<3)assert.equal(win.gain,3*(i+1));
 if(i===3)assert.equal(win.gain,6);
 assert.equal(win.after.ticket,i===1002);
 assert.equal(win.after.completed,i+1);
 if(i%60===0||i===1002){
  assert.equal(T.finish(optimum,d,d.opt).gain,0);
  assert.equal(T.finish(optimum,d,d.opt+6).gain,0);
 }
 T.finish(poor,d,d.opt+60);
}
assert.equal(parity,479);assert.equal(T.profile(optimum).coins,12360);
assert(!T.profile(poor).ticket);assert.equal(T.profile(poor).coins,4120);
for(let i=0;i<1000&&!T.profile(poor).ticket;i++){
 const d=T.stage('journey',T.profile(poor).upgrade.index);
 const r=T.finish(poor,d,d.opt);assert(r.improved&&r.gain>0);
}
assert(T.profile(poor).ticket);
for(let i=1;i<=200;i++){
 const d=T.stage('bonus',i);play(d);
 const g=T.game(d.b);
 assert.deepEqual(d.b,T.stage('bonus',i).b);
 if(d.b.gate!=null)for(const from of g.adj[d.b.gate])assert.equal(g.advance({at:from,mask:0},d.b.gate),null);
 T.finish(optimum,d,d.opt);T.finish(optimum,d,d.opt);
 assert.equal(T.profile(optimum).stars,i);
}
assert.equal(T.profile(optimum).coins,12360);
let daily=saved();
for(let day=1;day<=365;day++){
 const date=T.dayKey(new Date(2027,0,day,12));
 assert(!T.unlocked(daily,'daily',1,date));
 for(let k=0;k<3;k++){
  const d=T.stage('daily',k,date);play(d);
  assert.deepEqual(d.b,T.stage('daily',k,date).b);
  T.finish(daily,d,d.opt);T.finish(daily,d,d.opt);
 }
 assert.equal(T.profile(daily).dailyCount,day);
 assert.equal(T.profile(daily).items[16].earned,day>=7);
}
assert.equal(T.profile(daily).coins,0);
assert(!T.unlocked(daily,'bonus',1));
const old=JSON.parse(JSON.stringify(optimum));delete old.extensions.ocean2;old.progress.chapters['ocean-01']={completedDays:6};
assert.equal(T.profile(old).cleared,1000);assert.equal(T.profile(old).dailyCount,6);
assert.equal(T.profile(old).items[16].earned,false);
console.log('PASS', {total,moves,parity,stars:T.profile(optimum).stars,coins:T.profile(optimum).coins,days:T.profile(daily).dailyCount});
