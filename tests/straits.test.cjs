'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const base=require('node:fs').existsSync(__dirname+'/../dist/js/straits.js')?'../dist/js/':'../js/';
const T=require(base+'tide.js'),S=require(base+'straits.js');
const fresh=()=>({extensions:{},collection:{items:{}},progress:{chapters:{}}});
function prove(d){
 const b=d.b,g=T.game(b),route=g.route();
 assert.equal(route.length,d.opt);
 assert.equal(g.advance(g.initial,g.initial.at),null);
 for(const wide of [false,true]){
  const geo=T.geometry(b,wide);
  let live=g.initial;
  assert.deepEqual(S.line(g,b,live,-1),[]);
  for(let i=0;i<route.length;i++){
   const j=route[i],[x,y]=geo.xy(live.at),[u,v]=geo.xy(j);
   assert.equal(Math.abs(x-u)+Math.abs(y-v),1);
   assert.equal(geo.index(u,v),j);
   const from=JSON.stringify(live);
   const to=g.advance(live,j);
   assert.equal(from,JSON.stringify(live),'immutable undo state');
   assert(to&&!b.blocked.includes(to.at));assert.deepEqual(S.line(g,b,live,j),[j]);
   if(d.mode==='strait'){
    assert.equal(g.route(live).length,d.opt-i);
    if(b.jelly)assert(![g.jelly(live),g.jelly(live,1)].includes(j));
    if(j===b.tide)assert(g.tideOpen(live));
    if(j===b.dive){assert(!live.spent);assert(to.spent);assert.equal(to.at,j+j-live.at)}
    if(j===b.flow)assert(live.mask&g.key);
    if(b.portals?.includes(j))assert(b.portals.includes(to.at)&&to.at!==j);
   }
   const dx=Math.sign(j-live.at),h=b.width;
   const dest=Math.abs(j-live.at)===1?Math.floor(j/h)*h+(dx<0?0:h-1):j%h+(dx<0?0:b.height-1)*h;
   const run=S.line(g,b,live,dest);assert.equal(run[0],j);
   let a=live;
   for(const [k,v] of run.entries()){
    const n=g.advance(a,v);
    assert(n);
    if(n.via!==n.at||g.won(n)||n.at===b.fragile)assert.equal(k,run.length-1,'Stop on events');
    a=n;
   }
   live=to;
  }
  assert(g.won(live));assert.deepEqual(g.route(live),[]);
 }
}
test('straight paths respect all 1000 dives, training and the 200 bonus reefs in both orientations',()=>{
 for(let i=0;i<1003;i++)prove(T.stage('journey',i));
 for(let i=1;i<=200;i++)prove(T.stage('bonus',i));
 assert.deepEqual([1,60,61,360,361,720,721,1000].map(T.atSea),[0,0,0,0,1,1,2,2]);
 assert.equal(T.series.chapters.length,17);
});
test('40 distinct, solvable expeditions and eight independent unlock chains',()=>{
 const data=fresh(),seen=new Set();
 assert.throws(()=>S.stage(0));assert.throws(()=>S.stage(41));
 for(let i=1;i<=40;i++){
  const d=T.stage('strait',i),{id,round,...layout}=d.b;
  assert.equal(d.b.type,(i-1)%8);
  assert.deepEqual(S.stage(i),d);
  seen.add(JSON.stringify(layout));prove(d);
  assert(T.unlocked(data,'strait',i));
  assert(!T.unlocked(data,'strait',i+8));
  const result=T.finish(data,d,d.opt);
  assert(result.first);assert.equal(result.gain,0);
  assert.equal(T.finish(data,d,d.opt+2).first,false);
  assert.equal(T.profile(data).ext.straits[i],d.opt);
 }
 assert.equal(seen.size,40);assert.equal(T.profile(data).completed,0);
 assert.equal(T.profile(data).items.filter(g=>g.earned).length,15);
});
test('special rules fail safely, including incomplete twins and one-way crossings',()=>{
 const pick=n=>{const b=S.stage(n).b;return [b,S.engine(b)]};
 const [clam,c]=pick(3);assert.equal(c.advance({...c.initial,at:13},clam.clam).mask,0);
 assert(c.advance({...c.initial,at:clam.mouth},clam.clam).mask);
 const [twin,t]=pick(4),a=t.advance({...t.initial,at:10},11);
 assert(a.mask);assert.equal(t.advance(a,10).mask,0);
 assert.equal(t.advance(a,12).mask,t.twins);
 const [reef,r]=pick(5);assert(!r.advance({...r.initial,at:7,spent:true},reef.fragile));
 const [tide,g]=pick(6);assert(!g.advance({...g.initial,at:7,tick:1},tide.tide));
 const [jelly,k]=pick(7);assert(!k.advance({...k.initial,at:1},jelly.jelly[0]));
 assert(!k.advance({...k.initial,at:10},jelly.jelly[1]));
 const [flow,f]=pick(8);assert(!f.advance({...f.initial,at:7},flow.flow));
 const [arch,u]=pick(2);assert(!u.advance({...u.initial,at:7,spent:true},arch.dive));
});
test('161 attainable rewards, no duplicate sale and optional challenges never gate launch',()=>{
 const data=fresh();assert.equal(T.profile(data).items.length,161);
 assert(!T.profile(data).items.some(g=>g.earned));
 for(let i=0;i<1003;i++){const d=T.stage('journey',i);T.finish(data,d,d.opt)}
 const record=T.profile(data);assert(record.ticket);
 for(let i=1;i<=40;i++){const d=T.stage('strait',i);T.finish(data,d,d.opt)}
 for(let j=1;j<=104;j++)for(let i=0;i<3;i++){
  const d=T.stage('daily',i,T.dayKey(new Date(2027,0,j,12)));T.finish(data,d,d.opt)
 }
 assert(T.profile(data).items.slice(56,58).every(g=>g.earned));
 const a=T.profile(JSON.parse(JSON.stringify(data)));
 assert.equal(a.coins,record.coins);assert.equal(a.coins,12360);
 assert.equal(a.items.filter(g=>g.earned).length,161);
 assert.equal(new Set(a.items.map(g=>g.title)).size,161);
});

