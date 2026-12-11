'use strict';

// Numerical research model. The live game and its saves are never written.
const original = require('./economy.cjs');
const scalingNames = [
  'Enchanted Mittens', 'Cranberry Gloves', 'Evergreen Gloves',
  'Frostwoven Gloves', "Santa's Golden Gloves", 'Aurora Gloves'
];
const scalingIds = ['enchanted-mittens','cranberry-gloves','evergreen-gloves',
  'frostwoven-gloves','santas-golden-gloves','aurora-gloves'];

function catalog(cfg) {
  const result = original.catalog(cfg);
  for (const [index, required] of (cfg.manualGates ?? []).entries()) {
    result.us.push({
      id: scalingIds[index], name: scalingNames[index], scaling: true,
      manualRequired: required, cost: cfg.clickPrices[index]
    });
  }
  return result;
}

function boot(cfg, onEarn) {
  const {bs,us} = catalog(cfg);
  const s = {
    presents: 0, lifetimePresents: 0, manualPresents: 0,
    presentsPerSecond: 0, presentsPerClick: 1, purchasedUpgrades: new Set(),
    manualBase: 0, scalingGross: {}, scalingRecoup: {}
  };
  let now = 0;
  let nextTick = Infinity;
  const purchased = s.purchasedUpgrades;
  const price = (building, owned = building.owned) =>
    Math.ceil(building.baseCost * Math.pow(1.15,owned));
  function allowed(upgrade) {
    if (upgrade.prerequisite && !purchased.has(upgrade.prerequisite.id)) return false;
    if (upgrade.scaling) return s.manualPresents >= upgrade.manualRequired;
    return upgrade.building ? upgrade.building.owned >= upgrade.requiredOwned
      : s.lifetimePresents >= upgrade.lifetimeRequired;
  }
  function output(building) {
    return building.owned * building.effectiveProduction;
  }
  function recalculate() {
    let pps = 0;
    for (const building of bs) {
      const tiers = building.tiers.filter(upgrade=>purchased.has(upgrade.id)).length;
      building.effectiveProduction = building.production * 2 ** tiers;
      pps += output(building);
    }
    const base = purchased.has('golden-ribbon-gloves') ? 30
      : purchased.has('cozy-mittens') ? 6 : 1;
    const scaling = us.filter(upgrade=>upgrade.scaling && purchased.has(upgrade.id)).length;
    s.presentsPerSecond = pps;
    s.presentsPerClick = base + Math.floor(pps * scaling * 0.01);
  }
  function earn(kind, amount) {
    s.presents += amount;
    s.lifetimePresents += amount;
    if (kind === 'click') {
      s.manualPresents += amount;
      const base = purchased.has('golden-ribbon-gloves') ? 30 : purchased.has('cozy-mittens') ? 6 : 1;
      s.manualBase += base;
      let active = 0;
      for (const upgrade of us) {
        if (!upgrade.scaling || !purchased.has(upgrade.id)) continue;
        const before = Math.floor(s.presentsPerSecond * active * 0.01);
        const after = Math.floor(s.presentsPerSecond * ++active * 0.01);
        s.scalingGross[upgrade.id] = (s.scalingGross[upgrade.id] ?? 0) + after - before;
        if (s.scalingRecoup[upgrade.id] === undefined && s.scalingGross[upgrade.id] >= upgrade.cost) {
          s.scalingRecoup[upgrade.id] = Math.round(now) / 1000;
        }
      }
    }
    onEarn(kind,amount,s);
  }
  return {
    game:s, buildings:bs, upgrades:us, goal:cfg.goal, scale:1.15,
    now:()=>now, currentPlaytimeMs:()=>0, visible(){},
    advance(to) {
      while(nextTick<=to) {
        now=nextTick;
        nextTick+=1000;
        earn('building',s.presentsPerSecond);
      }
      now=to;
    },
    makePresent(){earn('click',s.presentsPerClick);},
    nextBuildingCost:price,buildingPrice:building=>building.cost,
    isUpgradeUnlocked:allowed,isBuildingUnlocked:building=>s.lifetimePresents>=building.unlockAt,
    hasUpgrade:upgrade=>purchased.has(upgrade.id),buildingOutput:output,recalculateProduction:recalculate,timedBonuses:[],
    buyBuilding(index) {
      const building=bs[index],cost=building.cost;
      if (s.lifetimePresents<building.unlockAt || s.presents<cost) return;
      s.presents-=cost;
      building.owned++;
      building.cost=price(building);
      recalculate();
      if(nextTick===Infinity)nextTick=now+1000;
    },
    buyUpgrade(upgrade) {
      if (!allowed(upgrade) || purchased.has(upgrade.id) || s.presents<upgrade.cost) return;
      s.presents-=upgrade.cost;
      purchased.add(upgrade.id);
      recalculate();
      return true;
    }
  };
}

module.exports={...original,catalog,boot,scalingIds,scalingNames};
