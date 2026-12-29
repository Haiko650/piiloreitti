/* Offline chart designer. Keeps the original start when possible and never
   changes a campaign ID, treasure set, best possible score or selling price.
   No placement search is run on a player's device. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),dir=path.join(root,fs.existsSync(path.join(root,'dist/js/tide.js'))?'dist/js':'js');
const T=require(dir+'/tide.js'),generator=require(dir+'/treasure-generator.js');
const charts={journey:{},bonus:{}};
let state;
function pick(a){state=(Math.imul(state,1664525)+1013904223)>>>0;return a[Math.floor(a.length*state/4294967296)]}
function order(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=pickIndex(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function pickIndex(n){state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(n*state/4294967296)}
function area(b){
 const w=b.width,n=w*b.height,land=new Set(b.blocked),water=Array.from({length:n},(_,i)=>i).filter(i=>!land.has(i));
 const adj=Array.from({length:n},(_,i)=>[i-w,i%w?i-1:-1,i%w<w-1?i+1:-1,i+w].filter(j=>j>=0&&j<n&&!land.has(j)));
 return {w,n,water,adj};
}
function connected(adj,set){
 const seen=new Set([set.values().next().value]);
 for(const x of seen)for(const y of adj[x])if(set.has(y))seen.add(y);
 return seen.size===set.size;
}
// Reverse distance field over the grid and the required pickups. Locked
// exits have exactly one entrance and no pickups beyond their threshold.
function starts(b,dest,allowed){
 const {n,water,adj}=area(b),inv=Array.from({length:n},()=>[]),bits=new Uint16Array(n);
 const gems=b.key==null?b.treasures:b.treasures.concat(b.key),full=(1<<gems.length)-1;
 gems.forEach((v,i)=>bits[v]=1<<i);
 for(const a of water)for(const j of adj[a])if(a!==b.flow){
  const z=j===b.flow?b.to:j;
  if(z!==a)inv[z].push([a,j===b.flow?1:0]);
 }
 const q=new Uint16Array((full+1)*n),dist=new Uint16Array(q.length),shortcut=new Uint8Array(q.length);
 q[0]=b.goal;dist[b.goal]=1;
 let end=1;
 for(let k=0;k<end;k++){
  const id=q[k],a=id%n,m=Math.floor(id/n);
  const d=dist[id]+1;
  if(d>dest+1)break;
  for(const [prev,uses] of inv[a]){
   const ix=(m|bits[prev])*n+prev;
   if(!dist[ix]){dist[ix]=d;q[end++]=ix;shortcut[ix]=shortcut[id]|uses}
   else if(dist[ix]===d)shortcut[ix]|=shortcut[id]|uses;
  }
 }
 return allowed.filter(i=>dist[full*n+i]===dest+1&&(b.flow==null||shortcut[full*n+i]));
}
function patrol(base,opt,animal){
 const {water,w,adj}=area(base),lane=new Set(T.game(base).route());
 const cells=water.filter(i=>i!==base.start&&i!==base.goal&&!base.treasures.includes(i));
 const shapes=[];
 for(const a of cells){
  for(const shape of [[a,a+1,a+w+1,a+w],[a,a+w,a+2*w,a+w],[a,a+1,a+2,a+1]]){
   if(shape.every((j,k)=>cells.includes(j)&&adj[j].includes(shape[(k+1)%4]))&&shape.some(j=>lane.has(j)))shapes.push(shape);
  }
 }
 for(const loop of order(shapes)){
  const rest=new Set(water.filter(i=>!loop.includes(i)));
  if(!connected(adj,rest)||!loop.every(i=>adj[i].some(j=>rest.has(j))))continue;
  for(const j of order([0,1,2,3])){
   const patrol=loop.slice(j).concat(loop.slice(0,j));
   const b={...base,patrol,animal};
   if(T.game(b).route()?.length===opt)return {patrol,animal};
  }
 }
}
function make(base,opt,gate,len,turtle){
 const {adj,water,w}=area(base),options=water.filter(v=>!base.treasures.includes(v));
 for(let trial=0;trial<800;trial++){
  const patch={},wall=[];
  let pool=order(options);
  const goal=gate&&trial>4?pool.shift():base.goal;
  if(goal!==base.goal)patch.goal=goal;
  if(gate){
   if(!adj[goal].length)continue;
   const door=pick(adj[goal]);
   if(!options.includes(door))continue;
   for(const v of adj[goal])if(v!==door)wall.push(v);
   if(wall.some(i=>base.treasures.includes(i))||!adj[door].some(i=>i!==goal&&!wall.includes(i)))continue;
   if(wall.length)patch.wall=wall;
   patch.gate=door;
  }
  pool=pool.filter(i=>!wall.includes(i)&&i!==goal&&i!==patch.gate);
  if(gate)patch.key=pool.find(i=>!adj[patch.gate].includes(i));
  if(len){
   const lane=pool.filter(i=>i!==patch.key);
   outer:for(const start of lane)for(const delta of order([1,-1,w,-w])){
    let j=0;
    for(;j<len;j++)if(!adj[start+delta*j].includes(start+delta*(j+1))||!lane.includes(start+delta*(j+1)))break;
    if(j===len){
     patch.flow=start;patch.to=start+delta*len;
     if(turtle)patch.turtle=true;
     break outer;
    }
   }
   if(patch.flow==null)continue;
  }
  const main=new Set(water.filter(i=>!wall.includes(i)&&(!gate||i!==goal&&i!==patch.gate)&&i!==patch.flow));
  if(!connected(adj,main)||gate&&!adj[patch.gate].some(i=>main.has(i)))continue;
  const b={...base,...patch,blocked:base.blocked.concat(wall)};
  const skipped=Array.from({length:len},(_,j)=>b.flow+(j+1)*(b.to-b.flow)/len);
  const free=pool.filter(i=>i!==b.flow&&i!==b.key&&!skipped.includes(i));
  let candidates=opt?starts(b,opt,free):free;
  if(candidates.includes(base.start))candidates=[base.start,...candidates.filter(i=>i!==base.start)];
  for(const start of candidates.slice(0,8)){
   b.start=start;
   const route=T.game(b).route();
   if(!route||opt&&route.length!==opt||gate&&!route.includes(b.gate)||len&&!route.includes(b.flow))continue;
   if(!opt&&route.length<10)continue;
   if(start!==base.start)patch.start=start;
   return patch;
  }
 }
}
function isolated(base){
 const {water,adj}=area(base),seen=new Set([base.start]);
 for(const x of seen)for(const y of adj[x])seen.add(y);
 return water.filter(i=>!seen.has(i));
}
function campaign(n,base){

 state=n*39301+17;
 const opt=T.bank.values[n-1][1],k=n%12,round=Math.floor(n/12);
 if(k===1||n===2||k===6)return;
 if(k===8||k===11){
  const p=patrol(base,opt,k===8?'crab':'jelly');
  if(p)return p;
 }
 const gate=[0,4,9].includes(k),len=k===4||k===9?0:k===3?1:k===7?2:k===10?3:1+round%3;
 const turtle=[2,5].includes(k);
 return make(base,opt,gate,len,turtle)||make(base,opt,false,len||1,turtle);
}
for(let n=1;n<=1000;n++){
 const level=T.series.levels[n+2],reefs=isolated(level);
 const p=campaign(n,{...level,blocked:level.blocked.concat(reefs)})||{};
 if(reefs.length)p.wall=reefs.concat(p.wall||[]);
 if(Object.keys(p).length)charts.journey[n]=p;
 if(n%100===0)console.log(n,Object.keys(charts.journey).length);
}
for(let i=1;i<=200;i++){
 state=i*41033+201;
 const k=(i-1)%3,len=k===1?0:1+Math.floor((i-1)/3)%3;
 const {width,height,start,goal,treasures,blocked}=generator.generateLevel(i%4===0?12:4,'Pathle-reed-'+i);
 const base={width,height,start,goal,treasures,blocked};
 base.blocked=blocked.concat(isolated(base));
 const p=make(base,0,k!==0,len,i%4===0);
 if(!p)throw Error('Missing reef '+i);
 const b={...base,...p,blocked:base.blocked.concat(p.wall||[])};
 delete b.wall;charts.bonus[i]=b;
}
const file='/* Generated by scripts/build-charts.cjs */\n(function(root){const charts='+JSON.stringify(charts)+';\nif(root)root.PathleCharts=charts;else module.exports=charts})(typeof window==="undefined"?null:window);\n';
fs.writeFileSync(dir+'/chart-levels.js',file);
console.log('Campaign and bonus patches ready',file.length);