test('a fast stroke across a corner still uses two legal, adjacent moves',()=>{
 const make=(overrides={})=>{
  const b={width:4,height:4,start:13,goal:3,treasures:[14],blocked:[],...overrides};
  const g=T.game(b);
  return {b,g,turn:(to=10,previous=12)=>S.corner(g,b,g.initial,to,previous)}
 };
 const {g,turn}=make();
 assert.equal(turn(),14);
 const mid=g.advance(g.initial,turn());
 assert.equal(mid.mask,1);
 assert.equal(g.advance(mid,10).at,10);
 assert.equal(turn(10,14),9);
 assert.equal(turn(10,9),14);
 assert.equal(turn(-1),-1);
 assert.equal(turn(2),-1);
 assert.equal(turn(15),-1);
 assert.equal(make({blocked:[14]}).turn(),9);
 assert.equal(make({blocked:[9,14]}).turn(),-1);
 assert.equal(make({blocked:[10]}).turn(),-1);
 assert.equal(make({blocked:[9],flow:14,to:15}).turn(),-1);
 assert.equal(make({blocked:[9],gate:14,key:0}).turn(),-1);
 assert.equal(make({blocked:[9],gate:10,key:0}).turn(),-1);
});
test('corner interpolation can never cross an illegal edge on an expedition board',()=>{
 let checks=0;
 for(let i=1;i<=40;i++){
  const {b}=S.stage(i),g=S.engine(b);let s=g.initial;
  for(const entry of g.route()){
   for(const wide of [true,false]){
    const geo=T.geometry(b,wide),[x,y]=geo.xy(s.at);
    for(const dx of [-1,1])for(const dy of [-1,1]){
     const j=geo.index(x+dx,y+dy);
     const via=S.corner(g,b,s,j);
     if(via<0)continue;
     const a=g.advance(s,via);assert(a&&a.at===via);
     assert(g.advance(a,j));checks++;
    }
   }
   s=g.advance(s,entry);
  }
  assert(g.won(s));
 }
 assert(checks>1000);
});
test('long taps pass pearls and keys, respect walls, and finish only on a ready exit',()=>{
 const first=T.stage('journey',0).b,g=T.game(first);
 assert.deepEqual(S.line(g,first,g.initial,15),[13,14,15]);
 for(const extra of [{},{key:2,gate:3},{blocked:[3]},{flow:3,to:9,height:2}]){
  const b={width:6,height:1,start:0,goal:5,blocked:[],treasures:[1,4],...extra};
  const e=T.game(b),run=S.line(e,b,e.initial,5);
  assert.deepEqual(run,b.blocked.length?[1,2]:b.flow?[1,2,3]:[1,2,3,4,5]);
 }
 const b={width:6,height:1,start:0,goal:2,blocked:[],treasures:[3]};
 const e=T.game(b);
 assert.deepEqual(S.line(e,b,e.initial,5),[1,2,3,4,5]);
 const s=[1,2,3].reduce((s,j)=>e.advance(s,j),e.initial);
 assert.deepEqual(S.line(e,b,s,0),[2]);
});
test('retired pair prizes carry over and can now be earned through adventure alone',()=>{
 const data=fresh(),e=T.change(data);
 e.pairs6=8;e.pairs8=12;
 assert(T.profile(data).items.slice(56,58).every(g=>g.earned));
 delete e.pairs6;delete e.pairs8;
 for(let i=0;i<90;i++){
  const d=T.stage('journey',i),a=T.finish(data,d,d.opt).after;
  assert.equal(a.items[56].earned,a.pearls>=25);
  assert.equal(a.items[57].earned,a.pearls>=100);
 }
 assert(T.profile(data).items[57].earned);
});

