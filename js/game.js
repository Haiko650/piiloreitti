(async()=>{'use strict';

/* Pathle 5B.3B.3C — centered, blocking retry for Daily Adventure, rewards,
   settings and Haiko guides. Legacy localStorage is used only for file://
   previews and retired cosmetics; preserve existing player saves on failure. */
const pathleBootScreen=document.getElementById('welcomeScreen');
if(pathleBootScreen)pathleBootScreen.inert=true;
let pathleInitialSave=null;
try{
  if(!window.PathleStorage||!window.PathleSaveSchema)throw new Error('Pathle save scripts did not load');
  const stored=await window.PathleStorage.load();
  if(stored){
    pathleInitialSave=window.PathleSaveSchema.migrateSave(stored.data);
    window.PathleSaveBoot=Object.freeze({status:'loaded',revision:stored.revision,source:stored.source,schemaVersion:pathleInitialSave.schemaVersion});
  }else{
    pathleInitialSave=window.PathleSaveSchema.createEmptySave();
    const written=await window.PathleStorage.save(pathleInitialSave);
    window.PathleSaveBoot=Object.freeze({status:'created',revision:written.revision,source:'current',schemaVersion:pathleInitialSave.schemaVersion});
  }
  console.info('[Pathle 5B.3B.2] IndexedDB startup:',window.PathleSaveBoot.status,window.PathleSaveBoot.source);
}catch(error){
  console.error('[Pathle 5B.3B.2] IndexedDB startup failed:',error);
  if(window.location.protocol==='file:'){
    // Chromebook local-file preview remains usable; IndexedDB must be checked on HTTPS.
    window.PathleSaveBoot=Object.freeze({status:'local-file-preview',schemaVersion:null});
    console.warn('[Pathle] Local file preview uses the existing localStorage gameplay saves. Test IndexedDB on HTTPS.');
  }else{
    // A future production save must never be reset merely because loading failed.
    window.PathleSaveBoot=Object.freeze({status:'error',schemaVersion:null});
    const panel=document.createElement('section');
    panel.id='pathleSaveStartupError';
    panel.setAttribute('role','alert');
    panel.style.cssText='position:fixed;z-index:99999;inset:0;display:flex;align-items:center;justify-content:center;background:#062747eE;padding:22px;color:white;font:16px/1.5 system-ui,sans-serif;text-align:center';
    const content=document.createElement('div');
    content.style.cssText='max-width:380px;background:#124367;border:1px solid #8edffa;border-radius:18px;padding:24px';
    const futureVersion=error&&error.code==='PATHLE_NEWER_SAVE';
    const title=document.createElement('h2');title.textContent=futureVersion?'Newer game version required':'Unable to load game progress';
    const description=document.createElement('p');description.textContent=futureVersion
      ?'This progress was saved by a newer Pathle version. Open the latest game version. Your saved data has not been changed.'
      :'Your saved data has not been deleted. Check your connection to device storage or storage permissions, then try again. Do not clear the site data.';
    const retry=document.createElement('button');retry.type='button';retry.textContent='Try again';
    retry.style.cssText='padding:10px 22px;border:0;border-radius:24px;background:#ffd56c;color:#123047;font-weight:bold;cursor:pointer';
    retry.onclick=()=>window.location.reload();
    content.append(title,description,retry);panel.append(content);document.body.append(panel);
    return;
  }
}

const {CONFIG,neighbors,makeBoard}=window.PathleBoardEngine;
const visualAssets=window.PathleVisualAssets;
if(!visualAssets)throw new Error('Pathle visual-assets.js must load before game.js');
const STORE='pathle_ocean_adventure_v1',SOUND='pathle_sound_v05',OLD_SOUND='piiloreitti_sound_v04';
const INTRO=['Welcome to Coral Reef','Pearl Discovery','Coral Gates','Pearl Trail','Reef Islands','Hidden Passage','Treasure Reef'];
const HINTS=['Haiko is ready to explore.','Pearls mark a route to treasure.','Coral grows along the reef.','Follow the pearl trail.','Reef islands reveal new passages.','A winding hidden passage.','A mystery treasure lies ahead.'];
const el=id=>document.getElementById(id);
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const blank=()=>({visited:[0],wrongByStep:{},clicks:0,completed:false,attemptsUsed:0,bestClicks:null,attemptScores:[]});
const blankRun=(day,date,seed)=>({date,day,activeLevel:0,levels:CONFIG.map(blank),boards:CONFIG.map((_,i)=>makeBoard(day,i,seed))});
const freshAdventure=()=>({version:1,completedDays:0,lastCompleteDate:'',history:[],active:null});
function validBoard(b,i){const n=CONFIG[i].size;return b&&Array.isArray(b.path)&&b.path.length>=2&&b.path[0]===0&&b.path.at(-1)===n*n-1&&new Set(b.path).size===b.path.length&&b.path.every((v,j)=>Number.isInteger(v)&&v>=0&&v<n*n&&(j===0||neighbors(v,n).includes(b.path[j-1])))&&Array.isArray(b.pearls)&&b.pearls.every(v=>b.path.includes(v)&&v!==0&&v!==n*n-1)&&Array.isArray(b.blocks)&&b.blocks.every(v=>Number.isInteger(v)&&v>=0&&v<n*n&&!b.path.includes(v))}
function validRun(r){return r&&typeof r.date==='string'&&Number.isInteger(r.day)&&r.day>=1&&r.day<=7&&Number.isInteger(r.activeLevel)&&r.activeLevel>=0&&r.activeLevel<3&&Array.isArray(r.boards)&&r.boards.length===3&&r.boards.every(validBoard)&&Array.isArray(r.levels)&&r.levels.length===3&&r.levels.every((s,i)=>s&&Number.isInteger(s.attemptsUsed)&&s.attemptsUsed>=0&&s.attemptsUsed<=3&&Array.isArray(s.attemptScores)&&s.attemptScores.length===s.attemptsUsed&&s.attemptScores.every(v=>Number.isSafeInteger(v)&&v>=r.boards[i].path.length-1)&&Array.isArray(s.visited)&&s.visited.length>0&&s.visited.every((v,j)=>v===r.boards[i].path[j])&&s.clicks>=0&&s.wrongByStep&&typeof s.wrongByStep==='object'&&typeof s.completed==='boolean'&&(s.bestClicks===null||s.bestClicks===Math.min(...s.attemptScores)))}
/* Pathle 5B.2C.3: Daily Adventure, earned treasures, sound settings and
   completed Haiko guides use the shared IndexedDB record on HTTPS.
   Developer test runs remain separate. Local file previews use legacy saves. */
const useIndexedDaily=pathleInitialSave!==null;
const dailyChapterId='ocean-01';
const savedDailyChapter=useIndexedDaily?pathleInitialSave.progress.chapters[dailyChapterId]:undefined;
function validAdventure(a){return !!a&&a.version===1&&Number.isInteger(a.completedDays)&&a.completedDays>=0&&a.completedDays<=7&&typeof a.lastCompleteDate==='string'&&Array.isArray(a.history)&&(!a.active||validRun(a.active))}
let adventure=useIndexedDaily?(savedDailyChapter===undefined?freshAdventure():savedDailyChapter):load(STORE);
if(!validAdventure(adventure)){
 if(useIndexedDaily&&savedDailyChapter!==undefined){
  console.error('[Pathle] Invalid Daily Adventure save: keeping the database untouched.');
  window.PathleSaveBoot=Object.freeze({...window.PathleSaveBoot,status:'invalid-daily-save'});
  const blocker=document.createElement('section');blocker.id='pathleDailyInvalidSave';blocker.setAttribute('role','alert');
  blocker.style.cssText='position:fixed;inset:0;z-index:99999;background:#062747ee;color:white;display:grid;place-items:center;padding:22px;text-align:center;font:16px/1.5 system-ui,sans-serif';
  const inner=document.createElement('div');inner.style.cssText='max-width:420px;padding:24px;border-radius:18px;background:#124367;border:1px solid #8edffa';
  const title=document.createElement('h2');title.textContent='Unable to restore Daily Adventure';
  const detail=document.createElement('p');detail.textContent='Your saved progress has not been deleted. Please keep this data and check the game version before trying again.';
  inner.append(title,detail);blocker.append(inner);document.body.append(blocker);
  return;
 }
 adventure=freshAdventure();
}
let dailySaveCounter=0,dailySaveConfirmed=0,dailySaveFailed=0;
let pendingTreasureRetry=null;
let saveErrorPanel=null,saveErrorRetryButton=null,saveRetryInProgress=false,saveErrorPreviousFocus=null;

// All save failures share ONE blocking alert dialog. Each retry re-applies the
// freshest pending changes through the existing atomic IndexedDB updater.
function saveFailuresPresent(){
 return dailySaveFailed>dailySaveConfirmed||failedPreferenceKeys.size>0||pendingTreasureRetry!==null;
}
function syncSaveErrorDialog(){
 const hasFailures=saveFailuresPresent();
 if(!hasFailures&&!saveRetryInProgress){
  if(saveErrorPanel){
   saveErrorPanel.remove();saveErrorPanel=null;saveErrorRetryButton=null;
   if(saveErrorPreviousFocus?.isConnected)saveErrorPreviousFocus.focus({preventScroll:true});
   saveErrorPreviousFocus=null;
  }
  return;
 }
 if(!saveErrorPanel){
  saveErrorPreviousFocus=document.activeElement;
  const overlay=document.createElement('div');overlay.id='pathleSaveErrorDialog';overlay.className='pathleSaveErrorBackdrop';
  const card=document.createElement('section');card.className='pathleSaveErrorCard';
  card.setAttribute('role','alertdialog');card.setAttribute('aria-modal','true');
  card.setAttribute('aria-labelledby','pathleSaveErrorTitle');card.setAttribute('aria-describedby','pathleSaveErrorMessage');
  const symbol=document.createElement('div');symbol.className='pathleSaveErrorSymbol';symbol.setAttribute('aria-hidden','true');symbol.textContent='!';
  const title=document.createElement('h2');title.id='pathleSaveErrorTitle';
  const message=document.createElement('p');message.id='pathleSaveErrorMessage';
  const retry=document.createElement('button');retry.id='pathleSaveErrorRetry';retry.className='pathleSaveErrorRetry';
  retry.type='button';retry.textContent='Retry Save';retry.onclick=retryOutstandingSaves;
  card.append(symbol,title,message,retry);overlay.append(card);document.body.append(overlay);
  saveErrorPanel=overlay;saveErrorRetryButton=retry;
  retry.focus({preventScroll:true});
 }
 const title=saveErrorPanel.querySelector('#pathleSaveErrorTitle');
 const message=saveErrorPanel.querySelector('#pathleSaveErrorMessage');
 if(pendingTreasureRetry){
  title.textContent='Treasure not saved!';
  message.textContent='Your treasure could not be saved. Keep the game open and try again before continuing.';
 }else if(dailySaveFailed>dailySaveConfirmed){
  title.textContent='Progress not saved!';
  message.textContent='Your latest progress could not be saved. Keep the game open and try again before continuing.';
 }else{
  title.textContent='Settings not saved!';
  message.textContent='A setting or Haiko guide could not be saved. Keep the game open and try again.';
 }
 saveErrorRetryButton.disabled=saveRetryInProgress;
 saveErrorRetryButton.textContent=saveRetryInProgress?'Saving…':'Retry Save';
}
// Escape and Tab must not let players interact with the underlying game.
document.addEventListener('keydown',event=>{
 if(!saveErrorPanel)return;
 if(event.key==='Escape'||event.key==='Tab'){
  event.preventDefault();event.stopImmediatePropagation();
  if(event.key==='Tab')saveErrorRetryButton?.focus({preventScroll:true});
 }
},true);
async function retryOutstandingSaves(){
 if(saveRetryInProgress||!saveFailuresPresent())return;
 saveRetryInProgress=true;syncSaveErrorDialog();
 const actions=[];
 if(dailySaveFailed>dailySaveConfirmed)actions.push(persistAdventure());
 if(failedPreferenceKeys.size>0)actions.push(retryPreferenceSaves());
 if(pendingTreasureRetry)actions.push(retryTreasureSave());
 try{await Promise.allSettled(actions)}
 finally{saveRetryInProgress=false;syncSaveErrorDialog()}
}
function persistAdventure(){
 if(!useIndexedDaily){save(STORE,adventure);return}
 // Capture only Daily Adventure now. The adapter merges it into the newest
 // IndexedDB save AT COMMIT TIME, preserving future rewards and settings.
 const dailySnapshot=JSON.parse(JSON.stringify(adventure));
 const number=++dailySaveCounter;
 return window.PathleStorage.update(latest=>{
  latest.progress.chapters[dailyChapterId]=dailySnapshot;
  return latest;
 }).then(()=>{
  dailySaveConfirmed=Math.max(dailySaveConfirmed,number);
  syncSaveErrorDialog();
  return true;
 },error=>{
  console.error('[Pathle] Could not save Daily Adventure:',error);
  dailySaveFailed=Math.max(dailySaveFailed,number);
  syncSaveErrorDialog();
  return false;
 });
}
function persist(){if(mode==='daily')persistAdventure()}
function canPlayToday(){return adventure.completedDays<7&&adventure.lastCompleteDate!==today()}
function ensureRun(){if(!canPlayToday())return null;const date=today(),day=adventure.completedDays+1;
 if(!adventure.active||adventure.active.date!==date||adventure.active.day!==day)adventure.active=blankRun(day,date,`official|${date}|${day}`);
 persistAdventure();return adventure.active;
}
let sound=useIndexedDaily?pathleInitialSave.settings.sound:load(SOUND);
if(typeof sound!=='boolean'){sound=load(OLD_SOUND);if(typeof sound!=='boolean')sound=true}
let mode='daily',game=null,screen='home',devEnabled=false,devDay=1,devGame=null;
const GUIDE_STORE='pathle_haiko_guides_v12',REWARD_SEEN='pathle_gold_glasses_seen_v11',EQUIP_STORE='pathle_haiko_equipment_v12',CHEST_STORE='pathle_chapter1_chest_v12',MUSIC_KEY='pathle_music_v12',AMBIENT_KEY='pathle_ambient_v12';
// Retired, locally stored cosmetics are not part of the validated gameplay
// save. Treat malformed values as optional: they must never block startup or
// cause an IndexedDB progress reset. Do not delete or rewrite legacy keys.
const legacyEquipment=load(EQUIP_STORE);
let equipment=legacyEquipment&&typeof legacyEquipment==='object'&&!Array.isArray(legacyEquipment)
 ?legacyEquipment:{glasses:load(REWARD_SEEN)?'gold':'purple'};
// Per-season reward inventory. The original Haiko has fully replaced image variants for glasses,
// while head/hand items and furniture get independent visual layers. Future seasons reset only cosmetics.
const COSMETIC_SEASONS={ocean:{chapterCount:52, name:'Ocean Adventure'},space:{chapterCount:52,name:'Space Adventure'}};
const COSMETIC_CATALOG={gold_glasses:{season:'ocean',slot:'glasses',appearance:'gold'},captains_chair:{season:'ocean',slot:'sceneItem',appearance:'chair'}};
const SEASON_STORE='pathle_cosmetic_season_v121';
const COSMETIC_INVENTORY='pathle_cosmetic_inventory_v121';
const legacySeason=load(SEASON_STORE);
let activeSeason=typeof legacySeason==='string'&&
 Object.prototype.hasOwnProperty.call(COSMETIC_SEASONS,legacySeason)?legacySeason:'ocean';
const legacyInventory=load(COSMETIC_INVENTORY);
let ownedCosmetics=Array.isArray(legacyInventory)
 ?[...new Set(legacyInventory.filter(id=>typeof id==='string'&&id.length>0&&id.length<=128))]
 :[];
// The gold-glasses image variant is retired. If a legacy owner had it
// selected, keep the hint in memory only; do not mutate damaged local data.
if(equipment.glasses==='gold'&&!ownedCosmetics.includes('gold_glasses'))
 ownedCosmetics.push('gold_glasses');
// Call this ONLY when a later complete adventure season is released, never on chapter change.
function beginCosmeticSeason(id){if(!COSMETIC_SEASONS[id]||id===activeSeason)return;activeSeason=id;save(SEASON_STORE,id);ownedCosmetics=[];save(COSMETIC_INVENTORY,ownedCosmetics);equipment={glasses:'purple',sceneItem:null,hat:null,handItem:null};save(EQUIP_STORE,equipment);equipGold()}
function equipCosmetic(itemId){const c=COSMETIC_CATALOG[itemId];if(!c||c.season!==activeSeason||!ownedCosmetics.includes(itemId))return false;equipment={...equipment,[c.slot]:c.appearance};save(EQUIP_STORE,equipment);equipGold();return true}
// On HTTPS the chest belongs to the same IndexedDB save as Daily Adventure.
// A local file preview retains the old localStorage chest, without migrating test progress.
let chestState=useIndexedDaily
 ?{opened:pathleInitialSave.collection.hideout.chests?.[dailyChapterId]===true}
 :(load(CHEST_STORE)||{opened:!!load(REWARD_SEEN)});
let musicOn=useIndexedDaily?pathleInitialSave.settings.music:load(MUSIC_KEY);
if(typeof musicOn!=='boolean')musicOn=true;
let ambientOn=useIndexedDaily?pathleInitialSave.settings.ambient:load(AMBIENT_KEY);
if(typeof ambientOn!=='boolean')ambientOn=true;
// Pathle 1.3 collectible model. Chapter content is data, not hardcoded in the puzzle engine.
const COLLECTION_STORE='pathle_season_collections_v13';
const CHAPTER_CONTENT={
 ocean:[{id:'coral-reef',number:1,title:'Coral Reef',days:7,rewardId:'luminous_pearl',world:'ocean',theme:'coral-reef'}],
 space:[]
};
const COLLECTIBLE_DEFS={luminous_pearl:{id:'luminous_pearl',title:'Luminous Pearl',season:'ocean',chapter:1,placement:'shell-pedestal'}};
// A player's collection stores permanent item IDs, never artwork or coordinates.
// The collection catalogue decides names, images and future room placement.
let collection=useIndexedDaily?{version:1,seasons:{ocean:[],space:[]}}:load(COLLECTION_STORE);
if(!collection||collection.version!==1||!collection.seasons||typeof collection.seasons!=='object')collection={version:1,seasons:{ocean:[],space:[]}};
if(!Array.isArray(collection.seasons.ocean))collection.seasons.ocean=[];
if(!Array.isArray(collection.seasons.space))collection.seasons.space=[];
if(useIndexedDaily){
 for(const [id,owned] of Object.entries(pathleInitialSave.collection.items)){
  const def=COLLECTIBLE_DEFS[id];
  if(def&&owned===true&&!collection.seasons[def.season].includes(id))collection.seasons[def.season].push(id);
 }
}
function hasTreasure(id){const item=COLLECTIBLE_DEFS[id];return !!item&&Array.isArray(collection.seasons[item.season])&&collection.seasons[item.season].includes(id)}
function grantTreasure(id){const item=COLLECTIBLE_DEFS[id];if(!item)return false;let owned=collection.seasons[item.season]||(collection.seasons[item.season]=[]);if(!owned.includes(id)){owned.push(id);if(!useIndexedDaily)save(COLLECTION_STORE,collection)}return true}
// Keep the legacy local-file preview compatible with the older chest record.
if(!useIndexedDaily&&adventure.completedDays>=7&&chestState.opened&&!hasTreasure('luminous_pearl'))grantTreasure('luminous_pearl');

// A chest and its associated reward MUST be committed together. This function
// is also idempotent: retries and repeated taps cannot award duplicates.
async function commitChapterTreasure(chapterId,rewardId){
 const definition=COLLECTIBLE_DEFS[rewardId];
 if(!definition)throw new Error('Unknown Pathle treasure');
 if(!useIndexedDaily){
  // Preserve existing Chromebook file:// preview behavior.
  chestState={opened:true};save(CHEST_STORE,chestState);grantTreasure(rewardId);return;
 }
 await window.PathleStorage.update(latest=>{
  const chapter=latest.progress.chapters[chapterId];
  if(!chapter||chapter.completedDays<7)throw new Error('Complete all 7 adventure days before opening the chest');
  if(!latest.collection.hideout.chests)latest.collection.hideout.chests={};
  latest.collection.hideout.chests[chapterId]=true;
  latest.collection.items[rewardId]=true;
  return latest;
 });
 // Update the displayed state ONLY after IndexedDB has committed successfully.
 chestState={opened:true};
 grantTreasure(rewardId);
}
// Old gold glasses are retired, never shown on Haiko or leaked as a mystery reward.

const guideFlags=useIndexedDaily?{...pathleInitialSave.guides.seen}:(load(GUIDE_STORE)||{});
// Each preference/guide update modifies only its own key in the LATEST
// IndexedDB snapshot. Queued atomic updates cannot revert Daily or rewards.
// Track unsuccessful keys separately: a successful music save must NOT hide
// a failed sound save. Newer changes supersede older pending changes.
const pendingPreferenceChanges=new Map();
const failedPreferenceKeys=new Set();
function refreshPreferenceSaveWarning(){syncSaveErrorDialog()}
function applyPreferenceChange(saveData,entry){
 if(entry.section==='settings')saveData.settings[entry.key]=entry.value;
 else saveData.guides.seen[entry.key]=true;
 return saveData;
}
function recordPreferenceChange(section,key,value){
 if(!useIndexedDaily){
  if(section==='guides')save(GUIDE_STORE,guideFlags);
  else save(({sound:SOUND,music:MUSIC_KEY,ambient:AMBIENT_KEY})[key],value);
  return;
 }
 const id=`${section}:${key}`,entry={section,key,value};
 pendingPreferenceChanges.set(id,entry);failedPreferenceKeys.delete(id);
 refreshPreferenceSaveWarning();
 window.PathleStorage.update(latest=>applyPreferenceChange(latest,entry)).then(()=>{
  if(pendingPreferenceChanges.get(id)===entry){pendingPreferenceChanges.delete(id);failedPreferenceKeys.delete(id)}
  refreshPreferenceSaveWarning();
 },error=>{
  console.error('[Pathle 5B.2C.3] Setting or guide save failed:',error);
  if(pendingPreferenceChanges.get(id)===entry)failedPreferenceKeys.add(id);
  refreshPreferenceSaveWarning();
 });
}
function retryPreferenceSaves(){
 const entries=[...failedPreferenceKeys].map(id=>[id,pendingPreferenceChanges.get(id)]).filter(([,entry])=>entry);
 if(!entries.length)return Promise.resolve(true);
 return window.PathleStorage.update(latest=>{
  for(const [,entry] of entries)applyPreferenceChange(latest,entry);
  return latest;
 }).then(()=>{
  for(const [id,entry] of entries){
   if(pendingPreferenceChanges.get(id)===entry){pendingPreferenceChanges.delete(id);failedPreferenceKeys.delete(id)}
  }
  refreshPreferenceSaveWarning();
  return true;
 },error=>{
  console.error('[Pathle] Retrying settings/guides failed:',error);
  refreshPreferenceSaveWarning();
  return false;
 });
}
let storyPages=[],storyIndex=0,storyDone=null,resizePending=false;
const guideIntro=[
 {heading:'Hey, explorer!',text:'I’m Haiko! This beautiful reef is full of secret paths and treasure. Ready to explore with me?',target:'start'},
 {heading:'Follow my fin!',text:'See my fin? That’s our start! Tap neighboring tiles to reach the golden X. Green means go; red means try another route!',target:'goal'},
 {heading:'Three chances!',text:'We get three tries per level. Remember our route, beat your best score, and let’s find a new treasure every day!',target:'start'}
];
const guidePearl=[{heading:'Ooh! A shiny pearl!',text:'I want to collect that pearl! Every pearl is on our hidden path. Let’s find a way to swim right through it!',target:'pearl'}];
const guideCoral=[{heading:'Watch out, coral!',text:'That reef is getting thicker! We can’t swim through coral. Let’s navigate around it to reach our treasure!',target:'coral'}];

const allDone=()=>game&&game.levels.every(s=>s.bestClicks!==null);
const bestTotal=()=>game.levels.reduce((sum,level)=>sum+(level.bestClicks||0),0);
const optimalTotal=()=>game.boards.reduce((s,b)=>s+b.path.length-1,0);
const grade=(t,opt)=>{if(t<=opt)return'S';const r=(t-opt)/opt;return r<=.25?'A':r<=.5?'B':r<=1?'C':'D'};
const finSVG='<svg class="fin-icon" viewBox="0 0 100 100" aria-hidden="true"><path d="M10 78Q30 67 39 68Q41 35 78 13Q64 44 79 67Q84 74 91 78Z" fill="#128bd7" stroke="#d6f8ff" stroke-width="5" stroke-linejoin="round"/><path d="M37 62Q45 30 72 23" stroke="#67dcff" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M11 85Q26 78 41 85T73 85T93 85" stroke="#f5ffff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';
const treasureSVG='<svg class="treasure-icon" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="pirateMapPaper" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff4c6"/><stop offset=".57" stop-color="#eacb86"/><stop offset="1" stop-color="#bd8b54"/></linearGradient></defs><path d="M15 17Q34 11 55 15Q71 11 86 17L83 38L87 57L82 81Q62 86 44 82Q25 87 14 79L18 56L13 37Z" fill="#835129" stroke="#6e4a2c" stroke-width="4"/><path d="M18 19Q37 15 54 18Q72 15 82 20L79 39L83 56L79 77Q61 81 44 79Q28 82 18 77L21 55L17 37Z" fill="url(#pirateMapPaper)" stroke="#ffe8a9" stroke-width="2"/><path d="M25 27Q35 30 38 20M72 28Q78 39 70 45M27 68Q38 64 43 76" fill="none" stroke="#ad8654" stroke-width="2" opacity=".65"/><path d="M34 36L66 66M65 35L34 67" stroke="#782b25" stroke-width="14" stroke-linecap="round"/><path d="M34 36L66 66M65 35L34 67" stroke="#ea4637" stroke-width="8" stroke-linecap="round"/><path d="M34 36L66 66" stroke="#ffac86" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M8 82Q18 78 28 84Q36 77 47 84L46 92H9Z" fill="#47738d" stroke="#204e72" stroke-width="2"/><path d="M67 88Q77 76 93 82L96 92H66Z" fill="#64869d" stroke="#28556d" stroke-width="2"/><path d="M7 78Q18 66 19 55M85 80Q92 70 94 63" fill="none" stroke="#54c772" stroke-width="5" stroke-linecap="round"/><path d="M15 71L9 65M88 72L96 68" stroke="#36b480" stroke-width="3" stroke-linecap="round"/></svg>';
const pearlSVG='<svg class="pearl-icon" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="pearlShell" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#ffefbc"/><stop offset=".45" stop-color="#fba4c3"/><stop offset="1" stop-color="#994ac9"/></linearGradient><radialGradient id="pearlOrb" cx=".3" cy=".25" r=".8"><stop stop-color="#fff"/><stop offset=".45" stop-color="#fff4f2"/><stop offset=".78" stop-color="#e7c4fb"/><stop offset="1" stop-color="#90def6"/></radialGradient></defs><path d="M12 58Q9 19 50 12Q91 19 88 58Q81 88 50 89Q19 87 12 58Z" fill="url(#pearlShell)" stroke="#fff1da" stroke-width="4"/><path d="M50 15V87M29 23L44 83M71 23L56 83M16 45L38 81M84 45L62 81" fill="none" stroke="#fff6df" stroke-width="3" opacity=".68"/><path d="M14 68Q50 99 86 68Q80 91 50 92Q22 91 14 68Z" fill="#a960be" stroke="#ffe2db" stroke-width="3"/><circle cx="50" cy="56" r="24" fill="url(#pearlOrb)" stroke="#f9fbff" stroke-width="4"/><ellipse cx="43" cy="48" rx="8" ry="6" fill="#fff" opacity=".95"/></svg>';
const coralSVG='<svg class="coral-icon" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="coralPink" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffb1b3"/><stop offset="1" stop-color="#df4f91"/></linearGradient><linearGradient id="coralOrange" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#ffdb82"/><stop offset="1" stop-color="#ed7742"/></linearGradient></defs><path d="M14 86L30 73L43 83L55 75L76 82L87 92H9Z" fill="#607f9c" stroke="#355e85" stroke-width="3"/><path d="M45 80V27M45 53L27 35V22M45 47L64 30V15M45 71L69 59V42" fill="none" stroke="url(#coralPink)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M45 78L29 66V50M45 64L59 51" fill="none" stroke="#ffbfd1" stroke-width="4" stroke-linecap="round"/><path d="M74 83V48M74 65L87 53V36M74 68L61 57" fill="none" stroke="url(#coralOrange)" stroke-width="9" stroke-linecap="round"/><circle cx="19" cy="84" r="8" fill="#9d6ccd"/><circle cx="30" cy="86" r="6" fill="#c681de"/><ellipse cx="36" cy="92" rx="20" ry="5" fill="#375b78"/></svg>';
// Haiko's base artwork and glasses are independent, reusable SVG layers.
let audio=null,musicClock=null,bubbleClock=null,waterSrc=null,waterGain=null;
let menuNoteIndex=0;
function ensureAudio(){try{if(!audio)audio=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});return audio}catch{return null}}
function tone(freq,at,len,volume=.025,kind='sine'){
 const ctx=ensureAudio();if(!ctx||!ctx.createOscillator)return;
 const o=ctx.createOscillator(),g=ctx.createGain();o.type=kind;o.frequency.setValueAtTime(freq,at);
 g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(volume,at+.025);g.gain.exponentialRampToValueAtTime(.0001,at+len);
 o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+len+.025);
}
function beep(ok){if(!sound)return;const a=ensureAudio();if(!a)return;const t=a.currentTime+.015;tone(ok?680:210,t,.16,.051,ok?'sine':'triangle')}
function levelChime(){if(!sound)return;const a=ensureAudio();if(!a)return;let t=a.currentTime+.035;[659.26,783.99,1046.5].forEach((f,i)=>tone(f,t+i*.17,i===2?.48:.22,.040,'triangle'))}
function heroFanfare(){if(!sound)return;const a=ensureAudio();if(!a)return;const t=a.currentTime+.05;
 // Original five-second Shark Hero victory cue: bright arpeggio, triumphant bass and sparkling finish.
 const phrases=[[392,0,.24],[493.88,.22,.24],[587.33,.44,.28],[783.99,.72,.43],[698.46,1.14,.21],[783.99,1.37,.22],[987.77,1.63,.25],[1174.66,1.92,.52],[1046.5,2.50,.23],[1174.66,2.76,.24],[1318.51,3.02,.27],[1567.98,3.32,.52],[1760,3.91,.85]];
 for(const [f,x,d] of phrases){tone(f,t+x,d,.045,'triangle');if(x>=1.92)tone(f/2,t+x,d*.9,.021,'sine')}
 for(const [f,x] of [[196,0],[261.63,.72],[293.66,1.92],[392,3.32]])tone(f,t+x,.55,.024,'sine');
 [3.85,4.12,4.39,4.66].forEach((x,i)=>tone(1760*Math.pow(2,i/7),t+x,.32,.009,'sine'));
}
function stopWater(){if(waterSrc){try{waterSrc.stop()}catch{}waterSrc.disconnect();waterSrc=null}if(waterGain){waterGain.disconnect();waterGain=null}}
function startWater(){if(waterSrc||!ambientOn||screen!=='game'||document.hidden)return;const ctx=ensureAudio();if(!ctx)return;
 try{const secs=2,len=Math.round(ctx.sampleRate*secs),buffer=ctx.createBuffer(1,len,ctx.sampleRate),data=buffer.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;data[i]=last*4}
 const src=ctx.createBufferSource(),low=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buffer;src.loop=true;low.type='lowpass';low.frequency.value=310;gain.gain.value=.012;src.connect(low);low.connect(gain);gain.connect(ctx.destination);src.start();waterSrc=src;waterGain=gain;}catch{stopWater()}}
