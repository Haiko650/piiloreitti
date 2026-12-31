'use strict';
// Browser-level safety net for Pathle's actual HTML/CSS/JS on isolated localhost.
// Run separately from the dependency-free Node regression suite:
//   npm install --no-save playwright@1.56.1
//   npx playwright install chromium
//   node --test tests/browser/*.test.cjs
const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'../..');
const output=path.join(root,'browser-test-results');
const types={'.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
let server,origin,browser;

before(async()=>{
  fs.mkdirSync(output,{recursive:true});
  server=http.createServer((req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const requested=pathname==='/'?'/index.html':pathname;
      const file=path.resolve(root,'.'+requested);
      if(!file.startsWith(root+path.sep)) {res.writeHead(403);res.end();return;}
      const data=fs.readFileSync(file);
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream',
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(data);
    }catch(_error){res.writeHead(404);res.end('Not found');}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true});
});

after(async()=>{
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
});

async function mobilePage(width=390,height=844){
  const context=await browser.newContext({viewport:{width,height},
    deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  const exceptions=[];
  page.on('pageerror',error=>exceptions.push(error.message));
  return {context,page,exceptions};
}
async function screenshot(page,name){
  await page.screenshot({path:path.join(output,name+'.png'),animations:'disabled'});
}
async function openHome(page){
  await page.goto(origin+'/index.html',{waitUntil:'load'});
  const book=page.locator('#moonStory[open]');
  if(await book.isVisible()){
    await page.locator('#skipStory').click();
    await book.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>localStorage.getItem('pathle.moonStory')),'read');
  }
}
async function seedTutorialCompletion(page){
  await page.evaluate(async()=>{
    const release=window.PathleTreasureReleaseV2;
    const catalog=release.catalog;
    const model=window.PathleTreasureProgressV2;
    const solver=window.PathleTreasureSolver;
    const grading=window.PathleTreasureGrading;
    let progress=model.empty();
    const finsFor=(id,moves)=>grading.rateMoves(
      moves,solver.solve(release.getById(id)).optimalMoves).fins;
    for(const id of catalog.tutorial.levelIds){
      const optimal=solver.solve(release.getById(id)).optimalMoves;
      progress=model.recordBest(progress,catalog,id,optimal,optimal,finsFor).progress;
    }
    const data=window.PathleSaveSchema.createEmptySave();
    data.extensions[model.KEY]=progress;
    await window.PathleStorage.save(data);
  });
}

async function openVoyage(page){
 await page.goto(origin+'/pathle-2.html',{waitUntil:'load'});
 await page.locator('#panel.prologue [data-go="goDive"]').click({timeout:6000});
 await page.locator('#panel').waitFor({state:'hidden'});
}
test('Haiko’s Path of Pearls uses one accessible logo across the intro, board and pause menu',{timeout:30000},async()=>{
 const {page,context,exceptions}=await mobilePage(320,600);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(origin+'/pathle-2.html',{waitUntil:'load'});
  const title='Haiko’s Path of Pearls';
  assert.equal(await page.title(),title);
  const logo=async scope=>{
   const image=page.locator(scope+' img.logo');
   await image.waitFor({state:'visible'});
   await image.evaluate(img=>img.decode());
   assert.equal(await image.getAttribute('alt'),title);
   assert.equal(await image.getAttribute('src'),'images/haikos-path-of-pearls.webp');
  };
  await logo('#panel.prologue');
  await page.locator('[data-go="goDive"]').tap();
  await page.locator('#pause').tap();
  await logo('#panel.hub');
  await page.locator('#panel .close').tap();
  await logo('#brand');
  for(const [width,height] of [[320,600],[568,320],[390,844]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{
    const r=document.querySelector('#brand .logo').getBoundingClientRect();
    const separate=el=>{
     const b=el.getBoundingClientRect();
     return b.left>=r.right||b.right<=r.left||b.top>=r.bottom||b.bottom<=r.top;
    };
    return r.width>=55&&r.height>=40&&r.top>=0&&r.right<=innerWidth&&
     [...document.querySelectorAll('#quick button,#dressHaiko,#dashboard')].every(separate);
   },null,{timeout:3500});
  }
  await page.locator('#brand').tap();
  await page.locator('#panel.moonStory [data-go="replayOpen"]').waitFor();
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('Pathle skips the introduction, sells a pearl and remembers the next dive',{timeout:45000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await openVoyage(page);
    await page.locator('#board .cell.starter').waitFor();
    assert.equal(await page.locator('#panel').isVisible(),false);
    assert.equal(await page.locator('#chapter').textContent(),'Training 1 / 3');
    await screenshot(page,'pathle2-portrait');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#moves').textContent(),'1');
    await page.keyboard.press('r');
    assert.equal(await page.locator('#moves').textContent(),'0');
    for(const dir of ['Right','Up','Up','Up','Right','Right'])await page.keyboard.press('Arrow'+dir);
    await page.locator('#panel[open] #heading').waitFor();
    assert.equal(await page.locator('#heading').textContent(),'First pearl sold!');
    assert.equal(await page.locator('.trade b').textContent(),'+3 coins');
    await page.getByRole('button',{name:'Next dive'}).click();
    await page.waitForFunction(()=>document.querySelector('#chapter').textContent==='Training 2 / 3');
    await page.reload({waitUntil:'load'});
    await page.locator('#board .cell.activeFin').waitFor();
    assert.equal(await page.locator('#chapter').textContent(),'Training 2 / 3');
    await page.setViewportSize({width:800,height:450});
    await page.waitForFunction(()=>{
      const r=document.querySelector('#board').getBoundingClientRect();
      return r.width>=270&&r.height>=250&&r.left>=0&&r.right<=800&&r.top>=0&&r.bottom<=450;
    });
    await screenshot(page,'pathle2-landscape');
    assert.deepEqual(exceptions,[]);
  }finally{await context.close();}
});

test('mobile home boots, displays artwork and can enter/exit Daily Challenge',{timeout:60000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await openHome(page);
    await page.locator('#welcomeScreen:not([hidden])').waitFor();
    await page.waitForFunction(()=>Boolean(window.PathleBoardEngine)&&
      !document.querySelector('#welcomeScreen').inert);
    assert.equal(await page.locator('#playDaily').isEnabled(),true);
    assert.equal(await page.locator('#playTreasure').count(),1);
    const logo=page.locator('.pathleHomeLogoImage');
    await logo.evaluate(img=>img.decode());
    assert.ok((await logo.boundingBox()).width>50,'Pathle logo is unexpectedly clipped');
    await screenshot(page,'home-mobile-390');
    await page.locator('#homeSettings').click();
    await page.locator('#settingsModal:not([hidden])').waitFor();
    for(const id of ['soundSwitch','musicSwitch','ambientSwitch']){
      assert.equal(await page.locator('#'+id).count(),1,'Missing settings toggle '+id);
    }
    await screenshot(page,'settings-mobile-390');
    await page.locator('#doneSettings').click();
    await page.locator('#settingsModal').waitFor({state:'hidden'});
    await page.locator('#openHideout').click();
    await page.locator('#hideoutScreen:not([hidden])').waitFor();
    assert.ok(await page.locator('#hideoutCounter').count()>0);
    await screenshot(page,'hideout-mobile-390');
    await page.locator('#hideoutBack').click();
    await page.locator('#welcomeScreen:not([hidden])').waitFor();
    await page.locator('#playDaily').click();
    await page.locator('#gameScreen:not([hidden])').waitFor();
    assert.ok(await page.locator('#board').locator('*').count()>0,
      'Daily Challenge board did not render');
    if(await page.locator('#storyModal').isVisible()){
      await page.locator('#storySkip').click();
    }
    await page.locator('#homeBack').click();
    await page.locator('#welcomeScreen:not([hidden])').waitFor();
    assert.deepEqual(exceptions,[],'Uncaught browser JavaScript errors');
  }finally{await context.close();}
});

test('main menu buttons stay inside narrow and tablet viewports',{timeout:60000},async()=>{
  for(const width of [360,768]){
    const {page,context,exceptions}=await mobilePage(width,850);
    try{
      await openHome(page);
      await page.locator('#welcomeScreen:not([hidden])').waitFor();
      await page.waitForFunction(()=>!document.querySelector('#welcomeScreen').inert);
      // The menu logo and animated Haiko load asynchronously. Wait for
      // decoded pixels before recording a deterministic visual baseline.
      for(const selector of ['.pathleHomeLogoImage','.home-swimming-art']){
        await page.locator(selector).evaluate(async img=>{
          await img.decode();
          if(img.naturalWidth===0)throw Error('Unloaded menu image');
        });
      }
      if(width>=600){
        const fullBleed=await page.evaluate(()=>{
          const main=document.querySelector('main');
          const welcome=document.getElementById('welcomeScreen');
          return {mainWidth:main.getBoundingClientRect().width,
            welcomeWidth:welcome.getBoundingClientRect().width};
        });
        assert.ok(fullBleed.mainWidth>=width-2,
          'Tablet home is still restricted to a narrow 500px column');
        assert.ok(fullBleed.welcomeWidth>=width-2,
          'Tablet reef background does not fill the viewport');
      }
      const rects=await page.evaluate(()=>{
        const ids=['playDaily','playTreasure','openHideout'];
        return ids.map(id=>{
          const rect=document.getElementById(id).getBoundingClientRect();
          return {id,left:rect.left,right:rect.right,width:rect.width,height:rect.height};
        });
      });
      assert.ok(rects.every(rect=>rect.width>100&&rect.height>36&&
        rect.left>=-2&&rect.right<=width+2),'Menu button clipped: '+JSON.stringify(rects));
      await screenshot(page,'home-responsive-'+width);
      assert.deepEqual(exceptions,[],'Uncaught browser JavaScript errors');
    }finally{await context.close();}
  }
});

test('illustrated gameplay fits a phone and uses the approved graphic language',{timeout:95000},async()=>{
  for(const [width,height] of [[390,844],[320,600]]){
    const {page,context,exceptions}=await mobilePage(width,height);
    try{
      await openHome(page);
      await page.locator('#welcomeScreen:not([hidden])').waitFor();
      await page.waitForFunction(()=>!document.querySelector('#welcomeScreen').inert);
      await page.locator('#playDaily').click();
      await page.locator('#gameScreen:not([hidden])').waitFor();
      if(await page.locator('#storyModal').isVisible())
        await page.locator('#storySkip').click();
      const logo=page.locator('.pathle-game-logo');
      await logo.evaluate(async img=>{await img.decode();});
      const layout=await page.evaluate(()=>{
        const board=document.getElementById('board').getBoundingClientRect();
        const logo=document.querySelector('.pathle-game-logo');
        const guide=document.querySelector('.gameOceanGuide');
        const screen=document.getElementById('gameScreen');
        return {
          board:{width:board.width,height:board.height,left:board.left,right:board.right,
            top:board.top,bottom:board.bottom},
          logoNaturalWidth:logo.naturalWidth,
          guideDisplay:getComputedStyle(guide).display,
          reef:getComputedStyle(document.body).backgroundImage,
          overlay:getComputedStyle(screen.querySelector('.gameOcean')).backgroundImage,
          border:getComputedStyle(document.getElementById('board')).borderTopStyle,
          buttons:[...screen.querySelectorAll('#playPanel .actions button')].map(b=>({width:b.getBoundingClientRect().width}))
        };
      });
      assert.ok(layout.logoNaturalWidth>500,'Missing original Pathle logo');
      assert.ok(layout.reef.includes('images/skins/vault.webp'),'Missing vault backdrop');
      assert.equal(layout.overlay,'none','Old ocean artwork covers the vault');
      assert.equal(layout.border,'solid');
      assert.ok(layout.board.width>=180&&layout.board.height>=180,'Board too small');
      assert.ok(layout.board.left>=-1&&layout.board.right<=width+1,'Board clipped horizontally');
      assert.ok(layout.board.bottom<=height+2,'Board clipped under controls');
      assert.ok(layout.buttons.every(b=>b.width>80),'Action buttons have collapsed');
      await screenshot(page,'daily-ocean-theme-'+width);
      assert.deepEqual(exceptions,[]);
    }finally{await context.close();}
  }
});

