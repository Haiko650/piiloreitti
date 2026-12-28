/* Pathle · Every challenge has its own local state. UI, hints and stored inputs
 * use the same one-step transition, including jumps and missed pearl pairs. */
(function(root){
'use strict';
const names=['Whirlpool','Deep dive','Clam shell','Twin pearls','Thin reef','Turning tide','Jelly watch','Anchor bay'];
const guide=[
 'Swim into a spiral to emerge at its twin.',
 'Enter the blue arch to dive under it once.',
 'Follow the arrow into the shell to take its pearl.',
 'Pick up the two pink pearls on consecutive moves.',
 'The cracked reef breaks behind you. Collect nearby pearls first.',
 'Cross the tide when the next step shows a tick. Move to change the tide.',
 'Avoid the jellyfish and its next spot. It moves when you do.',
 'Take the anchor to stop the current pushing you back.'
];
const layouts=[
 ['..O..','.#.##','..#..','#####','.O..P','...#X'],
 ['....P','.#.#.','..D..','....#','..#..','...PX'],
 ['....P','.###.','..C..','...#.','....#','....X'],
 ['....P','...#.','.AB..','..##.','.#...','....X'],
 ['....P','.#...','##F##','.#...','....P','..#.X'],
 ['...P.','...#.','##T##','...P.','.#...','..#.X'],
 ['....P','..#..','#...#','..#..','....P','.#..X'],
 ['....P','.....','##W##','....P','.....','.#..X']
];
function build(index){
 if(!Number.isInteger(index)||index<1||index>40)throw Error('Unknown expedition');
 const type=(index-1)%8,k=Math.floor((index-1)/8),rows=layouts[type];
 const w=5,h=6;
 const xy=(x,y)=>(k&1?4-x:x)+w*(k&2?5-y:y);
 const b={id:'strait-'+index,width:w,height:h,start:xy(0,0),blocked:[],treasures:[],type,round:k};
 const portals=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const n=xy(x,y),c=rows[y][x];
  if(c==='#')b.blocked.push(n);
  if('PCAB'.includes(c))b.treasures.push(n);
  if(c==='X')b.goal=n;
  if(c==='O')portals.push(n);
  if(c==='D'){b.dive=n;for(const col of [0,1,3,4])b.blocked.push(xy(col,2))}
  if(c==='C'){b.clam=n;b.mouth=xy(1,2)}
  if(c==='A')b.twins=[n,xy(x+1,y)];
  if(c==='F')b.fragile=n;
  if(c==='T')b.tide=n;
  if(c==='W'){b.flow=n;b.to=xy(2,1);b.anchor=xy(0,1)}
 }
 if(type===0)b.portals=portals;
 if(type===6)b.jelly=[[1,1],[1,2],[2,2],[3,2],[3,1],[3,2],[2,2],[1,2]].map(p=>xy(...p));
 // Different collections, obstacles and paths within a family.
 if(k){
  const special=[b.start,b.goal,...b.blocked,...b.treasures,...portals,b.mouth,b.dive,b.fragile,b.tide,b.flow,b.to,b.anchor,...b.jelly||[]];
  let pool=Array.from({length:30},(_,i)=>xy(i%5,Math.floor(i/5))).filter(i=>!special.includes(i));
  for(let i=0;i<Math.min(k,3);i++){
   const j=pool.splice((k*7+type*5+i*3)%pool.length,1)[0];b.treasures.push(j);
   if(!engine(b).route())b.treasures.pop();
  }
  for(let j=0;j<k&&pool.length;j++){
   const n=pool.splice((type+2*k)%pool.length,1)[0];b.blocked.push(n);
   if(!engine(b).route())b.blocked.pop();
  }
 }
 return b;
}
function engine(b){
 const w=b.width,n=w*b.height,rock=new Set(b.blocked),bits=new Uint16Array(n);
 const adj=Array.from({length:n},(_,i)=>[i-w,i%w?i-1:-1,i%w<w-1?i+1:-1,i+w].filter(j=>j>=0&&j<n&&!rock.has(j)));
 b.treasures.forEach((v,i)=>bits[v]=1<<i);
 const all=(1<<b.treasures.length)-1,key=b.anchor!=null?all+1:0,win=key|all;
 if(key)bits[b.anchor]=key;
 const initial={at:b.start,via:b.start,mask:0,spent:false,tick:0};
 const period=b.jelly?.length||(b.tide!=null?4:1);
 const won=s=>s.at===b.goal&&s.mask===win;
 const tideOpen=s=>(s.tick+1)%4<2;
 const twins=b.twins?bits[b.twins[0]]|bits[b.twins[1]]:0;
 const jelly=(s,i=0)=>b.jelly?.[(s.tick+i)%period];
 function advance(s,j){
  if(won(s)||!adj[s.at].includes(j))return null;
  if(j===b.fragile&&s.spent||j===b.tide&&!tideOpen(s))return null;
  if(b.jelly&&(j===jelly(s)||j===jelly(s,1)))return null;
  let at=j,spent=s.spent||s.at===b.fragile,mask=s.mask;
  if(j===b.dive){
   at=j+(j-s.at);
   if(spent||!adj[j].includes(at))return null;
   spent=true;
  }
  if(b.portals?.includes(j))at=b.portals[1-b.portals.indexOf(j)];
  if(j===b.flow&&!(mask&key))at=b.to;
  if(at===s.at)return null;
  if(twins&&(mask&twins)!==twins&&!(bits[at]&twins))mask&=~twins;
  if(at!==b.clam||s.at===b.mouth)mask|=bits[at];
  return {at,mask,via:j,spent,tick:(s.tick+1)%period};
 }
 const code=s=>((s.mask*2+Number(s.spent))*period+s.tick)*n+s.at;
 function route(origin=initial){
  const q=[origin],p=[-1],seen=new Set([code(origin)]);
  for(let i=0;i<q.length;i++){
   const s=q[i];
   if(won(s)){const r=[];for(let j=i;j;j=p[j])r.push(q[j].via);return r.reverse()}
   for(const j of adj[s.at]){const next=advance(s,j);if(!next||seen.has(code(next)))continue;seen.add(code(next));q.push(next);p.push(i)}
  }return null;
 }
 return {initial,won,route,advance,adj,all,bits,key,win,tideOpen,jelly,twins};
}
function stage(index){
 const b=build(index),route=engine(b).route();if(!route)throw Error('Unsolvable expedition '+index);
 return {mode:'strait',index,b,opt:route.length,title:names[b.type],label:'Expedition '+(b.round+1)+' / 5',region:b.type%3};
}
// A fast stroke can pass exactly through a grid vertex. Fill only a
// single missing orthogonal step, with the same rules as two separate taps.
// Never bridge a wall, skip a gate or jump over an intervening game event.
function corner(g,b,s,to,previous){
 const w=b.width,dx=to%w-s.at%w,dy=Math.floor(to/w)-Math.floor(s.at/w);
 if(to<0||to>=w*b.height||Math.abs(dx)!==1||Math.abs(dy)!==1)return -1;
 const across=s.at+dx,down=to-dx;
 const straight=previous==null?-1:s.at+(s.at-previous);
 const options=straight===down||previous===across?[down,across]:[across,down];
 for(const via of options){
  if(via===previous)continue;
  const mid=g.advance(s,via);
  if(mid&&mid.at===via&&g.advance(mid,to))return via;
 }
 return -1;
}
// A pearl, key or unfinished exit is an ordinary stop along a straight swim.
 // Stop at a jump, a fragile crossing or the actual finish. Check each square.
function line(g,b,st,j){
 const w=b.width;
 if(j<0||j>=w*b.height||st.at===j||!Number.isInteger(j))return [];
 const dx=j%w-st.at%w,dy=Math.floor(j/w)-Math.floor(st.at/w);
 if(dx&&dy)return [];
 const step=Math.sign(dx)||Math.sign(dy)*w,steps=[];
 while(st.at!==j){
  const next=g.advance(st,st.at+step);if(!next)break;
  steps.push(next.via);
  if(next.at!==next.via||g.won(next)||next.at===b.fragile)break;
  st=next;
 }
 return steps;
}
const landmarks=['Coral arch','Jade tower','Crystal grotto','Old windmill','Orchid bloom','Crescent pool','Stone bridge','Sun shrine','Starfish garden','Turtle island','Prism spire','Harbour light','Whale tail','Black smoker','Polar crown','Shooting star','Launch pad'];
const outfits=['Gold shades','Lilac shades','Captain’s cap','Sun visor','Sea crown','Starlight halo','Explorer scarf','Moon helmet'];
const trails=['Sunbeam','Sea foam','Pink tide','Lime splash','Icy mist','Nebula'];
function addItems(items,a,ext){
 const count=Object.keys(ext.straits||{}).length;
 const put=(title,earned,how)=>items.push({title,earned:!!earned,how});
 names.forEach((v,i)=>put(v+' medal',ext.straits?.[i+1],'Finish '+v+' 1'));
 landmarks.forEach((v,i)=>{const end=Math.min(1000,(i+1)*60);put(v,a.cleared>=end,'Finish dive '+end)});
 outfits.forEach((v,i)=>{const k=[2,6,12,25,50,100,200,500][i];put(v,a.cleared>=k,'Finish dive '+k)});
 trails.forEach((v,i)=>{const k=[2,5,10,16,24,32][i];put(v,count>=k,'Solve '+k+' expeditions')});
 put('Shell whisperer',ext.pairs6<=8||a.pearls>=25,'Sell 25 adventure pearls');
 put('Deep memory',ext.pairs8<=12||a.pearls>=100,'Sell 100 adventure pearls');
 put('Golden tide',a.gold>=25,'Earn gold in 25 dives');
 put('Master navigator',count===40,'Solve all 40 expeditions');
}
const api={names,guide,landmarks,stage,engine,line,corner,addItems};
if(root)root.Straits=api;else module.exports=api;
})(typeof window==='undefined'?null:window);