function bubbleSound(){if(!ambientOn||screen!=='game'||document.hidden||!audio)return;let a=audio,t=a.currentTime+.015;if(Math.random()<.65){tone(300+Math.random()*160,t,.12,.005,'sine')}}
function menuMelody(){if(!musicOn||screen!=='home'||document.hidden||!audio)return;const a=audio;const seq=[392,493.88,587.33,493.88,349.23,392,523.25,0,293.66,349.23,440,392,329.63,293.66,261.63,0];const f=seq[menuNoteIndex++%seq.length];if(f)tone(f,a.currentTime+.025,.43,.012,'sine')}
function updateAudioScene(){if(musicClock){clearInterval(musicClock);musicClock=null}if(bubbleClock){clearInterval(bubbleClock);bubbleClock=null}stopWater();if(!audio||document.hidden)return;
 if(screen==='home'&&musicOn){menuNoteIndex=0;menuMelody();musicClock=setInterval(menuMelody,510)}
 if(screen==='game'&&ambientOn){startWater();bubbleClock=setInterval(bubbleSound,2300)}
}
function activateAudio(){ensureAudio();updateAudioScene()}
let flash=null,flashTimer,celebrationTimer,resultTimer,rushToken=0;
const dailyPeek=visualAssets.createIdlePeek({
 theme:()=> 'coral-reef',
 anchor:()=>{if(!game)return null;const active=game.levels[game.activeLevel];return el('board').children[active.visited[active.visited.length-1]]||null;},
 canShow:()=>screen==='game'&&!!game&&!game.levels[game.activeLevel].completed&&
  ['settingsModal','storyModal','resultModal','rewardModal'].every(id=>el(id).hidden)
});
function clearRush(){rushToken++;document.querySelectorAll('.rush-fin').forEach(x=>x.remove());document.querySelectorAll('.rush-lit,.fin-departed').forEach(x=>x.classList.remove('rush-lit','fin-departed'))}
function cancelEffects(){dailyPeek.cancel();clearRush();clearTimeout(resultTimer);clearTimeout(flashTimer);clearTimeout(celebrationTimer);el('celebration').replaceChildren();el('resultModal').hidden=true;el('rewardModal').hidden=true;flash=null}
function rush(path,finalVictory,data){
 clearRush();clearTimeout(flashTimer);flash=null;const token=rushToken,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,board=el('board');
 if(reduce){afterRush(finalVictory,data);return}
 const tiles=Array.from(board.children),origin=tiles[0];origin?.classList.add('fin-departed');
 const fin=document.createElement('div');fin.className='rush-fin';visualAssets.setFinFacing(fin,'right','coral-reef',finSVG);document.body.append(fin);
 const duration=Math.max(900,Math.min(1900,path.length*65)),start=performance.now();let last=-1;
 function frame(now){if(token!==rushToken){fin.remove();return}const p=Math.min(1,(now-start)/duration),at=p*(path.length-1),idx=Math.min(path.length-2,Math.floor(at)),f=at-idx;
  const a=tiles[path[idx]]?.getBoundingClientRect(),b=tiles[path[idx+1]]?.getBoundingClientRect();if(!a||!b){fin.remove();afterRush(finalVictory,data);return}
  fin.style.left=(a.left+a.width/2)*(1-f)+(b.left+b.width/2)*f+'px';fin.style.top=(a.top+a.height/2)*(1-f)+(b.top+b.height/2)*f+'px';
  if(idx!==last){visualAssets.setFinFacing(fin,visualAssets.finDirection(path[idx],path[idx+1],CONFIG[data.level].size),'coral-reef',finSVG);for(let j=Math.max(0,idx-2);j<=idx;j++)tiles[path[j]]?.classList.add('rush-lit');if(idx>3)tiles[path[idx-3]]?.classList.remove('rush-lit');last=idx}
  if(p<1)requestAnimationFrame(frame);else{fin.remove();origin?.classList.remove('fin-departed');tiles.forEach(t=>t.classList.remove('rush-lit'));if(token===rushToken)afterRush(finalVictory,data)}
 }requestAnimationFrame(frame);
}
function celebrate(isFinal){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const layer=el('celebration');layer.replaceChildren();const colors=['#ffd166','#45d6a0','#ff6685','#b477ff','#65d9ff','#ffffff'];for(let j=0;j<(isFinal?100:45);j++){const piece=document.createElement('i');piece.className='confetti';piece.style.setProperty('--x',Math.random()*100+'%');piece.style.setProperty('--w',(5+Math.random()*7)+'px');piece.style.setProperty('--h',(8+Math.random()*11)+'px');piece.style.setProperty('--c',colors[j%colors.length]);piece.style.setProperty('--d',(1.8+Math.random()*1.5)+'s');piece.style.setProperty('--delay',Math.random()*.5+'s');piece.style.setProperty('--drift',(Math.random()*180-90)+'px');piece.style.setProperty('--spin',(Math.random()*1100-550)+'deg');layer.append(piece)}
 const banner=document.createElement('div');banner.className='victory-banner';banner.textContent=isFinal?'DAILY VICTORY! ✨':'LEVEL COMPLETE! ★';layer.append(banner);
 if(isFinal){const face=document.createElement('div');face.className='victory-mascot';face.append(el('welcomeScreen').querySelector('.home-haiko').cloneNode(true));layer.append(face)}clearTimeout(celebrationTimer);celebrationTimer=setTimeout(()=>layer.replaceChildren(),4100)}
