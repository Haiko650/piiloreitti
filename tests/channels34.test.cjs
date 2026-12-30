'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const base=require('node:fs').existsSync(__dirname+'/../dist/js/tide.js')?'../dist/js/':'../js/';
const T=require(base+'tide.js'),P=require(base+'swim-plan.js');
const dive=n=>T.stage('journey',n+2);

test('Target is the longest attainable gold route on each of the first 100 boards',()=>{
 for(let n=1;n<=100;n++){
  const {b,opt,target}=dive(n),g=T.game(b);
  const limit=T.grades.getThresholds(opt).goldMaxMoves;
  const wins=[];
  let frontier=[g.initial];
  // Unlike the shortest-path solver, keep separate layers for different
  // lengths. Within a layer all patrols and tides share the same tick.
  for(let moves=1;moves<=limit;moves++){
   const next=new Map();
   for(const state of frontier)for(const j of g.adj[state.at]){
    const s=g.advance(state,j);if(!s)continue;
    if(g.won(s)){
     if(wins.at(-1)!==moves)wins.push(moves);
    }else next.set(s.at*(g.win+1)+s.mask,s);
   }
   frontier=next.values();
  }
  assert.equal(wins[0],opt,'Shortest on dive '+n);
  assert.equal(wins.at(-1),target,'Gold on dive '+n);
 }
});

test('the 50 new courses teach, mix and then combine two shortcuts without changing payments',()=>{
 const names=new Set(),boards=new Set(),counts=[0,0,0,0,0];
 let timed=0;
 for(let n=1;n<=100;n++){
  const d=dive(n),{b,opt}=d,p=b.portals,t=b.tide;
  assert(d.name&&!names.has(d.name));names.add(d.name);
  assert.equal(b.id,T.series.levels[n+2].id);
  assert.equal(b.treasures.length,T.bank.values[n-1][0]);
  if(n<=50){assert(!p&&t==null);assert.equal(b.revision,33);continue}
  assert.equal(b.revision,34);
  assert(p||t!=null);
  if(n<61)assert(p&&t==null);
  if(n<56)assert(b.flow==null&&!b.patrol);
  if(n>=56&&n<=60)assert(b.flow!=null);
  if(n===60)assert(b.gate!=null&&b.patrol);
  if(n>=61&&n<70)assert(t!=null&&!p);
  if(n>=66&&n<70)assert(b.patrol);
  if(n>=70&&n%10===0)assert(p&&t!=null&&b.patrol&&b.gate!=null);
  if(p&&t!=null)counts[4]++;
  const layout=JSON.stringify([b.width,b.blocked]);assert(!boards.has(layout));boards.add(layout);
  const items=[b.start,b.goal,...b.blocked,...b.treasures,...p||[],...new Set(b.patrol||[]),
    ...[t,b.key,b.gate,b.flow,b.to].filter(Number.isInteger)];
  assert.equal(new Set(items).size,items.length);
  assert(items.every(j=>j>=0&&j<b.width*b.height));
  if(p)assert.equal(p.length,2);
  if(t!=null&&T.game({...b,tide:undefined}).route().length<opt)timed++;
  const g=T.game(b),best=g.route();
  assert.equal(best.length,opt);
  for(const [i,special] of [[0,p],[2,t==null?null:[t]]]){
   if(!special)continue;
   assert(best.some(j=>special.includes(j)));
   const around=T.game({...b,blocked:[...b.blocked,...special]}).route();
   if(around)assert(around.length>T.thresholds(opt,true).goldMaxMoves,'Free gold detour on dive '+n);
   counts[i+Number(!!around)]++;
  }
 }
 assert.deepEqual(counts,[17,15,19,15,16]);
 assert(timed>=10);
 assert(!dive(101).name&&Math.abs(dive(101).opt-dive(100).opt)<5);
});