test('wardrobe only pins earned items, recognises new unlocks and keeps classic and automatic distinct',()=>{
 const data=fresh(),ext=T.change(data);
 let a=T.profile(data);
 assert.equal(T.wardrobe(a).selected,'auto');
 assert.deepEqual(T.wardrobe(a).unseen,[]);
 assert.equal(T.wearOutfit(data,'42'),false);
 ext.wear=49;
 assert.equal(T.wardrobe(T.profile(data)).selected,'auto');
 assert(T.wearOutfit(data,'plain'));
 assert.equal(T.wardrobe(T.profile(data)).selected,'plain');
 for(let i=0;i<9;i++){
  const d=T.stage('journey',i);
  a=T.finish(data,d,d.opt).after;
  assert.equal(T.wardrobe(a).owned,i<=4?0:1);
  if(i===4||i===8)for(let k=0;k<3;k++){
   const daily=T.stage('daily',k,'2026-12-0'+i);
   a=T.finish(data,daily,daily.opt).after;
  }
  const shelf=T.wardrobe(a);
  assert.equal(shelf.items.length,104);
  assert.equal(shelf.owned,i<4?0:i<8?1:2);
  assert.deepEqual(shelf.unseen,i===4?[42]:i===8?[43]:[]);
  if(i===4){
   T.outfits.mark(ext,shelf.unseen);
   assert(T.wearOutfit(data,'42'));
   assert(!T.wearOutfit(data,'43'));
   assert(!T.wearOutfit(data,'50'));
  }
 }
 const reloaded=JSON.parse(JSON.stringify(data));
 let w=T.wardrobe(T.profile(reloaded));
 assert.equal(w.selected,'42');assert.deepEqual(w.unseen,[43]);
 assert(T.wearOutfit(reloaded,'auto'));assert.equal(T.wardrobe(T.profile(reloaded)).selected,'auto');
 assert.equal(T.wardrobe(T.profile(data)).selected,'42');
});
test('daily shortcut counts progress for the local day only, with one reward for the third dive',()=>{
 const data=fresh(),day='2026-12-28',next='2026-12-29';
 const status=(d=day)=>T.dailyStatus(T.profile(data),d);
 for(let i=0;i<3;i++){
  assert.equal(status().completed,i);
  assert(!status().done);
  const dive=T.stage('daily',i,day);
  T.finish(data,dive,dive.opt);
  T.finish(data,dive,dive.opt);
 }
 assert(status().done);assert.equal(T.profile(data).dailyCount,1);
 assert(!status(next).done);assert.equal(status(next).completed,0);
 assert(!T.unlocked(data,'daily',1,next));
 assert(T.unlocked(data,'daily',0,next));
 assert.equal(T.profile(data).completed,0);
});

