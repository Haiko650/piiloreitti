const test=require('node:test');
const assert=require('node:assert/strict');
const release=require('../js/treasure-release-v2');
const engine=require('../js/treasure-engine');
const solver=require('../js/treasure-solver');
const visuals=require('../js/visual-assets');

test('Lagoon art covers all treasures, obstacles and goals on solvable boards',()=>{
  const pieces=new Set();
  const old=global.document;
  try{
    global.document={createElement:()=>({dataset:{},setAttribute(){}})};
    for(const level of release.levels){
      let run=engine.createRun(level);
      for(const to of solver.solve(level).path.slice(1)){
        const move=engine.applyAction(level,run,{type:'move',to});
        assert.ok(move.accepted);
        run=move.state;
      }
      assert.ok(run.completed);
      assert.equal(run.collected.length,level.treasures.length);
      for(let i=0;i<level.width*level.height;i++){
        const gem=level.treasures.includes(i);
        const obstacle=level.blocked.includes(i);
        const goal=i===level.goal;
        const art=[];
        const tile={dataset:{},querySelector:()=>gem?tile:null,matches:()=>false,
          append:node=>art.push(node.dataset.piece)};
        visuals.decorateTile(tile,visuals.terrainFor(level,i,obstacle),goal?'goal':null,level.environment,i);
        assert.equal(art.length,gem||obstacle||goal?1:0);
        if(gem)assert.equal(art[0],'pearl');
        if(goal)assert.equal(art[0],'map');
        if(obstacle)pieces.add(art[0]);
      }
    }
    assert.deepEqual([...pieces].sort(),['coral','fan','sponge']);
  }finally{if(old===undefined)delete global.document;else global.document=old}
});