test('one move through either spiral, pearl first, no jump across a blocked landing',()=>{
 const {b}=dive(51),g=T.game(b);
 const plan=P.press(g,b,g.initial,64);
 assert.equal(plan.sketched.length,3);assert.equal(P.tip(plan).at,44);assert(P.tip(plan).mask);
 P.visit(plan,g,b,44);P.visit(plan,g,b,45);P.visit(plan,g,b,44);
 assert.equal(P.tip(plan).at,64);assert.equal(plan.sketched.length,5);
 assert.equal(T.game({...b,blocked:[...b.blocked,44]}).advance(plan.sketched[1],64),null);
 assert.equal(T.game({...b,portals:[64]}).advance(plan.sketched[1],64),null);
});

test('a premature tide crossing is editable and survives a save, then opens on move 8',()=>{
 const {b}=dive(61),g=T.game(b);
 const p=P.press(g,b,g.initial,b.start);
 for(const j of [37,38,32,31,32,26])P.visit(p,g,b,j);
 assert.equal(g.initial.tick,0);
 assert.equal(p.sketched.length,5);assert.deepEqual(p.blocked,[26]);
 const held=P.restore(g,b,g.initial,JSON.parse(JSON.stringify(P.encode(p))));
 assert.deepEqual(T.tideWindow(g,P.tip(held),held.sketched.length),{open:false,first:8,span:2});
 const next=P.press(g,b,g.initial,32,held);
 P.visit(next,g,b,33);P.visit(next,g,b,32);
 assert(g.tideOpen(P.tip(next)));P.visit(next,g,b,26);
 assert.equal(P.tip(next).at,26);assert.equal(next.sketched.length,8);
 assert.deepEqual(next.blocked,[]);
 for(let tick=0;tick<4;tick++){
  const st={...g.initial,at:32,tick};
  assert.equal(!!g.advance(st,26),tick===0||tick===3);
 }
});

test('the first open move and the gate always agree, even after an entire cycle or a jump',()=>{
 for(let n=61;n<=100;n++){
  const {b}=dive(n);
  if(b.tide==null)continue;
  const g=T.game(b);
  let state=g.initial,moves=0;
  for(const j of g.route()){
   const w=T.tideWindow(g,state,moves);
   let first=moves+1;
   while(first%4>1)first++;
   assert.equal(w.first,first);
   assert.equal(w.open,first===moves+1);
   assert.equal(w.span,(moves%2)+1);
   if(g.adj[state.at].includes(b.tide))assert.equal(!!g.advance(state,b.tide),w.open);
   state=g.advance(state,j);moves++;
  }
 }
});

test('a whirlpool advances the tide and the patrol once, with the same timing on replay',()=>{
 const {b}=dive(70),g=T.game(b);
 let s=g.initial,crossed=false,warped=false;
 for(const j of g.route()){
  const next=g.advance(s,j);assert.equal(next.tick,(s.tick+1)%4);
  assert.equal(g.patrol(s,1),g.patrol(next));
  if(j===b.tide){crossed=true;assert(g.tideOpen(s))}
  if(b.portals.includes(j)){warped=true;assert(b.portals.includes(next.at)&&next.at!==j)}
  s=next;
 }
 assert(g.won(s)&&crossed&&warped);
});

test('a returning player keeps old rewards and starts a separate course record on 51–100',()=>{
 const data={extensions:{},collection:{items:{}},progress:{chapters:{}}};
 for(let i=-2;i<=50;i++)T.finish(data,dive(i),dive(i).opt);
 const old=data.extensions.treasureHuntV2.records;
 for(let n=51;n<=100;n++)old[dive(n).b.id]={bestMoves:T.bank.values[n-1][1]};
 const before=T.profile(data);
 for(let n=51;n<=100;n++){
  const d=dive(n);
  assert.equal(T.journeyBest(before,d).moves,undefined);
  const win=T.finish(data,d,d.opt);
  assert.equal(win.gain,0);assert(!win.first);assert.deepEqual(win.finds,[]);
  assert.equal(T.journeyBest(win.after,d).moves,d.opt);
 }
 const after=T.profile(JSON.parse(JSON.stringify(data)));
 assert.equal(after.gold,100);assert.equal(after.cleared,100);
 assert.equal(after.coins,before.coins);assert(T.unlocked(data,'journey',103));
});