test('3.0 every gate is a cut vertex, every current has clear water and participates in the solution',()=>{
 const counts={journey:[0,0,0,0,0,0,0],bonus:[0,0,0,0,0,0,0]};
 for(const [mode,limit] of [['journey',1000],['bonus',200]]){
  const count=counts[mode];
  for(let n=1;n<=limit;n++){
   const {b,opt}=T.stage(mode,n+(mode==='journey'?2:0)),g=T.game(b);
   if(mode==='journey'){
    if(n<=100){
     assert.equal(opt,g.route().length);
     assert.equal(b.treasures.length,T.bank.values[n-1][0]);
    }else{
     assert.equal(opt,T.bank.values[n-1][1]);
     assert.deepEqual(b.treasures,T.series.levels[n+2].treasures);
    }
   }
   const water=new Set([b.start]);
   for(const a of water)for(const v of g.adj[a])if(v!==b.gate){
    water.add(b.portals?.includes(v)?b.portals[1-b.portals.indexOf(v)]:v);
   }
   if(b.gate!=null){
    count[0]++;
    assert(!water.has(b.goal),b.id+' bypassable even without a key rule');
    assert(water.has(b.key));assert(b.treasures.every(j=>water.has(j)));
    assert.equal(g.adj[b.goal].length,1);assert.equal(g.adj[b.goal][0],b.gate);
    const r=g.route();assert(r.includes(b.gate));assert(r.indexOf(b.key)<r.indexOf(b.gate));
   }
   if(b.flow!=null){
    const l=Math.abs(b.to-b.flow),distance=l%b.width?l:l/b.width;
    assert([1,2,3].includes(distance));count[distance]++;
    if(b.turtle)count[4]++;
    assert(g.route().includes(b.flow));
    const delta=(b.to-b.flow)/distance;
    assert.equal(delta===1||delta===-1||Math.abs(delta)===b.width,true);
    for(let i=1;i<=distance;i++){
     const at=b.flow+delta*i;
     assert(g.adj[at-delta].includes(at));
     assert(![b.start,b.gate,b.key,b.goal,...b.treasures].includes(at));
    }
    for(const wide of [false,true]){
     const geo=T.geometry(b,wide),[x,y]=geo.xy(b.flow),[a,c]=geo.xy(b.to);
     assert.equal(Math.abs(x-a)+Math.abs(y-c),distance);
    }
   }
   if(b.patrol){
    count[b.animal==='crab'?5:6]++;
    for(let tick=0;tick<b.patrol.length;tick++){
     const s={...g.initial,tick};
     for(const j of [g.patrol(s),g.patrol(s,1)])for(const at of g.adj[j])assert.equal(g.advance({...s,at},j),null);
    }
   }
  }
 }
 console.log('Gates, flows 1/2/3 (including turtles), turtles, crabs and jellyfish',counts);
 assert.equal(counts.journey[0],250);assert.equal(counts.bonus[0],133);
 assert(counts.journey.every(v=>v>=80));assert(counts.bonus.slice(1,4).every(v=>v>40));
});
test('104 daily outfits, in order, never twice and never from adventure alone',()=>{
 const data=fresh(),e=T.change(data),ids=T.outfits.entries.map(v=>v.id);
 assert.equal(new Set(ids).size,104);
 for(let i=0;i<ids.length;i++){
  const date=T.dayKey(new Date(2027,0,i+1,12));
  assert.equal(T.nextOutfit(T.profile(data)).id,ids[i]);
  for(let k=0;k<3;k++){
   const d=T.stage('daily',k,date),r=T.finish(data,d,d.opt);
   assert.deepEqual(T.wardrobe(r.after).unseen,k===2?[ids[i]]:[]);
   assert.deepEqual(T.finish(data,d,d.opt).finds,[]);
   if(k===2)assert(r.finds.includes(ids[i]));
  }
  assert(T.wearOutfit(data,String(ids[i])));
  if(ids[i]>=60)assert.match(T.outfits.costume(ids[i]),/viewBox="0 0 840 430"/);
  T.outfits.mark(e,[ids[i]]);
 }
 const a=T.profile(JSON.parse(JSON.stringify(data))),all=T.wardrobe(a);
 assert.equal(all.owned,104);assert.equal(T.nextOutfit(a),null);
 assert.deepEqual(all.unseen,[]);assert.equal(all.selected,'155');
 assert(!T.wearOutfit(data,'156'));
});
test('3.0 saves retain the existing wardrobe only once and a completed daily can earn one video bonus',()=>{
 const data=fresh(),e=T.change(data);
 for(let j=0;j<13;j++){const d=T.stage('journey',j);T.finish(data,d,d.opt)}
 assert.equal(T.wardrobe(T.profile(data)).owned,0);
 delete e.dailyStyle;e.wear=42;e.pose=3;
 const existing=T.wardrobe(T.profile(data));
 assert.equal(existing.owned,3);assert.equal(existing.selected,'42');assert.equal(existing.pose,3);
 for(let j=13;j<32;j++){const d=T.stage('journey',j);T.finish(data,d,d.opt)}
 assert.equal(T.wardrobe(T.profile(data)).owned,3);
 const today='2027-01-02';
 for(let k=0;k<3;k++){
  const a=T.profile(data);
  assert(!T.rewardAd(data,today,T.nextOutfit(a).id,today));
  const d=T.stage('daily',k,today);T.finish(data,d,d.opt);
 }
 const prev=T.profile(data),next=T.nextOutfit(prev);
 assert.equal(T.wardrobe(prev).owned,4);assert(T.canDouble(prev,today));
 assert(!T.rewardAd(data,today,next.id,'2027-01-03'));
 assert(!T.rewardAd(data,today,42,today));
 assert(T.rewardAd(data,today,next.id,today));
 assert(!T.rewardAd(data,today,next.id,today));
 assert(!T.rewardAd(data,today,T.nextOutfit(T.profile(data)).id,today));
 const after=T.profile(data);
 assert.equal(T.wardrobe(after).owned,5);assert.equal(after.coins,prev.coins);
 assert.equal(after.dailyCount,1);assert(!T.canDouble(after,today));
});

