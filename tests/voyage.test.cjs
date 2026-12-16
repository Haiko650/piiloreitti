const test=require('node:test');
const assert=require('node:assert/strict');
const release=require('../js/treasure-release-v2');
const engine=require('../js/treasure-engine');
const solver=require('../js/treasure-solver');
test('1,000 different puzzles plus three lessons and legal sonar after a detour',()=>{
  const boards=release.levels.slice(3);
  assert.equal(boards.length,1000);
  assert.equal(new Set(boards.map(({width,height,blocked,start,goal,treasures})=>
    JSON.stringify([width,height,[...blocked].sort(),start,goal,[...treasures].sort()]))).size,1000);
  for(const board of [boards[0],boards[60],boards[999]]){
    let state=engine.createRun(board);
    for(const to of solver.solve(board).path.slice(1)){
      const hint=solver.solve(board,state);
      assert.equal(hint.path[0],state.position);
      assert.ok(engine.applyAction(board,state,{type:'move',to:hint.path[1]}).accepted);
      state=engine.applyAction(board,state,{type:'move',to}).state;
    }
    assert.ok(state.completed);
  }
});
test('Play receipts only unlock purchased orders and acknowledge once',async()=>{
  const {verify}=await import('../server/play.mjs');
  const token='test-purchase-token';
  for(const [purchaseState,acknowledgementState,owned,posts] of
    [[0,0,true,1],[0,1,true,0],[1,1,false,0],[2,0,false,0]]){
    let count=0;
    const result=await verify(token,'game.pathle',async(url,method)=>{
      assert.match(url,/products\/pathle_navigator\/tokens\/test-purchase-token/);
      if(method==='POST')count++;
      return {purchaseState,acknowledgementState,consumptionState:0};
    });
    assert.equal(result.owned,owned);
    assert.equal(count,posts);
  }
  await assert.rejects(verify('bad','game.pathle',()=>{}));
  await assert.rejects(verify(token,'game.pathle',async(url,method)=>{
    if(method==='POST')throw Error('network');
    return {purchaseState:0,acknowledgementState:0,consumptionState:0};
  }));
});
