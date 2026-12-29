/* Original Pathle costume kit. First 60 IDs are permanent save identifiers.
   The 96 additions fill every unoccupied ten-dive milestone. */
(function(root){
'use strict';
const old=[2,6,12,25,50,100,200,500];
const kinds=['Buccaneer','Bow tie','Beanie','Cat ears','Aviator','Flower lei','Top hat','Bandana','Viking','Snorkel','Stetson','Butterfly','Chef','Headphones','Knight','Frog eyes','Wizard','Racer','Samurai','Antlers','Seashell','Dragon','Festival','Comet'];
const palettes=[
 ['Sunset','#fff9bd','#ffaf23','#ef4d33','#962040','#0b4078'],
 ['Lagoon','#ebffdd','#46f2c9','#06bfd0','#1450a3','#feac25'],
 ['Orchid','#ffecfc','#ff94e9','#d537ba','#692399','#91ffcc'],
 ['Eclipse','#fff8c5','#9788ff','#5249bd','#17105f','#ffdb5b']
];
const poses=['Cruise','Look left','Rise','Dive','Thumbs up','Cheer','Surprise','Thinking'];
const entries=old.map((goal,i)=>({goal,id:42+i})),extra=[];
for(let n=10;n<=1000;n+=10){
 if(old.includes(n))continue;
 const j=extra.length,id=60+j,kind=j%24,variant=(Math.floor(j/24)+kind)%4;
 const title=palettes[variant][0]+' '+kinds[kind];
 const row={goal:n,id,kind,variant,title};entries.push(row);extra.push(row);
}
entries.sort((a,b)=>a.goal-b.goal);
// Keep the original unlock order and save IDs. Freeze the old entitlement
// before recording any new campaign progress. Daily rewards never expire.
function legacy(cleared){return entries.filter(e=>e.goal<=cleared).length}
function migrate(e,cleared){
 e.dailyStyle??={keep:legacy(cleared),bonus:0};
 return e.dailyStyle;
}
function add(items,cleared,days,ext){
 const state=ext.dailyStyle;
 const count=(state?state.keep:legacy(cleared))+days+(state?.bonus||0);
 for(const {title} of extra)items.push({title});
 entries.forEach(({id},index)=>{
  const left=index+1-count;
  Object.assign(items[id],{goal:index+1,earned:left<=0,how:left<=0?'In your wardrobe':
    left===1?'Finish the Daily Challenge':'Complete '+left+' more Daily Challenges'});
 });
}
const gear=id=>Number.isInteger(id)&&(id>=42&&id<=49||id>=60&&id<60+extra.length);
function shelf(account){
 const e=account.ext,seen=new Set(Array.isArray(e.seenGear)?e.seenGear:[]);
 const cards=entries.map(({id,goal})=>{
  const item=account.items[id];
  const known=id<50?!!((e.seenOutfits|0)&(1<<(id-42))):seen.has(id);
  return {id,goal:item.goal,title:item.title,earned:item.earned,fresh:item.earned&&!known};
 });
 const available=cards.filter(c=>c.earned),newIds=available.filter(c=>c.fresh).map(c=>c.id);
 const chosen=gear(e.wear)&&account.items[e.wear].earned?String(e.wear):e.plain?'plain':'auto';
 return {items:cards,selected:chosen,owned:available.length,unseen:newIds,pose:poses[e.pose]&&Number.isInteger(e.pose)?e.pose:0};
}
function mark(e,ids){
 const seen=new Set(Array.isArray(e.seenGear)?e.seenGear:[]);
 for(const id of ids)if(gear(id)){
  if(id<50)e.seenOutfits=(e.seenOutfits|0)|(1<<(id-42));
  else seen.add(id);
 }
 e.seenGear=[...seen];
}
let serial=0;
function costume(id){
 const item=extra[id-60];if(!item)return '';
 const {kind,variant}=item,[,ice,light,base,dark,accent]=palettes[variant];
 const tag='finwear'+(++serial);
 const grad=(k,a)=>'<linearGradient id="'+tag+k+'" x2=".22" y2="1">'+a.map((c,i)=>'<stop offset="'+i/(a.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
 const defs=grad('p',[ice,light,base,dark])+grad('g',['#fffcd6','#ffd653','#f5880e','#aa4612'])+grad('d',['#426095','#152846','#0d1533']);
 const paint='url(#'+tag+'p)',metal='url(#'+tag+'g)',ink='url(#'+tag+'d)';
 const path=(d,fill=paint,stroke=dark,w=6)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
 const line=(d,col=ice,w=7)=>path(d,'none',col,w);
 const disc=(x,y,r,f,s=dark,w=5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
 const gem=(x,y,r)=>disc(x,y,r,metal,'#833c0e')+disc(x,y,.66*r,accent,ice,3)+disc(x-r*.2,y-r*.21,r*.2,'white','none');
 const group=(a,g)=>'<g transform="'+a+'">'+g+'</g>';
 const stamp=(x,y,z=1)=>group('translate('+x+' '+y+') scale('+z+')',[
  path('M0 -34 11 -10 39 -8 19 10 24 37 0 23 -26 36 -20 9 -38 -11 -12 -13Z',metal,'#78280d',4)+disc(0,0,9,ice,'none'),
  path('M0 -37 32 0 0 38 -32 0Z',metal,'#034e5f',4)+path('M0 -24 19 0 0 21 -18 0Z',accent,ice,3),
  [0,72,144,216,288].map(d=>group('rotate('+d+')',disc(0,-24,16,ice,dark,3))).join('')+disc(0,0,16,metal,dark,3),
  path('M22 -34 C-44 -52 -57 38 12 35L34 22Q-18 25 0 -18Z',metal,'#674217',4)+disc(20,-8,9,ice,'none')
 ][variant]);
 const band=path('M370 151Q473 54 658 103L658 132Q503 94 375 182Z')+line('M392 146Q490 76 626 104');
 const brim=path('M364 110Q512 47 703 102L711 127Q550 102 371 143Z',ink,'#111a35')+line('M380 117Q537 77 690 111',metal,10);
 const scarf=path('M411 154Q385 337 576 368L604 323Q472 314 457 134Z')+line('M425 178Q416 308 564 348');
 const ear=(x,y,s,shape)=>group('translate('+x+' '+y+') scale('+s+' 1)',shape);
 let a='';
 switch(kind){
 case 0:
  a=path('M412 97Q413 -1 506 3Q588 -13 651 80L721 40Q718 129 640 124Q531 94 418 146Q346 139 310 42Z',ink,'#130f29')+line('M324 59Q429 158 538 66Q627 154 706 59',paint,27)+line('M324 48Q424 139 534 54Q640 137 710 49',metal,8)+stamp(519,40,.88);break;
 case 1:
  a=path('M495 319Q365 191 384 318Q378 416 492 358Q635 463 614 340Q623 259 495 319Z')+line('M404 287Q443 287 493 338L582 312')+gem(497,340,38)+stamp(497,340,.63);break;
 case 2:
  a=path('M392 105Q421 -22 538 9Q636 31 646 102Z')+disc(451,6,37,paint)+line('M485 19Q448 52 449 97M533 21L528 104M578 36Q601 68 594 99',ice,10)+band+stamp(580,113,.69);break;
 case 3:{
  const tri=path('M0 10Q-27 -116 -9 -104Q66 -72 103 -1Z')+path('M13 -12L7 -73L72 -22Z',accent,ice,4);
  a=ear(374,118,1,tri)+ear(646,104,-1,tri)+band+stamp(520,101,.72);break}
 case 4:
  a=band+path('M375 119Q407 12 572 29Q668 45 646 118L480 133Z',ink)+disc(454,85,56,metal)+disc(599,84,53,metal)+disc(454,85,43,paint)+disc(599,84,41,paint)+line('M429 87L457 59M581 92L607 65',ice,11)+stamp(526,83,.68);break;
 case 5:
  a=scarf+Array.from({length:6},(_,j)=>group('translate('+(427+j*j*6)+' '+(182+j*44-j*j*2)+') rotate('+(j*32)+')',[0,72,144,216,288].map(r=>group('rotate('+r+')',disc(0,20,16,j%2?paint:ice,dark,3))).join('')+disc(0,0,13,metal))).join('')+stamp(588,344,.93);break;
 case 6:
  a=path('M447 114L404 -10Q537 -44 637 -3L614 94Z',ink)+path('M428 45Q522 18 623 42L619 84L439 91Z')+brim+stamp(564,58,.81);break;
 case 7:
  a=path('M376 161Q268 246 248 163Q308 174 372 122Q270 143 257 51Q329 107 392 111Z')+path('M361 147Q424 -14 594 55L662 120Q500 90 361 175Z')+line('M383 131Q480 32 625 95',ice,10)+disc(379,147,31,paint)+stamp(500,88,.78);break;
 case 8:{
  const horn=path('M0 0Q-118 -19 -90 -128Q-54 -38 21 -70Z',metal,'#783c13')+line('M-34 -37Q-72 -41 -76 -81');
  a=ear(405,110,1,horn)+ear(645,103,-1,horn)+path('M387 105Q506 -98 665 97Z')+brim+stamp(540,89,.98);break}
 case 9:
  a=path('M405 197L363 75Q345 -19 466 -7L470 31Q387 18 407 76L448 176Z')+path('M431 -14L483 -14L481 38L429 37Z',accent)+line('M409 145L381 67Q375 9 426 9')+band+gem(415,165,32)+stamp(416,165,.55);break;
 case 10:
  a=path('M398 110Q403 -32 478 -3L526 14L581 -6Q646 -20 659 111Z')+path('M416 51Q516 79 638 49L646 86L423 97Z',ink)+path('M300 63Q503 122 758 57Q732 151 579 119Q461 109 380 147Q315 135 300 63Z')+line('M316 75Q513 129 744 69')+stamp(538,77,.81);break;
 case 11:{
  const wing=path('M0 5C-113 -182 -192 -5 -96 25C-168 96 -53 136 0 17Z')+disc(-81,-15,22,accent,ice)+disc(-62,56,14,metal);
  a=ear(312,175,1,wing)+ear(312,175,-1,wing)+gem(312,183,34)+stamp(312,183,.55);break}
 case 12:
  a=path('M421 121L404 76C293 56 356 -49 450 -16Q514 -81 587 -11C696 -54 718 55 648 72L642 117Z','#fffaf6','#687999')+line('M456 29L469 89M535 37L528 85M608 27L587 81','#c1d9e9',10)+band+stamp(550,109,.72);break;
 case 13:
  a=line('M363 198C315 -19 636 -48 675 144',ink,44)+line('M363 198C315 -19 636 -48 675 144',paint,28)+disc(366,198,74,ink)+disc(367,195,58,paint)+disc(367,195,42,accent,ice)+stamp(368,195,.84);break;
 case 14:
  a=path('M484 53C347 -10 390 -67 553 -16Q682 27 676 69Q602 27 518 80Z')+path('M362 160Q345 19 532 33Q631 32 692 110L479 133L445 228L370 213Z',ink,'#102342')+line('M384 124Q477 45 655 86',paint,31)+line('M384 110Q501 40 657 77',metal)+stamp(421,162,1.1);break;
 case 15:
  a=band+[442,594].map(x=>disc(x,58,56,paint)+disc(x,54,39,ice)+disc(x+9,57,25,ink)+disc(x+16,46,9,'white','none')).join('')+stamp(523,98,.69);break;
 case 16:
  a=path('M394 94Q468 -70 618 -32Q488 -3 667 112Z')+line('M422 69Q473 7 534 -15')+brim+stamp(525,45,.94)+disc(618,-32,19,metal);break;
 case 17:
  a=path('M353 175Q304 4 497 -3Q658 -11 708 124L676 146Q437 95 454 234L369 266Z')+line('M401 116Q483 12 584 43',ice,28)+line('M398 140Q529 69 659 103',ink,20)+stamp(401,194,1);break;
 case 18:
  a=path('M351 142Q388 18 485 13Q622 9 713 109L650 126L483 103L412 180Z',ink)+brim+path('M535 70Q433 52 388 -33Q411 95 538 111Q665 82 683 -33Q640 37 535 70Z',metal,'#743411')+stamp(533,87,1.2);break;
 case 19:{
  const ant=line('M0 0L-42 -62L-29 -130M-42 -62L-91 -78L-106 -114M-28 -29L-75 -29L-122 -57',paint,25)+disc(-84,-81,16,accent)+disc(-28,-119,15,ice);
  a=ear(433,116,1,ant)+ear(600,105,-1,ant)+band+stamp(514,102,.72);break}
 case 20:
  a=[-60,-30,0,30,60].map(r=>group('rotate('+r+' 536 108)',path('M536 106Q460 -19 536 -16Q602 -14 536 106Z')+line('M537 71L537 15'))).join('')+band+stamp(537,108,.95);break;
 case 21:
  a=path('M155 255L153 148L233 161L220 36L316 108L354 -12L398 89L503 35L478 138Q264 162 155 255Z')+line('M188 194L182 172L257 187L253 100L313 143L360 64',metal,11)+stamp(337,125,1.2);break;
 case 22:
  a=path('M342 204L286 139L338 40L398 60L444 -11L512 83L601 47L590 106Z')+line('M310 128L355 160M357 70L377 136M443 19L454 107',ice,12)+band+stamp(424,131,1.03);break;
 case 23:
  a=group('rotate(-10 508 75)','<ellipse cx="508" cy="69" rx="190" ry="47" fill="none" stroke="'+paint+'" stroke-width="24"/>'+disc(365,38,44,metal)+stamp(645,105,1.27)+disc(438,19,18,accent)+disc(550,19,13,ice));break;
 }
 // Each collection has its own secondary detail, in addition to its cut, dye and emblem.
 if(variant===1)a+=group('translate(162 300) rotate(24)',path('M0 0Q-97 -32 -93 5L-65 25L-82 65L7 29Z')+gem(0,14,21));
 if(variant===2)a+=line('M245 200Q262 289 204 315',metal,9)+stamp(208,314,.74);
 if(variant===3)a+=line('M220 211Q330 137 416 153',metal,9)+[250,297,344].map((x,i)=>gem(x,[200,177,163][i],13)).join('');
 return '<span class="costume"><svg viewBox="0 0 840 430" aria-hidden="true"><defs>'+defs+'</defs>'+a+'</svg></span>';
}
const api={poses,entries,gear,add,shelf,mark,costume,migrate};
if(root)root.PathleWardrobe=api;else module.exports=api;
})(typeof window==='undefined'?null:window);