test('video adapter never blocks Basic Launch, never grants on failure and resumes sound only after a start',async()=>{
 const {create}=require(base+'voyage-ads.js');
 const events=[],clock={now:0},ad=create({clock:()=>clock.now,lock:on=>events.push('lock:'+on),pause:on=>events.push('mute:'+on),timeout:60});
 let cb;
 const sdk={environment:'crazygames',init:async()=>events.push('init'),
 game:{gameplayStart:()=>events.push('play'),gameplayStop:()=>events.push('stop')},
 ad:{requestAd:(kind,c)=>{cb=c;events.push(kind)}}};
 assert(!await ad.connect(sdk));assert(!await ad.request('rewarded'));assert.deepEqual(events,[]);
 assert(await ad.connect(sdk,true));ad.playing(true);
 assert(!await ad.request('midgame'));clock.now=241000;ad.playing(false);assert(!ad.between(4));assert(ad.between(5));
 const empty=ad.request('midgame');cb.adError({code:'unfilled'});assert(!await empty);
 assert(!ad.ready());clock.now+=61000;
 const declined=ad.request('rewarded');cb.adStarted();cb.adError({code:'skipped'});cb.adFinished();
 assert(!await declined);assert(!ad.ready());clock.now+=181000;
 const done=ad.request('rewarded');assert(!await ad.request('rewarded'));
 cb.adStarted();cb.adStarted();cb.adFinished();cb.adFinished();
 assert(await done);assert(!ad.ready());
 assert.deepEqual(events,['init','play','stop','lock:true','midgame','lock:false','lock:true','rewarded','mute:true','mute:false','lock:false','lock:true','rewarded','mute:true','mute:false','lock:false']);
 clock.now+=181000;assert(!await ad.request('midgame'));assert(!ad.ready());assert.equal(events.at(-1),'lock:false');
 for(const bad of [{...sdk,environment:'disabled'},{...sdk,ad:{...sdk.ad,hasAdblock:async()=>true}},{...sdk,init:async()=>{throw Error('offline')}}]){
  const off=create();assert(!await off.connect(bad,true));assert(!off.ready());
 }
});