function afterRush(finalVictory,data){celebrate(finalVictory);if(finalVictory)heroFanfare();else levelChime();clearTimeout(resultTimer);const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?40:(finalVictory?4550:2500);resultTimer=setTimeout(()=>{if(screen==='game'&&mode===data.mode&&game.activeLevel===data.level&&game.levels[data.level].completed){el('celebration').replaceChildren();showResult(data)}},delay)}
function showResult(data){
 el('resultTitle').textContent=data.finalVictory?'Daily Victory!':'Level Complete!';
 el('resultSubtitle').textContent=`${CONFIG[data.level].name} · Attempt ${data.used} of 3`;
 el('resultTaps').textContent=data.taps;
 el('resultBest').textContent=data.best;
 el('recordTag').hidden=!data.record;
 el('resultAttemptsLabel').textContent='YOUR THREE CHANCES';
 const fins=el('resultFins');fins.replaceChildren();
 for(let j=0;j<3;j++){const fin=document.createElement('span');fin.className='fin'+(j<data.used?' used':'');fins.append(fin)}
 el('resultRemaining').textContent=data.remaining===0?'All 3 chances used · Best score saved!':`${data.remaining} ${data.remaining===1?'attempt':'attempts'} remaining`;
 el('resultRetry').hidden=data.remaining===0;
 el('resultRetry').textContent='↻ Try again';
 const next=el('resultNext');next.hidden=data.level===2&&!(mode==='dev'&&devDay<7);
 next.textContent=data.level===2?'Next test day →':`Next: ${CONFIG[data.level+1].name} →`;
 el('resultWarning').hidden=data.level===2||data.remaining===0;
 el('resultWarning').textContent=`Continuing gives up ${data.remaining} remaining ${data.remaining===1?'attempt':'attempts'} on this level.`;
 el('resultHome').textContent=data.reward?'🎁 Open treasure & menu':'⌂ Main menu';
 el('resultShare').hidden=mode!=='daily'||!data.finalVictory;
 el('resultModal').hidden=false;
 if(data.reward){el('resultNext').hidden=true;el('rewardNote').hidden=false}
 else el('rewardNote').hidden=true;
}
function equipGold(){document.body.classList.remove('gold-unlocked');document.body.dataset.sceneItem='none';document.body.dataset.chapter='coral-reef';}
let chestTimer=null,rewardPreview=false;
function showReward(){rewardPreview=mode==='dev';clearTimeout(chestTimer);
 const m=el('rewardModal'),chest=el('openChest'),reveal=el('chestReveal');m.hidden=false;
 chest.hidden=false;chest.classList.remove('opening');reveal.hidden=true;el('rewardClose').hidden=true;
 el('rewardTitle').textContent='A mysterious chest!';el('rewardDescription').textContent=rewardPreview?'DEV preview — rewards will not be saved.':'Haiko found a treasure. What could be inside?';
}
function unlockChest(){const chest=el('openChest');if(el('rewardModal').hidden||chest.hidden||chest.classList.contains('opening'))return;
 chest.classList.add('opening');if(sound){const a=ensureAudio();if(a){let t=a.currentTime+.03;[261.63,329.63,440,659.25].forEach((f,i)=>tone(f,t+i*.16,.44,.035,'triangle'))}}
 chestTimer=setTimeout(async()=>{
  if(el('rewardModal').hidden)return;
  // A genuine reward is never shown as earned before the database commit.
  if(!rewardPreview){
   try{
    el('rewardDescription').textContent='Saving your treasure…';
    await commitChapterTreasure(dailyChapterId,CHAPTER_CONTENT.ocean[0].rewardId);
    equipGold();
   }catch(error){
    console.error('[Pathle] Treasure could not be saved:',error);
    chest.classList.remove('opening');
    chest.hidden=false;
    el('chestReveal').hidden=true;
    el('rewardClose').hidden=true;
    el('rewardTitle').textContent='Treasure not saved';
    el('rewardDescription').textContent='Keep the game open and use Retry Save to save your treasure.';
    pendingTreasureRetry={chapterId:dailyChapterId,rewardId:CHAPTER_CONTENT.ocean[0].rewardId};
    syncSaveErrorDialog();
    return;
   }
  }
  revealChestTreasure();
 },780);
}
function revealChestTreasure(){
 if(el('rewardModal').hidden)return;
 el('openChest').hidden=true;el('chestReveal').hidden=false;
 el('rewardTitle').textContent='Treasure discovered!';
 el('rewardDescription').textContent=rewardPreview?'DEV preview only — no official reward is granted.':'Luminous Pearl! Your Daily Adventure reward is ready in Haiko’s Hideout.';
 if(sound){const a=ensureAudio();if(a){let t=a.currentTime+.15;[783.99,1046.5,1318.51,1567.98].forEach((f,i)=>tone(f,t+i*.19,.55,.036,'sine'))}}
 el('rewardClose').hidden=false;
}
async function retryTreasureSave(){
 const pending=pendingTreasureRetry;
 if(!pending)return true;
 try{
  await commitChapterTreasure(pending.chapterId,pending.rewardId);
  if(pendingTreasureRetry===pending){pendingTreasureRetry=null;revealChestTreasure()}
  return true;
 }catch(error){
  console.error('[Pathle] Retrying treasure save failed:',error);
  return false;
 }
}
function openStory(pages,onDone){dailyPeek.cancel();storyPages=pages;storyIndex=0;storyDone=onDone||null;paintStory();el('storyModal').hidden=false;requestAnimationFrame(positionStoryFocus)}
function paintStory(){const a=storyPages[storyIndex];if(!a)return;el('storyHeading').textContent=a.heading;el('storyText').textContent=a.text;const dots=el('storyDots');dots.replaceChildren();storyPages.forEach((_,i)=>{const dot=document.createElement('span');dot.className=i===storyIndex?'active':'';dots.append(dot)});el('storyPrev').disabled=storyIndex===0;el('storyNext').textContent=storyIndex===storyPages.length-1?'✓':'→';requestAnimationFrame(positionStoryFocus)}
function positionStoryFocus(){
 const focus=el('guideFocus'),pointer=el('guidePointer'),scene=el('storyModal').querySelector('.haiko-guide-scene');
 if(el('storyModal').hidden||screen!=='game'||!game){focus.hidden=true;pointer.hidden=true;return}
 const target=storyPages[storyIndex]?.target,b=game.boards[game.activeLevel],tiles=el('board').children;
 let i;if(target==='start')i=0;else if(target==='goal')i=tiles.length-1;else if(target==='pearl')i=b.pearls[0];else if(target==='coral')i=b.blocks[0];
 if(i===undefined||!tiles[i]){focus.hidden=true;pointer.hidden=true;return}
 const r=tiles[i].getBoundingClientRect();if(r.width<4){focus.hidden=true;pointer.hidden=true;return}
 // Float the guide above or below the clue, never obscure the highlighted tile.
 const sh=scene.getBoundingClientRect().height||135;
 const topPos=5,bottomPos=Math.max(5,innerHeight-sh-9);
 const margin=17;
 const overlap=pos=>Math.max(0,Math.min(pos+sh+margin,r.bottom)-Math.max(pos-margin,r.top));
 const preferred=(r.top+r.bottom)/2<innerHeight*.52?bottomPos:topPos;
 let pos=preferred;
 if(overlap(pos)>0){const other=pos===topPos?bottomPos:topPos;if(overlap(other)<overlap(pos))pos=other}
 scene.style.top=Math.max(5,Math.round(pos))+'px';
 focus.hidden=false;
 focus.style.left=r.left-2+'px';focus.style.top=r.top-2+'px';focus.style.width=r.width+4+'px';focus.style.height=r.height+4+'px';
 focus.innerHTML=tiles[i].innerHTML;focus.style.background=getComputedStyle(tiles[i]).backgroundColor;
 const cast=scene.querySelector('.guideCast').getBoundingClientRect();
 const tx=r.left+r.width/2,ty=r.top+r.height/2;
 const sx=cast.left+cast.width*.75,sy=cast.top+cast.height*.66;
 pointer.setAttribute('viewBox',`0 0 ${innerWidth} ${innerHeight}`);pointer.style.width=innerWidth+'px';pointer.style.height=innerHeight+'px';
 const mx=(sx+tx)/2,my=(sy+ty)/2-(sy<ty?15:-15);
 el('guidePointerPath').setAttribute('d',`M ${sx} ${sy} Q ${mx} ${my} ${tx} ${ty}`);pointer.hidden=false;
}
function closeStory(){el('storyModal').hidden=true;dailyPeek.reset();el('guideFocus').hidden=true;el('guidePointer').hidden=true;const fn=storyDone;storyDone=null;if(fn)fn()}
function tutorialWhenNeeded(){if(mode!=='daily'&&mode!=='dev')return;
 const queue=[];
 if(mode==='daily'&&!guideFlags.intro)queue.push({pages:guideIntro,key:'intro'});
 if(game.day===2&&(mode==='dev'||!guideFlags.pearls))queue.push({pages:guidePearl,key:'pearls'});
 if(game.day===3&&(mode==='dev'||!guideFlags.coral))queue.push({pages:guideCoral,key:'coral'});
 let n=0;function next(){if(n>=queue.length)return;const item=queue[n++];openStory(item.pages,()=>{if(mode==='daily'){guideFlags[item.key]=true;recordPreferenceChange('guides',item.key,true)}next()})}next();
}
function sizeBoard(){if(screen!=='game'||!game)return;
 const board=el('board'),panel=el('playPanel');if(!board||!panel)return;
 const styles=getComputedStyle(panel),padX=parseFloat(styles.paddingLeft)+parseFloat(styles.paddingRight),padY=parseFloat(styles.paddingTop)+parseFloat(styles.paddingBottom);
 let other=0;for(const child of panel.children){if(child===board)continue;const css=getComputedStyle(child);if(css.display==='none'||css.position==='absolute')continue;other+=child.offsetHeight+(parseFloat(css.marginTop)||0)+(parseFloat(css.marginBottom)||0)}
 const space=Math.floor(panel.clientHeight-padY-other-12),wide=Math.floor(panel.clientWidth-padX);
 const desired=Math.max(50,Math.min(space,wide));board.style.setProperty('--board-px',desired+'px');
}
function requestSizeBoard(){if(resizePending)return;resizePending=true;requestAnimationFrame(()=>{resizePending=false;sizeBoard()})}

