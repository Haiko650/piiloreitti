/* Hand-drawn nautical insignia and board symbols. */
(()=>{
'use strict';
const shapes=[
'M32 58C0 51 3 8 33 7C61 6 65 48 38 51C9 55 6 18 32 16C52 14 53 44 34 43C15 41 22 22 33 24C41 24 41 35 33 35L33 31C29 32 32 39 38 35C47 27 33 16 25 28C16 50 54 46 48 24C39 0 2 22 20 45Z',
'M6 49Q8 8 33 9Q56 8 58 49L45 49Q45 21 32 23Q18 22 19 49ZM4 55H60M26 37L32 44L38 37',
'M31 54Q-7 32 10 21Q11 10 22 13Q32 0 42 13Q54 11 54 21Q72 32 34 54ZM32 48V14M27 48L14 23M37 48L50 23M21 57H43',
'M29 41A13 13 0 1 1 3 41A13 13 0 1 1 29 41ZM61 23A13 13 0 1 1 35 23A13 13 0 1 1 61 23ZM25 20L30 10M36 49L44 55M11 20L6 15',
'M6 8H34L24 25L33 31L14 55H6ZM43 8H58V55H25L44 32L35 25Z',
'M4 23Q13 11 22 20T40 20T60 20V30Q51 22 42 30T22 30T4 30ZM4 42Q13 33 22 42T40 42T60 42V52Q51 44 42 52T22 52T4 52Z',
'M8 32C7 0 57 0 56 32Q50 42 43 33Q32 42 22 33Q15 42 8 32ZM17 36Q10 43 17 51M26 38Q21 43 26 56M36 38Q42 45 36 53M46 37Q53 45 46 51',
'M32 20A7 7 0 1 1 32.1 20M28 20H36V47Q46 44 49 36L44 37L54 25L60 42L55 39Q50 52 32 59Q14 52 9 39L4 42L10 25L20 37L15 36Q18 44 28 47ZM19 25H45',
'M8 54V35C6 3 58 3 56 35V54H44V36Q32 13 20 36V54ZM11 21L5 12M43 14L47 5M48 22L57 13',
'M12 56H52L46 25H18ZM10 25L32 5L54 25ZM27 56V39Q32 28 37 39V56M18 29H46',
'M10 29L21 36L25 5L42 18L36 38L53 24L60 38L39 57H22ZM27 10L32 49M18 33L26 48M54 31L39 48',
'M21 55L27 27H37L43 55ZM32 28L7 18L15 6ZM32 28L42 3L54 10ZM32 28L57 38L48 49ZM32 28L9 47L5 34Z',
'M32 24Q17 0 32 4Q48 0 41 24Q69 12 57 34Q64 51 40 42Q37 68 22 55Q13 51 23 40Q-3 44 8 27Q4 10 32 24ZM25 32A7 7 0 1 0 39 32A7 7 0 1 0 25 32Z',
'M43 6Q14 33 52 48C29 74 1 43 12 21Q21 3 43 6ZM44 20L49 10L54 20L60 23L52 26L49 34L45 26L38 23Z',
'M4 27Q32 9 60 27V49H49Q32 12 15 49H4ZM8 24V11M56 24V11M4 55H60M18 34V19M45 34V19',
'M8 52H56L49 42H15ZM17 41V27H46V41ZM9 26L32 6L55 26ZM24 26V42M39 26V42',
'M32 4L40 23L61 25L45 38L50 59L32 48L14 59L19 38L3 25L24 23Z',
'M19 18Q30 10 44 18L52 10Q64 14 52 24L48 28L50 42L58 52L48 56L42 48Q30 54 22 48L12 56L7 49L14 40L16 26L4 20L9 11ZM27 16Q22 2 32 4Q42 2 37 16ZM22 29L32 22L42 29L39 41L25 41Z',
'M7 22L18 9H46L57 22L32 56ZM7 22H57M18 9L25 22L32 56L39 22L46 9',
'M18 56L24 24H40L46 56ZM22 21V12L32 4L42 12V21ZM3 12L19 16L3 20ZM61 12L45 16L61 20ZM24 36H42',
'M31 54C36 32 0 48 4 11Q28 10 32 24Q46 9 60 11Q53 39 42 36Q34 43 38 54Z',
'M6 55L25 26H39L58 55ZM28 25Q10 15 24 10M38 20Q51 13 45 5M33 14L33 6M22 30L29 37L35 33L44 40',
'M5 19L20 29L32 6L44 29L59 19L51 48H13ZM13 55H51',
'M47 7L51 16L61 18L54 25L56 35L47 30L37 35L40 25L33 18L43 16ZM7 46Q18 24 33 24Q20 30 7 46M9 55Q23 36 35 36L28 42ZM21 58L39 42',
'M28 45L21 49L18 39L25 30C23 12 32 4 32 4Q44 13 39 30L46 39L43 49L35 45ZM27 18A5 5 0 1 0 37 18A5 5 0 1 0 27 18ZM26 51L32 61L38 51'
];
const palette=['#12e6fe','#3489ff','#fd81cf','#ff7ba6','#ffab58','#12e0ba','#d08afe','#ffc853'];
const lens='M5 22Q14 16 29 23L35 23Q49 16 59 22L55 37Q38 51 34 28H30Q22 53 9 38Z';
const clothes=[lens,lens,'M9 33Q-5 15 13 12Q33 1 50 12Q67 17 54 33L48 40H14ZM12 38Q32 31 52 38Q30 55 12 38Z','M7 29Q23 7 44 19L52 28Q63 30 61 35L38 33L6 36Z',shapes[22],'M5 26A27 8 0 1 1 59 26A27 8 0 1 1 5 26ZM32 7V17M6 9L12 17M53 16L59 8','M6 26L17 19Q28 29 57 20L53 34Q34 46 12 35ZM28 38L20 55L6 52L15 36','M6 35C5 0 59 0 58 35L52 46H43C67 6 -4 6 21 46H12ZM13 47H51V54H13Z'];
const wake=['#ffe648','#40ffe8','#ff78e4','#aff73b','#f4faff','#bca1ff'];
const sky=['#ffbe31','#bf67ff','#ffd356','#ff6d74','#ffc83d','#fff897','#e95678','#a7faff'];
function badge(i){
 if(i===0)return '<svg class="token whirl" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="url(#vortex)" stroke="#044878" stroke-width="1.5"/><g fill="#e1ffff">'+[0,120,240].map(a=>'<path transform="rotate('+a+' 32 32)" d="M5 38C-1 13 32 -7 54 12C40 6 16 14 21 32Q24 40 33 37C23 46 12 32 15 24Q7 35 15 48Z"/>').join('')+'</g><g fill="white"><circle cx="50" cy="12" r="3"/><circle cx="14" cy="52" r="2"/><circle cx="9" cy="47" r="2"/><circle cx="60" cy="25" r="2"/></g></svg>';
 let path=i<25?shapes[i]:i<33?clothes[i-25]:i<39?shapes[5]:shapes[[2,10,16,24][i-39]];
 let color=i<25?palette[i%8]:i<33?sky[i-25]:i<39?wake[i-33]:sun();
 return '<svg aria-hidden="true" viewBox="0 0 64 64" class="token" style="color:'+color+'"><path fill="currentColor" stroke="#003961" stroke-width="5" stroke-linejoin="round" d="'+path+'"/><path fill="url(#depth)" stroke="#fff9cd" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" d="'+path+'"/></svg>'
}
function sun(){return '#ffcd49'}
// Match the mascot's native 840 x 430 viewBox. Accessories share its aspect
// ratio and centre point, even when the layout letterboxes the image.
let serial=0;
function goggles(id){
 if(!Number.isInteger(id)||id<42||id>49)return '';
 const name='kit'+(++serial),url='url(#'+name;
 const fill=url+'A)',metal=url+'B)',glass=url+'C)';
 const colours=[
  ['#fff8a0','#ffd338','#e88100','#914211'],
  ['#f4e3ff','#ce8cff','#823ee2','#582192'],
  ['#ffffff','#e3ffff','#8ed8eb','#376bb7'],
  ['#ffcc68','#ff7b32','#f93842','#a71045'],
  ['#fff9b7','#ffe465','#ffa014','#c25404'],
  ['#ffffed','#ffff99','#ffb627','#de8520'],
  ['#ffe483','#ff6043','#d72446','#7c1554'],
  ['#ecffff','#74f5ff','#1a9bdd','#184485']
 ][id-42];
 const grad=(key,values)=>'<linearGradient id="'+name+key+'" x1="0" x2=".15" y1="0" y2="1">'+values.map((c,i)=>'<stop offset="'+i/(values.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
 const defs=grad('A',colours)+grad('B',['#fffec7','#ffd23b','#de7506','#77330b'])+'<radialGradient id="'+name+'C" cx=".28" cy=".2" r=".8"><stop stop-color="#f0ffff" stop-opacity=".38"/><stop offset=".68" stop-color="#56e6ff" stop-opacity=".03"/><stop offset="1" stop-color="#228edd" stop-opacity=".42"/></radialGradient>';
 let art='';
 if(id<44){
  art=`<path fill="${fill}" stroke="${colours[3]}" stroke-width="4" fill-rule="evenodd" d="M418 173Q417 149 518 133Q521 124 548 126Q598 125 655 154Q668 159 680 153Q734 143 773 165L770 197L764 201Q757 258 720 250L720 236Q738 241 743 195Q745 168 697 168Q678 168 690 214L676 210Q670 176 664 179Q655 177 647 207Q624 244 567 231Q525 225 524 164Q489 162 418 177Z M545 160Q542 204 569 215Q623 232 640 174Q646 162 622 155Q548 131 545 160Z"/>
   <path d="M424 165Q438 150 512 139M529 135Q571 122 651 156Q666 162 683 157Q729 147 767 167M536 192Q548 235 602 224M731 244Q754 243 758 194" fill="none" stroke="#fffacc" stroke-width="4" stroke-linecap="round"/>
   <path d="M518 134L517 157" stroke="${colours[3]}" stroke-width="5"/><g fill="#fff" stroke="${colours[3]}" stroke-width="2"><circle cx="536" cy="144" r="6"/><circle cx="761" cy="178" r="4"/></g>
   <path d="M561 151Q591 146 618 160L564 206Q548 197 548 166ZM701 168L724 174L690 202L688 183Z" fill="#fffffd" opacity=".095"/>`;
 }else if(id===44){
  art=`<g transform="rotate(8 549 90)"><path fill="${fill}" stroke="#064173" stroke-width="6" d="M441 106Q306 26 510 9Q746 2 628 98L609 119H448Z"/>
  <path fill="#07326d" d="M434 89Q518 60 634 80L631 108Q533 94 451 120Z"/><path fill="${metal}" d="M442 104Q516 73 634 92L630 102Q541 86 447 115Z"/>
  <path fill="#082657" stroke="#256093" stroke-width="5" d="M477 114Q581 83 630 102Q743 132 619 128Q563 113 477 114Z"/>
  <circle cx="562" cy="68" r="33" fill="${metal}"/><circle cx="562" cy="68" r="25" fill="#092a5a"/><path d="M562 56V84M546 69Q562 96 578 69M553 66H571" fill="none" stroke="#ffd657" stroke-width="6"/><circle cx="562" cy="55" r="5" stroke="#ffe075" stroke-width="4" fill="none"/></g>`;
 }else if(id===45){
  art=`<path fill="${fill}" stroke="#982242" stroke-width="4" d="M341 174Q482 23 642 105L638 129Q510 89 344 191Z"/><path fill="${fill}" stroke="#a4203e" stroke-width="5" d="M504 123Q603 95 727 118Q785 134 692 145Q620 118 504 123Z"/>
   <path stroke="#fff693" stroke-width="5" fill="none" d="M354 170Q443 86 544 88M545 116L708 119"/>`;
 }else if(id===46){
  art=`<g transform="rotate(8 535 92)"><path stroke="#994414" stroke-width="6" fill="${fill}" d="M426 114L393 20L483 62L529 -5L578 57L660 7L635 105Q546 83 426 114Z"/>
   <path d="M429 102Q527 67 638 93" fill="none" stroke="#fff5a8" stroke-width="9"/>
   <g fill="${metal}" stroke="#a56618" stroke-width="4"><circle cx="392" cy="20" r="13"/><circle cx="529" cy="3" r="14"/><circle cx="659" cy="7" r="13"/></g>
   <path fill="#fb4071" stroke="#ffffc2" stroke-width="6" d="M532 28L554 54L532 79L509 54Z"/><path d="M521 51L532 39" stroke="white" stroke-width="6"/></g>`;
 }else if(id===47){
  art=`<g transform="rotate(8 546 30)"><ellipse cx="546" cy="32" rx="143" ry="27" stroke="#fff374" stroke-width="36" opacity=".2" fill="none"/><ellipse cx="546" cy="32" rx="143" ry="27" stroke="${fill}" stroke-width="19" fill="none"/><ellipse cx="546" cy="29" rx="144" ry="26" stroke="#fff" stroke-width="4" fill="none"/><path d="M665 12L675 -23L683 11L718 21L684 29L674 65L665 29L632 21Z" fill="#fff9ad"/></g>`;
 }else if(id===48){
  art=`<path d="M435 111Q405 190 459 304Q484 349 575 401L499 407Q427 378 409 334L438 295Q431 276 393 270Q370 219 392 138Z" fill="${fill}" stroke="#931636" stroke-width="5"/>
   <path d="M426 129Q399 190 440 280M477 349L530 388" fill="none" stroke="#ffe298" stroke-width="8"/>
   <path d="M411 207Q297 165 274 198L307 213L280 242Q334 232 407 242Z" fill="${fill}"/><circle cx="405" cy="223" r="26" fill="${metal}"/><circle cx="405" cy="223" r="16" fill="#f6403d"/>`;
 }else{
  art=`<path d="M417 98Q486 12 597 21C874 40 847 394 582 419Q540 423 500 401Q336 275 417 98Z" fill="${glass}" stroke="#14549f" stroke-width="12"/>
   <path d="M413 100Q486 12 597 21C874 40 847 394 582 419Q540 423 500 401Q336 275 413 100Z" fill="none" stroke="#affaff" stroke-width="8"/>
   <path d="M471 60Q506 32 562 36M744 106Q769 139 773 169" fill="none" stroke="white" stroke-width="17" opacity=".74" stroke-linecap="round"/>
   <circle cx="396" cy="220" r="65" fill="${fill}" stroke="#0f477c" stroke-width="10"/><circle cx="396" cy="220" r="47" fill="#003367"/><circle cx="396" cy="220" r="34" fill="${metal}"/><path d="M366 201Q396 175 424 202" fill="none" stroke="white" stroke-width="8"/>`;
 }
 return '<span class="costume"><svg viewBox="0 0 840 430" aria-hidden="true"><defs>'+defs+'</defs>'+art+'</svg></span>';
}
function specials(b,cells,g,s,geo){
 if(b.type==null)return;
 function draw(j,k,off=false){
  const c=cells[j];c.classList.add('special');
  const str=off?'':badge(k);
  if(c.dataset.stamp!==String(off?-1:k)){c.innerHTML=str;c.dataset.stamp=String(off?-1:k)}
  c.classList.toggle('spent',off);
 }
 if(b.portals)for(const j of b.portals)draw(j,0);
 if(b.dive!=null)draw(b.dive,1,s.spent);
 if(b.fragile!=null)draw(b.fragile,4,s.spent);
 if(b.clam!=null){
  const c=cells[b.clam];c.classList.add('shell');
  const [x,y]=geo.xy(b.mouth),[u,v]=geo.xy(b.clam);
  c.style.setProperty('--direction',Math.atan2(v-y,u-x)+'rad')
 }
 if(b.twins)for(const j of b.twins)cells[j].classList.add('twin');
 if(b.tide!=null){
  draw(b.tide,5);const c=cells[b.tide];c.classList.toggle('closed',!g.tideOpen(s));c.classList.add('tidal')
 }
 if(b.jelly){
  for(const j of new Set(b.jelly)){draw(j,6,j!==g.jelly(s));cells[j].classList.remove('spent');cells[j].classList.toggle('avoid',j===g.jelly(s,1))}
 }
 if(b.anchor!=null){
  const done=!!(s.mask&g.key);draw(b.anchor,7,done);cells[b.anchor].classList.remove('spent');
  cells[b.flow].classList.toggle('braked',done)
 }
}
// The coral port trader catches the pearl, then throws a coin into the ticket fund.
const merchant=`<svg class="buyer" viewBox="0 0 110 66" aria-hidden="true">
 <defs><linearGradient id="crab-shell" x2="0" y2="100%"><stop stop-color="#ffbf51"/><stop offset=".48" stop-color="#ff6c38"/><stop offset="1" stop-color="#c92952"/></linearGradient></defs>
 <g fill="url(#crab-shell)" stroke="#652441" stroke-width="2.4" stroke-linejoin="round">
 <path d="M37 40Q9 37 8 55Q17 46 37 50M39 47Q19 50 22 62L45 51M75 41Q99 36 102 55Q94 46 72 51M72 46Q92 51 86 63L66 50"/>
 <path d="M32 36Q21 39 15 34Q-3 28 7 11L17 23L23 10Q32 24 22 30L36 31ZM78 36Q90 39 96 34Q113 28 103 11L93 23L87 10Q78 24 88 30L74 31Z"/>
 <path d="M26 39Q27 19 55 18Q82 19 84 39Q82 57 55 57Q27 57 26 39Z"/>
 <g fill="#fff"><circle cx="43" cy="21" r="10"/><circle cx="67" cy="21" r="10"/></g>
 <path fill="#154667" d="M34 10L32 3Q55 0 78 3L76 10Q57 14 34 10Z"/>
 <path fill="#ffda5c" d="M39 10H72Q66 19 39 10Z"/>
 </g><g fill="#132449"><circle cx="41" cy="22" r="5"/><circle cx="65" cy="22" r="5"/><path d="M43 36Q55 40 67 36Q55 55 43 36"/></g>
 <g fill="#fff"><circle cx="42" cy="20" r="1.7"/><circle cx="66" cy="20" r="1.7"/><path d="M46 37Q55 39 64 37Q55 43 46 37"/></g></svg>`;
window.ReefArt={badge,goggles,wake,specials,merchant};
})();
