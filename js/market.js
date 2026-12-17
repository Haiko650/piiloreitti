(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  let bank;
  function load(progress){
    bank=PearlBank.summary(progress.records);
    $('thMapTotal').textContent=bank.ticket?'Ticket ✓':bank.coins+' coins';
    $('thMapTotal').setAttribute('aria-label',bank.coins+' of 7,000 coins earned');
  }
  function sell(progress,index,result,open){
    const previous=bank;
    load(progress);
    const receipt=$('trade');
    const improve=$('improve');
    improve.hidden=true;
    $('thWinFinal').hidden=!bank.ticket||index!==1002;
    receipt.replaceChildren();
    if(index<3){
      receipt.textContent=['The merchant has a job for you.','Short routes earn a better pearl price.','Your first pearl sale awaits at Coral Coast.'][index];
      return;
    }
    const gain=bank.coins-previous.coins;
    const count=PearlBank.values[index-3][0];
    const message=document.createElement('div');
    message.textContent=result.firstClear?count+' pearls sold · +'+gain+' coins':
      gain>0?'Better price · +'+gain+' coins':'Best sale already banked';
    const balance=document.createElement('small');
    balance.textContent=bank.ticket?'Ticket paid · '+bank.balance+' coins left':
      bank.coins+' / 7,000 coins · '+bank.cleared+'/1,000 dives';
    receipt.append(message,balance);
    for(const [i,gift] of bank.items.entries()){
      if(!gift.earned||previous.items[i].earned)continue;
      const row=document.createElement('div');
      row.className='found';
      const art=document.createElement('span');
      art.className='relic';
      art.style.setProperty('--pos',(i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%');
      row.append(art,gift.title+' · Hideout');
      receipt.append(row);
    }
    if(!bank.ticket&&bank.cleared===1000&&bank.upgrade){
      improve.hidden=false;
      const target=bank.upgrade;
      improve.textContent='Improve dive '+(target.index-2)+' · up to +'+target.gain+' coins';
      improve.onclick=()=>open(target.index);
    }
    if(bank.ticket&&(!previous.ticket||index===1002)){
      $('thWinFinal').hidden=false;
      window.PathleVoyage.finale();
    }
  }
  window.PearlMarket={load,sell};
})();
