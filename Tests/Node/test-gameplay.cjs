'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../results'),oldDir=path.resolve(__dirname,'./reference');
const {boot}=require('./game-clock.cjs');
const source=fs.readFileSync(path.resolve(__dirname,'../../classic.js'),'utf8');
const current=new vm.Script(source),original=new vm.Script(fs.readFileSync(path.join(oldDir,'classic-v1.6.10a.reference.txt'),'utf8'));
const old=boot(original),g=boot(current);const clean=x=>JSON.parse(JSON.stringify(x));let assertions=0;
function equal(a,b,label){assert.deepEqual(clean(a),clean(b),label);assertions++;}
const meta=g=>({goal:g.goal,scale:g.scale,buildings:g.buildings.map(b=>({id:b.id,name:b.name,baseCost:b.baseCost,production:b.production,unlockAt:b.unlockAt,artwork:b.artwork})),upgrades:g.upgrades.filter(u=>!u.treat).map(u=>({id:u.id,name:u.name,cost:u.cost,requiredOwned:u.requiredOwned,manualRequired:u.manualRequired,lifetimeRequired:u.lifetimeRequired,prerequisite:u.prerequisite?.id,building:u.building?.id,tier:u.tier,effect:u.effect,artwork:u.artwork}))});
equal(meta(g),meta(old),'All economy constants, IDs, effects and artwork mappings preserved');
const unchangedFunctions=['earnPresents','startProduction','nextBuildingCost','buildingPrice','buyBuilding','baseClickPower','workshopClickBonus','isUpgradeUnlocked','getMilestoneProgress'];
for(const name of unchangedFunctions){
 equal(vm.runInContext(name+'.toString()',g.context),vm.runInContext(name+'.toString()',old.context),name+' unchanged');
}
let quotes=0;
for(const b of g.buildings)for(const owned of [0,1,7,16,32,45,70,100])for(const quantity of [1,10,100]){
 b.owned=owned;b.cost=g.nextBuildingCost(b);
 const actual=vm.runInContext(`buildingPrice(buildings[${g.buildings.indexOf(b)}],${quantity})`,g.context);
 const expected=Array.from({length:quantity},(_,i)=>Math.ceil(b.baseCost*1.15**(owned+i))).reduce((x,y)=>x+y,0);
 equal(actual,expected,'rounded bulk price');quotes++;
}
let upgradeChecks=0;
for(const u0 of g.upgrades){
 const x=boot(current);const u=x.upgrades.find(u=>u.id===u0.id);
 x.game.presents=1e15;x.game.lifetimePresents=1e15;
 if(u.building){u.building.owned=u.requiredOwned-1;equal(x.isUpgradeUnlocked(u),false,'tier locked below requirement');u.building.owned=u.requiredOwned;}
 else if(u.manualRequired!==undefined){x.game.lifetimeManualPresents=u.manualRequired-1;equal(x.isUpgradeUnlocked(u),false,'manual gate below requirement');x.game.lifetimeManualPresents=u.manualRequired;}
 if(u.prerequisite)x.game.purchasedUpgrades.add(u.prerequisite.id);
 x.recalculateProduction();equal(x.isUpgradeUnlocked(u),true,'eligible independently');
 const before=x.game.presents,life=x.game.lifetimePresents,output=u.building?.effectiveProduction;
 equal(x.buyUpgrade(u),true,'purchase succeeds');equal(x.game.presents,before-u.cost,'deduction');equal(x.game.lifetimePresents,life,'lifetime preserved');
 if(u.building)equal(u.building.effectiveProduction,output*2,'only associated building doubles');
 const cash=x.game.presents;equal(!!x.buyUpgrade(u),false,'no second purchase');equal(x.game.presents,cash,'no repeat deduction');upgradeChecks++;
}
let clickChecks=0;
for(const rate of [0,1,17,1234,5999999])for(let mask=0;mask<64;mask++)for(const base of [1,6,30]){
 const x=boot(current),s=x.game;let count=0;s.lifetimePresents=1e10;
 if(base>=6)s.purchasedUpgrades.add('cozy-mittens');if(base===30)s.purchasedUpgrades.add('golden-ribbon-gloves');
 for(let i=0;i<6;i++)if(mask&(1<<i)){s.purchasedUpgrades.add(['enchanted-mittens','cranberry-gloves','evergreen-gloves','frostwoven-gloves','santas-golden-gloves','aurora-gloves'][i]);count++;}
 x.buildings[0].owned=rate;x.recalculateProduction();equal(s.presentsPerClick,base+Math.floor(rate*count*.01),'scaling clicking formula');
 const start=[s.presents,s.lifetimePresents,s.lifetimeManualPresents];x.makePresent();equal([s.presents-start[0],s.lifetimePresents-start[1],s.lifetimeManualPresents-start[2]],[s.presentsPerClick,s.presentsPerClick,s.presentsPerClick],'all click credits');clickChecks++;
}
const legacy={version:2,presents:1234,lifetimePresents:250100,buildingCounts:{elf:7,belt:8},purchasedUpgrades:['elf-training-academy','cozy-mittens','golden-ribbon-gloves'],playtime:{elapsedMs:45300,partial:false}};
const oldKey='santas-workshop-v1.6.4-twelve-building-test',uiKey='santas-workshop-ui-final-after';
const storage=new Map([[oldKey,JSON.stringify(legacy)],[oldKey+'-audio',JSON.stringify({effects:false,music:true})]]);
const imported=boot(current,()=>{},storage);
equal(imported.game.presents,1234,'schema2 migrates');equal(imported.game.presentsPerSecond,174,'production restored');equal(imported.game.lifetimeManualPresents,0,'missing manual history remains zero');equal(storage.get(oldKey),JSON.stringify(legacy),'old slot untouched');equal(JSON.parse(storage.get(imported.key)).version,3,'migrated schema saved');
equal(vm.runInContext('audioSettings',imported.context),{effects:false,music:true},'audio preferences migrate');
const completed={...legacy,version:3,presents:98765,lifetimePresents:2400000000,lifetimeManualPresents:50000000,milestone:{completed:true,progress:2400000000}};
const uiStorage=new Map([[uiKey,JSON.stringify(completed)],[oldKey,JSON.stringify(legacy)]]);const restored=boot(current,()=>{},uiStorage);
equal(restored.game.presents,98765,'UI save priority');equal(vm.runInContext('victoryPending',restored.context),false,'completed load does not celebrate');equal(uiStorage.get(uiKey),JSON.stringify(completed),'UI save untouched');
const beforeProduction=restored.game.presents;restored.advance(3000);equal(restored.game.presents,beforeProduction+174*3,'one production timer after restore');
restored.context.window.confirm=()=>false;const saved=uiStorage.get(restored.key);restored.resetProgress();equal(uiStorage.get(restored.key),saved,'reset cancel preserves saved data');
restored.context.window.confirm=()=>true;restored.resetProgress();equal(restored.game.presents,0,'reset zero');equal(restored.game.purchasedUpgrades.size,0,'reset upgrades');equal(restored.buildings.map(b=>b.owned),Array(12).fill(0),'reset ownership');const reopened=boot(current,()=>{},uiStorage);equal(reopened.game.presents,0,'reset does not reimport');equal(uiStorage.get(uiKey),JSON.stringify(completed),'reset preserves previous version');
const bad=new Map([[g.key,'{broken'],[uiKey,JSON.stringify(completed)]]),safe=boot(current,()=>{},bad);safe.makePresent();safe.saveProgress();equal(bad.get(g.key),'{broken','bad current save is not overwritten');safe.context.window.confirm=()=>true;safe.resetProgress();equal(JSON.parse(bad.get(g.key)).presents,0,'confirmed reset replaces unreadable slot');
const badLegacy=new Map([[uiKey,'broken'],[oldKey,JSON.stringify(legacy)]]);equal(boot(current,()=>{},badLegacy).game.presents,1234,'invalid earlier candidate skipped');
const denied={get(){throw Error('storage denied')},set(){throw Error('storage denied')},delete(){throw Error('storage denied')}};const volatile=boot(current,()=>{},denied);volatile.makePresent();volatile.saveProgress();equal(volatile.game.presents,1,'blocked storage does not break play');
const empty=boot(current);equal(empty.game.presents,0,'normal startup zero');equal(empty.game.lifetimePresents,0,'normal lifetime zero');
const beforeGoal=boot(current);beforeGoal.game.lifetimePresents=2399999999;beforeGoal.makePresent();equal(vm.runInContext('victoryPending',beforeGoal.context),true,'victory live crossing');beforeGoal.game.lifetimePresents=2400000001;vm.runInContext('victoryPending=false',beforeGoal.context);beforeGoal.makePresent();equal(vm.runInContext('victoryPending',beforeGoal.context),false,'victory not repeated');
fs.writeFileSync(path.join(root,'gameplay-regression.json'),JSON.stringify({result:'PASS',assertions,bulkQuotes:quotes,upgrades:upgradeChecks,clickFormulaCases:clickChecks,existingEconomyIdentical:true,unchangedGameplayFunctions:unchangedFunctions.length,savingAndMigration:'PASS'},null,2));
console.log('PASS',assertions,'assertions;',quotes,'bulk quotes;',upgradeChecks,'upgrades;',clickChecks,'click formula/credit cases; migration/reset/storage/victory checks.');