test('Treasure Hunt opens its genuine first-run tutorial',{timeout:45000},async()=>{
  const {page,context,exceptions}=await mobilePage(360,740);
  try{
    await openHome(page);
    await page.locator('#playTreasure').click();
    await page.locator('#thV2Tutorial:not([hidden])').waitFor();
    assert.match(await page.locator('#thV2TutorialSummary').textContent(),/0\s*\/\s*3/);
    await page.locator('#thV2TutorialStart').click();
    await page.locator('.th-panel:not([hidden])').waitFor();
    assert.ok(await page.locator('#thBoard').locator('*').count()>0,
      'Treasure Hunt tutorial board was not rendered');
    await screenshot(page,'treasure-tutorial-360');
    assert.deepEqual(exceptions,[],'Uncaught browser JavaScript errors');
  }finally{await context.close();}
});

test('shared water tiles load their textured WebP in both real game boards',{timeout:65000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  const expected=origin+'/images/skins/pathle-water-tile.webp';
  async function assertWater(boardSelector,tileSelector,shotName){
    const tile=page.locator(boardSelector+' '+tileSelector+'[data-terrain="water"]').first();
    await tile.waitFor();
    const result=await tile.evaluate(async element=>{
      // Visual Standard 1.0 paints the texture on the whole board, not
      // on every individual square. Verify the real rendered owner.
      const css=getComputedStyle(element.closest('.pa-board')).backgroundImage;
      const urls=[...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(match=>match[1]);
      const url=urls.find(value=>value.includes('pathle-water-tile.webp'));
      if(!url)return {css,url:null,naturalWidth:0,naturalHeight:0};
      const image=new Image();
      image.src=url;
      try{await image.decode();}
      catch{return {css,url,naturalWidth:0,naturalHeight:0};}
      return {css,url,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight};
    });
    assert.equal(result.url,expected,
      'Water background resolves incorrectly; it should NOT load from /css/images/');
    assert.ok(result.naturalWidth>=128&&result.naturalHeight>=128,
      'Water WebP failed to decode; only the fallback flat color will show');
    await screenshot(page,shotName);
  }
  try{
    await openHome(page);
    await page.waitForFunction(()=>!document.querySelector('#welcomeScreen').inert);
    await page.locator('#playDaily').click();
    await page.locator('#gameScreen:not([hidden])').waitFor();
    if(await page.locator('#storyModal').isVisible())await page.locator('#storySkip').click();
    await assertWater('#board','.tile','water-tiles-daily-390');
    await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
    await page.locator('#thV2Tutorial:not([hidden])').waitFor();
    await page.locator('#thV2TutorialStart').click();
    await page.locator('.th-panel:not([hidden])').waitFor();
    await assertWater('#thBoard','.th-tile','water-tiles-treasure-390');
    assert.deepEqual(exceptions,[],'Uncaught errors while rendering water textures');
  }finally{await context.close();}
});

test('Coral Coast renders 360 markers across six chapters and Return to Haiko',{timeout:90000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
    await page.locator('#thV2Tutorial:not([hidden])').waitFor();
    // Create progress using the shipped, validated game APIs. Each browser
    // context has its own fresh IndexedDB; no real player data is touched.
    await seedTutorialCompletion(page);
    await page.reload({waitUntil:'load'});
    await page.locator('#thV2World:not([hidden])').waitFor();
    const worldPin=page.locator('.th-v2-world-pin.is-current');
    assert.equal(await worldPin.count(),1);
    assert.equal(await worldPin.getAttribute('aria-label'),'Coral Coast, 0 / 360 CLEARED');
    assert.equal(await page.locator('.th-v2-world-pin:disabled').count(),2);
    await worldPin.click();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    const areaMarker=page.locator('#thV2Area .th-v2-map-haiko.th-v2-area-haiko');
    await areaMarker.waitFor();
    const markerStyle=await areaMarker.evaluate(el=>{
      const s=getComputedStyle(el);
      return {width:s.width,height:s.height,zIndex:s.zIndex,border:s.borderTopWidth,
        pointerEvents:s.pointerEvents,display:s.display};
    });
    assert.deepEqual(markerStyle,{width:'76px',height:'99px',zIndex:'24',
      border:'0px',pointerEvents:'none',display:'block'},
      'Upright Haiko must retain its approved dimensions and layer priority');
    const sections=page.locator('#thV2AreaCanvas .th-v2-area-section');
    assert.equal(await sections.count(),36);
    assert.equal(await page.locator('#thV2AreaCanvas .th-v2-node').count(),360);
    const future=page.locator('#thV2AreaCanvas .th-v2-node.is-coming-soon');
    assert.equal(await future.count(),0);
    assert.equal(await page.locator('#thV2AreaCanvas .th-v2-node.is-next').count(),1);
    assert.equal(await page.locator('#thV2AreaCanvas .th-v2-node.is-locked').count(),359);
    const previews=await future.evaluateAll(items=>items.map(el=>({
      disabled:el.disabled,label:el.textContent.includes('Coming soon')
    })));
    assert.ok(previews.every(item=>item.disabled&&item.label),
      'Published Coral Coast must not contain coming-soon markers');
    const imageSources=await sections.locator('.th-v2-art-base img').evaluateAll(items=>
      items.map(img=>new URL(img.src).pathname));
    assert.equal(imageSources.length,36);
    assert.deepEqual(await page.locator('#chartJump option').evaluateAll(options=>options.map(o=>o.value)),
      ['1','61','121','181','241','301','']);
    const markers=await page.locator('#thV2AreaCanvas .th-v2-node strong').allTextContents();
    assert.deepEqual(markers.map(Number).sort((a,b)=>a-b),Array.from({length:360},(_,i)=>i+1));
    for(let i=0;i<36;i+=6)assert.equal(new Set(imageSources.slice(i,i+6)).size,6);
    assert.equal(new Set(imageSources).size,6,'Each chapter must reuse all six approved illustrations');
    assert.ok(imageSources.every(name=>name.endsWith('.webp')));
    await screenshot(page,'coral-coast-current-390');
    await page.setViewportSize({width:320,height:740});
    const compactStyle=await areaMarker.evaluate(el=>{
      const s=getComputedStyle(el);
      return {width:s.width,height:s.height,zIndex:s.zIndex};
    });
    assert.deepEqual(compactStyle,{width:'76px',height:'99px',zIndex:'24'},
      'Small-screen map Haiko must remain unobstructed');
    await screenshot(page,'coral-coast-compact-320');
    await page.setViewportSize({width:390,height:844});
    const map=page.locator('#thCampaignMap');
    await map.evaluate(el=>{el.scrollTop=0;el.dispatchEvent(new Event('scroll'));});
    // A screenshot captured immediately after jumping six sections can be
    // taken before the uppermost lazy image has finished decoding.
    const topArtwork=sections.first().locator('.th-v2-art-base img');
    await topArtwork.evaluate(img=>img.decode());
    assert.ok(await topArtwork.evaluate(img=>img.naturalWidth>=600),
      'Top Coral Coast artwork never decoded after scrolling into view');
    await page.locator('#thV2AreaHere:not([hidden])').waitFor();
    const image=page.locator('#thV2AreaHere .th-v2-return-haiko-img');
    await image.evaluate(img=>img.decode());
    assert.ok((await image.boundingBox()).width>0,'Return to Haiko portrait is missing');
    await screenshot(page,'coral-coast-top-390');
    await page.locator('#thV2AreaHere').click();
    await page.locator('#thV2AreaHere').waitFor({state:'hidden',timeout:12000});
    await page.locator('#thV2AreaWorld').click();
    await page.locator('#thV2World:not([hidden])').waitFor();
    assert.deepEqual(exceptions,[],'Uncaught browser JavaScript errors');
  }finally{await context.close();}
});


test('damaged retired cosmetics cannot block gameplay or overwrite IndexedDB',{timeout:60000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await openHome(page);
    await page.waitForFunction(()=>window.PathleSaveBoot?.status==='created'&&
      !document.querySelector('#welcomeScreen').inert);
    await page.evaluate(async()=>{
      await window.PathleStorage.update(data=>{
        data.settings.sound=false;
        data.extensions.legacyProtectionProbe={marker:'keep-me'};
        return data;
      });
      localStorage.setItem('pathle_haiko_equipment_v12',JSON.stringify({glasses:'gold'}));
      localStorage.setItem('pathle_cosmetic_inventory_v121',JSON.stringify({broken:true}));
      localStorage.setItem('pathle_cosmetic_season_v121',JSON.stringify('not-a-season'));
    });
    const rawBefore=await page.evaluate(()=>Object.fromEntries([
      'pathle_haiko_equipment_v12','pathle_cosmetic_inventory_v121',
      'pathle_cosmetic_season_v121'].map(k=>[k,localStorage.getItem(k)])));
    const revisionBefore=await page.evaluate(async()=>(
      await window.PathleStorage.load()).revision);
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>window.PathleSaveBoot?.status==='loaded'&&
      !document.querySelector('#welcomeScreen').inert);
    const state=await page.evaluate(async()=>{
      const snapshot=await window.PathleStorage.load();
      return {revision:snapshot.revision,sound:snapshot.data.settings.sound,
        extension:snapshot.data.extensions.legacyProtectionProbe};
    });
    assert.equal(state.revision,revisionBefore,'Retired cosmetics rotated the live save');
    assert.equal(state.sound,false);
    assert.equal(state.extension.marker,'keep-me');
    const rawAfter=await page.evaluate(()=>Object.fromEntries([
      'pathle_haiko_equipment_v12','pathle_cosmetic_inventory_v121',
      'pathle_cosmetic_season_v121'].map(k=>[k,localStorage.getItem(k)])));
    assert.deepEqual(rawAfter,rawBefore,'Malformed retired local data was overwritten');
    await page.locator('#playDaily').click();
    await page.locator('#gameScreen:not([hidden])').waitFor();
    const saved=await page.evaluate(async()=>(
      await window.PathleStorage.load()).data);
    assert.equal(saved.settings.sound,false);
    assert.equal(saved.extensions.legacyProtectionProbe.marker,'keep-me');
    assert.deepEqual(exceptions,[],'Malformed retired cosmetic data caused browser errors');
  }finally{await context.close();}
});

