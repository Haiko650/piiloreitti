(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const shop=byId('navigator'),status=byId('billStatus');
  const buy=byId('purchase'),restore=byId('restore'),sample=byId('sample');
  const method='https://play.google.com/billing';
  const packs=[
    ['pathle_navigator','Navigator','Unlimited next-step hints and the Starfall Reef theme. Try one hint per dive.'],
    ['pathle_rewind','Rewind','Undo a wrong turn, including a pearl pickup. Keep up to 100 steps per dive. Try one undo free.'],
    ['pathle_studio','Fin Studio','Three matching water and fin colours. Preview any look for this dive. Unlock to keep your favourite.'],
    ['pathle_pairs','Pearl Pairs','Match the lost treasures. Play six pairs free or unlock the eight-pair expert board and chase your best score.']
  ];
  const looks=['Daylight','Sunset','Jade','Aurora'];
  const prices=new Map(),owned=new Set();
  let selected=0,goods,working=false,used=false,undone=false;
  const buttons=packs.map(([,label],i)=>{
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{selected=i;refresh()};
    byId('offers').append(button);
    return button;
  });
  function get(key){
    try{return localStorage.getItem('pathle.'+key)}catch{return null}
  }
  function keep(key,value){
    try{localStorage.setItem('pathle.'+key,value)}catch{}
  }
  function look(name){
    document.body.classList.toggle('starfall',name==='starfall');
    document.body.dataset.look=name;
  }
  function restoreLook(){
    const saved=get('look');
    const allowed=saved==='starfall'?owned.has(packs[0][0]):owned.has(packs[2][0]);
    look(saved&&allowed?saved:'daylight');
  }
  function refresh(){
    const [sku,,copy]=packs[selected],active=owned.has(sku),price=prices.get(sku);
    buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===selected));b.disabled=working});
    byId('packCopy').textContent=copy;
    byId('ping').hidden=byId('night').hidden=selected!==0;
    byId('ping').disabled=used&&!active;
    byId('ping').textContent=active?'Show next step':used?'Free hint used':'Try one free hint';
    byId('night').textContent=document.body.classList.contains('starfall')?'Use daylight':active?'Use Starfall Reef':'Preview Starfall Reef';
    sample.hidden=selected===0;
    sample.disabled=selected===1&&undone&&!active;
    const current=looks.findIndex(l=>l.toLowerCase()===document.body.dataset.look);
    sample.textContent=['',active?'Undo last move':undone?'Free undo used':'Try undo', 'Next look · '+looks[(current+1)%4],active?'Play expert pairs':'Play free pairs'][selected];
    byId('offer').textContent=active?'Unlocked':'One purchase · Permanent unlock';
    buy.hidden=active||!price;
    restore.hidden=!goods;
    buy.disabled=restore.disabled=working;
    if(price)buy.textContent='Unlock · '+new Intl.NumberFormat(undefined,
      {style:'currency',currency:price.currency}).format(price.value);
  }
  async function verify(token,product){
    const response=await fetch('/api/play/verify',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({token,product}),
      cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('Verification unavailable');
    const result=await response.json();
    return result.product===product&&result.owned===true;
  }
  async function transact(start){
    if(working)return;
    const [sku,label]=packs[selected];
    working=true;
    refresh();
    let payment;
    try{
      if(start){
        const request=new PaymentRequest([{supportedMethods:method,data:{sku}}],
          {total:{label,amount:prices.get(sku)}});
        payment=await request.show();
        const ok=await verify(payment.details.purchaseToken,sku);
        if(ok)owned.add(sku);
        await payment.complete(ok?'success':'unknown');
        status.textContent=ok?label+' unlocked.':'Awaiting confirmation. Restore after payment.';
      }else{
        const items=await goods.listPurchases();
        const verified=new Set();
        for(const item of items){
          if(packs.some(([id])=>id===item.itemId)&&await verify(item.purchaseToken,item.itemId))
            verified.add(item.itemId);
        }
        owned.clear();
        verified.forEach(id=>owned.add(id));
        restoreLook();
        status.textContent=owned.size+' packs restored.';
      }
    }catch(error){
      if(payment)await payment.complete('unknown').catch(()=>{});
      status.textContent=error.name==='AbortError'?'Checkout closed.':'Could not confirm payment. Try Restore before buying again.';
    }finally{
      working=false;
      refresh();
    }
  }
  async function connect(){
    status.textContent='Browser preview · free trials only';
    if(!window.getDigitalGoodsService)return;
    try{
      goods=await window.getDigitalGoodsService(method);
      if(!goods)return;
      await transact(false);
      for(const item of await goods.getDetails(packs.map(([id])=>id)))prices.set(item.itemId,item.price);
      refresh();
    }catch{status.textContent='Google Play unavailable. Free trials are open.'}
  }
  buy.onclick=()=>transact(true);
  restore.onclick=()=>transact(false);
  document.addEventListener('visibilitychange',()=>{
    if(goods&&!document.hidden&&!working)transact(false);
  });
  document.addEventListener('pathle:treasure-level-change',()=>{
    used=false;
    undone=false;
    restoreLook();
  });
  byId('sonar').onclick=()=>{refresh();shop.showModal()};
  byId('ping').onclick=()=>{
    if((owned.has(packs[0][0])||!used)&&window.PathleTreasureUI.sonar()){
      used=true;
      shop.close();
    }
  };
  byId('night').onclick=()=>{
    const choice=document.body.classList.contains('starfall')?'daylight':'starfall';
    look(choice);
    if(owned.has(packs[0][0]))keep('look',choice);
    shop.close();
  };
  sample.onclick=()=>{
    const active=owned.has(packs[selected][0]);
    if(selected===1){
      if((!undone||active)&&window.PathleTreasureUI.undo())undone=true;
      else{status.textContent='Make a move first.';return}
    }
    if(selected===2){
      const current=looks.findIndex(l=>l.toLowerCase()===document.body.dataset.look);
      const name=looks[(current+1)%4].toLowerCase();
      look(name);
      if(active)keep('look',name);
    }
    shop.close();
    if(selected===3){
      deal();
      byId('pairs').showModal();
    }
  };
  const grid=byId('pairGrid'),score=byId('pairStatus');
  let delay;
  function deal(){
    clearTimeout(delay);
    grid.replaceChildren();
    const count=owned.has(packs[3][0])?8:6;
    const key='pairs'+count;
    const best=Number(get(key))||0;
    const deck=Array.from({length:count*2},(_,i)=>i%count);
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    let first=null,found=0,turns=0,busy=false;
    function tally(){
      score.textContent=found+' / '+count+' pairs · '+turns+' turns'+(best?' · Best '+best:'');
    }
    tally();
    deck.forEach((value,i)=>{
      const card=document.createElement('button');
      card.setAttribute('aria-label','Card '+(i+1));
      card.style.setProperty('--pos',(value%4*100/3)+'% '+(Math.floor(value/4)*100/3)+'%');
      card.onclick=()=>{
        if(busy||card===first||card.disabled)return;
        card.className='relic';
        card.setAttribute('aria-label','Treasure '+(value+1));
        if(!first){first=card;card.value=String(value);return}
        turns++;
        const other=first;
        first=null;
        if(Number(other.value)===value){
          card.disabled=other.disabled=true;
          found++;
        }else{
          busy=true;
          delay=setTimeout(()=>{
            for(const b of [other,card]){
              b.className='';
              b.setAttribute('aria-label','Face down');
            }
            busy=false;
          },760);
        }
        tally();
        if(found===count){
          if(!best||turns<best)keep(key,String(turns));
          score.textContent='All found in '+turns+' turns! Best '+Math.min(turns,best||turns);
        }
      };
      grid.append(card);
    });
  }
  byId('morePairs').onclick=deal;
  const scene=byId('launch'),caption=scene.querySelector('.caption');
  let timers=[];
  function finale(){
    if(scene.open)return;
    scene.showModal();
    const lines=[
      [0,'1,000 dives. One ticket to the Moon!'],
      [2900,'Haiko, that’s the button for…'],
      [5400,'…random destination.'],
      [8300,'“Welcome to Glimmer!”'],
      [11000,'“Wrong planet. Nice water.”'],
      [14000,'Next voyage · The seas of Glimmer']
    ];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    caption.textContent=reduced?'Haiko flew past the Moon and landed on Glimmer. Wrong planet. Nice water!':lines[0][1];
    const skip=byId('skipFlight');
    skip.textContent=reduced?'Continue':'Skip';
    if(!reduced)timers=lines.slice(1).map(([time,line])=>setTimeout(()=>{
      caption.textContent=line;
      if(time===14000)skip.textContent='Continue';
    },time));
  }
  scene.onclose=()=>{timers.forEach(clearTimeout);timers=[]};
  byId('skipFlight').onclick=()=>scene.close();
  byId('watchAgain').onclick=finale;
  window.PathleVoyage=Object.freeze({finale});
  void connect();
})();
