'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {test}=require('node:test');
const root=path.join(__dirname,fs.existsSync(__dirname+'/../dist/js/tide.js')?'../dist':'..');
const A=require(root+'/js/pearl-audio.js'),T=require(root+'/js/tide.js');
const dive=n=>T.stage('journey',n+2);
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function rig(){
 const calls=[],tracks=[],shots=[];
 const host={document:{hidden:false},performance:{now:()=>time}};
 let ctx,time=0;
 const node=()=>({connect(){},disconnect(){}});
 class Context{
  constructor(){ctx=this;this.currentTime=0;this.state='suspended'}
  createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{}}}
  createGain(){return {...node(),gain:{setTargetAtTime(v){this.value=v},cancelScheduledValues(){}}}}
  createBufferSource(){
   return {...node(),start(when,offset,length){
    if(this.loop){tracks.push(this);return}
    const id=Object.keys(A.cues).find(k=>A.cues[k][0]===offset&&A.cues[k][1]===length);
    shots.push({id,when,src:this});
   },stop(at){this.stopAt=at}};
  }
  async decodeAudioData(id){return id}
  async suspend(){this.state='suspended'}
  async resume(){this.state='running'}
 }
 host.AudioContext=Context;
 host.fetch=async url=>{
  calls.push(url);
  return {ok:true,arrayBuffer:async()=>url};
 };
 const audio=A.create(host);
 audio.init({sound:true});
 return {host,audio,calls,tracks,shots,get ctx(){return ctx},tick(ms){time+=ms;ctx.currentTime=time/1000}};
}

test('Package manifest contains only the approved production assets and reaction set',()=>{
 assert.deepEqual(Object.keys(A.files).sort(),['deep','fx35','islands','reef','sea','space','vault']);
 for(const file of Object.values(A.files)){
  assert.match(file,/^shore\/audio\/[a-z0-9]+\.mp3$/);
  assert.ok(fs.statSync(path.join(root,file)).size>50000);
 }
 let last=0;
 for(const [offset,len] of Object.values(A.cues)){
  assert.ok(offset>last&&len>.1);
  last=offset+len;
 }
 assert.equal(Object.keys(A.cues).length,24);
 assert.deepEqual(Object.keys(A.cues).filter(k=>k[0]==='b'&&k!=='bad'),['bhi','bfind','bmiss','bride','bwin','blaugh']);
 const entry=fs.existsSync(root+'/pathle-2.html')?'pathle-2.html':'index.html';
 const html=fs.readFileSync(root+'/'+entry,'utf8');
 assert.match(html,/js\/pearl-audio\.js.*\n.*js\/ocean2\.js/);
 assert.doesNotMatch(html,/shore\/(rack|mixer|play)\.js/);
});

test('Audio starts only on user input, reuses beds and changes music at actual chapter boundaries',async()=>{
 const r=rig(),m=r.audio;
 m.begin(dive(1));m.shot('pearl0');await flush();
 assert.equal(r.calls.length,0);
 m.activate();m.activate();await flush();
 assert.equal(r.calls.length,3);assert.equal(r.tracks.length,2);
 for(const [n,id] of [[2,'reef'],[10,'vault'],[11,'reef'],[360,'reef'],[361,'islands'],[720,'islands'],[721,'deep'],[1000,'deep']]){
  m.begin(dive(n));await flush();assert.equal(m.theme,id);
  const live=r.tracks.filter(t=>t.stopAt===undefined);
  assert.deepEqual(live.map(t=>t.buffer).sort(),[A.files.sea,A.files[id]].sort());
 }
 m.flight();await flush();
 assert.equal(r.tracks.at(-1).buffer,A.files.space);
 assert.equal(r.calls.filter(u=>u===A.files.sea).length,1);
 assert.equal(r.calls.filter(u=>u===A.files.fx35).length,1);
});

