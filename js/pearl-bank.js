(function(root){
  'use strict';
  const values=root?diveValues:require('./dive-values.js');
  const grading=root?root.PathleTreasureGrading:require('./treasure-grading.js');
  const fare=7000;
  const treasures=[
    ['Sunrise Shell',1],['North Compass',3],['Ruby Star',8],['Crowned Seahorse',15],
    ['Message from Orbit',30],['Brass Diver',60],['Wind Dancer',120],['Captain’s Chest',180],
    ['Prism Cave',300],['Deep Anchor',420],['Tide Crown',540],['Stargazer',660],
    ['Falling Fire',780],['Blue Giant',900],['Rocket No. 7',1000],['Moon Ticket',1000]
  ];
  function summary(records={}){
    let coins=0,pearls=0,gold=0,cleared=0,upgrade=null;
    for(const [index,[count,optimal]] of values.entries()){
      const id='th-water-coral-'+String(index+1).padStart(3,'0');
      const best=records[id]?.bestMoves;
      if(!Number.isSafeInteger(best)||best<optimal)break;
      const fins=grading.rateMoves(best,optimal).fins;
      cleared++;
      pearls+=count;
      coins+=count*fins;
      if(fins===3)gold++;
      else if(!upgrade||upgrade.gain<count*(3-fins))upgrade={index:index+3,gain:count*(3-fins)};
    }
    const ticket=cleared===values.length&&coins>=fare;
    const items=treasures.map(([title,goal],i)=>({title,goal,earned:i===15?ticket:cleared>=goal}));
    return {coins,pearls,gold,cleared,ticket,items,upgrade,balance:coins-(ticket?fare:0)};
  }
  const bank={summary,fare,values};
  if(root)root.PearlBank=bank;
  else module.exports=bank;
})(typeof window==='undefined'?null:window);