function renderHome(){const done=adventure.completedDays,locked=adventure.lastCompleteDate===today()||done>=7;
 el('homeDay').textContent=done===0?'0 / 7':`Day ${done} / 7`;
 el('journeyQuick').setAttribute('aria-label',`View Ocean Journey map. ${done} of 7 days completed.`);
 el('homeProgress').textContent=done>=7?'Daily Adventure complete! Explore Treasure Hunt.':locked?'Today’s adventure complete! See you tomorrow.':`${done} of 7 adventure days completed`;
 const dots=el('homeWeekDots');dots.replaceChildren();for(let day=1;day<=7;day++){const dot=document.createElement('span');dot.className=day<=done?'complete':day===done+1?'next':'locked';dots.append(dot)}equipGold();
 el('playDaily').disabled=locked&&!(done>=7&&!chestState.opened);el('dailyButtonTitle').textContent=done>=7&&!chestState.opened?'Open your treasure':done>=7?'Chapter Complete':locked?'Today Complete!':'Daily Adventure';
 el('dailyButtonHint').textContent=done>=7?'All 7 days complete':locked?'Come back tomorrow':'3 levels · 3 chances each · Best score wins';
 el('devPanel').hidden=!devEnabled;el('devToggle').checked=devEnabled;el('devDaySelect').value=String(devDay);
 el('goldenBadge').hidden=true;
}
function renderJourney(){const done=adventure.completedDays,days=el('journeyDays');days.replaceChildren();
 INTRO.forEach((label,i)=>{const row=document.createElement('div');row.className='journeyDay'+(i<done?' done':i===done?' next':'');const sym=document.createElement('div');sym.className='journeyDayIcon';sym.textContent=i<done?'✓':i===6?'🎁':i===done?'🦈':'🔒';const t=document.createElement('div');const strong=document.createElement('strong');strong.textContent=`Day ${i+1} · ${label}`;const small=document.createElement('small');small.textContent=i<done?'Completed':i===done?'Your next adventure':'Coming up';t.append(strong,small);row.append(sym,t);days.append(row)});
 el('journeyChapterStatus').textContent=`${done} / 7 days completed`;
 el('journeyReward').textContent=done>=7?(hasTreasure('luminous_pearl')?'✨ Chapter 1 treasure earned! Visit Haiko’s Hideout.':'🎁 A treasure chest awaits!'):'🎁 A mystery awaits at the end of Day 7';
 el('journeyNext').textContent=done>=7?'Journey complete · Explore Treasure Hunt':'Next: '+INTRO[done];
}
function renderHideout(){
 const earned=hasTreasure('luminous_pearl');
 el('hideoutPearl').hidden=!earned;el('lockedTreasure').hidden=earned;
 window.renderVault(earned);
 el('hideoutStoryText').textContent=earned?'Your Luminous Pearl lights up the reef. Discover 16 more keepsakes in Treasure Hunt.':'Complete all seven Daily Adventure days to earn the Luminous Pearl.';
 el('pearlCollectionTile').classList.toggle('locked',!earned);
 el('pearlCollectionTile').classList.toggle('earned',earned);
 el('collectibleIcon').textContent=earned?'✦':'?';
 el('collectibleName').textContent=earned?'Luminous Pearl':'Mystery treasure';
 el('collectibleDetail').textContent=earned?'Chapter 1 · Coral Reef':'Complete Chapter 1 to reveal';
 el('collectibleState').textContent=earned?'Collected':'Locked';
 el('pearlCollectionTile').setAttribute('aria-label',earned?'Luminous Pearl, collected':'Mystery treasure, locked');
}
function showScreen(s){screen=s;document.body.classList.toggle('game-active',s==='game');['welcomeScreen','gameScreen','journeyScreen','hideoutScreen'].forEach(id=>el(id).hidden=(id!==({home:'welcomeScreen',game:'gameScreen',journey:'journeyScreen',hideout:'hideoutScreen'}[s])));if(s==='home')renderHome();if(s==='journey')renderJourney();if(s==='hideout')renderHideout();window.scrollTo(0,0);if(s==='game'){requestSizeBoard();dailyPeek.reset()}else dailyPeek.cancel();updateAudioScene()}
function toHome(){cancelEffects();if(mode==='daily')persist();showScreen('home')}
function startGame(which){
 if(which!=='daily'&&which!=='dev')return;
 cancelEffects();
 if(which==='daily'){
  if(!canPlayToday()){showScreen('home');return}
  mode='daily';game=ensureRun();
 }else{
  if(!devEnabled)return;
  mode='dev';devGame=blankRun(devDay,'DEV',`dev|${devDay}`);game=devGame;
 }
 render();showScreen('game');activateAudio();tutorialWhenNeeded();
}
function settingsOpen(){dailyPeek.cancel();activateAudio();el('soundSwitch').checked=sound;el('musicSwitch').checked=musicOn;el('ambientSwitch').checked=ambientOn;el('settingsModal').hidden=false}
function settingsClose(){el('settingsModal').hidden=true;dailyPeek.reset()}
function choose(id){if(!game)return;if(mode==='daily'&&today()!==game.date){alert('A new day has begun. Return to the menu to start today’s adventure.');toHome();return}
 const idx=game.activeLevel,s=game.levels[idx],b=game.boards[idx],step=s.visited.length-1,here=s.visited[step];
 if(s.completed||b.blocks.includes(id)||!neighbors(here,CONFIG[idx].size).includes(id)||s.visited.includes(id)||(s.wrongByStep[step]||[]).includes(id))return;
 dailyPeek.cancel();s.clicks++;const right=id===b.path[step+1];
 if(right){s.visited.push(id);if(id===CONFIG[idx].size**2-1){
  s.completed=true;const oldBest=s.bestClicks;
  s.attemptsUsed++;s.attemptScores.push(s.clicks);s.bestClicks=Math.min(...s.attemptScores)
  const finale=idx===2&&allDone(),reward=finale&&game.day===7;
  if(finale&&mode==='daily'&&adventure.lastCompleteDate!==game.date){
   adventure.completedDays++;
   adventure.lastCompleteDate=game.date;
   adventure.history.push({date:game.date,day:game.day,best:game.levels.map(x=>x.bestClicks),tries:game.levels.map(x=>x.attemptsUsed)});
   // The final board stays visible for review until the user goes home.
  }
  const data={mode,level:idx,used:s.attemptsUsed,remaining:3-s.attemptsUsed,taps:s.clicks,best:s.bestClicks,record:oldBest===null||s.clicks<oldBest,finalVictory:finale,reward};
  const token=rushToken,path=b.path.slice();setTimeout(()=>{if(mode===data.mode&&game.activeLevel===idx&&s.completed&&token===rushToken)rush(path,finale,data)},75);
 }}else{(s.wrongByStep[step]??=[]).push(id)}
 flash={id,right};beep(right);persist();render();if(!s.completed)dailyPeek.reset();clearTimeout(flashTimer);flashTimer=setTimeout(()=>{flash=null;if(screen==='game')render()},290);
}
function render(){if(!game)return;const idx=game.activeLevel,cfg=CONFIG[idx],s=game.levels[idx],b=game.boards[idx],step=s.visited.length-1,here=s.visited[step];
 el('gameTitle').textContent=mode==='dev'?'DEV · TEST ADVENTURE':'DAILY ADVENTURE';
 el('dateLabel').textContent=mode==='dev'?`Chapter 1 · Day ${devDay}/7`:`Day ${game.day}/7 · ${game.date}`;
 el('puzzleHeading').textContent=`Day ${game.day} · ${INTRO[game.day-1]}`;
 el('levelHint').textContent='';
 const tabs=el('tabs');tabs.replaceChildren();CONFIG.forEach((conf,j)=>{const t=document.createElement('button');const completed=game.levels[j].bestClicks!==null;t.type='button';t.textContent=`${j+1}. ${conf.name}${completed?' ✓':''}`;t.className=[j===idx?'active':'',completed?'finished':'',j!==idx?'locked':''].filter(Boolean).join(' ');t.disabled=true;t.setAttribute('aria-pressed',String(j===idx));tabs.append(t)});
 const best=s.bestClicks;
 el('clicks').textContent=s.clicks;el('best').textContent=best===null?'—':best;el('optimal').textContent=b.path.length-1;el('grade').textContent=best===null?'—':grade(best,b.path.length-1);
 el('attemptInfo').classList.remove('hidden');
 el('attemptInfo').textContent=s.completed?`Completed attempts: ${s.attemptsUsed}/3 · ${3-s.attemptsUsed} left · Best ${s.bestClicks} taps`:`Attempt ${Math.min(3,s.attemptsUsed+1)} of 3 · ${s.attemptsUsed} finished`;
 const board=el('board');board.style.setProperty('--size',cfg.size);board.replaceChildren();visualAssets.applyBoard(board,'coral-reef');const adjacent=neighbors(here,cfg.size);
 for(let id=0;id<cfg.size*cfg.size;id++){
  const t=document.createElement('button');t.type='button';t.className='tile';const visited=s.visited.includes(id),wrong=(s.wrongByStep[step]||[]).includes(id),obstacle=b.blocks.includes(id),pearl=b.pearls.includes(id),possible=!s.completed&&!obstacle&&adjacent.includes(id)&&!visited&&!wrong;
  if(obstacle)t.classList.add('obstacle');if(visited)t.classList.add('visited');if(id===here)t.classList.add('current');if(wrong)t.classList.add('wrong');if(id===cfg.size*cfg.size-1)t.classList.add('goal');if(pearl)t.classList.add('pearl-tile');if(possible)t.classList.add('possible');if(flash?.id===id)t.classList.add(flash.right?'correct-pop':'wrong-pop');
  if(id===0)t.innerHTML=visualAssets.sprite('fin','coral-reef',finSVG);else if(id===cfg.size*cfg.size-1)t.innerHTML=visualAssets.sprite('goal','coral-reef',treasureSVG);else if(obstacle)t.innerHTML=visualAssets.sprite('coral','coral-reef',coralSVG);else if(wrong)t.textContent='×';else if(visited)t.classList.add('route-dot');else if(pearl)t.innerHTML=visualAssets.sprite('pearl','coral-reef',pearlSVG);
   visualAssets.decorateTile(t,visualAssets.terrainFor(b,id,obstacle),id===0?'start':id===cfg.size*cfg.size-1?'goal':null,'coral-reef',id);
  t.disabled=!possible;t.setAttribute('aria-label',`Row ${Math.floor(id/cfg.size)+1} column ${id%cfg.size+1}${id===0?' shark fin start':''}${id===cfg.size*cfg.size-1?' treasure X finish':''}${obstacle?' obstacle':''}${pearl?' pearl clue':''}${visited?' visited':''}${wrong?' incorrect':''}`);
  t.onclick=()=>choose(id);board.append(t);
 }
 requestSizeBoard();visualAssets.paintLandscape(board,cfg.size,cfg.size);if(!el('storyModal').hidden)requestAnimationFrame(positionStoryFocus);
 if(s.completed)el('message').textContent=`Level complete! This run: ${s.clicks} taps. Best: ${s.bestClicks}.`;
 else if(flash&&!flash.right)el('message').textContent='Not this tile. Try another adjacent tile.';
 else el('message').textContent=`Follow the route from the shark fin to the treasure X. ${step} of ${b.path.length-1} steps completed.`;
 el('next').disabled=!s.completed||idx===2;el('next').textContent=idx===2?'Final level':'Next level →';el('reset').disabled=!s.completed||s.attemptsUsed>=3;el('reset').textContent='Retry level';
 el('progressHeading').textContent=mode==='dev'?'Test day progress':'Adventure progress';
 el('streak').textContent=mode==='dev'?'🔧 DEV TEST':`🗺️ Day ${game.day}/7`;
 el('progress').textContent=`Best taps — ${game.levels.map((l,j)=>`${CONFIG[j].name}: ${l.bestClicks??'—'}`).join(' · ')}. ${game.levels.filter(l=>l.bestClicks!==null).length}/3 complete.`;
 const summary=el('summary');summary.classList.toggle('hidden',!allDone());if(allDone()){
  summary.replaceChildren();const h=document.createElement('h2');h.textContent=mode==='dev'?'DEV Day Complete!':'Daily Victory!';summary.append(h);
  const d=document.createElement('p');d.textContent=`Total best: ${bestTotal()} taps · Perfect: ${optimalTotal()} · Grade ${grade(bestTotal(),optimalTotal())}`;summary.append(d);
  if(mode==='daily'){const x=document.createElement('p');x.textContent=game.day===7?'🎁 Chapter 1 complete · Treasure discovered!':`🦈 Haiko advanced to Day ${game.day+1}. Come back tomorrow!`;summary.append(x)}
 }
 el('share').disabled=mode!=='daily'||!allDone();
}
function shareText(){return [`Pathle · Haiko's Ocean Adventure`,`Chapter 1 · Day ${game.day} · ${game.date}`,`Best of 3 attempts`,...game.levels.map((s,i)=>`${CONFIG[i].name}: ${s.bestClicks} taps (${s.attemptsUsed}/3 tries)`),`Total: ${bestTotal()} taps · Grade ${grade(bestTotal(),optimalTotal())}`].join('\n')}
function resetLevel(){cancelEffects();const s=game.levels[game.activeLevel];if(!s.completed||s.attemptsUsed>=3)return;s.visited=[0];s.wrongByStep={};s.clicks=0;s.completed=false;persist();render()}
function nextLevel(){const i=game.activeLevel,s=game.levels[i];if(i===2){if(mode==='dev'&&allDone()&&devDay<7){devDay++;el('devDaySelect').value=String(devDay);startGame('dev')}return}if(!s.completed)return;
 if(s.attemptsUsed<3){const left=3-s.attemptsUsed;if(!confirm(`Continue to ${CONFIG[i+1].name}? You have ${left} ${left===1?'try':'tries'} left on ${CONFIG[i].name}. You cannot return today.`))return}
 cancelEffects();game.activeLevel++;persist();render()}
