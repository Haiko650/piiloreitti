/* Pathle · Coral Coast, first fifty dives. Authored maps, no runtime RNG.
 * The optimum is verified independently by the move solver in CI.
 * The stable 3.2 IDs, legacy score ledger and pearl counts stay compatible. */
(function(root){
'use strict';
const cards=[
 /*  1 */ ["First Light",9,"","....x ..#.o .#... .#.#. .o... s..#."],
 /*  2 */ ["Two Coves",12,"","x..#. .#.o. .##.. ...s# .o#.. ....#"],
 /*  3 */ ["The Narrows",10,"","..... .#.#. .o.#. .#.o. .#... s...x"],
 /*  4 */ ["Pearl Fork",11,"","...#x .o... .#... ..#.. .o.s. .#..."],
 /*  5 */ ["Catch a Wave",10,"1","...x. .##.. ..#.o ...^. ..##. .o.#. s..#."],
 /*  6 */ ["Sail West",14,"1","x.#.. ..#o. ..... #.... ..#^. .o..# ..#s."],
 /*  7 */ ["Cloudbreak",14,"1","....#x .ov.#. .#...o ...#.. .#.... .o..#. s.#..."],
 /*  8 */ ["Spiral Bay",16,"","x..#.. ....o. ...#.. .o.... .#.... ...o.. ..s##."],
 /*  9 */ ["Return Tide",16,"1","..#..x .#..#. .o..o. ...#.. ...#.. ..#.o^ s...#."],
 /* 10 */ ["Pearl Crest",16,"2","..#..x .o#... ....#o #..##. .^o... ...##. ...... s..#.."],
 /* 11 */ ["Harbour Bend",17,"2","x..#.. .#.... ..#..o ..<o#. ..#... ....#. ....o. s.##.."],
 /* 12 */ ["Sand Dollar",19,"","..o..# .##... ...#o. .#.... x..#.. ##.... ..o.#. ....s."],
 /* 13 */ ["Racing Foam",20,"2","...o#. ..#..x #....# ..#..o .#.... ....#. o...<. .#...s"],
 /* 14 */ ["The Brass Key",20,"gate","..#.gx .o..## .#..o. ....#. .##... ..#.k. .o.... s..#.."],
 /* 15 */ ["Keyhole Cove",19,"gate","xg.... ##.#o. ..#... .o..#. .##... ...##. .k..o. .#..s."],
 /* 16 */ ["Crosswind",14,"2","..#.ox .o..#. .....o #.#... ...#.. .^.#.. ...##. s#...."],
 /* 17 */ ["Keeper's Reef",16,"","....#x ..o... .o.... ..#.#. ....o. ..#o.. ...... ..s#.."],
 /* 18 */ ["Turtle Taxi",20,"1T",".o.#..x ...#.#. .#...o. ..#.#.. ..#..o^ o...#.. .....#. s.#...."],
 /* 19 */ ["Shell Slalom",20,"2T","x..#... .#...o. ..##.#. .o..^#. .#.##.. .#.o.#. ......o .#...s."],
 /* 20 */ ["Jade Passage",23,"2T gate","..o..gx .##.#.# ...^.o. .#..##. .o...k. ..#.... #.....o s..#..."],
 /* 21 */ ["Quiet Lagoon",22,"","...#... .#o..#x ..#..#. #...... ....o.# .o.##.. .#...o. ..s#..."],
 /* 22 */ ["Claw Crossing",24,"C","..o...x .#...#. ...1..o .#.2.#. .o.3... .#..##. ..#..o. ....#.. .#s...."],
 /* 23 */ ["Rockpool Run",25,"C","x..#.o. .#...#. ...#... #..o##. ..#.... .o123.. ...#.#. #....o. ...#.s."],
 /* 24 */ ["Key Lagoon",24,"gate","xg..#.. ##..o.. ..o.... .##..#. ....k.. .o..##. .#..... .#..o.. s..#..."],
 /* 25 */ ["Sapphire Bend",20,"2T","o..#..x .#...#. ...##.o ...o>.. .#..... ..#..#. .o..#.. ....... s...##."],
 /* 26 */ ["Jetstream",25,"3","x...#.o .##.#.. ..o.... .#..##. ..#..o. .#..#.. ..##... .o...#. ....<.. ...#.s."],
 /* 27 */ ["Open Water",26,"3T","....#.x o#..#.. .#.o..# ..#>... #.....o ..##... .o.#.#. ..o..#. ....... s..##.."],
 /* 28 */ ["The Mooring",28,"gate","xg..#.. ##.o... ....##o .#.##.. .o...#. .##.... ...k..o #..##.. .o..#.. ...s#.."],
 /* 29 */ ["Driftwood",24,"C","..#...x .o..#.. .#.o.#. ..##.o. 123.... o.#..#. .##.#.. ...#... #..o.#. .s....."],
 /* 30 */ ["Ember Strait",28,"3 C",".o.#..x .#...#. .#.o.#o ....... #..123. .o#..#. ..##..^ .#..#.o ....... s..##.."],
 /* 31 */ ["Jelly Drift",29,"J","x..#.o.. .#...#.. ..##..#. .o..1... #.#.2#.o ....3#.. #..##..# ..#.o.#. .##..... ...#..#. .....#.s"],
 /* 32 */ ["Lagoon Lock",31,"gate","..o...gx .##..#.# ....#..o .#...... ..o..... ..#...k. ........ ##..##.. .o.#..#. .#...#.. s..##..."],
 /* 33 */ ["Sea Glass",26,"J","...#o..x .#...#.. ..o.#..# .#..#..o .##..#.. ...123.. .#.#.##. ..o#...# #..#.#.. .#...... ...s##.."],
 /* 34 */ ["Sidewinder",29,"3T","x..#...< .##..#.o ...o.#.. .#..##.. .#....#. ..##.##. .o..#..o ..#..#.. #....... .......# ..##..s."],
 /* 35 */ ["Jelly Lane",34,"2 J","o....#.. .123.##. ......#. ..#s.#.. .#...#o. ..##.... .o..#.#. ..#...#. #..^..o. ....##.. x.#...#."],
 /* 36 */ ["Star Pools",30,"C","..#.o..x .##.##.. .o...#.. ..##..#. #..123.. ...#..#. .#..#..o ..##..#. #....##. .o.#.... ...#..#. s#..#..."],
 /* 37 */ ["Ruby Key",33,"2 gate","xg....o. ##.#.#.. ..o.^... ..#..#.. .o.....k ..#..... .#...#.o ..#..#.. ...#..#. ..o..... .#...... ..#.s..."],
 /* 38 */ ["Undertow",33,"3T J","..o..#.x .#.#.#.. ....##.o ..ov...# ..#..1.. #....2#. o.#..3.. ..#.#..o .#..##.. ..##.... ......#. s..#...."],
 /* 39 */ ["Moonlit Bay",35,"J","x...#.o. .##.#... ..#..#.. .o...#.o .#.#1... ....2.#. .##.3#.. ...o..#. .##.#... #...##o. ..#...#. ..s.#..."],
 /* 40 */ ["Violet Watch",36,"J gate","..o3..gx .##2..## ...1...o .o#.##.. ..#....# #.....o. ..#..... .##...#. ..#...k. .o...... .#.#..#. s....#.."],
 /* 41 */ ["Coral Labyrinth",33,"","...o.#..x .#.#.#.#. o#...#... ..##..##. #...#.... ..#.#.##o ..#...#.. .##.##... ...#...#. .o...#... .#.#.#.## ..s..#..."],
 /* 42 */ ["Red Current",31,"3 C","x..#.vo.. .#..#..#. ..#.#...o .o#3..##. ..#2#.... .#.1..... ...##.##. #...#..o. .##...#.. ....##... .#....... ..#..#.s."],
 /* 43 */ ["Compass Rock",32,"gate","xg..#.o.. ##..#..#. ...o...#. .#.##...# ...#..#.o .##...#.. ..#...##. ..k...... .#..#..#. ..#o..... ....#..#. .s....#.."],
 /* 44 */ ["Blue Crossing",33,"2T J","..#...#.x .o..#.#.. ..##...#. .>....#.. .#.321..o ..#...... .#..#.... ...#.##.. ...#...#o .o..#.... ........# s...#.###"],
 /* 45 */ ["The Crown",39,"2T C gate","..o..#.gx .##....## ...#..#o. ^o.3..... ..#2..... ...1...#. #.#...... ..#.#..k. ..o.#..#. ..#...#.. ......... s...##..."],
 /* 46 */ ["Starboard",38,"3","o....#..x ..##..#.. #..o#.#.. .#....##. .###....o ....#.#.. .#..#..#. .#.##.#.. ..#....o. .#..#.#.. .>.....## s..#.#..."],
 /* 47 */ ["Satellite",35,"3T J","x..#..o.. .##..#.#. ...#123.. .o#.#..o. .#....<#. ......... #.#...##. ......... .o....#.. .#.#..#.o ..#...... #........ ..#..#..s"],
 /* 48 */ ["Meteor Gate",39,"J gate","..o....gx .#..##.## ..#.#.o.. o..3..#.. ..#2##.#. .#.1..... .......#o .#.##.... ...#..#k. .#..#.... ..o.#..#. #.#...#.. .s..#...."],
 /* 49 */ ["Final Orbit",37,"3 C","..ov.#..x .##.##.#. o...#..#. .#....#.o .#..#.... #....123. ..##...#. .o..#.#.. #...#..o. ..#..#... .#..#...# ......... s...##.#."],
 /* 50 */ ["Moonbound",41,"3T J gate","...o...gx .##.#.### o.#.#..o. ...#..#.. .#...##.# ...<1...o .#..2.... ..#.3.#k. #..#...#. .o...##.. ..##....# ......#.. s..#...#."]
];
// Each chart is fixed. s = start, x = exit, o = pearl, # = reef,
// k/g = key and gate. A digit lane patrols 1 → 2 → 3 → 2, one step per move.
// An arrow carries the fin the stated number of EXTRA tiles.
function chart(n,[name,opt,flags,layout]){
 const rows=layout.split(' '),width=rows[0].length,height=rows.length,s=rows.join('');
 const where=c=>s.indexOf(c),all=c=>Array.from(s,(t,i)=>t===c?i:-1).filter(i=>i>=0);
 const b={width,height,start:where('s'),goal:where('x'),blocked:all('#'),treasures:all('o'),revision:33};
 if(where('g')>=0)Object.assign(b,{gate:where('g'),key:where('k')});
 if(where('1')>=0)Object.assign(b,{animal:flags.includes('J')?'jelly':'crab',patrol:[where('1'),where('2'),where('3'),where('2')]});
 const flow=s.search(/[<>^v]/);
 if(flow>=0){
  const step={'>':1,'<':-1,'^':-width,'v':width}[s[flow]];
  Object.assign(b,{flow,to:flow+Number(flags[0])*step,turtle:flags.includes('T')});
 }
 return {n,name,opt,b};
}
const charts=cards.map((v,i)=>chart(i+1,v));
// These five IDs follow the daily closet. Never insert into the old wardrobe.
const pins=[
 ['Pearl Crest','Ride the double current.'],
 ['Jade Voyager','Take the turtle. Find the key.'],
 ['Ember Claw','Ride the jets. Dodge the crab.'],
 ['Violet Bell','Dodge the jelly. Find the key.'],
 ['Moon Chaser','Turtle, jelly and a key!']
].map(([title,hint],i)=>({id:156+i,title,hint,goal:10*(i+1),slot:i}));
const pinFor=n=>n>0&&n<=50&&n%10===0?pins[n/10-1]:undefined;
const pin=id=>Number.isInteger(id)?pins[id-156]:undefined;
function load(n,base){
 const row=charts[n-1];
 if(!row)return;
 const {name,opt,b}=row;
 return {name,opt,b:{id:base.id,environment:base.environment,engineVersion:base.engineVersion,...b},pin:pinFor(n)};
}
// The classic browser build reads the original campaign table. Store an
// equivalent grade in its units and the actual new route length separately.
// This avoids minting second payments or interpreting 9 as a record under 19.
function legacyScore(grade,oldOpt,grades){
 const t=grades.getThresholds(oldOpt);
 if(grade.fins===3)return oldOpt;
 if(grade.fins===2)return t.goldMaxMoves+1;
 return t.silverMaxMoves+1;
}
const api={load,pins,pin,pinFor,legacyScore};
if(root)root.PathleCoast=api;else module.exports=api;
})(typeof window==='undefined'?null:window);
