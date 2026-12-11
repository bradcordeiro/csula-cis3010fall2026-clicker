'use strict';
// A numerical model for research. No game assets, rendering, storage, or game files are involved.
const names=['Elf Worker','Wrapping Table','Candy Machine','Conveyor Belt','Toy Factory','Gift Machine','Magic Workshop','Cookie Factory','Reindeer Stable',"Santa's Sleigh",'Gift Portal','Christmas Star'];
const keys=['elf','station','candy','belt','toy','machine','magic','gingerbread','reindeer','sleigh','portal','star'];
const legacy=['elf-training-academy','ribbon-mastery',null,'oiled-gears',null,'turbo-gift-press','enchanted-tools','extra-ovens','express-sleighs',null,null,null];
const tiers=[1,7,16,32,45,70], factors=[10,42,165,1200,3750,22000];
const controlIds=[0,1,3,5,6,7,8];
const controlNames=['Elf Worker','Wrapping Station','Toy Conveyor Belt','Gift-Making Machine','Magical Workshop','Gingerbread Factory','Reindeer Delivery Center'];
const controlTitles=[
 ['Elf Training Academy','Master Elf Academy','Toymaker Certifications','North Pole Apprentices','Santa’s Honor Guard','Grand Academy of Toymakers'],
 ['Ribbon Mastery','Satin Bow Patterns','Snowflake Stencils','Velvet Ribbon Presses','Heirloom Gift Wrap','The Royal Ribbon Collection'],
 ['Oiled Gears','Conveyor Overdrive','Brass Sorting Arms','Candy-Cane Rollers','Tinsel Teletracks','The Great Gift Loop'],
 ['Turbo Gift Press','Perfect Assembly','Clockwork Molds','Evergreen Assembly Lines','Santa’s Master Dies','The North Pole Foundry'],
 ['Enchanted Tools','Aurora Amplifier','Starlight Chisels','Runes of Winter','The Evergreen Grimoire','Solstice Enchantments'],
 ['Extra Ovens','Midnight Bakers','Molasses Mixers','Sugar-Dusted Hearths','The Royal Recipe Book','The Longest Night Bake'],
 ['Express Sleighs','Rudolph’s Flight Path','Silver Bell Harnesses','Aurora Navigation','Star-Chart Dispatch','Christmas Eve Airlift']
];
const newTitles={
 candy:['Peppermint Molds','Sugar Thermometers','Candy Cane Cranks','Striped Sugar Rollers','Spun Sugar Wheels','North Pole Confectionery'],
 toy:['Tin Soldier Patterns','Wooden Train Jigs','Nutcracker Lathes','Dollhouse Workshops','Heirloom Toy Plans','Santa’s Toy Chest'],
 sleigh:['Polished Runners','Velvet Harnesses','Silver Sleigh Bells','Starlit Route Maps','Royal Sleighworks','Christmas Eve Express'],
 portal:['Holly Archway','Aurora Glass','Snowglobe Lenses','Silver Keyframes','Starlight Passage','The Midnight Gateway'],
 star:['Gilded Star Points','Solstice Facets','Starlight Filigree','Aurora Prisms','Celestial Crown','The North Star']
};
const seedList=Array.from({length:128},(_,i)=>Math.imul(i+1,2654435761)>>>0);
const baseline={id:'classic-seven',ids:controlIds,cost:[25,150,700,3000,12000,40000,150000],rate:[1,5,20,60,150,450,1500],reveal:[0,2050,27000,190000,800000,4500000,23000000],goal:275e6,support:true,tiers,factors};
const base={id:'trial',ids:keys.map((_,i)=>i),cost:[25,150,325,700,1450,3000,12000,40000,150000,650000,2800000,12000000],rate:[1,5,10,20,36,60,150,450,1500,5800,22000,85000],reveal:[0,1650,8500,33000,125000,440000,1500000,5500000,19000000,65000000,210000000,650000000],goal:2.5e9,support:false,tiers,factors};
function catalog(cfg){
 const bs=cfg.ids.map((id,i)=>({name:cfg.id.startsWith('classic-seven')?controlNames[i]:names[id],key:keys[id],baseCost:cfg.cost[i],production:cfg.rate[i],unlockAt:cfg.reveal[i],owned:0,cost:cfg.cost[i],effectiveProduction:cfg.rate[i],tiers:[]}));
 const us=[];
 for(let t=0;t<cfg.tiers.length;t++)for(const [i,b] of bs.entries()){
   const id=cfg.ids[i],old=controlIds.indexOf(id);
   const u={id:t===0&&legacy[id]?legacy[id]:('classic-'+b.key+'-'+(t+1)),name:(old<0?newTitles[b.key]:controlTitles[old])[t],tier:t+1,cost:b.baseCost*cfg.factors[t],requiredOwned:cfg.tiers[t],building:b};
   b.tiers.push(u);us.push(u);
 }
 const mittens={id:'cozy-mittens',name:'Cozy Mittens',lifetimeRequired:5000,cost:340,clickPower:6};
 const gloves={id:'golden-ribbon-gloves',name:'Golden Ribbon Gloves',lifetimeRequired:250000,cost:2700,clickPower:30,prerequisite:mittens};
 if(cfg.support){
   const wrap=bs.find(b=>b.key==='station');
   us.push({id:'golden-wrapping-paper',name:'Golden Wrapping Paper',cost:3200,requiredOwned:8,building:wrap,prerequisite:wrap.tiers[0],discountPercent:12});
 }
 us.push(mittens,gloves);
 if(cfg.support)us.push({id:'christmas-spirit',name:'Christmas Spirit',lifetimeRequired:179e6,cost:8e6,multiplier:1.25});
 return {bs,us};
}
function boot(cfg,onEarn){
 const {bs,us}=catalog(cfg),s={presents:0,lifetimePresents:0,presentsPerSecond:0,presentsPerClick:1,purchasedUpgrades:new Set()};
 let now=0,nextTick=Infinity;const owned=s.purchasedUpgrades;
 const price=(b,n=b.owned)=>Math.ceil(b.baseCost*Math.pow(1.15,n));
 const livePrice=b=>owned.has('golden-wrapping-paper')?Math.ceil(b.baseCost*Math.pow(1.15,b.owned)*88/100):b.cost;
 const allowed=u=>(!u.prerequisite||owned.has(u.prerequisite.id))&&(u.building?u.building.owned>=u.requiredOwned:s.lifetimePresents>=u.lifetimeRequired);
 const output=b=>b.owned*b.effectiveProduction;
 function recalc(){
   const global=owned.has('christmas-spirit')?1.25:1;
   let pps=0;
   for(const b of bs){
     let unit=b.production*global;for(const u of b.tiers)if(owned.has(u.id))unit*=2;
     b.effectiveProduction=unit;pps+=output(b);
   }
   s.presentsPerSecond=pps;s.presentsPerClick=owned.has('golden-ribbon-gloves')?30:owned.has('cozy-mittens')?6:1;
 }
 function earn(type,amount){s.presents+=amount;s.lifetimePresents+=amount;onEarn(type,amount,s);}
 return {game:s,buildings:bs,upgrades:us,goal:cfg.goal,scale:1.15,now:()=>now,currentPlaytimeMs:()=>0,visible(){},
   advance(to){while(nextTick<=to){now=nextTick;nextTick+=1000;earn('building',s.presentsPerSecond);}now=to;},
   makePresent(){earn('click',s.presentsPerClick);},nextBuildingCost:price,buildingPrice:livePrice,
   isUpgradeUnlocked:allowed,isBuildingUnlocked:b=>s.lifetimePresents>=b.unlockAt,hasUpgrade:u=>owned.has(u.id),
   buildingOutput:output,recalculateProduction:recalc,timedBonuses:[],
   buyBuilding(i){const b=bs[i],cost=livePrice(b);if(s.lifetimePresents<b.unlockAt||s.presents<cost)return;
     s.presents-=cost;b.owned++;b.cost=price(b);recalc();if(nextTick===Infinity)nextTick=now+1000;},
   buyUpgrade(u){if(!allowed(u)||owned.has(u.id)||s.presents<u.cost)return;s.presents-=u.cost;owned.add(u.id);recalc();return true;}
 };
}
module.exports={names,keys,controlIds,baseline,base,catalog,boot,seedList};
