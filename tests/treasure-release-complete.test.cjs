'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const release=require('../js/treasure-release-v2.js');
const generator=require('../js/treasure-generator.js');
const engine=require('../js/treasure-engine.js');
const solver=require('../js/treasure-solver.js');
const progress=require('../js/treasure-progress-v2.js');
const grading=require('../js/treasure-grading.js');
const worlds=require('../js/treasure-worlds.js');

test('Water World ships 1,000 solvable dives and preserves the geometry of the original 60',()=>{
  const area=release.catalog.areas.find(area=>area.id==='coral-coast');
  assert.equal(release.RELEASE_COUNT,1000);
  assert.equal(area.targetLevelCount,1000);
  assert.equal(area.levelIds.length,1000);
  assert.equal(release.levels.length,1003);
  assert.deepEqual(area.levelIds,release.levels.slice(3).map(level=>level.id));
  const distinct=new Set();
  for(let i=0;i<1000;i++){
    const level=release.levels[i+3];
    assert.equal(level.id,'th-water-coral-'+String(i+1).padStart(3,'0'));
    assert.equal(distinct.has(level.id),false);
    distinct.add(level.id);
    assert.equal(engine.validateLevel(level).valid,true,'Invalid level '+(i+1));
    const optimal=solver.solve(level);
    assert.ok(optimal.optimalMoves>0&&optimal.optimalMoves<300,'Unreachable level '+(i+1));
    assert.deepEqual(level.effects,[]);
    if(i>=60)continue; // Only the original chapter used the unmodified seed.
    const original=generator.generateLevel(i+1,release.SEED);
    assert.equal(level.width,original.width);
    assert.equal(level.height,original.height);
    assert.equal(level.start,original.start);
    assert.equal(level.goal,original.goal);
    assert.deepEqual(level.blocked,original.blocked);
    assert.deepEqual(level.treasures,original.treasures);
  }
  assert.equal(worlds.validate(release.catalog).valid,true);
});

test('a saved four-level player can continue through level 60 to 1,000 without save migration or relocking',()=>{
  const catalog=release.catalog, ids=catalog.tutorial.levelIds.concat(catalog.areas[0].levelIds);
  const rating=(id,moves)=>grading.rateMoves(moves,solver.solve(release.getById(id)).optimalMoves).fins;
  let p=progress.empty();
  for(let i=0;i<7;i++){
    const level=release.getById(ids[i]);
    const moves=solver.solve(level).optimalMoves;
    assert.equal(progress.canPlay(p,catalog,ids[i],rating),true);
    p=progress.recordBest(p,catalog,ids[i],moves,moves,rating).progress;
  }
  assert.equal(p.records['th-water-coral-004'].bestMoves,
    solver.solve(release.getById('th-water-coral-004')).optimalMoves);
  assert.equal(progress.canPlay(p,catalog,'th-water-coral-005',rating),true);
  assert.equal(progress.canPlay(p,catalog,'th-water-coral-060',rating),false);
  assert.equal(progress.validate(p,catalog).valid,true);
  for(let i=7;i<ids.length;i++){
    const level=release.getById(ids[i]);
    const moves=solver.solve(level).optimalMoves;
    assert.equal(progress.canPlay(p,catalog,ids[i],rating),true);
    p=progress.recordBest(p,catalog,ids[i],moves,moves,rating).progress;
  }
  assert.equal(Object.keys(p.records).length,1003);
  assert.equal(progress.validate(p,catalog).valid,true);
  assert.equal(progress.canPlay(p,catalog,'th-water-coral-060',rating),true);
  assert.equal(progress.canPlay(p,catalog,'th-water-coral-1000',rating),true);
  // All three named seas share the published catalog's stable coral IDs.
  // Empty future catalog slots must not grant access to unpublished levels.
  assert.equal(progress.areaAccess(p,catalog,'tropical-islands',rating).available,false,
    'Unreleased areas must remain locked until their own content ships');
});
