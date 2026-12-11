"use strict";
// Isolated fixture entry only. Normal index.html never loads this file.
(() => {
 let parentConfig = null;
 try { if (parent !== window) parentConfig = parent.santaFixtureConfig; } catch {}
 const params = new URLSearchParams(location.search), kind = params.get('case') || 'lucky';
 let nativeStorage;
 try { nativeStorage = window.localStorage; } catch {}
 const storageKey = 'santas-workshop-v1.7.1-isolated-fixture-' + kind;
 const initialTime = parentConfig?.time ?? Date.now();
 let time = initialTime, hidden = false, reduced = parentConfig?.reduced;
 const storage = parentConfig?.storage ?? new Map();
 const gameKey = 'santas-workshop-v1.7.1-christmas-treats';
 const metrics = { errors: [], plays: [], draws: 0, intervalCreations: 0, intervals: new Set() };
 if (parentConfig?.fakeClock) Date.now = () => time;
 // Automated fast-clock fixtures emulate visibility. Manual local fixtures keep
 // the browser's real hidden state so tab switching exercises real game timing.
 if (parentConfig?.fakeClock) Object.defineProperty(document, 'hidden', {get: () => hidden});
 if (!parentConfig && !params.has('restart')) {
  try { const previous = JSON.parse(nativeStorage.getItem(storageKey)); if (previous) for (const [k,v] of Object.entries(previous)) storage.set(k,v); } catch {}
 }
 function fixtureState(type) {
  const seed = {lucky:3,frenzy:0,click:1978,missed:3,expiry:0,pending:22,combo:1978}[type] ?? 3;
  const golden = {version:1,randomState:seed,serial:1,previous:'',remainingMs:0,present:{id:'fixture',expiresAt:initialTime+13000,placementSeed:seed},frenzy:null,click:null,savedAt:initialTime};
  if (type === 'pending') {golden.present=null;golden.remainingMs=100000;}
  if (type === 'combo') golden.frenzy = {start:initialTime,end:initialTime+10000};
  if (['early','mid','late'].includes(type)) {
   golden.present=null;golden.remainingMs=100000;
   const scenes={
    early:{bank:30000,life:32000,manual:1000,counts:{elf:16,station:7,candy:3,belt:1},ids:['elf-training-academy','ribbon-mastery']},
    mid:{bank:2500000,life:15000000,manual:1000000,counts:{elf:32,station:25,candy:20,belt:8,toy:16,machine:16,magic:7,gingerbread:3},ids:['elf-training-academy','ribbon-mastery','oiled-gears','cozy-mittens','golden-ribbon-gloves','enchanted-mittens','cranberry-gloves','treat-gingerbread-cookies','treat-candy-canes','treat-iced-sugar-cookies']},
    late:{bank:60000000,life:1000000000,manual:50000000,counts:{elf:70,station:50,candy:50,belt:8,toy:45,machine:45,magic:32,gingerbread:25,reindeer:16,sleigh:10,portal:7,star:1},ids:['elf-training-academy','ribbon-mastery','oiled-gears','cozy-mittens','golden-ribbon-gloves','enchanted-mittens','cranberry-gloves','evergreen-gloves','frostwoven-gloves','santas-golden-gloves','aurora-gloves','treat-gingerbread-cookies','treat-candy-canes','treat-iced-sugar-cookies','treat-peppermint-bark']}
   }; const v=scenes[type];
   return {version:3,presents:v.bank,lifetimePresents:v.life,lifetimeManualPresents:v.manual,buildingCounts:v.counts,purchasedUpgrades:v.ids,playtime:{elapsedMs:0,partial:true},milestone:{progress:v.life,completed:false},goldenPresents:golden};
  }
  const counts = {elf:32,station:20,candy:18,belt:8,toy:10,machine:8,magic:7,gingerbread:3,reindeer:1};
  return {version:3,presents:24750000,lifetimePresents:100000000,lifetimeManualPresents:50000000,
   buildingCounts:counts,purchasedUpgrades:['elf-training-academy','ribbon-mastery','oiled-gears','cozy-mittens','golden-ribbon-gloves','enchanted-mittens','cranberry-gloves','evergreen-gloves'],playtime:{elapsedMs:732000,partial:false},milestone:{progress:100000000,completed:false},goldenPresents:golden};
 }
 if (!parentConfig && !storage.has(gameKey)) storage.set(gameKey,JSON.stringify(fixtureState(kind)));
 function persist() {if (!parentConfig) try {nativeStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(storage)));} catch {}}
 Object.defineProperty(window,'localStorage',{value:{getItem:k=>storage.get(k)??null,setItem(k,v){storage.set(k,String(v));persist();},removeItem(k){storage.delete(k);persist();}}});
 if (reduced !== undefined) {
  const original=matchMedia.bind(window),listeners=[];
  window.matchMedia=q=>q.includes('prefers-reduced-motion')?{media:q,get matches(){return reduced;},addEventListener:(type,fn)=>listeners.push(fn),removeEventListener(){},addListener:fn=>listeners.push(fn)}:original(q);
  addEventListener('load',()=>{for(const sheet of document.styleSheets)for(const rule of sheet.cssRules)if(rule instanceof CSSMediaRule&&rule.media.mediaText.includes('prefers-reduced-motion'))rule.media.mediaText=reduced?'all':'not all';});
 }
 const originalDraw=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(...args){metrics.draws++;return originalDraw.apply(this,args);};
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(...args){metrics.plays.push({src:this.getAttribute('src'),volume:this.volume,loop:this.loop});return play.apply(this,args);};
 const nativeInterval=window.setInterval,clear=window.clearInterval;
 window.setInterval=function(fn,ms,...args){metrics.intervalCreations++;const id=nativeInterval(fn,ms,...args);metrics.intervals.add(id);return id;};window.clearInterval=id=>{metrics.intervals.delete(id);return clear(id);};
 addEventListener('error',e=>metrics.errors.push(e.message));addEventListener('unhandledrejection',e=>metrics.errors.push(String(e.reason)));
 window.santaTestEnvironment={storage,metrics,kind,fixtureState,advance(ms){time+=ms;},setHidden(v){if(parentConfig?.fakeClock){hidden=v;document.dispatchEvent(new Event('visibilitychange'));}}};
})();
