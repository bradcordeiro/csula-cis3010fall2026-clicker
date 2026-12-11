'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {boot}=require('./game-clock.cjs');
const source=new vm.Script(fs.readFileSync(path.resolve(__dirname,'../../classic.js'),'utf8'));
const key='santas-workshop-v1.7.1-christmas-treats',old='santas-workshop-v1.7.0-golden-presents';
const defs=[['treat-gingerbread-cookies',2500,125,5],['treat-candy-canes',20000,1000,5],['treat-iced-sugar-cookies',175000,8750,5],['treat-peppermint-bark',1500000,75000,5],['treat-christmas-pudding',12500000,625000,5],['treat-yule-log-cake',25000000,1250000,10]];
let n=0;const clean=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x)),eq=(a,b,m)=>{assert.deepEqual(clean(a),clean(b),m);n++;},near=(a,b,m,tol=1e-7)=>{assert.ok(Math.abs(a-b)<=tol,`${m}: ${a} != ${b}`);n++;};
const call=(g,code)=>vm.runInContext(code,g.context);
const gloves=['cozy-mittens','golden-ribbon-gloves','enchanted-mittens','cranberry-gloves','evergreen-gloves','frostwoven-gloves','santas-golden-gloves','aurora-gloves'];
const saved=(extra={})=>({version:3,presents:1e9,lifetimePresents:1e9,lifetimeManualPresents:5e7,buildingCounts:{elf:19,station:7,candy:16,belt:8,toy:1,machine:3,magic:2,gingerbread:1,reindeer:1,sleigh:1,portal:1,star:1},purchasedUpgrades:gloves,playtime:{elapsedMs:123456,partial:false},milestone:{progress:1e9,completed:false},...extra});
const state=(seed=3,extra={})=>({version:1,randomState:seed,serial:7,previous:'',remainingMs:0,present:{id:'treat-fixture',expiresAt:13000,placementSeed:seed},frenzy:null,click:null,savedAt:0,...extra});
function load(save=saved(),at=0){return boot(source,()=>{},new Map([[key,JSON.stringify(save)]]),'',at);}
const meta=boot(source);eq(meta.upgrades.length,86,'86 permanent upgrades');eq(meta.upgrades.filter(u=>u.treat).map(u=>[u.id,u.cost,u.lifetimeRequired,u.power]),defs,'authoritative definitions');
for(const u of meta.upgrades.filter(u=>u.treat)){eq(u.cost/u.lifetimeRequired,20,'price/20');eq(u.prerequisite,undefined,'no predecessor');}
// Every subset is checked in the shipping source, with all three temporary states.
for(let mask=0;mask<64;mask++){
 const ids=defs.filter((_,i)=>mask&(1<<i)).map(d=>d[0]);const factor=defs.reduce((x,d,i)=>mask&(1<<i)?x*(1+d[3]/100):x,1);
 const x=load(saved({purchasedUpgrades:[...gloves,...ids,'elf-training-academy','classic-station-2']}));
 const raw=x.buildings.reduce((sum,b)=>sum+b.owned*b.production*(b.id==='elf'||b.id==='station'?2:1),0);
 near(call(x,'treatProductionMultiplier()'),factor,'subset factor '+mask);near(x.unbuffedPPS(),raw*factor,'global once '+mask);
 for(const b of x.buildings)near(b.effectiveProduction,b.production*factor*(b.id==='elf'||b.id==='station'?2:1),'department rate '+mask+'/'+b.id);
 near(x.game.presentsPerClick,30+Math.floor(raw*factor*.06),'ordinary glove formula '+mask);
 for(const mod of [{frenzy:{start:0,end:10000},click:null,p:7,c:1},{frenzy:null,click:{start:0,end:13000},p:1,c:77},{frenzy:{start:0,end:10000},click:{start:0,end:13000},p:7,c:77}]){
  x.goldenPresents.load(state(3,{present:null,remainingMs:100000,frenzy:mod.frenzy,click:mod.click}),0);x.recalculateProduction();
  near(x.game.presentsPerSecond,raw*factor*mod.p,'temporary PPS '+mask);eq(x.game.presentsPerClick,(30+Math.floor(raw*factor*mod.p*.06))*mod.c,'temporary manual '+mask);
 }
 x.goldenPresents.load(state(3,{frenzy:{start:0,end:10000}}),0);x.recalculateProduction();
 const luckyBank=x.game.presents,luckyLife=x.game.lifetimePresents,luckyManual=x.game.lifetimeManualPresents;
 const luckyAmount=Math.floor(Math.min(luckyBank*.15,x.game.presentsPerSecond*900))+13;
 x.collectGoldenPresent('treat-fixture');near(x.game.presents-luckyBank,luckyAmount,'Lucky factor and Frenzy cap '+mask);near(x.game.lifetimePresents-luckyLife,luckyAmount,'Lucky lifetime '+mask);eq(x.game.lifetimeManualPresents,luckyManual,'Lucky not manual '+mask);
 x.saveProgress();const rawSave=x.storage.get(key);eq(JSON.parse(rawSave).purchasedUpgrades.filter(id=>id.startsWith('treat-')),ids,'save subset '+mask);
 const reload=boot(source,()=>{},x.storage);near(call(reload,'treatProductionMultiplier()'),factor,'load subset no duplicate '+mask);eq(reload.game.purchasedUpgrades.size,new Set([...gloves,...ids,'elf-training-academy','classic-station-2']).size,'IDs deduplicate '+mask);
 reload.context.window.confirm=()=>false;reload.resetProgress();eq(reload.storage.get(key),rawSave,'cancel subset reset '+mask);
 reload.context.window.confirm=()=>true;reload.resetProgress();near(call(reload,'treatProductionMultiplier()'),1,'reset factor '+mask);eq(reload.game.presentsPerSecond,0,'reset output '+mask);eq(reload.game.purchasedUpgrades.size,0,'reset IDs '+mask);
}
near(1.05**5*1.1,1.40390971875,'all six maximum');
for(const [id,cost,required,power] of defs){
 for(const life of [required-0.001,required,required+0.001])for(const bank of [cost-0.001,cost,cost+0.001]){
  const x=load(saved({presents:bank,lifetimePresents:life,lifetimeManualPresents:0,buildingCounts:{elf:100},purchasedUpgrades:[]}));const u=x.upgrades.find(u=>u.id===id);
  eq(x.isUpgradeUnlocked(u),life>=required,'eligibility boundary '+id);const bought=x.buyUpgrade(u)===true;eq(bought,life>=required&&bank>=cost,'purchase boundary '+id);
  near(x.game.presents,Number((bank-(bought?cost:0)).toFixed(3)),'deduction boundary '+id,.00001);near(x.game.lifetimePresents,life,'lifetime unaffected');eq(x.game.lifetimeManualPresents,0,'no manual credit');
  if(bought){near(x.game.presentsPerSecond,100*(1+power/100),'independent effect '+id);eq(x.buyUpgrade(u),undefined,'duplicate purchase blocked');}
 }
}
// Tier six can be bought first. Base click power stays unchanged at zero PPS.
const independent=load(saved({buildingCounts:{},purchasedUpgrades:[]}));eq(independent.buyUpgrade(independent.upgrades.find(u=>u.id===defs[5][0])),true,'last treat independently purchasable');eq(independent.game.presentsPerClick,1,'no direct clicking bonus');near(call(independent,'treatProductionMultiplier()'),1.1,'last-only multiplier');
// Completed seconds paid before purchase; unfinished seconds earn at their original rate.
const tick=load(saved({presents:10000,buildingCounts:{elf:100},purchasedUpgrades:[],goldenPresents:state(3,{present:null,remainingMs:100000})}));tick.advance(250);tick.buyUpgrade(tick.upgrades.find(u=>u.id===defs[0][0]));tick.advance(1000);near(tick.game.presents,7500+100*.25+105*.75,'no retroactive treat output');tick.advance(2000);near(tick.game.presents,7500+103.75+105,'later full tick boosted');
const multiple=load(saved({buildingCounts:{elf:100},purchasedUpgrades:[],goldenPresents:state(3,{present:null,remainingMs:100000})}));multiple.advance(250);multiple.buyUpgrade(multiple.upgrades.find(u=>u.id===defs[0][0]));multiple.advance(500);multiple.buyUpgrade(multiple.upgrades.find(u=>u.id===defs[1][0]));const bank=multiple.game.presents;multiple.advance(1000);near(multiple.game.presents-bank,100*.25+105*.25+110.25*.5,'two changes in same tick');
const boosted=load(saved({buildingCounts:{elf:100},purchasedUpgrades:[],goldenPresents:state(3,{present:null,remainingMs:100000,frenzy:{start:0,end:10000}})}));boosted.advance(250);boosted.buyUpgrade(boosted.upgrades.find(u=>u.id===defs[0][0]));const boostBank=boosted.game.presents;boosted.advance(1000);near(boosted.game.presents-boostBank,(100*.25+105*.75)*7,'partial change during Frenzy');
// All three rewards use the globally boosted rates, without changing their rules.
for(const seed of [3,0,1978]){
 const x=load(saved({purchasedUpgrades:[...gloves,...defs.map(d=>d[0])],goldenPresents:state(seed)}));const [bank,life,manual,pps,ppc]=[x.game.presents,x.game.lifetimePresents,x.game.lifetimeManualPresents,x.game.presentsPerSecond,x.game.presentsPerClick];x.collectGoldenPresent('treat-fixture');
 if(seed===3){const amount=Math.floor(Math.min(bank*.15,pps*900))+13;near(x.game.presents-bank,amount,'Lucky uses effective PPS');near(x.game.lifetimePresents-life,amount,'Lucky lifetime');eq(x.game.lifetimeManualPresents,manual,'Lucky excludes manual');const once=x.game.presents;x.collectGoldenPresent('treat-fixture');eq(x.game.presents,once,'Lucky no duplicate');}
 if(seed===0){near(x.game.presentsPerSecond,pps*7,'Frenzy global once');eq(x.game.presentsPerClick,30+Math.floor(pps*7*.06),'Frenzy scales gloves');x.advance(10000);near(x.game.presentsPerSecond,pps,'Frenzy original expiry');}
 if(seed===1978){near(x.game.presentsPerSecond,pps,'Click Frenzy leaves PPS');eq(x.game.presentsPerClick,ppc*77,'Click Frenzy complete reward');for(let i=0;i<100;i++)x.makePresent();eq(x.game.lifetimeManualPresents-manual,ppc*77*100,'rapid manual all credited');x.advance(13000);eq(x.game.presentsPerClick,ppc,'Click Frenzy expires');}
}
// v1.7.0 migration copies, never edits the old key, original deadlines retained.
for(const gold of [state(3),state(3,{present:null,remainingMs:65000}),state(3,{present:null,remainingMs:100000,frenzy:{start:0,end:10000},click:{start:0,end:13000}})]){
 const original=JSON.stringify(saved({goldenPresents:gold})),storage=new Map([[old,original],[old+'-audio',JSON.stringify({music:true,effects:false})]]);const x=boot(source,()=>{},storage,'',5000);
 eq(storage.get(old),original,'migration leaves v1.7.0 unchanged');eq(x.game.presents,1e9,'no offline migration earnings');eq(x.game.playtimeMs,123456,'playtime preserved');eq(x.game.purchasedUpgrades.size,8,'all old IDs preserved');eq(call(x,'audioSettings'),{music:true,effects:false},'audio migrated');
 const migrated=JSON.parse(storage.get(key)).goldenPresents;eq(migrated.randomState,gold.randomState,'RNG preserved');eq(migrated.present?.id??null,gold.present?.id??null,'claim ID preserved');eq(migrated.present?.expiresAt??null,gold.present?.expiresAt??null,'gift deadline preserved');eq(migrated.frenzy?.end??null,gold.frenzy?.end??null,'Frenzy deadline preserved');eq(migrated.click?.end??null,gold.click?.end??null,'Click deadline preserved');eq(migrated.remainingMs,gold.remainingMs,'waiting remainder preserved');
}
const duplicate=load(saved({purchasedUpgrades:[defs[0][0],defs[0][0],defs[5][0],defs[5][0]]}));near(call(duplicate,'treatProductionMultiplier()'),1.05*1.1,'duplicate saved IDs cannot stack');eq(duplicate.game.purchasedUpgrades.size,2,'saved IDs Set');
fs.writeFileSync(path.resolve(__dirname,'../results/treat-regression.json'),JSON.stringify({result:'PASS',assertions:n,ownershipSubsets:64,temporaryModifierStatesPerSubset:3,boundaryCases:54,scope:'Shipping classic.js and shipping Golden Present module, isolated browser shell and controllable clock. Includes sub-tick purchase accounting, existing-schema migration, reset, independent buying and duplicate protection.'},null,2));console.log('PASS',n,'treat assertions');
