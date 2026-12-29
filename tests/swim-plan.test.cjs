'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const base=require('node:fs').existsSync(__dirname+'/../dist/js/tide.js')?'../dist/js/':'../js/';
const T=require(base+'tide.js'),P=require(base+'swim-plan.js');
function draw(d,ids,held){
 const {b}=d,g=T.game(b),p=P.press(g,b,g.initial,ids[0],held);
 for(const id of ids.slice(1))P.visit(p,g,b,id);
 return p;
}
test('a predicted hazard keeps the whole route editable across a release and reload',()=>{
 for(const [n,stroke] of [[35,[27,19,11]],[33,[83,75,74,66,58,50,42,43,44]],[23,[61,54,53,52,51,44,37,38]]]){
  const d=T.stage('journey',n+2),g=T.game(d.b),p=draw(d,stroke);
  assert.deepEqual(p.blocked,[stroke.at(-1)]);
  assert.deepEqual(p.sketched.map(s=>s.at),stroke.slice(1,-1));
  assert.equal(P.tip(p).at,stroke.at(-2));
  assert.notDeepEqual([g.patrol(g.initial),g.patrol(g.initial,1)],[g.patrol(P.tip(p)),g.patrol(P.tip(p),1)]);
  const value=JSON.parse(JSON.stringify(P.encode(p))),restored=P.restore(g,d.b,g.initial,value);
  assert.deepEqual(P.encode(restored),value);
  const end=P.tip(p),j=g.adj[end.at].find(j=>g.advance(end,j));
  const ok=draw(d,[end.at,j],restored);
  assert.deepEqual(ok.blocked,[]);assert.equal(P.tip(ok).at,j);
  assert.equal(p.sketched.length,stroke.length-2);
  assert.equal(P.restore(g,d.b,g.initial,{...value,blocked:[j]}),null);
 }
});
test('a blocked straight tap and a blocked stroke cannot silently truncate or tunnel',()=>{
 const b={width:5,height:3,start:0,goal:14,blocked:[2],treasures:[11]};
 for(const ids of [[4],[0,1,2,3,4]]){
  const p=draw({b},ids);
  assert.deepEqual(p.blocked,[2,3,4]);assert.equal(P.tip(p).at,1);
  assert.equal(draw({b},[4],p).blocked.length,3);
  assert.deepEqual(draw({b},[1,6],p).sketched.map(s=>s.at),[1,6]);
 }
 const back=draw({b},[0,1,2,3,2,1,6,11,6]);
 assert.equal(back.blocked.length,0);
 assert.deepEqual(back.sketched.map(s=>s.at),[1,6,11,6]);
 assert.equal(P.tip(back).mask,1);
 assert.deepEqual(draw({b},[0,1,6,1]).sketched.map(s=>s.at),[1]);
});
test('straights accelerate, bends slow down and bank in opposite directions',()=>{
 const steps=[0,1,2,3,4,5,6].map(at=>({via:at,at}));
 const rates=steps.slice(1,-1).map((s,i)=>P.cadence(steps.slice(0,i+1),s,steps[i+2],10).ms);
 assert(rates.every((v,i)=>v<118&&(!i||v<rates[i-1])));
 const bend=P.cadence(steps.slice(0,5),steps[5],{via:15},10);
 assert(bend.ms>rates[0]);assert.equal(bend.bank,1);
 assert.equal(P.cadence([{at:10}],{via:11,at:11},{via:1},10).bank,-1);
});
test('all 1,243 fixed courses can be sketched across currents, gates, timed tiles and portals',()=>{
 for(const [mode,min,max] of [['journey',0,1002],['bonus',1,200],['strait',1,40]]){
  for(let i=min;i<=max;i++){
   const d=T.stage(mode,i),{b}=d,g=T.game(b),p=P.press(g,b,g.initial,b.start);
   let state=g.initial;
   for(const j of g.route()){
    const s=g.advance(state,j);P.visit(p,g,b,j);
    if(s.at!==j)P.visit(p,g,b,s.at);
    state=s;
    assert.equal(p.blocked.length,0,mode+' '+i+' at '+j);
   }
   assert(g.won(P.tip(p)),mode+' '+i);assert.equal(p.sketched.length,d.opt);
  }
 }
});
