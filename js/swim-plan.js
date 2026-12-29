/* Pathle · One draft per gesture. Only a valid release may start playback.
 * All coordinates are tile IDs. A draft can survive rotation or a pause. */
(function(root){
'use strict';
const S=root?root.Straits:require('./straits.js');
const inside=(b,j)=>Number.isInteger(j)&&j>=0&&j<b.width*b.height;
const tip=p=>p.sketched.at(-1)||p.origin;
const create=origin=>({origin,sketched:[],blocked:[],last:origin.at,skip:null});
function via(p,b,to){
 p.sketched.push(to);
 if(to.via===b.flow&&to.at!==to.via){
  const n=Math.abs(to.at-to.via),step=Math.sign(to.at-to.via)*(n>=b.width?b.width:1);
  p.skip={at:to.at,over:Array.from({length:n/Math.abs(step)-1},(_,i)=>to.via+step*(i+1))};
 }
}
// Erase only plain steps. Moving out of a dead end with a pearl is real
// progress, as is retracing a step to change a patrol or tide phase.
function extend(p,g,b,j){
 const a=p.sketched,now=tip(p),prev=a.at(-2)||p.origin;
 if(j===now.at)return;
 const to=g.advance(now,j);
 const plain=now.mask===prev.mask&&now.spent===prev.spent&&now.via===now.at&&
   to?.at===j&&to.mask===now.mask&&to.spent===now.spent;
 if(a.length&&j===prev.at&&plain&&!b.patrol&&!b.jelly&&b.tide==null){
  a.pop();return;
 }
 if(to)via(p,b,to);else p.blocked.push(j);
}
function visit(p,g,b,j){
 if(p.last===j||!inside(b,j))return;
 const last=p.last;p.last=j;
 if(p.skip){
  if(j===p.skip.at){p.skip=null;return}
  if(p.skip.over.includes(j))return;
  p.skip=null;
 }
 const now=tip(p);
 if(p.blocked.length){
  // Never connect a red segment to a later legal tile behind an obstacle.
  if(j===now.at){p.blocked=[];return}
  const i=p.blocked.lastIndexOf(j);
  if(i>=0)p.blocked.length=i+1;
  else if(p.blocked.length<b.width*b.height)p.blocked.push(j);
  return;
 }
 if(g.won(now)||j===now.at)return;
 if(last===now.at&&!g.adj[now.at].includes(j)){
  // Interpolate a single missing corner only if BOTH steps are legal.
  const prev=p.sketched.at(-2)||p.origin,back=p.sketched.at(-3)||p.origin;
  const reverse=p.sketched.length>=2&&back.at===j&&prev.via===prev.at&&now.via===now.at;
  const mid=reverse?prev.at:S.corner(g,b,now,j,prev.at);
  if(mid!==-1)extend(p,g,b,mid);
 }
 if(!p.blocked.length&&!g.won(tip(p)))extend(p,g,b,j);
}
function press(g,b,origin,j,held=null){
 const p=create(origin);p.last=j;
 if(held){
  p.sketched=held.sketched.slice();
  const end=tip(p).at;
  if(j===origin.at){p.sketched=[];return p}
  if(j===end)return p;
  const i=p.sketched.map(s=>s.at).lastIndexOf(j);
  if(i>=0){p.sketched.length=i+1;return p}
  if(g.adj[end].includes(j)){extend(p,g,b,j);return p}
  // Touching the red tail cannot commit the accepted prefix.
  p.blocked=held.blocked.slice();return p;
 }
 if(!inside(b,j)||j===origin.at)return p;
 const w=b.width,dx=j%w-origin.at%w,dy=Math.floor(j/w)-Math.floor(origin.at/w);
 if(dx&&dy)return p;
 // Straight taps follow the same safety rules as a stroke. Currents,
 // portals and one-way crossings have their own landing tile.
 const step=Math.sign(dx)||Math.sign(dy)*w;
 for(let k=origin.at+step;;k+=step){
  if(p.blocked.length)p.blocked.push(k);
  else{
   const next=g.advance(tip(p),k);
   if(!next)p.blocked.push(k);
   else{
    via(p,b,next);
    if(next.via!==next.at||g.won(next)||next.at===b.fragile)break;
   }
  }
  if(k===j)break;
 }
 return p;
}
function encode(p){
 return {via:p.sketched.map(s=>s.via),blocked:p.blocked.slice()};
}
function restore(g,b,origin,value){
 if(!value||!Array.isArray(value.via)||value.via.length>10000||
   !Array.isArray(value.blocked)||!value.blocked.length||value.blocked.length>b.width*b.height||
   !value.blocked.every(i=>inside(b,i)))return null;
 const p=create(origin);
 for(const via of value.via){
  const next=g.advance(tip(p),via);
  if(!next||g.won(next))return null;
  p.sketched.push(next);
 }
 const first=value.blocked[0];
 if(first===tip(p).at||g.advance(tip(p),first))return null;
 p.blocked=value.blocked.slice();p.last=p.blocked.at(-1);
 return p;
}
// Time in ms. The queue decelerates into corners and banks out of them.
// Warps have an independent landing time so the next move never overtakes them.
function cadence(path,to,next,width){
 const prev=path.at(-1),delta=to.via-prev.at;
 if(to.at!==to.via){
  const d=Math.abs(to.at-to.via),tiles=d>=width?d/width:d;
  return {ms:tiles<=3?116+tiles*60:295,bank:0};
 }
 const turn=next&&next.via-to.at!==delta;
 let run=1;
 for(let i=path.length-1;i>0&&run<5;i--){
  if(path[i].at!==path[i].via||path[i].at-path[i-1].at!==delta)break;
  run++;
 }
 let bank=0;
 if(turn){
  const d=next.via-to.at;
  const dx=n=>Math.abs(n)===1?n:0,dy=n=>Math.abs(n)===1?0:Math.sign(n);
  bank=dx(delta)*dy(d)-dy(delta)*dx(d);
 }
 return {ms:turn?123:!next?107:[0,109,96,84,76,71][run],bank};
}
const api={press,visit,tip,encode,restore,cadence};
if(root)root.SwimPlan=api;else module.exports=api;
})(typeof window==='undefined'?null:window);