test('record diagnostic browser resource and Coral Coast paint metrics',{timeout:90000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    const started=Date.now();
    await openHome(page);
    await page.waitForFunction(()=>!document.querySelector('#welcomeScreen').inert);
    const home=await page.evaluate(async()=>{
      await Promise.all([...document.querySelectorAll('#welcomeScreen img')]
        .filter(img=>!img.hidden).map(img=>img.decode().catch(()=>null)));
      const resources=performance.getEntriesByType('resource');
      const nav=performance.getEntriesByType('navigation')[0];
      return {
        navigationDurationMs:Math.round(nav?.duration||0),
        domContentLoadedMs:Math.round(nav?.domContentLoadedEventEnd||0),
        loadEventEndMs:Math.round(nav?.loadEventEnd||0),
        resourceCount:resources.length,
        transferredBytes:Math.round(resources.reduce((n,r)=>n+(r.transferSize||0),0)),
        decodedHomeImages:[...document.querySelectorAll('#welcomeScreen img')]
          .filter(img=>img.naturalWidth>0).length
      };
    });
    await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
    await page.locator('#thV2Tutorial:not([hidden])').waitFor();
    await seedTutorialCompletion(page);
    await page.reload({waitUntil:'load'});
    await page.locator('#thV2World:not([hidden])').waitFor();
    await page.locator('.th-v2-world-pin.is-current').click();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    // The production map deliberately defers offscreen art. In this isolated
    // measurement, explicitly activate all 36 image elements, with a bounded wait,
    // before sampling a full-map scroll. Never alter production lazy loading.
    const beforeFullDecode=await page.locator('#thV2AreaCanvas .th-v2-art-base img')
      .evaluateAll(images=>images.filter(img=>img.naturalWidth>0).length);
    await page.locator('#thV2AreaCanvas .th-v2-art-base img')
      .evaluateAll(images=>images.forEach(img=>{img.loading='eager';}));
    await page.waitForFunction(()=>{
      const images=[...document.querySelectorAll('#thV2AreaCanvas .th-v2-art-base img')];
      return images.length===36&&images.every(img=>img.complete&&img.naturalWidth>0);
    },null,{timeout:20000});
    const coast=await page.evaluate(async()=>{
      const panels=[...document.querySelectorAll('#thV2AreaCanvas .th-v2-area-section')];
      const artworks=panels.map(panel=>panel.querySelector('.th-v2-art-base img'));
      const entries=performance.getEntriesByType('resource');
      const mapped=entries.filter(entry=>entry.name.includes('coral-coast-section-'));
      const byUrl=new Map();
      for(const entry of mapped)byUrl.set(entry.name,(byUrl.get(entry.name)||0)+1);
      const map=document.getElementById('thCampaignMap');
      const totalHeight=map.scrollHeight;
      const visibleHeight=map.clientHeight;
      let frames=0,maxFrameMs=0,averageFrameMs=0;
      await new Promise(resolve=>{
        const start=Math.max(0,totalHeight-visibleHeight);
        map.scrollTop=start;
        let last=performance.now();
        function sample(now){
          const delta=now-last;last=now;
          if(frames>0){maxFrameMs=Math.max(maxFrameMs,delta);averageFrameMs+=delta;}
          frames++;
          map.scrollTop=Math.round(start*(1-frames/45));
          if(frames>=45){averageFrameMs/=Math.max(1,frames-1);resolve();}
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      return {
        sections:panels.length,
        decodedSectionImages:artworks.filter(img=>img?.naturalWidth>0).length,
        imageResourceCount:mapped.length,
        uniqueImageResourceUrls:byUrl.size,
        maximumDuplicateResourceEntries:Math.max(0,...byUrl.values()),
        imageResources:mapped.map(entry=>({
          file:new URL(entry.name).pathname.split('/').pop(),
          initiator:entry.initiatorType,
          query:new URL(entry.name).search,
          bytes:entry.transferSize
        })),
        cssBackdrops:panels.map(panel=>getComputedStyle(panel.querySelector('.th-v2-art-base')).backgroundImage!=='none'),
        mapContentHeightPx:totalHeight,
        mapViewportHeightPx:visibleHeight,
        meanFrameIntervalMs:Math.round(averageFrameMs*10)/10,
        maxFrameIntervalMs:Math.round(maxFrameMs*10)/10
      };
    });
    assert.equal(coast.sections,36);
    assert.equal(coast.decodedSectionImages,36);
    // One WebP resource entry per unique image: the former CSS + img duplication
    // created 12 entries for six unique landscapes in Chromium.
    assert.equal(coast.imageResourceCount,6,'Duplicate map artwork requests');
    assert.equal(coast.uniqueImageResourceUrls,6);
    assert.ok(coast.cssBackdrops.every(active=>active===false),
      'A CSS image layer still duplicates the real map artwork');
    assert.ok(coast.mapContentHeightPx>coast.mapViewportHeightPx);
    assert.deepEqual(exceptions,[]);
    const metrics={kind:'CI diagnostics, not device performance benchmark',
      testViewport:'Chromium mobile 390x844, localhost/no-store, unthrottled',
      loadedAreaImagesBeforeForcedDecode:beforeFullDecode,
      mode:'all six map images forced eager for full-map scroll measurement',
      measuredAt:new Date(started).toISOString(),home,coast};
    fs.writeFileSync(path.join(output,'browser-performance-metrics.json'),
      JSON.stringify(metrics,null,2)+'\n');
    console.log('[Pathle performance diagnostics] '+JSON.stringify(metrics));
  }finally{await context.close();}
});


test('Android-like browser Back traverses level, area and World without skipping screens',{timeout:90000},async()=>{
  const {page,context,exceptions}=await mobilePage(360,740);
  try{
    await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
    await page.locator('#thV2Tutorial:not([hidden])').waitFor();
    await seedTutorialCompletion(page);
    await page.reload({waitUntil:'load'});
    await page.locator('#thV2World:not([hidden])').waitFor();
    await page.locator('.th-v2-world-pin.is-current').click();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    assert.equal(await page.evaluate(()=>window.PathleTreasureCampaign.getView()),'area');
    await page.goBack();
    await page.locator('#thV2World:not([hidden])').waitFor();
    assert.equal(await page.evaluate(()=>window.PathleTreasureCampaign.getView()),'world');
    await page.locator('.th-v2-world-pin.is-current').click();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    const first=page.locator('#thV2AreaCanvas .th-v2-node.is-next');
    assert.equal(await first.count(),1);
    await first.click();
    await page.locator('.th-panel:not([hidden])').waitFor();
    assert.equal(await page.evaluate(()=>window.PathleTreasureCampaign.getView()),'level');
    await page.goBack();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    assert.equal(await page.evaluate(()=>window.PathleTreasureCampaign.getView()),'area');
    await page.locator('#thV2AreaWorld').click();
    await page.locator('#thV2World:not([hidden])').waitFor();
    assert.equal(await page.evaluate(()=>window.PathleTreasureCampaign.getView()),'world');
    assert.deepEqual(exceptions,[],'Browser Back triggered a JavaScript exception');
  }finally{await context.close();}
});

test('Treasure Hunt progress and unrelated preferences survive reload and app-like page switching',{timeout:90000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
    await page.locator('#thV2Tutorial:not([hidden])').waitFor();
    await seedTutorialCompletion(page);
    await page.reload({waitUntil:'load'});
    await page.locator('#thV2World:not([hidden])').waitFor();
    const saved=await page.evaluate(async()=>{
      const storage=window.PathleStorage;
      const release=window.PathleTreasureReleaseV2;
      const solver=window.PathleTreasureSolver;
      const grading=window.PathleTreasureGrading;
      const api=window.PathleTreasureSaveV2;
      const levelId=release.catalog.areas.find(a=>a.id==='coral-coast').levelIds[0];
      const optimum=solver.solve(release.getById(levelId)).optimalMoves;
      const getFins=(id,moves)=>grading.rateMoves(
        moves,solver.solve(release.getById(id)).optimalMoves).fins;
      const committed=await api.commitBest(storage,release.catalog,levelId,
        optimum,optimum,getFins);
      if(!committed.firstClear)throw Error('Expected first clear in fresh browser profile');
      await storage.update(draft=>{
        draft.settings.sound=false;
        draft.extensions.acceptanceProbe={value:'keep'};
        return draft;
      });
      const snapshot=await storage.load();
      return {id:levelId,optimum,revision:snapshot.revision,
        record:snapshot.data.extensions.treasureHuntV2.records[levelId].bestMoves};
    });
    await openHome(page);
    await page.locator('#welcomeScreen:not([hidden])').waitFor();
    const second=await context.newPage(); // Simulate switching to another tab/app.
    await second.goto(origin+'/index.html',{waitUntil:'load'});
    await second.close();
    await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
    await page.locator('#thV2World:not([hidden])').waitFor();
    const restored=await page.evaluate(async()=>{
      const snapshot=await window.PathleStorage.load();
      return {revision:snapshot.revision,sound:snapshot.data.settings.sound,
        probe:snapshot.data.extensions.acceptanceProbe,
        records:snapshot.data.extensions.treasureHuntV2.records};
    });
    assert.equal(restored.revision,saved.revision,'Opening a new screen modified the save');
    assert.equal(restored.sound,false,'Unrelated preferences were lost');
    assert.equal(restored.probe.value,'keep','Other save extensions were overwritten');
    assert.equal(restored.records[saved.id].bestMoves,saved.record);
    await page.locator('.th-v2-world-pin.is-current').click();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    assert.equal(await page.locator('#thV2AreaCanvas .th-v2-node.is-complete').count(),1);
    assert.equal(await page.locator('#thV2AreaCanvas .th-v2-node.is-next').count(),1);
    await screenshot(page,'coral-coast-saved-progress-390');
    assert.deepEqual(exceptions,[],'Navigation/reload triggered a browser exception');
  }finally{await context.close();}
});

test('six Coral Coast illustrations join without section gaps at phone/tablet sizes',{timeout:120000},async()=>{
  const measurements=[];
  for(const width of [320,390,768]){
    const {page,context,exceptions}=await mobilePage(width,844);
    try{
      await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
      await page.locator('#thV2Tutorial:not([hidden])').waitFor();
      await seedTutorialCompletion(page);
      await page.reload({waitUntil:'load'});
      await page.locator('#thV2World:not([hidden])').waitFor();
      await page.locator('.th-v2-world-pin.is-current').click();
      await page.locator('#thV2Area:not([hidden])').waitFor();
      await page.locator('#thV2AreaCanvas .th-v2-art-base img').evaluateAll(images=>{
        for(const image of images)image.loading='eager';
      });
      await page.waitForFunction(()=>{
        const all=[...document.querySelectorAll('#thV2AreaCanvas .th-v2-art-base img')];
        return all.length===36&&all.every(img=>img.complete&&img.naturalWidth>0);
      },null,{timeout:20000});
      const geometry=await page.evaluate(()=>{
        const sections=[...document.querySelectorAll('#thV2AreaCanvas .th-v2-area-section')];
        const map=document.getElementById('thCampaignMap');
        const rects=sections.map(el=>el.getBoundingClientRect());
        return {
          widths:rects.map(r=>r.width),
          heights:rects.map(r=>r.height),
          seams:rects.slice(1).map((r,i)=>Math.round((r.top-rects[i].bottom)*10)/10),
          scrollWidth:map.scrollWidth,
          clientWidth:map.clientWidth,
          scrollHeight:map.scrollHeight,
          clientHeight:map.clientHeight,
          markers:document.querySelectorAll('#thV2AreaCanvas .th-v2-node').length,
          markupSummary:document.querySelectorAll('.th-v2-map-explain').length
        };
      });
      measurements.push({width,...geometry});
      assert.equal(geometry.markers,360);
      assert.equal(geometry.markupSummary,0,'Retired footer explanation has returned');
      assert.equal(geometry.seams.length,35);
      if(width>=600){
        const expected=width*1846/852;
        assert.ok(geometry.heights.every(h=>Math.abs(h-expected)<2),
          'Tablet map artwork has been cropped or distorted: '+JSON.stringify(geometry.heights));
      }else{
        assert.ok(geometry.heights.every(h=>Math.abs(h-1300)<1),
          'Phone map geometry has changed from the approved 1300px sections');
      }
      assert.ok(geometry.seams.every(gap=>Math.abs(gap)<=2),
        'Illustrated sections have a visible layout gap at '+width+': '+geometry.seams);
      assert.ok(geometry.scrollHeight>geometry.clientHeight*2);
      const scroller=page.locator('#thCampaignMap');
      // Fully loaded images may still await asynchronous bitmap decoding;
      // otherwise a screenshot immediately after a six-section jump can
      // capture only the gradient fallback rather than the real artwork.
      await page.locator('#thV2AreaCanvas .th-v2-art-base img')
        .evaluateAll(async images=>{await Promise.all(images.map(img=>img.decode()));});
      const painted=()=>page.evaluate(()=>new Promise(resolve=>
        requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await scroller.evaluate(el=>{el.scrollTop=0;el.dispatchEvent(new Event('scroll'));});
      await painted();
      await screenshot(page,'coral-coast-final-top-'+width);
      await scroller.evaluate(el=>{el.scrollTop=el.scrollHeight;el.dispatchEvent(new Event('scroll'));});
      await painted();
      await screenshot(page,'coral-coast-final-bottom-'+width);
      assert.deepEqual(exceptions,[],'JavaScript error during map scroll at '+width);
    }finally{await context.close();}
  }
  fs.writeFileSync(path.join(output,'coral-coast-layout-audit.json'),
    JSON.stringify(measurements,null,2)+'\n');
  console.log('[Pathle layout audit] '+JSON.stringify(measurements));
});


test('Android Back dismisses the completed Treasure Hunt result before returning to Coral Coast',{timeout:90000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
    await page.locator('#thV2Tutorial:not([hidden])').waitFor();
    await seedTutorialCompletion(page);
    await page.reload({waitUntil:'load'});
    await page.locator('#thV2World:not([hidden])').waitFor();
    await page.locator('.th-v2-world-pin.is-current').click();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    await page.locator('#thV2AreaCanvas .th-v2-node.is-next').click();
    await page.locator('.th-panel:not([hidden])').waitFor();
    await page.evaluate(()=>{
      const release=window.PathleTreasureReleaseV2;
      const solver=window.PathleTreasureSolver;
      const engine=window.PathleTreasureEngine;
      const index=3; // First Coral Coast level, after the three tutorials.
      const level=release.levels[index];
      let run=engine.createRun(level);
      for(const to of solver.solve(level).path.slice(1)){
        const step=engine.applyAction(level,run,{type:'move',to});
        if(!step.accepted)throw Error('Solver generated an invalid step');
        run=step.state;
      }
      if(!run.completed)throw Error('Could not complete the test puzzle');
      document.dispatchEvent(new CustomEvent('pathle:treasure-complete',{
        detail:{level,run,levelIndex:index}
      }));
    });
    await page.locator('#thVictory:not([hidden])').waitFor();
    assert.equal(await page.locator('.th-shell').evaluate(el=>el.inert),true);
    await page.goBack();
    await page.locator('#thV2Area:not([hidden])').waitFor();
    await page.locator('#thVictory').waitFor({state:'hidden'});
    assert.equal(await page.locator('.th-shell').evaluate(el=>el.inert),false,
      'A stale victory backdrop still blocks the map');
    assert.equal(await page.locator('#thV2AreaCanvas .th-v2-node.is-complete').count(),1);
    assert.equal(await page.evaluate(()=>window.PathleTreasureCampaign.getView()),'area');
    assert.deepEqual(exceptions,[],'Back from the result raised a JavaScript error');
  }finally{await context.close();}
});

test('Visual Standard: water spans whole board and both game HUDs stay readable',{timeout:95000},async()=>{
 for(const [w,h] of [[390,844],[320,640]]){
   const {page,context,exceptions}=await mobilePage(w,h);
   const audit=async(board,water,kind)=>{
     await page.locator(board).waitFor();
     const result=await page.evaluate(({board,water})=>{
       const b=document.querySelector(board);
       const t=b.querySelector(water);
       if(!t)return null;
       const bs=getComputedStyle(b),ts=getComputedStyle(t);
       const box=b.getBoundingClientRect();
       return {
         boardImage:bs.backgroundImage,
         tileImage:ts.backgroundImage,
         borderRadius:bs.borderRadius,
         boardLeft:box.left,boardRight:box.right,
         boardHeight:box.height,
         tileBorder:ts.borderTopColor
       };
     },{board,water});
     assert.ok(result,'No normal water tile in '+kind);
     assert.match(result.boardImage,/pathle-water-tile\.webp/,
       kind+': shared board has lost the Water World texture');
     assert.equal(result.tileImage,'none',
       kind+': individual tiles must not repeat the boxed water tile texture');
     assert.ok(result.boardLeft>=-1&&result.boardRight<=w+1,
       kind+': board extends off the viewport');
     assert.ok(result.boardHeight>130,kind+': puzzle not visible');
     await screenshot(page,'visual-standard-'+kind+'-'+w);
   };
   try{
     await openHome(page);
     await page.waitForFunction(()=>!document.querySelector('#welcomeScreen').inert);
     await page.locator('#playDaily').click();
     await page.locator('#gameScreen:not([hidden])').waitFor();
     if(await page.locator('#storyModal').isVisible())await page.locator('#storySkip').click();
     await audit('#board','.tile[data-terrain="water"]:not(.goal):not(.obstacle):not(.wrong)','daily');
     await page.goto(origin+'/treasure-hunt.html',{waitUntil:'load'});
     await page.locator('#thV2Tutorial:not([hidden])').waitFor();
     await page.locator('#thV2TutorialStart').click();
     await page.locator('.th-panel:not([hidden])').waitFor();
     await audit('#thBoard','.th-tile[data-terrain="water"]:not(.is-goal):not(.is-land)','treasure');
     assert.deepEqual(exceptions,[],'Page errors under the shared visual theme');
   }finally{await context.close();}
 }
});


test('adjacent terrain joins without changing touch geometry in Daily and Treasure Hunt',{timeout:85000},async()=>{
  for(const [kind,pageUrl,boardSelector,tileSelector] of [
    ['daily','/index.html','#board','.tile'],
    ['treasure','/treasure-hunt.html','#thBoard','.th-tile']
  ]){
    const {page,context,exceptions}=await mobilePage(390,844);
    try{
      if(kind==='daily')await openHome(page);
      else await page.goto(origin+pageUrl,{waitUntil:'load'});
      if(kind==='daily'){
        await page.waitForFunction(()=>!document.querySelector('#welcomeScreen').inert);
        await page.locator('#playDaily').click();
        await page.locator('#gameScreen:not([hidden])').waitFor();
        if(await page.locator('#storyModal').isVisible())await page.locator('#storySkip').click();
      }else{
        await page.locator('#thV2Tutorial:not([hidden])').waitFor();
        await page.locator('#thV2TutorialStart').click();
        await page.locator('.th-panel:not([hidden])').waitFor();
      }
      const result=await page.evaluate(({boardSelector,tileSelector})=>{
        const board=document.querySelector(boardSelector),tiles=[...board.querySelectorAll(tileSelector)];
        const cols=boardSelector==='#board'?Math.round(Math.sqrt(tiles.length)):
          Number(board.style.getPropertyValue('--cols'));
        const rows=tiles.length/cols;
        let pair;
        for(let i=0;i<tiles.length-1;i++){
          if(i%cols<cols-1&&tiles[i].dataset.terrain==='water'&&
             tiles[i+1].dataset.terrain==='water'){
            pair=[i,i+1];break;
          }
        }
        if(!pair)return {error:'no adjacent water cells'};
        const before=pair.map(id=>tiles[id].getBoundingClientRect().toJSON());
        for(const [k,id]of pair.entries())tiles[id].dataset.terrain='beach';
        window.PathleVisualAssets.paintLandscape(board,cols,rows);
        const layer=board.querySelector('svg.pa-landscape-layer');
        const groups=[...layer.querySelectorAll('[data-pa-region="beach"]')];
        const after=pair.map(id=>tiles[id].getBoundingClientRect().toJSON());
        return {count:groups.length,rects:groups[0]?.querySelectorAll('rect').length,
          classes:pair.map(id=>tiles[id].classList.contains('pa-region-cell')),
          visible:layer.getBoundingClientRect().width>0,
          pointerEvents:getComputedStyle(layer).pointerEvents,
          sizesMatch:before.every((r,i)=>Math.abs(r.width-after[i].width)<.01&&
            Math.abs(r.height-after[i].height)<.01)};
      },{boardSelector,tileSelector});
      assert.equal(result.error,undefined);
      assert.equal(result.count,1,kind+': adjacent beach cells must join into one region');
      assert.equal(result.rects,2,kind+': region covers both cells');
      assert.deepEqual(result.classes,[true,true]);
      assert.equal(result.visible,true);
      assert.equal(result.pointerEvents,'none');
      assert.equal(result.sizesMatch,true);
      await screenshot(page,'connected-terrain-'+kind);
      assert.deepEqual(exceptions,[]);
    }finally{await context.close();}
  }
});

test('Pathle 2.7 keeps adventure and expedition routes independent and supports long taps and the chart',{timeout:45000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  const tap=key=>page.locator('button[data-go="'+key+'"]').tap();
  const moves=n=>page.waitForFunction(count=>document.querySelector('#moves').textContent===String(count),n,{timeout:3500});
  try{
    await openVoyage(page);
    await page.locator('#board .cell.starter').waitFor();
    await page.keyboard.press('ArrowRight');
    await page.locator('#board .cell').nth(1).tap();
    await moves(4);
    assert.equal(await page.locator('#pearls').textContent(),'1/1');
    assert.equal(await page.locator('#dock [data-go="undo"],#dock [data-go="hint"],#quick [data-go="extras"]').count(),0);
    await tap('menu');await tap('challenges');await tap('expeditions');
    await screenshot(page,'pathle27-expeditions');
    await tap('course:1');await tap('strait:2');
    await page.locator('#board .cell.legal').first().tap();await moves(1);
    await tap('menu');await tap('journey');await moves(4);
    await page.reload({waitUntil:'load'});await moves(4);
    assert.equal(await page.locator('#pearls').textContent(),'1/1');
    await tap('menu');await tap('challenges');await tap('slot:strait');await moves(1);
    assert.equal(await page.locator('#where').textContent(),'Deep dive');
    await page.keyboard.press('m');
    await page.locator('#jump').selectOption('961');
    await page.locator('#atlas').evaluate(el=>{el.scrollTop=0});
    await page.locator('#routeStrip [aria-label="Dive 1000, locked"]').waitFor({state:'attached'});
    assert(await page.locator('#routeStrip .node').count()<=30);
    await tap('here');
    await page.locator('#routeStrip [aria-label="Dive 1, locked"]').waitFor({state:'attached'});
    await screenshot(page,'pathle27-map');
    await page.keyboard.press('Escape');
    await page.locator('#panel').waitFor({state:'hidden'});
    await moves(1);assert.deepEqual(exceptions,[]);
  }finally{await context.close()}
});

test('Pathle 2.7 draws and edits a route before moving, including small screens and landscape',{timeout:45000},async()=>{
  const {page,context,exceptions}=await mobilePage(320,600);
  try{
    await openVoyage(page);
    await page.locator('#board .cell.starter').waitFor();
    const point=async n=>{
      const r=await page.locator('#board .cell').nth(n).boundingBox();
      return [r.x+r.width/2,r.y+r.height/2];
    };
    await page.mouse.move(...await point(12));await page.mouse.down();
    for(const n of [13,9,5,9])await page.mouse.move(...await point(n),{steps:4});
    assert.equal(await page.locator('#moves').textContent(),'0');
    await page.mouse.up();
    await page.waitForFunction(()=>document.querySelector('#moves').textContent==='2',null,{timeout:3500});
    for(const [width,height] of [[320,600],[800,450],[1024,768],[390,844]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(()=>['#board','#mission','#meters','#dock'].every(s=>{
        const r=document.querySelector(s).getBoundingClientRect();
        return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.height>0;
      }),null,{timeout:4000});
      await screenshot(page,'pathle27-board-'+width);
      await page.locator('#quick [data-go="home"]').tap();
      assert(await page.locator('#panel.vault').evaluate(el=>el.scrollWidth-el.clientWidth<3),'Hideout fits at '+width);
      await page.locator('#panel .close').tap();
      await page.locator('#pause').tap();
      assert.equal(await page.locator('#panel [data-go="hut"],#panel [data-go="daily"]').count(),0);
      for(const key of ['challenges','expeditions','challenges','menu','settings']){
        await page.locator('#panel button[data-go="'+key+'"]').tap();
        const over=await page.locator('#panel').evaluate(el=>el.scrollWidth-el.clientWidth);
        assert(over<3,key+' horizontal overflow '+over+' at '+width);
      }
      await page.locator('#panel [data-go="resume"]').tap();
      assert.equal(await page.locator('#moves').textContent(),'2');
    }
    assert.deepEqual(exceptions,[]);
  }finally{await context.close()}
});

test('Pathle 2.7 restarts the whirlpool, grants its medal once and keeps it in the collection',{timeout:35000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  const button=key=>page.locator('#panel[open] [data-go="'+key+'"]');
  try{
    await page.emulateMedia({reducedMotion:'reduce'});
    await openVoyage(page);
    await page.locator('#board .cell.starter').waitFor();
    await page.locator('#pause').tap();
    for(const key of ['challenges','expeditions','course:0','strait:1'])await button(key).tap();
    await page.locator('#board .cell .whirl').first().waitFor();
    for(const key of ['ArrowRight','ArrowRight'])await page.keyboard.press(key);
    assert(await page.locator('#board .cell').nth(21).evaluate(el=>el.classList.contains('activeFin')));
    await page.keyboard.press('r');
    assert(await page.locator('#board .cell').nth(0).evaluate(el=>el.classList.contains('activeFin')));
    for(const key of ['ArrowRight','ArrowRight','ArrowRight','ArrowRight','ArrowRight','ArrowDown'])await page.keyboard.press(key);
    await button('found:17').tap();
    assert.equal(await page.locator('#homeCove,[data-go^="place:"]').count(),0);
    assert.equal(await page.locator('#panel.vault .showpiece h3').textContent(),'Whirlpool medal');
    await page.locator('button[aria-label="Whirlpool medal, Collected"]').waitFor();
    await screenshot(page,'pathle31-treasures');
    await page.reload({waitUntil:'load'});
    await page.locator('#board .cell.starter').waitFor();
    await page.locator('#quick [data-go="home"]').tap();
    await page.locator('button[aria-label="Whirlpool medal, Collected"]').waitFor();
    assert.match(await page.locator('#panel .kicker').textContent(),/1 \/ 161/);
    await page.locator('#panel .close').tap();
    await page.locator('#pause').tap();await button('challenges').tap();
    await button('expeditions').tap();await button('course:0').tap();
    assert(await button('strait:9').isEnabled());
    await button('strait:1').tap();
    for(const key of ['ArrowRight','ArrowRight','ArrowRight','ArrowRight','ArrowRight','ArrowDown'])await page.keyboard.press(key);
    await button('lesson:9').waitFor();
    assert.equal(await button('found:17').count(),0);
    assert.deepEqual(exceptions,[]);
  }finally{await context.close()}
});

// Regressions for interrupted strokes. Run with an isolated mobile Chromium
// context. Observe tile changes rather than sampling CSS during the fin tween.
// Keep one touch input source for the full interaction. Switching CDP sessions
// between the swipe and the next tap can discard touch events on Chromium.
async function drawTouchRoute(page,input,ids){
  const points=await page.locator('#board .cell').evaluateAll((cells,ids)=>ids.map(i=>{
    const r=cells[i].getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2,id:1};
  }),ids);
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points[0]]});
  for(const pt of points.slice(1))await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[pt]});
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function tapTouchButton(button,input){
  await button.evaluate(async el=>{
    await Promise.all(el.closest('dialog').getAnimations().map(anim=>anim.finished));
  });
  const r=await button.boundingBox();
  const touchPoints=[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}];
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function watchSwim(page,operation){
  await page.evaluate(operation=>{
    const moves=document.querySelector('#moves'),stage=document.querySelector('#stage');
    const seen=window.swimTest={route:[],resized:false};
    window.swimObserver?.disconnect();
    let last=Number(moves.textContent);
    window.swimObserver=new MutationObserver(()=>{
      const n=Number(moves.textContent);
      if(n===last)return;
      last=n;
      const at=[...document.querySelectorAll('#board .cell')].findIndex(x=>x.classList.contains('activeFin'));
      seen.route.push([n,at]);
      if(operation==='layout'&&n===1){
        const h=stage.clientHeight;stage.style.height=(h-46)+'px';
        seen.resized=stage.clientHeight<h;
      }
      if(operation==='layout'&&n===3)window.dispatchEvent(new Event('blur'));
      if(operation==='menu'&&n===2)document.querySelector('#pause').click();
      if(operation==='restart'&&n===3)document.querySelector('[data-go="retry"]').click();
    });
    window.swimObserver.observe(moves,{childList:true,subtree:true,characterData:true});
  },operation);
}
test('Pathle 2.7.1 completes a drawn touch route across a board resize, pearl and focus loss',{timeout:35000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await openVoyage(page);
    await page.locator('#board .cell.starter').waitFor();
    await watchSwim(page,'layout');
    await drawTouchRoute(page,await context.newCDPSession(page),[12,13,9,5,1,2,3]);
    await page.locator('#panel[open] .trade b').waitFor({timeout:6000});
    const result=await page.evaluate(()=>window.swimTest);
    assert(result.resized);
    assert.deepEqual(result.route,[[1,13],[2,9],[3,5],[4,1],[5,2],[6,3]]);
    assert.equal(await page.locator('#pearls').textContent(),'1/1');
    assert.equal(await page.locator('#panel .trade b').textContent(),'+3 coins');
    assert.deepEqual(exceptions,[]);
  }finally{await context.close()}
});
test('Pathle 2.7.2 resumes only pending moves after a pause or reload and respects restart',{timeout:45000},async()=>{
  const {page,context,exceptions}=await mobilePage(360,740);
  let mode='setup';
  try{
    await openVoyage(page);
    const waitForMoves=n=>page.waitForFunction(n=>Number(document.querySelector('#moves').textContent)===n,n,{timeout:4500});
    const input=await context.newCDPSession(page);
    await page.evaluate(()=>{
      window.testTouch=[];
      for(const type of ['pointerdown','pointerup','pointercancel','click'])
        document.addEventListener(type,e=>window.testTouch.push([type,e.target.closest('button')?.dataset.go??e.target.id,e.isTrusted]),true);
    });
    for(mode of ['menu','reload','restart']){
      await page.locator('#board .cell.starter').waitFor();
      await watchSwim(page,mode==='reload'?'menu':mode);
      await drawTouchRoute(page,input,[12,13,9,5,1,2]);
      if(mode==='menu'||mode==='reload'){
        await page.getByRole('button',{name:'Continue · First pearl',exact:true}).waitFor({timeout:3500});
        assert.equal(await page.locator('#moves').textContent(),'2');
        const paused=await page.evaluate(()=>JSON.parse(localStorage.getItem('pathle2.run')));
        assert.deepEqual(paused.steps,[13,9],mode+' completed prefix');
        assert.deepEqual(paused.pending,[5,1,2],mode+' saved tail');
        if(mode==='menu')await tapTouchButton(page.getByRole('button',{name:'Continue · First pearl',exact:true}),input);
        else await page.reload({waitUntil:'load'});
        await page.locator('#panel').waitFor({state:'hidden',timeout:2500});
        await waitForMoves(5);
        assert.equal(await page.locator('#pearls').textContent(),'1/1');
        assert(await page.locator('#board .cell').nth(2).evaluate(el=>el.classList.contains('activeFin')));
        if(mode==='menu')assert.deepEqual(await page.evaluate(()=>window.swimTest.route),[[1,13],[2,9],[3,5],[4,1],[5,2]]);
      }else{
        await page.waitForFunction(()=>window.swimTest.route.length>=4,null,{timeout:4500});
        assert.equal(await page.locator('#moves').textContent(),'0');
        assert.equal(await page.locator('#plan').getAttribute('points'),'');
        assert.equal(await page.locator('#pearls').textContent(),'0/1');
      }
      await page.keyboard.press('r');await waitForMoves(0);
    }
    assert.deepEqual(exceptions,[]);
  }catch(error){
    const state=await page.evaluate(()=>({
      trace:window.swimTest,touches:window.testTouch,dialog:document.querySelector('#panel')?.open,
      visibility:document.visibilityState,focus:document.activeElement?.id,
      moves:document.querySelector('#moves')?.textContent,
      fin:[...document.querySelectorAll('#board .cell')].findIndex(x=>x.classList.contains('activeFin')),
      pending:document.querySelector('#plan')?.getAttribute('points'),
      saved:localStorage.getItem('pathle2.run')
    }));
    console.error('Interrupted swim',JSON.stringify({mode,state,exceptions}));
    throw error;
  }finally{await context.close()}
});
test('Pathle 3.2 previews turns and gold without moving before release, even with a legacy live setting',{timeout:35000},async()=>{
 const {page,context,exceptions}=await mobilePage(390,844);
 try{
  await openVoyage(page);
  await page.evaluate(async()=>window.PathleStorage.update(data=>{window.Tide.change(data).liveDrag=true}));
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.starter').waitFor();
  const point=async n=>{
   const r=await page.locator('#board .cell').nth(n).boundingBox();
   return [r.x+r.width/2,r.y+r.height/2];
  };
  await page.locator('#pause').tap();
  await page.locator('#panel [data-go="settings"]').tap();
  assert.equal(await page.locator('[data-go="liveDrag"]').count(),0);
  await page.locator('#panel [data-go="resume"]').tap();
  await page.mouse.move(...await point(12));await page.mouse.down();
  for(const i of [13,10,6,2])await page.mouse.move(...await point(i));
  assert.equal(await page.locator('#moves').textContent(),'0');
  assert.equal(await page.locator('#projected').textContent(),'5');
  assert.equal(await page.locator('#pearls').textContent(),'0/1');
  await page.locator('#stage').evaluate(el=>el.style.height=(el.clientHeight-24)+'px');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  assert.equal(await page.locator('#plan').evaluate(el=>el.points.numberOfItems),6);
  await page.mouse.up();
  await page.waitForFunction(()=>document.querySelector('#moves').textContent==='5',null,{timeout:3800});
  assert(await page.locator('#board .cell').nth(2).evaluate(el=>el.classList.contains('activeFin')));
  assert.equal(await page.locator('#pearls').textContent(),'1/1');
  await page.keyboard.press('r');
  await page.mouse.move(...await point(12));await page.mouse.down();
  for(const i of [13,14,15,11,7,3])await page.mouse.move(...await point(i));
  await page.locator('#board.goldPlan').waitFor({timeout:2200});
  assert.equal(await page.locator('#projected').textContent(),'6');
  assert.equal(await page.locator('#moves').textContent(),'0');
  await page.mouse.up();
  await page.locator('#panel[open] .trade b').waitFor({timeout:4000});
  assert.equal(await page.locator('#panel .trade b').textContent(),'+3 coins');
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});
test('Pathle 3.2 shows a moving threat on dive 35, retains the red stroke and plays only the correction',{timeout:40000},async()=>{
 const {page,context,exceptions}=await mobilePage(360,740);
 try{
  await openVoyage(page);
  await page.evaluate(async()=>{
   await window.PathleStorage.update(data=>{
    const T=window.Tide;
    for(let i=0;i<37;i++){
     const stage=T.stage('journey',i);
     T.finish(data,stage,stage.opt);
    }
   });
  });
  // pagehide saves the current training run. Enter the newly unlocked
  // dive from the map, then use a normal reload to test draft recovery.
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.activeFin').waitFor();
  await page.keyboard.press('m');
  await page.locator('#panel [data-go="continue"]').click();
  const cell=i=>page.locator('#board .cell').nth(i);
  const showing=(i,name)=>cell(i).evaluate((el,n)=>el.classList.contains(n),name);
  await page.getByText('Dive 35 / 1,000',{exact:true}).waitFor();
  assert(await showing(10,'forecast'));
  const input=await context.newCDPSession(page);
  const touch=async (type,i)=>{
   const r=await cell(i).boundingBox();
   await input.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});
  };
  await touch('touchStart',27);await touch('touchMove',19);
  await page.waitForFunction(()=>document.querySelectorAll('#board .cell')[11].classList.contains('forecast'),null,{timeout:2000});
  assert(await showing(27,'activeFin'));
  await touch('touchMove',11);await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.locator('#board.repair #barrier').waitFor({timeout:2500});
  assert(await showing(27,'activeFin'));
  assert.equal(await page.locator('#moves').textContent(),'0');
  assert.equal(await page.locator('#projected').textContent(),'1');
  assert.equal(await page.locator('#blockedPath').evaluate(el=>el.points.numberOfItems),2);
  await screenshot(page,'pathle32-repair');
  await page.reload({waitUntil:'load'});
  await page.locator('#board.repair').waitFor({timeout:4000});
  assert.equal(await page.locator('#moves').textContent(),'0');
  await page.setViewportSize({width:800,height:450});
  await page.waitForFunction(()=>document.querySelector('#board').clientWidth>document.querySelector('#board').clientHeight);
  assert(await showing(11,'forecast'));
  await drawTouchRoute(page,input,[19,20]);
  await page.waitForFunction(()=>document.querySelector('#moves').textContent==='2',null,{timeout:3600});
  assert.equal(await page.locator('#board.repair').count(),0);
  assert(await showing(20,'activeFin'));
  await page.keyboard.press('r');
  await cell(11).tap();
  await page.locator('#board.repair').waitFor({timeout:2300});
  assert(await showing(27,'activeFin'));
  await page.keyboard.press('r');
  assert.equal(await page.locator('#board.repair').count(),0);
  assert.equal(await page.locator('#blockedPath').getAttribute('points'),'');
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});
test('Pathle 2.7.2 recovers an omitted click once and ignores a dragged menu touch',{timeout:25000},async()=>{
  const {page,context,exceptions}=await mobilePage(390,844);
  try{
    await openVoyage(page);
    await page.locator('#board .cell.starter').waitFor();
    const input=await context.newCDPSession(page);
    await watchSwim(page,'menu');
    await drawTouchRoute(page,input,[12,13,9,5,1,2]);
    const resume=page.locator('#panel[open] .primary[data-go="resume"]');
    await resume.waitFor();
    await resume.evaluate(async button=>{
      await Promise.all(button.closest('dialog').getAnimations().map(anim=>anim.finished));
      window.resumes=0;
      button.addEventListener('click',()=>window.resumes++);
      // Force a missing compatibility click even on platforms that send it.
      button.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
    });
    const r=await resume.boundingBox();
    const pt={x:r.x+r.width/2,y:r.y+r.height/2,id:1};
    const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',pt);
    await touch('touchMove',{...pt,x:pt.x+65});
    await touch('touchEnd');
    // Check beyond the tap recovery interval, even when no native click fires.
    await page.waitForTimeout(540);
    assert.equal(await page.evaluate(()=>window.resumes),0);
    assert.equal(await page.locator('#moves').textContent(),'2');
    await tapTouchButton(resume,input);
    await page.waitForFunction(()=>document.querySelector('#moves').textContent==='5',null,{timeout:3500});
    assert.equal(await page.evaluate(()=>window.resumes),1);
    assert.deepEqual(await page.evaluate(()=>window.swimTest.route),[[1,13],[2,9],[3,5],[4,1],[5,2]]);
    assert.deepEqual(exceptions,[]);
  }finally{await context.close()}
});

