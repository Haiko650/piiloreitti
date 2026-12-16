(function(){
  'use strict';
  const byId=id=>document.getElementById(id);
  const shop=byId('navigator'),status=byId('billStatus');
  const buy=byId('purchase'),restore=byId('restore');
  const sku='pathle_navigator',method='https://play.google.com/billing';
  let goods,price,owned=false,working=false,preview=false,used=false;
  const theme=enabled=>document.body.classList.toggle('starfall',enabled);
  function refresh(){
    byId('ping').disabled=used&&!owned;
    byId('ping').textContent=owned?'Show next step':used?'Free hint used this dive':'Try one free hint';
    byId('night').textContent=document.body.classList.contains('starfall')?'Use daylight':owned?'Use Starfall Reef':'Preview Starfall Reef';
    byId('offer').hidden=owned;
    buy.hidden=owned||!price;
    restore.hidden=!goods;
    buy.disabled=restore.disabled=working;
    if(price)buy.textContent='Unlock both · '+new Intl.NumberFormat(undefined,
      {style:'currency',currency:price.currency}).format(price.value);
  }
  async function verify(token){
    const response=await fetch('/api/play/verify',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),
      cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('Verification unavailable');
    const result=await response.json();
    return result.product===sku&&result.owned===true;
  }
  async function transact(start){
    if(working)return;
    working=true;
    refresh();
    let payment;
    try{
      if(start){
        const request=new PaymentRequest([{supportedMethods:method,data:{sku}}],
          {total:{label:'Navigator Pack',amount:price}});
        payment=await request.show();
        owned=await verify(payment.details.purchaseToken);
        await payment.complete(owned?'success':'unknown');
      }else{
        const items=await goods.listPurchases();
        const item=items.find(entry=>entry.itemId===sku);
        owned=item?await verify(item.purchaseToken):false;
      }
      if(!owned&&!preview)theme(false);
      status.textContent=owned?'Navigator Pack active.':'No confirmed purchase yet. Pending orders unlock after payment.';
    }catch(error){
      if(payment)await payment.complete('unknown').catch(()=>{});
      status.textContent=error.name==='AbortError'?'Checkout closed.':'Could not confirm payment. Try Restore purchase before buying again.';
    }finally{
      working=false;
      refresh();
    }
  }
  async function connect(){
    status.textContent='Browser preview · no payments. Try the hint and theme for free.';
    if(!window.getDigitalGoodsService)return;
    try{
      goods=await window.getDigitalGoodsService(method);
      if(!goods)return;
      await transact(false);
      const products=await goods.getDetails([sku]);
      price=products.find(item=>item.itemId===sku)?.price;
      refresh();
    }catch{status.textContent='Google Play is unavailable. You can keep playing.'}
  }
  buy.onclick=()=>transact(true);
  restore.onclick=()=>transact(false);
  document.addEventListener('visibilitychange',()=>{
    if(goods&&!document.hidden&&!working)transact(false);
  });
  document.addEventListener('pathle:treasure-level-change',()=>{
    used=false;
    if(preview&&!owned)theme(false);
    preview=false;
  });
  byId('sonar').onclick=()=>{refresh();shop.showModal()};
  byId('ping').onclick=()=>{
    if((owned||!used)&&window.PathleTreasureUI.sonar()){
      used=true;
      shop.close();
    }
  };
  byId('night').onclick=()=>{
    const active=!document.body.classList.contains('starfall');
    theme(active);
    preview=active&&!owned;
    shop.close();
  };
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
