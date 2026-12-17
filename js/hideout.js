(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const chapters=[
    ['One small fin…','Every night, Haiko watches the Moon rise over Coral Coast. “What would it be like to swim up there?”',13],
    ['A deal at the docks','The pearl merchant offers one coin per pearl for a blue finish, two for silver and three for gold. A better run earns the difference.',1],
    ['A ticket to the Moon','Clear 1,000 dives and earn 7,000 coins. The last ferry leaves from Launch Lagoon. Haiko has already packed his sunglasses.',15]
  ];
  const book=$('moonStory');
  let page=0;
  function showPage(index){
    page=index;
    const [title,body,icon]=chapters[index];
    $('storyScene').dataset.page=index;
    $('moonTitle').textContent=title;
    $('moonCopy').textContent=body;
    $('turnPage').textContent=index===2?'Let’s dive':'Next  →';
    $('storyIcon').style.setProperty('--pos',position(icon));
    if(!book.open)book.showModal();
  }
  function position(i){return (i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%'}
  function finish(){
    try{localStorage.setItem('pathle.moonStory','read')}catch{}
    book.close();
  }
  $('turnPage').onclick=()=>page===2?finish():showPage(page+1);
  $('skipStory').onclick=finish;
  $('readStory').onclick=()=>showPage(0);
  book.oncancel=finish;
  try{if(!localStorage.getItem('pathle.moonStory'))showPage(0)}catch{showPage(0)}
  function paint(data,pearl){
    const bank=PearlBank.summary(data?.extensions?.treasureHuntV2?.records);
    const total=bank.items.filter(item=>item.earned).length+Number(pearl);
    $('hideoutCounter').textContent=total+' / 17';
    $('bankTitle').textContent=bank.ticket?'Moon ticket purchased':'Moon ticket fund';
    $('fund').value=Math.min(bank.coins,PearlBank.fare);
    $('fundText').textContent=bank.ticket?bank.balance+' coins left after launch':
      bank.coins+' / 7,000 coins · '+bank.cleared+' / 1,000 dives';
    $('sales').textContent=bank.pearls+' pearls sold · '+bank.gold+' gold finishes';
    const shelf=$('shelf');
    shelf.replaceChildren();
    function select(i){
      const gift=bank.items[i];
      $('showpiece').style.setProperty('--pos',position(i));
      $('showpiece').classList.toggle('sealed',!gift.earned);
      $('giftName').textContent=gift.title;
      $('giftGoal').textContent=gift.earned?'On display in your hideout':i===15?
        'Finish all dives and save 7,000 coins.':'Complete dive '+gift.goal+' to collect.';
      for(const b of shelf.children)b.setAttribute('aria-pressed',String(b.value===String(i)));
      if(gift.earned)try{localStorage.setItem('pathle.showpiece',String(i))}catch{}
    }
    for(const [i,item] of bank.items.entries()){
      const button=document.createElement('button');
      button.type='button';
      button.value=String(i);
      button.className='relic'+(item.earned?'':' sealed');
      button.style.setProperty('--pos',position(i));
      button.setAttribute('aria-label',item.title+(item.earned?' collected':' locked'));
      button.onclick=()=>select(i);
      shelf.append(button);
    }
    let chosen=-1;
    try{chosen=parseInt(localStorage.getItem('pathle.showpiece'),10)}catch{}
    select(bank.items[chosen]?.earned?chosen:Math.max(0,bank.items.findLastIndex(x=>x.earned)));
  }
  window.renderVault=async pearl=>{
    try{paint((await PathleStorage.load())?.data,pearl)}
    catch{$('fundText').textContent='Could not read the logbook. Reopen the hideout to retry.'}
  };
})();
