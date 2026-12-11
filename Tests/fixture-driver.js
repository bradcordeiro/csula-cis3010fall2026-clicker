"use strict";
// Test access stays entirely in this separate fixture document.
window.santaTest = {
 snapshot(){return {presents:game.presents,life:game.lifetimePresents,manual:game.lifetimeManualPresents,pps:game.presentsPerSecond,ppc:game.presentsPerClick,
  base:unbuffedPresentsPerSecond,owned:buildings.map(b=>b.owned),upgrades:[...game.purchasedUpgrades],golden:goldenPresents.snapshot(Date.now()),modifiers:goldenPresents.modifiers(Date.now()),key:SAVE_KEY};},
 advance(ms){santaTestEnvironment.advance(ms);serviceGoldenPresents();},
 claim(){const p=goldenPresents.peek().present;if(p)collectGoldenPresent(p.id);},
 service:serviceGoldenPresents,save:saveProgress,
 rules:window.SantaGoldenPresents.RULES,
 treatFactor:()=>treatProductionMultiplier(),
 metadata(){return {buildings:buildings.map(b=>({id:b.id,name:b.name,cost:b.baseCost,production:b.production,unlock:b.unlockAt})),upgrades:upgrades.map(u=>({id:u.id,cost:u.cost,owned:u.requiredOwned,manual:u.manualRequired,life:u.lifetimeRequired,building:u.building?.id,tier:u.tier,power:u.power,treat:u.treat}))};},
 buyBuilding(index,quantity=1){purchaseQuantity=quantity;buyBuilding(index);},
 buyUpgrade(id){return buyUpgrade(upgrades.find(u=>u.id===id));},
 setHidden(v){santaTestEnvironment.setHidden(v);},
 setDialog(open){if(open)ui.victoryDialog.showModal();else{ui.victoryDialog.close();serviceGoldenPresents();}},
 progress:()=>({value:ui.progress.value,max:ui.progress.max,text:ui.progressPercent.textContent,dialog:ui.victoryDialog.open}),
 metrics:santaTestEnvironment.metrics
};
