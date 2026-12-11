'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {boot}=require('../Node/game-clock.cjs'),{run}=require('./simulator/treat-replay.cjs'),cfg=require('./simulator/recommended.json'),c=require('./final-config.cjs');
const source=new vm.Script(fs.readFileSync(path.resolve(__dirname,'../../classic.js'),'utf8'));
let comparisons=0;const rows=[];
const G=require('../../golden-presents.js');
for(const [profile,cps,seed] of [['B',3,1],['B',5,2026],['B',10,97],['C',3,97],['C',5,1],['C',10,2026],['A',1/3,2026],['D',0,1]]){
 const r=run({...cfg,...c,trace:true,attention:{kind:profile,seed}},profile,seed,{cps});
 const zero={version:3,presents:0,lifetimePresents:0,lifetimeManualPresents:0,buildingCounts:{},purchasedUpgrades:[],playtime:{elapsedMs:0,partial:false},goldenPresents:G.create(seed,0).snapshot(0)};
 const e=boot(source,()=>{},new Map([['santas-workshop-v1.7.1-christmas-treats',JSON.stringify(zero)]]));
 let maxDifference=0,firstDifference=null;
 for(const a of r.engineLog.actions){
  e.advance(a.t);if(a.kind==='click')e.makePresent();else if(a.kind==='building')e.buyBuilding(e.buildings.findIndex(b=>b.id===a.id));else if(a.kind==='upgrade')e.buyUpgrade(e.upgrades.find(u=>u.id===a.id));else e.collectGoldenPresent(a.id);
  const expected={presents:a.presents,life:a.life,manual:a.manual,pps:a.pps,ppc:a.ppc},actual={presents:e.game.presents,life:e.game.lifetimePresents,manual:e.game.lifetimeManualPresents,pps:e.game.presentsPerSecond,ppc:e.game.presentsPerClick};
  for(const k of Object.keys(actual)){const d=Math.abs(actual[k]-expected[k]);maxDifference=Math.max(maxDifference,d);if(d>.002&&!firstDifference)firstDifference={t:a.t,kind:a.kind,id:a.id,field:k,difference:d};comparisons++;}
  assert.deepEqual(JSON.parse(JSON.stringify(e.buildings.map(b=>b.owned))),a.owned,profile+' ownership at '+a.t);comparisons++;
  assert.deepEqual(JSON.parse(JSON.stringify([...e.game.purchasedUpgrades])),a.upgrades,profile+' upgrades at '+a.t);comparisons++;
 }
 const row={profile,cps,seed,completionSeconds:r.goalTime,actions:r.engineLog.actions.length,maxDifference,firstDifference};rows.push(row);console.log(JSON.stringify(row));
}
fs.writeFileSync(path.resolve(__dirname,'../results/shipping-model-comparison.json'),JSON.stringify({comparisons,runs:rows,scope:'Full audited policy action traces replayed against actual shipping classic.js, with real Golden Present engine, fake DOM/clock. Numerical differences are reported, never silently rebalanced.'},null,2));