el('homeSettings').onclick=settingsOpen;el('gameSettings').onclick=settingsOpen;
el('journeyQuick').onclick=()=>showScreen('journey');el('openHideout').onclick=()=>showScreen('hideout');el('hideoutBack').onclick=()=>showScreen('home');el('hideoutDone').onclick=()=>showScreen('home');
el('storyPrev').onclick=()=>{if(storyIndex>0){storyIndex--;paintStory()}};
el('storyNext').onclick=()=>{if(storyIndex<storyPages.length-1){storyIndex++;paintStory()}else closeStory()};
el('storySkip').onclick=closeStory;
function closeHowPlay(){
 const modal=el('howPlayModal');
 if(modal.hidden)return;
 modal.hidden=true;
 (screen==='game'?el('gameSettings'):el('homeSettings')).focus();
}
function openHowPlay(){
 settingsClose();
 el('howPlayModal').hidden=false;
 el('howPlayClose').focus();
}
el('howPlaySettings').onclick=openHowPlay;
el('howPlayClose').onclick=closeHowPlay;
el('howPlayModal').onclick=e=>{if(e.target===el('howPlayModal'))closeHowPlay()};
el('howPlayModal').addEventListener('keydown',e=>{
 if(e.key==='Tab'&&!el('howPlayModal').hidden){e.preventDefault();el('howPlayClose').focus();}
});
el('resultShare').onclick=()=>el('share').click();
window.addEventListener('resize',()=>{requestSizeBoard();positionStoryFocus()});
el('closeSettings').onclick=settingsClose;el('doneSettings').onclick=settingsClose;el('settingsModal').onclick=e=>{if(e.target===el('settingsModal'))settingsClose()};el('soundSwitch').onchange=e=>{sound=e.target.checked;recordPreferenceChange('settings','sound',sound)};el('musicSwitch').onchange=e=>{musicOn=e.target.checked;recordPreferenceChange('settings','music',musicOn);activateAudio()};el('ambientSwitch').onchange=e=>{ambientOn=e.target.checked;recordPreferenceChange('settings','ambient',ambientOn);activateAudio()};
el('devToggle').onchange=e=>{devEnabled=e.target.checked;renderHome()};el('devDaySelect').onchange=e=>{devDay=Number(e.target.value)};el('launchDev').onclick=()=>startGame('dev');
el('playDaily').onclick=()=>{if(adventure.completedDays>=7&&!chestState.opened){mode='daily';showReward()}else startGame('daily')};el('journeyButton').onclick=()=>showScreen('journey');el('journeyBack').onclick=()=>showScreen('home');el('homeBack').onclick=toHome;
el('reset').onclick=resetLevel;el('next').onclick=nextLevel;el('resultHome').onclick=()=>{const wasReward=(mode==='dev'||mode==='daily')&&game.day===7&&allDone()&&(mode==='dev'||!chestState.opened);toHome();if(wasReward)showReward()};el('resultRetry').onclick=resetLevel;el('resultNext').onclick=nextLevel;
el('resultModal').onclick=e=>{if(e.target===el('resultModal'))el('resultModal').hidden=true};el('openChest').onclick=unlockChest;el('rewardClose').onclick=()=>{clearTimeout(chestTimer);el('rewardModal').hidden=true;equipGold();showScreen(rewardPreview?'home':'hideout')};
el('share').onclick=async()=>{if(mode!=='daily'||!allDone())return;const text=shareText();try{if(navigator.share){await navigator.share({title:'Pathle',text});return}if(navigator.clipboard){await navigator.clipboard.writeText(text);alert('Results copied!');return}}catch(e){if(e.name==='AbortError')return}prompt('Copy:',text)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!el('howPlayModal').hidden)closeHowPlay();else if(!el('storyModal').hidden)closeStory();else if(!el('settingsModal').hidden)settingsClose();else if(!el('rewardModal').hidden){if(el('openChest').hidden){el('rewardModal').hidden=true;renderHome()}}else if(!el('resultModal').hidden)el('resultModal').hidden=true}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(screen==='home')renderHome();else if(mode==='daily'&&game&&game.date!==today())toHome()}updateAudioScene()});
// On HTTPS, merely opening the game must not rotate recovery snapshots.
// file:// previews retain the legacy localStorage startup behavior.
if(!useIndexedDaily){persistAdventure();save(COLLECTION_STORE,collection)}
showScreen('home');
if(pathleBootScreen)pathleBootScreen.inert=false;
// Inform players when an older safe snapshot was used. Do not write anything
// until the player actually changes game state. This notice is dismissible.
if(useIndexedDaily&&['previous','recovery'].includes(window.PathleSaveBoot?.source)){
 const panel=document.createElement('section');panel.id='pathleRecoveryNotice';
 panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');
 panel.style.cssText='position:fixed;z-index:99995;top:12px;left:12px;right:12px;max-width:440px;margin:auto;padding:14px 17px;border:2px solid #8edffa;border-radius:16px;background:#123047;color:white;box-shadow:0 6px 26px #0008;font:14px/1.45 system-ui,sans-serif';
 const title=document.createElement('strong');title.textContent='Previous progress restored';
 const msg=document.createElement('p');msg.textContent='We restored an earlier save because the latest save could not be read. Some recent progress may be missing.';msg.style.margin='6px 0 10px';
 const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='Continue';
 dismiss.style.cssText='border:0;border-radius:18px;padding:8px 16px;background:#ffd56c;color:#123047;font-weight:bold';
 dismiss.onclick=()=>panel.remove();panel.append(title,msg,dismiss);document.body.append(panel);
}
})();

document.getElementById('testDive').onsubmit=event=>{
  event.preventDefault();
  const url=new URL(document.getElementById('playTreasure').href);
  url.searchParams.set('test',document.getElementById('diveNumber').value);
  location.assign(url.href);
};
