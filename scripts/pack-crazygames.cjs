#!/usr/bin/env node
// Run from the repository with Node 18+ and Info-ZIP. Never zip the full repository.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const filesRoot=fs.existsSync(path.join(root,'pathle-2.html'))?root:path.join(root,'dist');
const entry=filesRoot===root?'pathle-2.html':'index.html';
const full=process.argv.includes('--full');
const output=path.resolve(process.argv.slice(2).find(a=>a!=='--full')||('Haikos-Path-of-Pearls-3.5.0-CrazyGames'+(full?'-Full':'')+'.zip'));
if(!output.endsWith('.zip')||fs.existsSync(output))throw Error('Choose a new output .zip path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pathle-2-'));
const read=name=>fs.readFileSync(path.join(filesRoot,name),'utf8');
const build=new Set(),html=read(entry);
function include(base,src){
 if(src.startsWith('#'))return;
 const resource=src.split('?')[0], file=path.posix.normalize(path.posix.join(path.posix.dirname(base),resource));
 if(!/^[a-zA-Z0-9._/-]+$/.test(resource)||resource.startsWith('/')||file.startsWith('..'))throw Error('Non-local asset: '+src);
 if(build.has(file))return;
 build.add(file);
 fs.mkdirSync(path.join(tmp,path.dirname(file)),{recursive:true});
 fs.copyFileSync(path.join(filesRoot,file),path.join(tmp,file));
 if(file.endsWith('.css'))for(const m of read(file).matchAll(/url\(["']?([^)"']+)["']?\)/g))include(file,m[1]);
}
try{
 const source=full?html.replace('<html lang="en">','<html lang="en" data-crazygames="full">').replace('<script defer src="js/voyage-ads.js', '<script defer src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n<script defer src="js/voyage-ads.js'):html;
 if(full&&(!source.includes('data-crazygames="full"')||!source.includes('crazygames-sdk-v3.js')))throw Error('Missing SDK switch');
 fs.writeFileSync(path.join(tmp,'index.html'),source);
 for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g))include('index.html',m[1]);
 for(const m of read('js/ocean2.js').matchAll(/src="([^"]+)"/g))include('index.html',m[1]);
 // MP3s are loaded on demand, so they do not have static src attributes.
 const audio=require(path.join(filesRoot,'js/pearl-audio.js'));
 for(const file of Object.values(audio.files))include('index.html',file);
 const all=['index.html',...Array.from(build).sort()];
 for(const file of all.filter(f=>/\.(html|css|js)$/.test(f))){
  let code=fs.readFileSync(path.join(tmp,file),'utf8');
  if(full&&file==='index.html')code=code.replace('<script defer src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>','');
  if(/play\.google\.com|PaymentRequest|qa-playing|testNumber|https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(code))throw Error('Unexpected dependency in '+file);
 }
 const size=all.reduce((total,file)=>total+fs.statSync(path.join(tmp,file)).size,0);
 if(size>20e6||all.length>1500)throw Error('Over mobile bundle budget');
 execFileSync('zip',['-X','-q',output,...all],{cwd:tmp});
 execFileSync('unzip',['-tq',output]);
 console.log({output,size,files:all.length});
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
