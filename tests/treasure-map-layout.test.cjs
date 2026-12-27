'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const layout=require('../js/treasure-map-layout.js');
const art=require('../js/treasure-map-art.js');
const release=require('../js/treasure-release-v2.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const mutable=o=>JSON.parse(JSON.stringify(o));
function chapterArea(start=0){
  const area=release.catalog.areas[0];
  const levelIds=area.levelIds.slice(start,start+60);
  return {...area,levelIds,targetLevelCount:levelIds.length};
}

test('Coral Coast numbered stops are twice as close while retaining their map section',()=>{
  const area=release.catalog.areas[0];
  const sections=layout.getSections(area);
  assert.ok(sections.length>1);
  assert.equal(sections[0].id,'coral-shallows-01');
  assert.equal(sections[0].nodes.length,4);
  assert.deepEqual(sections[0].nodes.map(n=>[n.x,n.y]),[
    [0.36,0.305],[0.63,0.42],[0.405,0.555],[0.595,0.68]
  ]);
});

test('appending sixty additional levels preserves published Coral Coast map IDs',()=>{
  const area=mutable(release.catalog.areas[0]);
  const oldIds=area.levelIds.slice();
  const extras=Array.from({length:60},(_,i)=>
    'th-water-coral-'+String(i+oldIds.length+1).padStart(3,'0'));
  area.levelIds=[...oldIds,...extras];
  const sections=layout.getSections(area);
  assert.ok(sections.length>5);
  assert.deepEqual(sections[0].nodes.map(n=>n.levelId),oldIds.slice(0,4));
  assert.equal(sections.flatMap(s=>s.nodes.map(n=>n.levelId)).length,oldIds.length+60);
  assert.equal(new Set(sections.map(s=>s.id)).size,sections.length);
  for(const section of sections){
    assert.ok(section.nodes.every(n=>n.x>=0&&n.x<=1&&n.y>=0&&n.y<=1));
    assert.ok(layout.pathFor(section.nodes,true,true).startsWith('M500 0'));
    assert.ok(layout.pathFor(section.nodes,true,true).endsWith('500 1300'));
  }
});

test('art assets are independent of stable level IDs and allow replacement images',()=>{
  const segments=art.worldSections('water-world');
  assert.equal(segments.length,3);
  assert.deepEqual(segments.map(item=>item.id),[
    'northern-sea','island-passage','southern-reef'
  ]);
  assert.ok(segments.slice(0,2).every(item=>item.base.endsWith('.svg')));
  assert.equal(segments[2].base,'images/maps/water-world/coral-coast-overview.webp');
  assert.ok(segments.every(item=>fs.existsSync(path.join(__dirname,'..',item.base))));
  // The previous SVG files stay available for rollback, while the
  // playable six-section Coral Coast map uses real, optimized WebP artwork.
  const files=[
    ...segments.slice(0,2).map(item=>item.base),
    'images/maps/water-world/coral-coast/section-01-base.svg',
    'images/maps/water-world/coral-coast/section-01-details.svg'
  ];
  assert.equal(files.length,4);
  for(const file of files){
    const svg=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
    assert.equal(art.MAP_SVG_SOURCE[file],svg,'Embedded map differs: '+file);
    const uri=art.imageSource(file);
    assert.match(uri,/^data:image\/svg\+xml;charset=UTF-8,/);
    assert.equal(decodeURIComponent(uri.slice(uri.indexOf(',')+1)),svg);
  }
  const worldCoast=segments[2].base;
  const coastBytes=fs.readFileSync(path.join(__dirname,'..',worldCoast));
  assert.equal(coastBytes.toString('ascii',0,4),'RIFF');
  assert.equal(coastBytes.toString('ascii',8,12),'WEBP');
  assert.equal(coastBytes.toString('ascii',12,16),'VP8 ');
  assert.equal(coastBytes.readUInt16LE(26)&0x3fff,941);
  assert.equal(coastBytes.readUInt16LE(28)&0x3fff,1672);
  assert.ok(coastBytes.length>100_000&&coastBytes.length<300_000);
  const currentRev=require('node:crypto').createHash('sha1')
    .update('blob '+coastBytes.length+'\0').update(coastBytes)
    .digest('hex').slice(0,12);
  assert.equal(art.imageSource(worldCoast),worldCoast+'?v='+currentRev);
  assert.equal(art.imageSource('images/maps/../../bad.svg'),null);
  assert.equal(art.imageSource('https://example.org/m.svg'),null);
  assert.deepEqual(art.worldAreaPosition('water-world','coral-coast'),
    art.REGISTRY.worlds['water-world'].areas['coral-coast']);
  // Regression: the embedded sprite must decode to the exact approved asset.
  assert.match(art.HAIKO_SPRITE_DATA,/^data:image\/webp;base64,/);
  const embedded=Buffer.from(art.HAIKO_SPRITE_DATA.split(',')[1],'base64');
  assert.deepEqual(embedded,fs.readFileSync(path.join(__dirname,'..','images/haiko-map-upright.webp')));
  // Guard against accidentally publishing a tiny thumbnail as the map sprite.
  assert.equal(embedded.toString('ascii',0,4),'RIFF');
  assert.equal(embedded.toString('ascii',12,16),'VP8X');
  const pixelWidth=1+embedded.readUIntLE(24,3);
  const pixelHeight=1+embedded.readUIntLE(27,3);
  assert.equal(pixelWidth,219);
  assert.equal(pixelHeight,300);
  assert.equal(art.forArea('coral-coast').haiko,'images/haiko-map-upright.webp');
  assert.ok(fs.existsSync(path.join(__dirname,'..',art.forArea('coral-coast').haiko)));
  assert.ok(art.forSection('coral-coast','coral-shallows-01').base);
  const calls=[];
  const node={style:{setProperty:(k,v)=>calls.push([k,v])}};
  art.applyLayer(node,'--th-world-art',worldCoast);
  assert.equal(calls.at(-1)[1],'url("'+worldCoast+'?v='+currentRev+'")');
  art.applyLayer(node,'--th-base-art','images/maps/water-world/coral-coast/custom-scene.webp');
  assert.match(calls.at(-1)[1],/custom-scene.webp/);
  art.applyLayer(node,'--th-haiko-art',art.forArea('coral-coast').haiko);
  assert.match(calls.at(-1)[1],/haiko-map-upright.webp/);
  art.applyLayer(node,'--th-base-art','images/maps/../../sneaky.png');
  assert.equal(calls.at(-1)[1],'none');
});

test('player-facing area renderer obtains art by section ID, not by level ID',()=>{
  const body=read('js/treasure-campaign-v2.js');
  assert.match(body,/layout\.getPreviewDisplaySections\(slice\)/);
  assert.match(body,/levelIds:full\.levelIds\.slice\(start,stop\)/);
  assert.match(body,/layout\.pathForUp\(section\.nodes/);
  assert.match(body,/art\.forSection\(area\.id,section\.id\)/);
  assert.match(body,/art\.forArea\(areaId\)\?\.haiko/);
  assert.doesNotMatch(body,/haiko\.style\.backgroundImage/);
  const html=read('treasure-hunt.html');
  const layoutScript=html.indexOf('js/treasure-map-layout.js');
  const uiScript=html.indexOf('js/treasure-campaign-v2.js');
  assert.ok(layoutScript>0&&layoutScript<uiScript);
  const css=read('css/treasure-world-v2.css');
  assert.match(css,/\.th-v2-map-section\{/);
  assert.match(css,/background-image:var\(--th-haiko-art,none\)/);
});

test('no changes to old level identities or old save keys',()=>{
  const body=read('js/treasure-campaign-v2.js');
  assert.ok(!body.includes('extensions.treasureHunt='));
  assert.equal(release.catalog.tutorial.levelIds.length,3);
  assert.equal(release.levels.length,1003);
});

test('world area pins use stable section IDs and valid image-independent positions',()=>{
  const world=art.forWorld('water-world');
  const ids=new Set(art.worldSections('water-world').map(item=>item.id));
  assert.equal(ids.size,3);
  for(const area of release.catalog.areas){
    const loc=art.worldAreaPosition(area.worldId,area.id);
    assert.ok(loc,'Missing world marker for '+area.id);
    assert.ok(ids.has(loc.sectionId),'No artwork section for '+area.id);
    assert.ok(loc.x>0&&loc.x<1&&loc.y>0&&loc.y<1);
  }
  const src=read('js/treasure-campaign-v2.js');
  assert.match(src,/for\(const section of art\.worldSections\(world\.id\)\)/);
  assert.match(src,/art\.worldAreaPosition\(world\.id,area\.id\)/);
  assert.doesNotMatch(src,/worldCanvas\.style\.height\s*=/);
  assert.doesNotMatch(src,/art\.applyLayer\(worldCanvas/);
});

test('Coral Coast level 1 is at the bottom, with unchanged level IDs and map artwork',()=>{
  const area=release.catalog.areas[0];
  assert.equal(area.map.travelDirection,'up');
  const logical=layout.getSections(area);
  const visual=layout.getDisplaySections(area);
  assert.equal(visual.length,logical.length);
  const firstSection=visual.at(-1);
  assert.equal(firstSection.id,logical[0].id);
  assert.deepEqual(firstSection.nodes.map(n=>n.levelId),area.levelIds.slice(0,4));
  assert.deepEqual(firstSection.nodes.map(n=>n.x),[.36,.63,.405,.595]);
  const expectedY=[.695,.58,.445,.32];
  firstSection.nodes.forEach((node,i)=>assert.ok(Math.abs(node.y-expectedY[i])<1e-10));
  assert.ok(firstSection.nodes.every((node,i,all)=>i===0||node.y<all[i-1].y));
  assert.equal(layout.getSections(area)[0].nodes[0].y,.305,
    'Orientation must not mutate the new map coordinates');
  assert.equal(layout.pathForUp(firstSection.nodes,false,true).startsWith('M360 903.5'),true);
  assert.equal(art.forSection('coral-coast',firstSection.id).base,
    art.forSection('coral-coast',logical[0].id).base);
  assert.deepEqual(release.levels.slice(3).map(l=>l.id),area.levelIds);
});

test('60, 120 and 1,000 levels render as bottom-to-top sections with connected upward trails',()=>{
  for(const count of [60,120,1000]){
    const area=mutable(release.catalog.areas[0]);
    area.targetLevelCount=count;
    area.levelIds=area.levelIds.slice(0,count);
    const original=layout.getSections(area);
    const display=layout.getDisplaySections(area);
    assert.equal(display.length,original.length);
    assert.equal(display[0].id,original[original.length-1].id,
      'Newest section is at the top');
    assert.equal(display.at(-1).id,original[0].id,
      'Original section remains at the bottom');
    assert.equal(display[0].nodes.at(-1).levelId,area.levelIds.at(-1));
    assert.equal(display.at(-1).nodes[0].levelId,area.levelIds[0]);
    assert.equal(display.reduce((sum,section)=>sum+section.nodes.length,0),count);
    for(let index=0;index<display.length;index++){
      const section=display[index];
      assert.ok(section.nodes.every((node,i,nodes)=>i===0||node.y<nodes[i-1].y),
        'Levels must climb upward within each section');
      const hasLower=index<display.length-1;
      const hasUpper=index>0;
      const p=layout.pathForUp(section.nodes,hasLower,hasUpper);
      if(hasLower)assert.ok(p.startsWith('M500 1300'));
      if(hasUpper)assert.ok(p.endsWith('500 0'));
      if(!hasLower)assert.ok(p.startsWith(
        'M'+(section.nodes[0].x*1000)+' '+(section.nodes[0].y*1300)));
    }
    assert.deepEqual(layout.getSections(area).map(section=>section.id),
      original.map(section=>section.id),
      'Orientation must not rewrite stable artwork section identities');
  }
});

test('downward layout remains available for worlds using a different trail style',()=>{
  const area=mutable(release.catalog.areas[0]);
  area.map.travelDirection='down';
  assert.deepEqual(layout.getDisplaySections(area),layout.getSections(area));
  area.map.travelDirection='sideways';
  assert.throws(()=>layout.getDisplaySections(area),/direction/);
});

test('Coral Coast path stays continuous and neighboring stops are approximately half as distant',()=>{
  const old=[[.22,.11],[.76,.34],[.31,.61],[.69,.86]];
  const now=layout.getSections(release.catalog.areas[0]).at(0).nodes.map(n=>[n.x,n.y]);
  const distance=(a,b)=>Math.hypot((b[0]-a[0])*1000,(b[1]-a[1])*1300);
  for(let i=1;i<now.length;i++){
    const ratio=distance(now[i-1],now[i])/distance(old[i-1],old[i]);
    assert.ok(Math.abs(ratio-.5)<.00001,'Level gap '+i+' should be halved, got '+ratio);
  }
  const display=layout.getDisplaySections(release.catalog.areas[0]).at(-1);
  const d=layout.pathForUp(display.nodes,false,false);
  assert.equal((d.match(/M/g)||[]).length,1,'Only one continuous stroke starts');
  assert.equal((d.match(/ C/g)||[]).length,display.nodes.length-1);
  const renderer=read('js/treasure-campaign-v2.js');
  assert.match(renderer,/path\.setAttribute\('stroke-linejoin','round'\)/);
  assert.doesNotMatch(renderer,/path\.setAttribute\('stroke-dasharray'/);
  assert.match(renderer,/path\.setAttribute\('stroke-linecap','round'\)/);
  assert.match(renderer,/path\.setAttribute\('d',up/);
});

test('Coral Coast starts with sixty playable nodes and all 17 chapters preserve level order',()=>{
  const area=chapterArea();
  const sections=layout.getPreviewDisplaySections(area);
  assert.equal(sections.length,6);
  assert.equal(sections[0].nodes.at(-1).index,59);
  assert.equal(sections.at(-1).id,'coral-shallows-01');
  const nodes=sections.flatMap(section=>section.nodes);
  assert.equal(nodes.length,60);
  assert.equal(nodes.filter(node=>node.preview).length,0);
  assert.deepEqual(sections.at(-1).nodes.map(node=>node.levelId),area.levelIds.slice(0,4));
  assert.ok(sections.every(section=>
    section.nodes.every((node,i,list)=>i===0||node.y<list[i-1].y)));
  assert.ok(sections.every(section=>
    section.nodes.every(node=>node.x>=.25&&node.x<=.75&&node.y>=0&&node.y<=1)));
  assert.equal(release.levels.length,1003);
  assert.equal(release.chapters.length,17);
  const mapped=[];
  for(let i=0;i<17;i++){
    const chapter=chapterArea(i*60);
    const stops=layout.getPreviewDisplaySections(chapter).slice().reverse().flatMap(s=>s.nodes);
    assert.equal(stops.length,i===16?40:60);
    assert.ok(stops.every(node=>!node.preview));
    mapped.push(...stops.map(n=>n.levelId));
  }
  assert.deepEqual(mapped,release.catalog.areas[0].levelIds);
});

test('six Coral Coast images are real WebP assets with versioned source URLs',()=>{
  const ordered=[
    ['coral-shallows-01','coral-coast-section-01-lagoon.webp'],
    ['coral-coast-section-02','coral-coast-section-02-gardens.webp'],
    ['coral-coast-section-03','coral-coast-section-03-seagrass.webp'],
    ['coral-coast-section-04','coral-coast-section-04-shipwreck.webp'],
    ['coral-coast-section-05','coral-coast-section-05-rocky.webp'],
    ['coral-coast-section-06','coral-coast-section-06-gate.webp']
  ];
  const hash=require('node:crypto').createHash('sha1');
  const preview=layout.getPreviewDisplaySections(chapterArea());
  assert.deepEqual(preview.map(item=>item.id),ordered.slice().reverse().map(item=>item[0]));
  for(const [id,file] of ordered){
    const scene=art.forSection('coral-coast',id);
    assert.ok(scene,'Missing artwork for '+id);
    const expected='images/maps/water-world/coral-coast/'+file;
    assert.equal(scene.base,expected);
    assert.equal(scene.details,null);
    const image=fs.readFileSync(path.join(__dirname,'..',expected));
    assert.equal(image.toString('ascii',0,4),'RIFF');
    assert.equal(image.toString('ascii',8,12),'WEBP');
    assert.ok(image.length>70_000&&image.length<400_000,'Invalid map file size: '+file);
    const digest=require('node:crypto').createHash('sha1')
      .update('blob '+image.length+String.fromCharCode(0)).update(image)
      .digest('hex').slice(0,12);
    hash.update(digest);
  }
  const expectedRevision=hash.digest('hex').slice(0,12);
  for(const [id] of ordered){
    const image=art.forSection('coral-coast',id).base;
    assert.equal(art.imageSource(image),image+'?v='+expectedRevision);
    const calls=[];
    art.applyLayer({style:{setProperty:(name,val)=>calls.push([name,val])}},
      '--th-base-art',image);
    assert.equal(calls.at(-1)[1],'url("'+image+'?v='+expectedRevision+'")');
  }
});
