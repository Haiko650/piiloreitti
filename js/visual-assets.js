/* Pathle shared visual catalog – artwork is independent of game rules.
 * Edit only ART.shared / ART.environments and upload images into images/skins/.
 * Null uses the original SVG/CSS drawing until approved art is available.
 * Browser: window.PathleVisualAssets; Node: require('./visual-assets.js').
 */
(function(root){
  'use strict';
  const ASSET_KEYS=Object.freeze(['water','coral','beach','forest','current','rock','wave','fin','finRear','start','goal','pearl','treasure','haikoPeek']);
  const TERRAINS=Object.freeze(['water','coral','beach','forest','current','rock']);
  // One shared approved Water World tile. Future chapters (e.g. space)
  // select their own art via environment overrides, with no rule changes.
  const WATER_TILE='images/skins/pathle-water-tile.webp';
  const OCEAN_GOAL='images/skins/pathle-goal-map.svg';
  const ART=Object.freeze({
    shared:Object.freeze({
      water:null,coral:null,beach:null,forest:null,current:null,rock:null,
      wave:null,fin:'images/skins/haiko-fin.webp',finRear:'images/skins/haiko-fin-rear.webp',start:null,goal:null,pearl:null,treasure:null,haikoPeek:null
    }),
    environments:Object.freeze({
      'coral-reef':Object.freeze({water:WATER_TILE,goal:OCEAN_GOAL}),
      coast:Object.freeze({water:WATER_TILE,goal:OCEAN_GOAL}),
      ocean:Object.freeze({water:WATER_TILE,goal:OCEAN_GOAL}),
      river:Object.freeze({water:WATER_TILE,goal:OCEAN_GOAL}),
      forest:Object.freeze({water:WATER_TILE,goal:OCEAN_GOAL}),
      // Deliberate placeholder: Space Adventure gets its own artwork.
      space:Object.freeze({water:null,goal:null})
    })
  });
  const validPath=value=>typeof value==='string'&&/^images\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|png|svg|avif)$/i.test(value);
  function getAsset(key,environment){
    if(!ASSET_KEYS.includes(key))return null;
    const specific=ART.environments[environment];
    const value=specific&&Object.prototype.hasOwnProperty.call(specific,key)?specific[key]:ART.shared[key];
    if(value===null||value===undefined)return null;
    if(!validPath(value))throw new Error('Invalid Pathle artwork path for '+key+': '+String(value));
    return value;
  }
  // CSS custom-property url(...) values are consumed by an external
  // stylesheet (css/visual-assets.css). Relative paths there can resolve
  // against /css/ instead of the page, giving /css/images/... (404).
  // Always anchor CSS image URLs to the document's absolute base URI.
  // Keep catalog paths relative so <img> sprites and future themes work.
  function cssImage(path,baseURI){
    if(!path)return 'none';
    const resolved=baseURI?new URL(path,baseURI).href:path;
    return 'url("'+resolved+'")';
  }
  function applyBoard(board,environment){
    if(!board)return;
    board.classList.add('pa-board');
    board.dataset.artEnvironment=environment||'coral-reef';
    const baseURI=typeof document!=='undefined'?document.baseURI:null;
    for(const key of ASSET_KEYS){
      const path=getAsset(key,environment);
      board.classList.toggle('pa-has-'+key,!!path);
      board.style.setProperty('--pa-'+key,cssImage(path,baseURI));
    }
  }
  function terrainFor(level,id,blocked){
    // Purely visual metadata. Collision remains determined by the game engine.
    const override=level&&level.visualTerrain&&level.visualTerrain[id];
    if(TERRAINS.includes(override))return override;
    return blocked?'coral':'water';
  }
  function decorateTile(tile,terrain,feature,environment,index=0){
    if(!TERRAINS.includes(terrain))throw new Error('Unknown visual terrain '+terrain);
    tile.dataset.terrain=terrain;
    if(feature)tile.dataset.artFeature=feature;
    else delete tile.dataset.artFeature;
    // Keep the illustrated overlay independent of input and route data.
    if(typeof document!=='undefined' && environment!=='space'){
      const gem=tile.querySelector('.th-treasure');
      const pearl=gem || tile.matches('.pearl-tile:not(.visited):not(.wrong)');
      let piece=feature==='goal'?'map':pearl?'pearl':terrain==='beach'?'island':null;
      if(terrain==='coral'){
        const i=index;
        piece=['coral','sponge','fan'][(i+Math.floor(i/4))%3];
      }
      if(piece){
        const art=document.createElement('span');
        art.className='lagoon-art';
        art.dataset.piece=piece;
        art.setAttribute('aria-hidden','true');
        (gem||tile).append(art);
      }
    }
    if((terrain==='water'||terrain==='current')&&getAsset('wave',environment)&&typeof document!=='undefined'){
      const wave=document.createElement('span');
      wave.className='pa-wave';
      wave.setAttribute('aria-hidden','true');
      tile.append(wave);
    }
  }

  // Orthogonally touching terrain is one *visual* landscape. No game-engine
  // blocked tiles or movement rules are read/changed by the renderer.
  const LANDSCAPES=Object.freeze(['coral','beach']);
  function terrainRegions(terrains,width,height){
    if(!Array.isArray(terrains)||!Number.isInteger(width)||!Number.isInteger(height)||
       width<=0||height<=0||terrains.length!==width*height)return [];
    const visited=new Set(),regions=[];
    for(let i=0;i<terrains.length;i++){
      const kind=terrains[i];
      if(!LANDSCAPES.includes(kind)||visited.has(i))continue;
      const group=[],queue=[i];visited.add(i);
      for(let j=0;j<queue.length;j++){
        const id=queue[j],x=id%width,y=Math.floor(id/width);
        group.push(id);
        const adjacent=[x>0?id-1:-1,x<width-1?id+1:-1,
          y>0?id-width:-1,y<height-1?id+width:-1];
        for(const n of adjacent)if(n>=0&&!visited.has(n)&&terrains[n]===kind){
          visited.add(n);queue.push(n);
        }
      }
      regions.push({kind,cells:group.sort((a,b)=>a-b)});
    }
    return regions;
  }
  const landscapeObservers=new WeakMap();
  const NS='http://www.w3.org/2000/svg';
  function svgNode(name,attributes){
    const node=document.createElementNS(NS,name);
    for(const [key,value]of Object.entries(attributes||{}))node.setAttribute(key,String(value));
    return node;
  }
  function paintLandscape(board,width,height){
    if(!board||typeof document==='undefined')return;
    const tiles=Array.from(board.children).filter(el=>el.classList&&
      (el.classList.contains('tile')||el.classList.contains('th-tile')));
    if(tiles.length!==width*height)return;
    const terrain=tiles.map(el=>el.dataset.terrain);
    const regions=terrainRegions(terrain,width,height);
    for(const tile of tiles)tile.classList.remove('pa-region-cell');
    const old=board.querySelector('.pa-landscape-layer');
    if(old)old.remove();
    if(!regions.length)return;
    const layer=svgNode('svg',{class:'pa-landscape-layer','aria-hidden':'true',
      focusable:'false',preserveAspectRatio:'none'});
    layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;';
    board.append(layer);
    const repaint=()=>{
      if(!layer.isConnected)return;
      const box=board.getBoundingClientRect();
      if(box.width<1||box.height<1)return;
      layer.setAttribute('viewBox','0 0 '+box.width+' '+box.height);
      layer.replaceChildren();
      const bounds=tiles.map(tile=>{
        const r=tile.getBoundingClientRect();
        return {x:r.left-box.left,y:r.top-box.top,w:r.width,h:r.height};
      });
      const base=board.id||'pathle';
      const coralId=base+'-reefGradient',sandId=base+'-sandGradient';
      const defs=svgNode('defs');
      for(const [id,stops]of [
        [coralId,[['0%','#539da0'],['48%','#2b797f'],['100%','#15576b']]],
        [sandId,[['0%','#fff0bc'],['53%','#e9c88d'],['100%','#cba370']]]
      ]){
        const gradient=svgNode('linearGradient',{id,x1:'0%',y1:'0%',x2:'80%',y2:'100%'});
        for(const [offset,color]of stops)gradient.append(svgNode('stop',{offset,'stop-color':color}));
        defs.append(gradient);
      }
      layer.append(defs);
      for(const [groupIndex,region]of regions.entries()){
        const members=new Set(region.cells);
        const fill='url(#'+(region.kind==='coral'?coralId:sandId)+')';
        const reef=region.kind==='coral';
        const wrapper=svgNode('g',{'data-pa-region':region.kind,'data-pa-group':groupIndex});
        const shapes=svgNode('g',{fill,stroke:'none'});
        const outline=svgNode('path',{fill:'none',
          stroke:reef?'#b0e8d9':'#ffe6b4','stroke-width':reef?'2.2':'2.6',
          'stroke-linecap':'round','stroke-linejoin':'round'});
        let edges='';
        for(const id of region.cells){
          const rect=bounds[id],x=id%width,y=Math.floor(id/width);
          // Slightly overlap the 1px tile gutter: no dark lines through a
          // connected reef or sandbank. It changes no interaction geometry.
          const left=x>0&&members.has(id-1),right=x<width-1&&members.has(id+1),
                up=y>0&&members.has(id-width),down=y<height-1&&members.has(id+width);
          const pad=1.2;
          shapes.append(svgNode('rect',{x:rect.x-(left?pad:0),
            y:rect.y-(up?pad:0),width:rect.w+(left?pad:0)+(right?pad:0),
            height:rect.h+(up?pad:0)+(down?pad:0)}));
          const x1=rect.x,y1=rect.y,x2=x1+rect.w,y2=y1+rect.h;
          if(!up)edges+='M'+x1+' '+y1+'L'+x2+' '+y1;
          if(!right)edges+='M'+x2+' '+y1+'L'+x2+' '+y2;
          if(!down)edges+='M'+x2+' '+y2+'L'+x1+' '+y2;
          if(!left)edges+='M'+x1+' '+y2+'L'+x1+' '+y1;
        }
        outline.setAttribute('d',edges);
        wrapper.append(shapes,outline);
        // Art belongs to the terrain mass, rather than one icon on every tile.
        // Deterministic placements make redraw/resizing visually stable.
        const highlights=region.cells.filter((id,j)=>
          (j%3===0)&&!(terrain[id]==='water'));
        if(!highlights.length)highlights.push(region.cells[0]);
        for(const id of highlights){
          const r=bounds[id],cx=r.x+r.w/2,cy=r.y+r.h*.79,
            scale=Math.max(.35,Math.min(r.w,r.h)/55);
          const decorative=svgNode('g',{transform:
            'translate('+cx+' '+cy+') scale('+scale+')'});
          if(reef){
            decorative.append(svgNode('path',{d:
              'M0 9L0 -16M0 -7L-12 -20M0 -1L13 -18M-12 -20L-12 -29M13 -18L18 -27',
              fill:'none',stroke:'#ff8daf','stroke-width':8,
              'stroke-linecap':'round','stroke-linejoin':'round'}));
            decorative.append(svgNode('path',{d:
              'M-17 10L-17 -9M-17 -2L-25 -14M20 10L20 -10M20 0L29 -12',
              fill:'none',stroke:'#ffbe68','stroke-width':6,
              'stroke-linecap':'round'}));
            decorative.append(svgNode('ellipse',{cx:0,cy:11,rx:29,ry:7,
              fill:'#4c8291',opacity:'.75'}));
          }else{
            decorative.append(svgNode('path',{d:
              'M-12 9Q-19 -3 -12 -10Q-4 -21 5 -10Q14 -2 6 9Z',
              fill:'#ffecce',stroke:'#d6a77a','stroke-width':2}));
            decorative.append(svgNode('path',{d:
              'M-11 0L7 0M-6 -8L0 8M3 -9L-3 8',
              stroke:'#ddb48e','stroke-width':1.4,opacity:'.8'}));
            decorative.append(svgNode('circle',{cx:21,cy:4,r:4,
              fill:'#f6d29c',stroke:'#c89b73','stroke-width':1}));
          }
          wrapper.append(decorative);
        }
        layer.append(wrapper);
        for(const id of region.cells)tiles[id].classList.add('pa-region-cell');
      }
    };
    repaint();
    // Treasure Hunt resizes its board dynamically; Daily can do so on
    // orientation change. The overlay always follows real tile dimensions.
    if(typeof ResizeObserver!=='undefined'){
      let observer=landscapeObservers.get(board);
      if(!observer){
        observer=new ResizeObserver(()=>{if(board._paLandscapeRepaint)
          board._paLandscapeRepaint();});
        observer.observe(board);
        landscapeObservers.set(board,observer);
      }
      board._paLandscapeRepaint=repaint;
    }
  }
  function sprite(key,environment,fallbackMarkup){
    const path=getAsset(key,environment);
    if(!path)return fallbackMarkup;
    return '<img class="pa-sprite pa-sprite-'+key+'" src="'+path+'" alt="" draggable="false">';
  }
  // Facing is computed from actual adjacent movement, never the tile's
  // absolute index alone (which would mistake row wraps for horizontal moves).
  function finDirection(from,to,width){
    if(!Number.isInteger(from)||!Number.isInteger(to)||!Number.isInteger(width)||
      width<1||from<0||to<0)return null;
    const dx=to%width-from%width;
    const dy=Math.floor(to/width)-Math.floor(from/width);
    if(dx===1&&dy===0)return 'right';
    if(dx===-1&&dy===0)return 'left';
    if(dx===0&&dy===-1)return 'up';
    if(dx===0&&dy===1)return 'down';
    return null;
  }
  // One side asset handles right/left; the approved rear view handles both
  // vertical directions. Replace image markup only when the art changes,
  // not on every animation frame; flip only the image, never the moving box.
  function setFinFacing(container,direction,environment,fallbackMarkup){
    if(!container)return;
    const facing=['right','left','up','down'].includes(direction)?direction:'right';
    const key=facing==='up'||facing==='down'?'finRear':'fin';
    if(container.dataset.finArt!==key){
      container.innerHTML=sprite(key,environment,fallbackMarkup);
      container.dataset.finArt=key;
    }
    container.dataset.finFacing=facing;
  }
  function createIdlePeek(options){
    const getTheme=options.theme;
    const anchor=options.anchor;
    const canShow=options.canShow;
    const delay=options.delayMs===undefined?3000:options.delayMs;
    let timer=null,peek=null,disposed=false;
    function cancel(){
      if(timer!==null){clearTimeout(timer);timer=null;}
      if(peek){
        const parent=peek.parentElement;
        peek.remove();
        if(parent)parent.classList.remove('pa-peek-anchor');
        peek=null;
      }
    }
    function reset(){
      cancel();
      if(disposed||!getAsset('haikoPeek',getTheme())||typeof document==='undefined'||document.hidden)return;
      timer=setTimeout(()=>{
        timer=null;
        if(disposed||document.hidden||!canShow()||
          (typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
        const target=anchor();
        const path=getAsset('haikoPeek',getTheme());
        if(!path||!target||!target.isConnected)return;
        const el=document.createElement('span');
        el.className='pa-idle-haiko';
        el.style.backgroundImage='url("'+path+'")';
        el.setAttribute('aria-hidden','true');
        target.classList.add('pa-peek-anchor');
        target.append(el);
        peek=el;
        el.addEventListener('animationend',()=>{
          if(peek!==el)return;
          peek=null;el.remove();target.classList.remove('pa-peek-anchor');
        },{once:true});
      },delay);
    }
    const visibility=()=>{if(document.hidden)cancel();else reset();};
    if(typeof document!=='undefined')document.addEventListener('visibilitychange',visibility);
    function dispose(){cancel();disposed=true;if(typeof document!=='undefined')document.removeEventListener('visibilitychange',visibility);}
    return Object.freeze({reset,cancel,dispose});
  }
  const api=Object.freeze({ART,ASSET_KEYS,TERRAINS,getAsset,cssImage,applyBoard,terrainFor,decorateTile,terrainRegions,paintLandscape,sprite,finDirection,setFinFacing,createIdlePeek});
  if(root)root.PathleVisualAssets=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