test('Pathle 2.8 crosses the first pearl on pointer drags, distant taps and a return stroke',{timeout:35000},async()=>{
 const {page,context,exceptions}=await mobilePage(1366,768);
 try{
  await openVoyage(page);
  const cell=i=>page.locator('#board .cell').nth(i);
  const position=async i=>{const r=await cell(i).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
  const confirm=async (moves,index)=>{
   await page.waitForFunction(([n,i])=>+document.querySelector('#moves').textContent===n&&document.querySelectorAll('#board .cell')[i].classList.contains('activeFin'),[moves,index],{timeout:3200});
   assert.equal(await page.locator('#pearls').textContent(),'1/1');
   await page.waitForFunction(i=>{
    const f=document.querySelector('#fin').getBoundingClientRect(),at=document.querySelectorAll('#board .cell')[i].getBoundingClientRect();
    return Math.hypot((f.left+f.right-at.left-at.right)/2,(f.top+f.bottom-at.top-at.bottom)/2)<1;
   },index,{timeout:3000});
  };
  await page.locator('#board .cell.starter').waitFor();
  await page.mouse.move(...await position(12));await page.mouse.down();
  await page.mouse.move(...await position(15),{steps:10});await page.mouse.up();
  await confirm(3,15);
  assert.match(await page.locator('#fin').evaluate(e=>getComputedStyle(e).transitionProperty),/translate/);
  await page.keyboard.press('r');
  await cell(15).click();await confirm(3,15);
  await page.keyboard.press('r');
  await page.mouse.move(...await position(14));await page.mouse.down();
  await page.mouse.move(...await position(15),{steps:4});await page.mouse.up();
  await confirm(3,15);
  await page.keyboard.press('r');await page.setViewportSize({width:360,height:740});
  await cell(15).tap();await confirm(3,15);
  await page.keyboard.press('r');
  const input=await context.newCDPSession(page);
  await drawTouchRoute(page,input,[12,13,12,8]);await confirm(3,8);
  await page.keyboard.press('z');await confirm(3,8);
  await page.keyboard.press('r');
  assert.equal(await page.locator('#moves').textContent(),'0');
  assert.equal(await page.locator('#pearls').textContent(),'0/1');
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});
test('Pathle 2.8 keeps the colour picker, chapter wardrobe, help and map one tap away',{timeout:36000},async()=>{
 const {page,context,exceptions}=await mobilePage(320,600);
 try{
  await openVoyage(page);
  await page.locator('#board .cell.starter').waitFor();
  for(const [w,h] of [[320,600],[360,740],[390,844],[568,320],[800,450],[1366,768]]){
   await page.setViewportSize({width:w,height:h});
   await page.waitForFunction(()=>['#dressHaiko','#quick','#rulebook','#board','#dock'].every(s=>{
    const r=document.querySelector(s).getBoundingClientRect();
    return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.width>0&&r.height>0;
   }),null,{timeout:3500});
   const gaps=await page.evaluate(()=>{
    const rects=['#quick','#dressHaiko','#mission','#board','#dock'].map(s=>document.querySelector(s).getBoundingClientRect());
    return rects.every((a,k)=>rects.slice(k+1).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1));
   });
   assert(gaps,'shortcut overlap '+w);
   if(w===1366||w===320)await screenshot(page,'pathle28-board-'+w);
  }
  await page.setViewportSize({width:360,height:740});
  await page.locator('#dressHaiko').tap();
  assert.equal(await page.locator('#panel .finOpt:enabled').count(),3);
  await page.locator('[data-go="look:5"]').tap();
  await page.locator('#panel').waitFor({state:'hidden'});
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.starter').waitFor();
  assert.equal(await page.locator('#board').evaluate(b=>b.style.getPropertyValue('--tint')),'128deg');
  for(const [selector,title] of [['#rulebook','How to play'],['[data-go="chart"]','Water World'],['[data-go="home"]','Haiko’s Hideout']]){
   await page.locator(selector).tap();
   await page.locator('#panel[open]').waitFor();
   assert.equal(await page.locator('#heading').textContent(),title);
   await page.locator('#panel .close').tap();
   await page.locator('#panel').waitFor({state:'hidden'});
  }
  assert.equal(await page.locator('#moves').textContent(),'0');
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});
test('Pathle 2.8 shows Ink, credits all training sales once and explains the trip on small screens',{timeout:40000},async()=>{
 const {page,context,exceptions}=await mobilePage(390,844);
 try{
  await openVoyage(page);
  await page.locator('#board .cell.starter').waitFor();
  await page.emulateMedia({reducedMotion:'reduce'});
  const play=async (seq,payout,total)=>{
   for(const k of seq)await page.keyboard.press('Arrow'+({u:'Up',r:'Right',l:'Left',d:'Down'}[k]));
   await page.locator('#panel[open] .trade b').waitFor();
   assert.equal(await page.locator('.trade b').textContent(),payout);
   assert.equal(await page.locator('.boarding progress').getAttribute('value'),String(total));
   assert.match(await page.locator('#inside').textContent(),/Moon ticket/);
   assert.doesNotMatch(await page.locator('#inside').textContent(),/rocket part/i);
   await page.locator('.buyer').evaluate(img=>img.decode());
  };
  await play('ruuurr','+3 coins',3);
  for(const [width,height] of [[390,844],[320,600],[568,320],[800,450],[1366,768]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{
    const d=document.querySelector('#panel'),r=d.querySelector('.resultActions .primary').getBoundingClientRect();
    return d.scrollWidth<=d.clientWidth+1&&r.top>=d.getBoundingClientRect().top&&r.bottom<=d.getBoundingClientRect().bottom+1;
   },null,{timeout:3500});
   if(width===390||width===1366)await screenshot(page,'pathle28-ink-'+width);
  }
  await page.locator('#panel [data-go="retry"]').click();
  await play('ruuurr','No extra coins',3);
  await page.locator('#panel [data-go="continue"]').click();
  await page.locator('#hat[data-style="plain"]').waitFor();
  await play('ruurruur','+6 coins',9);
  await page.locator('#panel [data-go="play:2"]').click();
  await page.locator('#hat[data-style="plain"]').waitFor();
  await play('ruruurruur','+9 coins',18);
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('Pathle 2.9 opens earned outfits from Haiko, clears the badge on viewing and remembers the selection',{timeout:44000},async()=>{
 const {page,context,exceptions}=await mobilePage(390,844);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openVoyage(page);
  const board=page.locator('#board .cell.starter'),badge=page.locator('#wardrobeBadge');
  await board.waitFor();
  assert.equal(await badge.isVisible(),false);
  await page.locator('#dressHaiko').tap();
  await page.locator('#tab-outfits').tap();
  assert.equal(await page.locator('.fitCard:disabled').count(),8);
  await page.locator('#inside .close').tap();
  await page.evaluate(async()=>{
   await window.PathleStorage.update(data=>{
    const T=window.Tide;
    for(let i=0;i<3;i++){
     const stage=T.stage('daily',i);
     T.finish(data,stage,stage.opt);
    }
   });
  });
  await page.reload({waitUntil:'load'});
  await badge.waitFor();
  await page.locator('#dressHaiko').tap();
  await page.locator('#tab-outfits[aria-selected="true"]').waitFor();
  assert.equal(await badge.isVisible(),false);
  assert.equal(await page.locator('.fitCard.fresh:enabled').count(),1);
  assert.equal(await page.locator('.fitCard:disabled').count(),7);
  const gold=page.locator('.fitCard[data-go="outfit:42"]');
  assert.match(await gold.innerText(),/Gold shades/i);
  await page.keyboard.press('ArrowLeft');
  await page.locator('#tab-colours[aria-selected="true"]').waitFor();
  await page.locator('#tab-outfits').tap();
  for(const [width,height] of [[320,600],[568,320],[390,844],[1366,768]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{
    const dialog=document.querySelector('#panel');
    const cards=[...dialog.querySelectorAll('.fitCard,.styleTab,.fitMode')];
    return dialog.scrollWidth<=dialog.clientWidth+1&&cards.length===13&&cards.every(e=>{
     const r=e.getBoundingClientRect();
     return r.width>=40&&r.height>=35&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1;
    });
   },null,{timeout:3900});
   if(width===390||width===568)await screenshot(page,'pathle29-outfits-'+width);
  }
  await gold.click();
  await page.locator('#hat[data-style="42"] .costume').waitFor();
  await page.reload({waitUntil:'load'});
  await page.locator('#hat[data-style="42"]').waitFor();
  assert.equal(await badge.isVisible(),false);
  await page.locator('#brand').click();
  await page.locator('.wishScene .costume').waitFor();
  assert.match(await page.locator('#inside').textContent(),/sells pearls to Ink to buy a Moon ticket/);
  await page.locator('#inside .close').click();
  await page.keyboard.press('c');
  await page.locator('#tab-outfits').click();
  await page.locator('[data-go="outfit:plain"]').click();
  await page.locator('#hat[data-style="plain"]').waitFor();
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('Pathle 2.9 Daily switches both ways from the board and restores the daily and adventure routes',{timeout:36000},async()=>{
 const {page,context,exceptions}=await mobilePage(360,740);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openVoyage(page);
  await page.locator('#board .cell.starter').waitFor();
  await page.locator('#brand.dreaming .thought img').evaluate(i=>i.decode());
  assert.match(await page.locator('#wish').textContent(),/sell pearls.*Moon/);
  const today=page.locator('#today');
  for(const [width,height] of [[360,740],[320,600],[568,320],[800,450],[1366,768]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{
    const buttons=[...document.querySelectorAll('#brand,#dressHaiko,#quick button,#dock button')];
    return buttons.length===8&&buttons.every(button=>{
     const r=button.getBoundingClientRect();
     return r.width>=40&&r.height>=40&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&
      button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
   },null,{timeout:4000});
  }
  await page.setViewportSize({width:390,height:844});
  await page.keyboard.press('ArrowRight');
  const moves=page.locator('#moves');
  assert.equal(await moves.textContent(),'1');
  assert.equal(await page.locator('#pearls').textContent(),'1/1');
  await today.tap();
  await page.locator('#today.returning').waitFor();
  assert.match(await page.locator('#chapter').textContent(),/Daily dive 1/);
  assert.equal(await moves.textContent(),'0');
  await page.locator('#board .cell.legal').first().tap();
  await page.waitForFunction(()=>document.querySelector('#moves').textContent==='1');
  const at=()=>page.locator('#board .cell').evaluateAll(c=>c.findIndex(e=>e.classList.contains('activeFin')));
  const dailyPos=await at();
  await today.tap();
  await page.locator('#today:not(.returning)').waitFor();
  assert.equal(await at(),13);
  assert.equal(await moves.textContent(),'1');
  assert.equal(await page.locator('#pearls').textContent(),'1/1');
  await page.keyboard.press('d');
  await page.locator('#today.returning').waitFor();
  assert.equal(await moves.textContent(),'1');
  assert.equal(await at(),dailyPos);
  await page.reload({waitUntil:'load'});
  await page.locator('#today.returning').waitFor();
  assert.equal(await at(),dailyPos);
  await page.keyboard.press('d');
  await page.locator('#today:not(.returning)').waitFor();
  assert.equal(await at(),13);
  await page.locator('#pause').tap();
  await page.locator('#panel[open]').waitFor();
  assert.doesNotMatch(await page.locator('#inside').textContent(),/Hideout|Daily/i);
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});


test('Pathle 3.0 keeps the last pearl, wardrobe and chart in place across layouts',{timeout:45000},async()=>{
 const {page,context,exceptions}=await mobilePage(390,844);
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))));
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openVoyage(page);
  await page.locator('#board .cell.starter').waitFor();
  await page.locator('#closetButton').tap();
  await page.locator('#tab-poses').tap();
  assert.equal(await page.locator('.poseOption').count(),8);
  assert.equal(await page.locator('.poseOption .poseArt').count(),4);
  await page.locator('[data-go="pose:1"]').tap();
  await page.locator('#suit[data-pose="1"]').waitFor();
  await page.reload({waitUntil:'load'});
  await page.locator('#suit[data-pose="1"]').waitFor();
  for(const [width,height] of [[320,600],[360,740],[390,844],[412,892],[568,320],[1366,768]]){
   await page.setViewportSize({width,height});await settle();
   const icon=await page.locator('#closetButton').boundingBox(),haiko=await page.locator('#dressHaiko').boundingBox();
   assert(icon.x+icon.width<=haiko.x||haiko.x+haiko.width<=icon.x||icon.y+icon.height<=haiko.y||haiko.y+haiko.height<=icon.y,'wardrobe overlaps Haiko at '+width);
   const before=await page.locator('#board').boundingBox();
   await page.keyboard.press('ArrowRight');await settle();
   assert.equal(await page.locator('#pearls').textContent(),'1/1');
   assert.deepEqual(await page.locator('#board').boundingBox(),before,'last pearl at '+width);
   await page.keyboard.press('r');
   await page.locator('#board .cell.starter').waitFor();
   if(width!==320&&width!==568)continue;
   await page.keyboard.press('m');
   await page.locator('#panel.atlas progress[max="1000"]').waitFor({state:'attached'});
   assert(await page.locator('#inside').evaluate(el=>{
    const a=el.querySelector('.close').getBoundingClientRect(),b=el.querySelector('.jumper button').getBoundingClientRect();
    return el.scrollWidth<=el.clientWidth+1&&a.bottom<=b.top&&b.right<=innerWidth;
   }),'map controls at '+width);
   for(const at of ['61','361','721','961']){
    await page.locator('#jump').selectOption(at);
    await page.locator('#routeStrip [aria-label="Dive '+at+', locked"]').waitFor({state:'attached'});
    assert.equal(await page.locator('#routeStrip .part,#routeStrip .markerName').count(),0);
    assert(await page.locator('#routeStrip .strip').evaluateAll(strips=>{
     strips.sort((a,b)=>parseFloat(b.style.top)-parseFloat(a.style.top));
     return strips.length>=2&&strips.slice(1).every((e,k)=>{
      const p=strips[k].querySelector('polyline').points,q=e.querySelector('polyline').points;
      const end=p.getItem(p.numberOfItems-1),start=q.getItem(0);
      return end.x===start.x&&end.y===0&&start.y===680&&e.offsetTop+e.offsetHeight===strips[k].offsetTop;
     });
    }),'map seam '+at);
   }
   await page.keyboard.press('Escape');
   await page.locator('#panel').waitFor({state:'hidden'});
  }
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('Pathle 3.3 early dives display mandatory gates, three current distances, land and sea creatures',{timeout:35000},async()=>{
 const {page,context,exceptions}=await mobilePage(390,844);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openVoyage(page);
  await page.locator('#board .cell.starter').waitFor();
  await page.evaluate(async()=>{
   await window.PathleStorage.update(data=>{
    const T=window.Tide;
    for(let i=0;i<33;i++){
     const stage=T.stage('journey',i);
     T.finish(data,stage,stage.opt);
    }
   });
  });
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.activeFin').waitFor();
  for(const [n,feature] of [[5,'.flow[data-boost="1"]'],[14,'.gate'],[18,'.turtle'],[10,'.flow[data-boost="2"]'],[22,'.danger .crab'],[26,'.flow[data-boost="3"]'],[31,'.danger[title="Jellyfish"]']]){
   await page.keyboard.press('m');
   await page.locator('#atlas').evaluate((el,n)=>{el.scrollTop=(1000.5-n)*68-el.clientHeight/2},n);
   await page.locator('#routeStrip [data-go="play:'+(n+2)+'"]').click();
   await page.locator('#board '+feature).waitFor({timeout:3000});
   assert.equal(await page.locator('#chapter').textContent(),'Dive '+n+' / 1,000');
   if(n===22){
    for(const kind of ['.islet','.boulder','.forecast'])assert(await page.locator('#board '+kind).count()>0,kind);
    await screenshot(page,'pathle30-crab');
   }
  }
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('3.1 first-run story, daily outfit celebration and owned wardrobe persist across sessions',{timeout:54000},async()=>{
 const {page,context,exceptions}=await mobilePage(320,600);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(origin+'/pathle-2.html',{waitUntil:'load'});
  const intro=page.locator('#panel.prologue');
  await intro.waitFor({timeout:5500});
  assert.match(await intro.innerText(),/stars.*|Moon ticket/);
  assert.match(await intro.innerText(),/pearls/);
  assert.equal(await intro.locator('.poseArt').count(),1);
  for(const [width,height] of [[320,600],[568,320],[390,844]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{
    const go=document.querySelector('[data-go="goDive"]').getBoundingClientRect();
    const d=document.querySelector('#panel');
    return go.top>=0&&go.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1;
   },null,{timeout:3000});
  }
  await screenshot(page,'pathle31-dream');
  await intro.locator('button').tap();
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.starter').waitFor();
  assert.equal(await intro.count(),0);
  assert.equal(await page.locator('#todayLabel').textContent(),'Daily Challenge');
  await page.locator('#today').tap();
  for(let i=0;i<3;i++){
   await page.waitForFunction(n=>document.querySelector('#chapter').textContent.startsWith('Daily dive '+n+' / 3'),i+1,{timeout:3200});
   const keys=await page.evaluate(n=>{
    const T=window.Tide,b=T.stage('daily',n).b,g=T.game(b),path=g.route(),stage=document.querySelector('#stage');
    const geo=T.geometry(b,stage.clientWidth-28>stage.clientHeight-39);
    let at=g.initial;
    return path.map(v=>{
     const [a,c]=geo.xy(at.at),[x,y]=geo.xy(v);at=g.advance(at,v);
     return x<a?'ArrowLeft':x>a?'ArrowRight':y<c?'ArrowUp':'ArrowDown';
    });
   },i);
   for(const k of keys)await page.keyboard.press(k);
   await page.locator('#panel.results').waitFor({timeout:4300});
   if(i<2){
    assert.equal(await page.locator('.reward31').count(),0);
    await page.locator('#panel [data-go="daily:'+(i+1)+'"]').tap();
   }
  }
  await page.locator('.reward31[data-go="wearPrize:42"]').waitFor({timeout:3100});
  assert.match(await page.locator('.reward31').innerText(),/Gold shades/i);
  assert.equal(await page.locator('[data-go^="video:"]').count(),0);
  await screenshot(page,'pathle31-daily-outfit');
  await page.locator('.reward31[data-go="wearPrize:42"]').tap();
  await page.locator('#hat[data-style="42"] .costume').waitFor();
  await page.locator('#panel [data-go="dailyBack"]').tap();
  await page.locator('#closetButton').tap();
  await page.locator('#tab-poses').tap();
  await page.locator('[data-go="pose:5"]').tap();
  await page.locator('#suit[data-pose="5"] #hat[data-style="42"] .poseArt').waitFor({timeout:4000});
  await page.reload({waitUntil:'load'});
  await page.locator('#suit[data-pose="5"] #hat[data-style="42"] .poseArt').waitFor({timeout:4000});
  assert.equal(await page.locator('#hat .costume svg g[transform]').count()>=1,true);
  await page.locator('#quick [data-go="home"]').tap();
  await page.locator('[data-go="collection:3"]').tap();
  assert.equal(await page.locator('.vaultItem.collected').count(),1);
  assert.equal(await page.locator('.vaultItem.sealed').count(),103);
  await page.locator('#panel .close').tap();
  await page.locator('#today').tap();
  assert.equal(await page.locator('.dayCard .dailyGift').count(),1);
  assert.equal(await page.locator('[data-go^="video:"]').count(),0);
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});
test('3.3 milestone can be finished, pinned directly, replayed and resumed on mobile',{timeout:44000},async()=>{
 const {page,context,exceptions}=await mobilePage(360,740);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openVoyage(page);
  await page.evaluate(async()=>{
   await window.PathleStorage.update(data=>{
    const T=window.Tide;
    for(let i=0;i<12;i++){
     const stage=T.stage('journey',i);T.finish(data,stage,stage.opt);
    }
   });
  });
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.activeFin').waitFor();
  await page.keyboard.press('m');
  await page.locator('#routeStrip [data-go="play:12"] .coastPin').waitFor({state:'attached'});
  await page.locator('#panel [data-go="continue"]').click();
  await page.locator('#where .coastPin').waitFor();
  const pinBox=await page.locator('#where .coastPin').boundingBox();
  assert(Math.abs(pinBox.width-pinBox.height)<1);
  assert.equal(await page.locator('#chapter').textContent(),'Dive 10 / 1,000');
  const input=await context.newCDPSession(page);
  const route=await page.evaluate(()=>{
   const T=window.Tide,d=T.stage('journey',12),g=T.game(d.b);
   let state=g.initial;
   const pts=[state.at];
   for(const j of g.route()){
    state=g.advance(state,j);pts.push(j);if(state.at!==j)pts.push(state.at);
   }
   return pts;
  });
  await drawTouchRoute(page,input,route);
  const reward=page.locator('#panel .pinCard');
  await reward.waitFor({timeout:4500});
  assert.equal(await reward.locator('b').textContent(),'Pearl Crest');
  assert.equal(await page.locator('#panel .trade b').textContent(),'+9 coins');
  await reward.evaluate(el=>{
   window.pinEvents=[];
   for(const kind of ['pointerdown','pointerup','pointercancel','click'])el.addEventListener(kind,()=>window.pinEvents.push(kind));
  });
  await reward.tap();
  try{
   await page.locator('.pinCard[aria-pressed="true"]').waitFor({timeout:3000});
  }catch(err){
   console.log('Pin input',await page.evaluate(()=>window.pinEvents),exceptions);
   throw err;
  }
  assert.equal(await page.evaluate(()=>window.pinEvents.filter(t=>t==='click').length),1);
  for(const [width,height] of [[320,600],[568,320],[800,450],[1366,768],[360,740]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{
    const d=document.querySelector('#panel'),r=d.querySelector('.pinCard').getBoundingClientRect();
    const p=d.querySelector('.resultActions .primary').getBoundingClientRect();
    return d.scrollWidth<=d.clientWidth+1&&r.bottom<=p.top+1&&p.bottom<=d.getBoundingClientRect().bottom+1;
   },null,{timeout:3500});
  }
  await screenshot(page,'coast33-pin');
  await page.locator('#panel .resultActions [data-go="retry"]').tap();
  await page.locator('#panel').waitFor({state:'hidden',timeout:3000});
  await page.locator('#myPin.p0:not([hidden])').waitFor();
  await drawTouchRoute(page,input,route);
  await page.locator('#panel .trade b').waitFor({timeout:4000});
  assert.equal(await reward.count(),0);
  assert.equal(await page.locator('#panel .trade b').textContent(),'No extra coins');
  await page.locator('#panel [data-go="continue"]').tap();
  await page.getByText('Dive 11 / 1,000',{exact:true}).waitFor();
  await page.reload({waitUntil:'load'});
  await page.locator('#myPin.p0:not([hidden])').waitFor();
  await page.locator('#quick [data-go="home"]').tap();
  await page.locator('[data-go="item:156"][aria-pressed="true"]').waitFor();
  await page.locator('[data-go="item:156"]').tap();
  await page.waitForFunction(()=>document.querySelector('#myPin').hidden);
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});
test('3.3 all three rewards and controls fit on the narrow Dive 30 results page',{timeout:35000},async()=>{
 const {page,context,exceptions}=await mobilePage(320,600);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openVoyage(page);
  await page.evaluate(()=>window.PathleStorage.update(data=>{
   for(let i=0;i<32;i++){
    const d=window.Tide.stage('journey',i);
    window.Tide.finish(data,d,d.opt);
   }
  }));
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.activeFin').waitFor();
  await page.keyboard.press('m');
  await page.locator('#panel [data-go="continue"]').click();
  await page.getByText('Dive 30 / 1,000',{exact:true}).waitFor();
  for(const key of 'uuuuruuruuulrdrddddrdrdruuuu'){
   await page.keyboard.press(({u:'ArrowUp',l:'ArrowLeft',d:'ArrowDown',r:'ArrowRight'})[key]);
  }
  await page.locator('#panel .pinCard').waitFor({timeout:3800});
  assert.deepEqual(await page.locator('.prizes .reward31 b').allTextContents(),['Ember Claw','Message from Orbit','Deep memory']);
  for(const [width,height] of [[320,600],[568,320],[390,844]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(()=>{
    const d=document.querySelector('#panel'),r=d.getBoundingClientRect();
    const images=[...d.querySelectorAll('.prizes .gift')],buttons=[...d.querySelectorAll('.resultActions button,.prizes button')];
    return images.length===3&&images.every(el=>Number(getComputedStyle(el).opacity)>.9&&el.clientWidth>=25)
     &&buttons.every(el=>{
      const b=el.getBoundingClientRect();
      return b.left>=r.left&&b.right<=r.right&&b.top>=r.top&&b.bottom<=r.bottom+1;
     });
   },null,{timeout:3500});
  }
  await screenshot(page,'coast33-triple');
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('3.3.1 all five illustrated dives lead to the matching medal, then restore the normal board',{timeout:75000},async()=>{
 const {page,context,exceptions}=await mobilePage(390,844);
 try{
  await openVoyage(page);
  const skins=new Set();
  for(const [n,width,height] of [[10,320,600],[20,568,320],[30,390,844],[40,844,390],[50,1366,768]]){
   await page.setViewportSize({width,height});
   await page.emulateMedia({reducedMotion:n===40?'reduce':'no-preference'});
   const info=await page.evaluate(async n=>{
    const T=window.Tide;
    await window.PathleStorage.update(data=>{
     for(let i=T.profile(data).completed;i<n+2;i++){
      const d=T.stage('journey',i);
      T.finish(data,d,d.opt);
     }
    });
    const d=T.stage('journey',n+2);
    return {title:d.pin.title,slot:d.pin.slot,obstacles:d.b.blocked.length};
   },n);
   await page.reload({waitUntil:'load'});
   await page.locator('#board .cell.activeFin').waitFor();
   await page.keyboard.press('m');
   await page.locator('#panel [data-go="continue"]').click();
   await page.getByText('Dive '+n+' / 1,000',{exact:true}).waitFor();
   const goal=page.locator('#board .exit');
   await goal.locator('.vaultChest .coastPin.p'+info.slot).waitFor();
   assert.equal(await page.locator('#board .vaultRock').count(),info.obstacles);
   const img=await page.evaluate(()=>getComputedStyle(document.getElementById('water')).backgroundImage);
   assert.ok(img.includes('vault'+(n/10)+'.webp'));
   skins.add(img);
   const board=page.locator('#board'),before=await board.boundingBox();
   const keys=await page.evaluate(n=>{
    const T=window.Tide,d=T.stage('journey',n+2),g=T.game(d.b);
    const geo=T.geometry(d.b,document.querySelector('#board').classList.contains('turnVault'));
    let state=g.initial;
    return g.route().slice(0,-1).map(j=>{
     const [x,y]=geo.xy(state.at),[a,b]=geo.xy(j);
     state=g.advance(state,j);
     return a>x?'ArrowRight':a<x?'ArrowLeft':b>y?'ArrowDown':'ArrowUp';
    });
   },n);
   for(const k of keys)await page.keyboard.press(k);
   await page.locator('#board .exit.ready').waitFor({timeout:2600});
   assert.equal(await page.locator('#goal').textContent(),'Swim to the chest!');
   assert.deepEqual(await board.boundingBox(),before);
   if(n===10||n===50)await screenshot(page,'treasure-dive-'+n);
   if(n===10){
    // Touch the rising medal above the top row, as on a small portrait phone.
    const rect=await goal.boundingBox();
    await page.touchscreen.tap(rect.x+rect.width/2,rect.y-rect.height*.12);
   }else await goal.tap();
   await page.locator('#panel.vaultShow .vaultChest .p'+info.slot).waitFor({timeout:5000});
   assert.equal(await page.locator('#panel #heading').textContent(),info.title);
   assert.equal(await page.locator('#panel.quickReveal').count(),n===40?1:0);
   if(n===30)await screenshot(page,'treasure-reveal');
   if(n===20)await page.keyboard.press('Escape');
   else if(n===10||n===50)await page.locator('.vaultSkip').tap();
   await page.locator('#panel.pinReward .pinCard').waitFor({timeout:6400});
   assert.equal(await page.locator('#panel .pinCard b').textContent(),info.title);
   await page.locator('#panel .resultActions .primary').click();
   await page.getByText('Dive '+(n+1)+' / 1,000',{exact:true}).waitFor();
   assert.equal(await page.locator('body.coastVault,#board .vaultChest,#board .vaultRock,#board .vaultTrim').count(),0);
   assert.equal(await page.locator('#board .exit .piece').count(),1);
   assert.equal(await page.evaluate(async n=>{
    const a=window.Tide.profile((await window.PathleStorage.load()).data);
    return a.items[155+n/10].earned&&a.cleared===n;
   },n),true);
  }
  assert.equal(skins.size,5);
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('3.4 Haiko teaches two moves on mobile and each route plays across the whole board',{timeout:85000},async()=>{
 const {page,context,exceptions}=await mobilePage(320,600);
 try{
  await openVoyage(page);
  const input=await context.newCDPSession(page);
  for(const [n,width,height] of [[51,320,600],[61,390,844],[70,844,390],[100,1366,768]]){
   await page.setViewportSize({width,height});
   await page.emulateMedia({reducedMotion:n===61?'reduce':'no-preference'});
   const info=await page.evaluate(async n=>{
    const T=window.Tide;
    await window.PathleStorage.update(data=>{
     for(let i=T.profile(data).completed;i<n+2;i++){
      const d=T.stage('journey',i);T.finish(data,d,d.opt);
     }
    });
    const d=T.stage('journey',n+2),g=T.game(d.b),ids=[d.b.start];
    let s=g.initial;
    for(const j of g.route()){
     s=g.advance(s,j);ids.push(j);
     if(s.at!==j)ids.push(s.at);
    }
    return {ids,opt:d.opt,target:d.target};
   },n);
   await page.reload({waitUntil:'load'});
   await page.locator('#board .cell.activeFin').waitFor();
   if(await page.locator('#chapter').textContent()!=='Dive '+n+' / 1,000'){
    await page.keyboard.press('m');
    await page.locator('#panel [data-go="continue"]').click();
   }
   await page.getByText('Dive '+n+' / 1,000',{exact:true}).waitFor();
   if(n===51||n===61){
    const lesson=page.locator('#panel.channelTip[open]');
    await lesson.waitFor({timeout:3000});
    assert.equal(await lesson.locator('.thoughtBoard i').count(),6);
    assert.equal(await lesson.locator('.thoughtBoard .spiral').count(),n===51?2:0);
    assert.equal(await lesson.locator('.thoughtBoard .tidal').count(),n===61?1:0);
    assert(await lesson.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1));
    await screenshot(page,'haiko-tip-'+n);
    await lesson.locator('.primary').click();
   }
   await page.locator('#panel').waitFor({state:'hidden',timeout:3000});
   const before=await page.locator('#board').boundingBox();
   assert.equal(await page.locator('#target').textContent(),String(info.target));
   assert.equal(await page.locator('#board .cell.spiral').count(),n===61?0:2);
   assert.equal(await page.locator('#board .cell.tidal').count(),n===51?0:1);
   if(n===51){
    await drawTouchRoute(page,input,[88,80,72,64,44,45]);
    await page.waitForFunction(()=>document.querySelector('#moves').textContent==='4',null,{timeout:3500});
    assert.equal(await page.locator('#pearls').textContent(),'1/4');
    assert.equal(await page.locator('#board .hopLine').count(),1);
    assert(await page.locator('#board .cell').nth(45).evaluate(el=>el.classList.contains('activeFin')));
   }
   if(n===61){
    await drawTouchRoute(page,input,[36,37,38,32,31,32,26]);
    await page.locator('#board.repair .tidal.closed').waitFor({timeout:3000});
    assert.equal(await page.locator('#moves').textContent(),'0');
    assert.equal(await page.locator('#projected').textContent(),'5');
    await page.reload({waitUntil:'load'});
    await page.locator('#board.repair .tidal.closed').waitFor({timeout:5000});
    assert.match(await page.locator('#goal').textContent(),/Opens on move 8/);
    await drawTouchRoute(page,input,[32,33,32,26]);
    await page.waitForFunction(()=>document.querySelector('#moves').textContent==='8',null,{timeout:3500});
    assert(await page.locator('#board .cell').nth(26).evaluate(el=>el.classList.contains('activeFin')));
   }
   if(n===51||n===61){
    await page.keyboard.press('r');
    assert.equal(await page.locator('#panel[open]').count(),0);
    assert.equal(await page.locator('#moves').textContent(),'0');
    assert.deepEqual(await page.locator('#board').boundingBox(),before);
   }
   if(n===70){
    for(const [kind,title] of [[0,'Whirlpools'],[5,'Turning tide']]){
     await page.locator('#rulebook').click();
     await page.locator('[data-go="channel:'+kind+'"]').click();
     assert.equal(await page.locator('#heading').textContent(),title);
     await page.locator('#panel.channelTip .primary').click();
     assert.deepEqual(await page.locator('#board').boundingBox(),before);
    }
   }
   await screenshot(page,'channels-course-'+n);
   await drawTouchRoute(page,input,info.ids);
   await page.locator('#panel[open] .resultActions').waitFor({timeout:12500,state:'attached'});
   const saved=await page.evaluate(async n=>{
    const T=window.Tide,a=T.profile((await window.PathleStorage.load()).data);
    return [a.cleared,T.journeyBest(a,T.stage('journey',n+2)).moves]
   },n);
   assert.deepEqual(saved,[n,info.opt]);
  }
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});

test('3.5 Sound mix plays the local bank and remembers levels and mute on a phone',{timeout:45000},async()=>{
 const {context,page,exceptions}=await mobilePage(360,740);
 try{
  await page.emulateMedia({reducedMotion:'reduce'});
  const loaded=[];
  page.on('response',r=>{if(r.url().includes('/shore/audio/')&&r.ok())loaded.push(r.url().split('/').pop())});
  await openVoyage(page);
  const mix=async()=>{
   await page.locator('#pause').tap();
   await page.locator('[data-go="settings"]').tap();
   await page.locator('[data-go="mix"]').tap();
   await page.locator('#panel.mixPanel').waitFor();
  };
  await mix();
  for(const sample of ['pearl','warp','win','voice'])await page.locator('[data-go="listen:'+sample+'"]').tap();
  const bundle=await page.evaluate(async()=>{
   const {files,cues}=window.PearlAudio,ctx=new OfflineAudioContext(2,1,48000);
   const report=[];
   for(const [id,url] of Object.entries(files)){
    const sound=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
    if(id==='fx35'){
     const data=sound.getChannelData(0);
     for(const [key,[start,duration]] of Object.entries(cues)){
      if(start+duration>sound.duration||!data.subarray(Math.round(start*48000),Math.round((start+duration)*48000)).some(v=>Math.abs(v)>.001))throw Error(key+' is silent or truncated');
     }
    }
    report.push([id,sound.duration]);
   }
   return report;
  });
  assert.equal(bundle.length,7);
  assert.ok(bundle.every(([,seconds])=>seconds>=14));
  assert.ok(loaded.includes('fx35.mp3')&&loaded.includes('reef.mp3')&&loaded.includes('sea.mp3'));
  assert.equal(await page.locator('#mixNote').textContent(),'');
  assert.equal(await page.locator('#panel').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
  const backGap=()=>page.locator('#panel.mixPanel').evaluate(el=>{
   const back=el.querySelector('button.close').getBoundingClientRect();
   const sound=el.querySelector('[data-go="sound"]').getBoundingClientRect();
   return sound.top-back.bottom;
  });
  assert.ok(await backGap()>=6,'Leave space below the back button in portrait');
  await screenshot(page,'sound-mix-360');
  await page.locator('[data-level="voice"]').press('Home');
  await page.locator('[data-go="listen:voice"]:disabled').waitFor();
  await page.locator('[data-go="sound"]').tap();
  await page.locator('[data-go="sound"][aria-pressed=false]:enabled').waitFor();
  await page.waitForFunction(async()=>{
   const data=(await window.PathleStorage.load()).data;
   return data.settings.sound===false&&data.extensions.ocean2.mix35?.voice===0;
  });
  await page.reload({waitUntil:'load'});
  await page.locator('#board .cell.activeFin').waitFor();await mix();
  assert.equal(await page.locator('[data-level="voice"]').inputValue(),'0');
  assert.equal(await page.locator('#panel .clips button:disabled').count(),4);
  await page.locator('[data-go="sound"]').tap();
  await page.locator('[data-go="listen:warp"]:enabled').waitFor();
  assert.equal(await page.locator('[data-go="listen:voice"]').isDisabled(),true);
  await page.setViewportSize({width:740,height:360});
  await page.locator('[data-level="music"]').waitFor();
  assert.equal(await page.locator('#panel').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
  assert.ok(await backGap()>=6,'Leave space below the back button in landscape');
  await screenshot(page,'sound-mix-landscape');
  assert.deepEqual(exceptions,[]);
 }finally{await context.close()}
});