test('The actual solution to dive 100 produces five distinct pearls, a key, flow, tide, whirlpool, gate and finish',async()=>{
 const r=rig(),m=r.audio,d=dive(100),g=T.game(d.b);
 m.begin(d);m.activate();await flush();
 let from=g.initial;
 for(const j of g.route()){
  const to=g.advance(from,j);
  m.step(d.b,g,from,to);r.tick(240);from=to;await flush();
 }
 assert.ok(g.won(from));
 m.win();await flush();
 const ids=r.shots.map(s=>s.id);
 assert.deepEqual(ids.filter(id=>!id.startsWith('swim')&&!id.startsWith('b')),
  ['pearl0','key','flow','tide','pearl1','pearl2','warp','pearl3','pearl4','gate','gold']);
 assert.equal(ids.at(-1),'bwin');
 assert.ok(r.shots.at(-1).when>r.ctx.currentTime+1);
 m.begin(dive(10));assert.ok(r.shots.every(x=>x.src.stopAt!=null));
 m.win(true);await flush();
 assert.deepEqual(r.shots.slice(-2).map(p=>p.id),['chest','bwin']);
});

test('Mute, ad and tab visibility overlap safely. Volume zero silences only that channel',async()=>{
 const r=rig(),m=r.audio;
 m.init({sound:false,music:false,ambient:true},{fx:0,voice:75});
 m.activate();m.begin(dive(1));await flush();assert.equal(r.calls.length,0);
 m.master(true);m.activate();await flush();assert.equal(r.ctx.state,'running');
 assert.deepEqual(r.tracks.map(t=>t.buffer),[A.files.sea]);
 m.win();await flush();assert.deepEqual(r.shots.map(s=>s.id),['bwin']);
 m.pauseAd(true);m.background(true);m.pauseAd(false);m.activate();await flush();
 assert.equal(r.ctx.state,'suspended');
 m.master(false);m.background(false);await flush();assert.equal(r.ctx.state,'suspended');
 m.master(true);await flush();assert.equal(r.ctx.state,'running');
 m.level('voice',0);m.level('fx',90);m.win();await flush();
 assert.deepEqual(r.shots.map(s=>s.id),['bwin','gold']);
 m.pauseAd(true);m.sample('warp');await flush();assert.equal(r.shots.length,2);
 m.pauseAd(false);await flush();assert.equal(r.ctx.state,'running');
 assert.deepEqual(A.preferences({music:true,ambient:false},{music:-2,voice:600,fx:28}),{music:52,ambient:0,fx:28,voice:86});
});

test('Late callbacks cannot restart an old theme or play a cue after restart',async()=>{
 const r=rig(),m=r.audio,fetch=r.host.fetch;
 let unlock;
 const block=new Promise(resolve=>unlock=resolve);
 r.host.fetch=async url=>{if([A.files.reef,A.files.fx35].includes(url))await block;return fetch(url)};
 m.begin(dive(1));m.activate();m.sample('win');await flush();
 m.begin(dive(721));await flush();unlock();await flush();
 assert.equal(r.shots.length,0);
 assert.deepEqual(r.tracks.map(t=>t.buffer).sort(),[A.files.deep,A.files.sea]);
 m.sample('pearl');await flush();assert.equal(r.shots.length,5);
});

test('A missing device or a failed download never blocks the dive. Failed tracks can be retried',async()=>{
 const r=rig(),m=r.audio,fetch=r.host.fetch;
 r.host.fetch=async()=>{throw Error('offline')};
 m.activate();m.sample('warp');await flush();
 assert.ok(m.failed);assert.equal(r.shots.length,0);
 r.host.fetch=fetch;m.activate();m.sample('warp');await flush();
 assert.equal(m.failed,false);assert.equal(r.shots[0].id,'warp');
 const silent=A.create({document:{hidden:false},performance:{now:()=>0}});
 silent.init({sound:true});silent.activate();silent.begin(dive(1));silent.win();
 assert.equal(silent.failed,true);
});
