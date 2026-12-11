'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {boot,source}=require('./engine.cjs');
const round=x=>Number(x.toFixed(3));
const samplePoints=[100,900,4000,10000,18000,70000,75000,250000,350000,500000,1000000,1250000,2500000,3750000,5000000];
function rng(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
const short=['Elf','Wrap','Belt','Machine','Magic','Ginger','Reindeer'];
const profiles={A:{cps:1/3,period:15},B:{cps:3,period:2},C:{cps:3,period:1},D:{cps:0,period:120}};

function run(program, profile, options={}) {
  const {cps,period}=Object.assign({},profiles[profile],options);
  const seed=options.seed??1, random=rng(seed);
  const byBuilding=Array(7).fill(0);
  const rewards={},milestones={},whenUp={},first={},afford={},buys=[],unlocks={},bonusEvents=[],samples=[];
  const whenEligible={};
  // Audit measurements only. None of these values enter a purchase or an earning calculation.
  const focus=['master-elf-academy','golden-wrapping-paper','conveyor-overdrive','cozy-mittens','golden-ribbon-gloves'];
  const returns=Object.fromEntries(focus.map(id=>[id,{gross:0,recoup:null}]));
  function record(id,amount,t){
    const row=returns[id];row.gross=round(row.gross+amount);
    if(row.recoup===null && row.gross>=byId[id].cost)row.recoup=t;
  }
  let clicks=0,spent=0,goalTime=null,final=null,live,cache=null,cacheKey='';
  const game=boot(program,(kind,amount,state)=>{
    if(goalTime!==null)return;
    const t=round(game.now()/1000);
    if(options.measure!==false){
      if(kind==='click'){
        if(state.purchasedUpgrades.has('master-elf-academy')){
          const academy=byId['master-elf-academy'];
          record(academy.id,Math.min(academy.maxBonus,Math.floor(bs[0].owned/academy.bonusStep)),t);
        }
        if(state.purchasedUpgrades.has('golden-ribbon-gloves'))
          record('golden-ribbon-gloves',byId['golden-ribbon-gloves'].clickPower-byId['cozy-mittens'].clickPower,t);
        else if(state.purchasedUpgrades.has('cozy-mittens'))record('cozy-mittens',byId['cozy-mittens'].clickPower-1,t);
      } else if(state.purchasedUpgrades.has('conveyor-overdrive')){
        let unit=bs[3].production;
        if(state.purchasedUpgrades.has('turbo-gift-press'))unit*=2;
        if(state.purchasedUpgrades.has('aurora-amplifier'))unit*=1+byId['aurora-amplifier'].productionBonus;
        if(state.purchasedUpgrades.has('christmas-spirit'))unit*=byId['christmas-spirit'].multiplier;
        const added=round(game.buildingOutput(bs[3])-round(unit)*bs[3].owned);
        const seconds=kind==='building'?(state.presentsPerSecond?amount/state.presentsPerSecond:0):byId[kind].bonusSeconds;
        record('conveyor-overdrive',added*seconds,t);
      }
    }
    rewards[kind]=round((rewards[kind]??0)+amount);
    if(kind==='click')clicks++;
    if(kind==='building' && state.presentsPerSecond>0) {
      const seconds=amount/state.presentsPerSecond;
      bs.forEach((b,i)=>{byBuilding[i]=round(byBuilding[i]+seconds*game.buildingOutput(b));});
    }
    if(kind!=='click' && kind!=='building') bonusEvents.push({t,kind,amount});
    const before=round(state.lifetimePresents-amount);
    if(options.measure!==false && specials.some(u=>before<u.lifetimeRequired&&state.lifetimePresents>=u.lifetimeRequired)) noteGates(t);
    if(marks[pending]<=state.lifetimePresents){
      while(pending<marks.length && marks[pending]<=state.lifetimePresents){
        const n=marks[pending++];
        milestones[n]={t,pps:state.presentsPerSecond,lifetime:state.lifetimePresents,cash:state.presents};
      }
    }
    for(let i=1;i<7;i++) if(unlocks[i]===undefined && state.lifetimePresents>=bs[i].unlockAt) unlocks[i]=t;
    checkAfford(t);
    if(before<goal && state.lifetimePresents>=goal) {
      goalTime=t;
      final={pps:state.presentsPerSecond,clickPower:state.presentsPerClick,life:state.lifetimePresents,
        bank:state.presents,owned:bs.map(x=>x.owned),output:bs.map(game.buildingOutput),
        nextPrices:bs.map(game.buildingPrice),unitRates:bs.map(x=>x.effectiveProduction),
        hidden:profile==='D' && !live,tracked:game.currentPlaytimeMs()/1000};
    }
  });
  const goal=options.goal??game.goal,marks=[...new Set([...samplePoints.filter(x=>x<goal),goal])].sort((a,b)=>a-b);
  let pending=0;
  const s=game.game,bs=game.buildings,us=game.upgrades;
  const byId=Object.fromEntries(us.map(u=>[u.id,u]));
  const specials=us.filter(u=>!u.building);
  function noteGates(t){
    for(const u of us)if(whenEligible[u.id]===undefined && game.isUpgradeUnlocked(u))whenEligible[u.id]=t;
  }
  for(const [i,unlock] of Object.entries(options.reveals??{}))bs[Number(i)].unlockAt=unlock;
  for(const [id,changes] of Object.entries(options.upgrades??{})){
    const up=us.find(z=>z.id===id);
    if(!up)throw Error('Unknown upgrade in comparison');
    Object.assign(up,changes);
  }
  if(options.reindeerPrice!==undefined){bs[6].baseCost=options.reindeerPrice;bs[6].cost=game.nextBuildingCost(bs[6]);}
  if(options.firstShip!==undefined)game.timedBonuses.find(x=>x.upgrade.id==='rudolphs-flight-path').remainingMs=options.firstShip*1000;
  if(options.expressAt!==undefined) us.find(x=>x.id==='express-sleighs').requiredOwned=options.expressAt;
  if(options.rudolphAt!==undefined) us.find(x=>x.id==='rudolphs-flight-path').requiredOwned=options.rudolphAt;
  if(options.reveal!==undefined) bs[6].unlockAt=options.reveal;
  if(options.reindeerUnit!==undefined){bs[6].production=options.reindeerUnit;game.recalculateProduction();}
  if(options.glovesCost!==undefined) us.find(x=>x.id==='golden-ribbon-gloves').cost=options.glovesCost;
  if(options.rudolphSeconds!==undefined) us.find(x=>x.id==='rudolphs-flight-path').bonusSeconds=options.rudolphSeconds;
  unlocks[0]=0;live=true;
  function checkAfford(t) {
    for(let i=0;i<bs.length;i++)if(afford[i]===undefined && game.isBuildingUnlocked(bs[i]) && s.presents>=game.buildingPrice(bs[i]))afford[i]=t;
  }
  const owned=u=>s.purchasedUpgrades.has(u.id);
  function candidates() {
    const b=bs.flatMap((x,i)=>game.isBuildingUnlocked(x)?[{type:'b',i,item:x,price:game.buildingPrice(x)}]:[]);
    const u=us.flatMap((x,i)=>!owned(x)&&game.isUpgradeUnlocked(x)?[{type:'u',i,item:x,price:x.cost}]:[]);
    return {b,u};
  }
  function execute(o) {
    if(!o||o.price>s.presents||goalTime!==null)return false;
    const old=s.presents, rate=s.presentsPerSecond, life=s.lifetimePresents, t=round(game.now()/1000);
    if(o.type==='b') {
      if(options.measure!==false && s.purchasedUpgrades.has('golden-wrapping-paper')){
        const otherPercent=o.i===6&&s.purchasedUpgrades.has('midnight-bakers')?100-byId['midnight-bakers'].discountPercent:100;
        const full=otherPercent===100?game.nextBuildingCost(o.item):
          Math.ceil(o.item.baseCost*Math.pow(game.scale,o.item.owned)*otherPercent/100);
        record('golden-wrapping-paper',full-o.price,t);
      }
      const n=o.item.owned;game.buyBuilding(o.i);assert.equal(o.item.owned,n+1);
      if(n===0)first[o.i]=t;
    } else {
      assert.equal(game.buyUpgrade(o.item),true);whenUp[o.item.id]=t;
    }
    assert.equal(s.lifetimePresents,life); assert.equal(round(old-s.presents),o.price);
    spent+=o.price;
    if(options.measure!==false)noteGates(t);
    buys.push({t,type:o.type,item:o.item.name,price:o.price,newCount:o.type==='b'?o.item.owned:1,
      beforePPS:rate,pps:s.presentsPerSecond,life,cash:s.presents,clickPower:s.presentsPerClick});
    checkAfford(t);cache=null;return true;
  }
  function income() {
    let rate=s.presentsPerSecond+s.presentsPerClick*cps;
    for(const bonus of game.timedBonuses)if(owned(bonus.upgrade))rate+=game.bonusAmount(bonus)/45;
    return rate;
  }
  function strategicOptions(b,u) {
    const oldRate=income(),choices=[];
    function value(o,list,price,tag) {
      let savingsFlow=0;
      for(const step of list){
        if(step.type==='b')step.item.owned++;else {
          s.purchasedUpgrades.add(step.item.id);
          // Budget assumptions are used for *ranking* discounts only, never as earned presents.
          if(step.item.id==='golden-wrapping-paper')savingsFlow+=0.7*oldRate*(step.item.discountPercent/100);
          if(step.item.id==='midnight-bakers' && game.isBuildingUnlocked(bs[6]))savingsFlow+=0.7*oldRate*0.5*(step.item.discountPercent/100);
        }
      }
      game.recalculateProduction();const gain=income()-oldRate+savingsFlow;
      for(const step of [...list].reverse())if(step.type==='b')step.item.owned--;else s.purchasedUpgrades.delete(step.item.id);
      game.recalculateProduction();
      if(gain>0)choices.push({o,price,gain,tag});
    }
    for(const o of [...b,...u])value(o,[o],o.price,'single');
    for(const o of b)for(const upgrade of us){
      if(upgrade.building!==o.item||owned(upgrade)|| (upgrade.prerequisite&&!owned(upgrade.prerequisite)))continue;
      const n=upgrade.requiredOwned-o.item.owned;
      if(n<1||n>3)continue;
      let sum=upgrade.cost;
      for(let k=0;k<n;k++){
        const orig=o.item.owned,origCost=o.item.cost;
        o.item.owned=orig+k;o.item.cost=game.nextBuildingCost(o.item);
        sum+=game.buildingPrice(o.item);o.item.owned=orig;o.item.cost=origCost;
      }
      const steps=[...Array(n).fill(o),{type:'u',item:upgrade}];
      value(o,steps,sum,'bundle');
    }
    return choices;
  }
  function pick() {
    const {b,u}=candidates(); const ab=b.filter(x=>x.price<=s.presents),au=u.filter(x=>x.price<=s.presents);
    if(profile==='A'){
      if(au.length && (!ab.length||random()<0.4))return au[Math.floor(random()*au.length)];
      const newest=ab.slice(-3);return newest.length?newest[Math.floor(random()*newest.length)]:null;
    }
    if(profile==='D')return au.sort((a,b)=>a.price-b.price)[0]??ab.at(-1);
    if(profile==='B') {
      // A hands-on collector saves briefly for a new department or an unlocked upgrade.
      const incomeNow=s.presentsPerSecond+s.presentsPerClick*cps;
      const fresh=b.filter(x=>x.item.owned===0).at(-1);
      if(fresh && fresh.price<=s.presents+(options.saveNew??25)*incomeNow)return fresh;
      const preferred=[...u].sort((a,b)=>a.price-b.price)[0];
      if(preferred&&preferred.price<=s.presents+(options.saveUp??10)*incomeNow)return preferred;
      return ab.at(-1);
    }
    const key=b.map(x=>x.i).join(',')+'/'+u.map(x=>x.i).join(',');
    if(!cache||cacheKey!==key){cache=strategicOptions(b,u);cacheKey=key;}
    let best=null,bestScore=Infinity;
    const revenue=income(),toFinish=(goal-s.lifetimePresents)/Math.max(revenue,.001);
    for(const c of cache){
      const wait=Math.max(0,c.price-s.presents)/revenue;
      if(wait>=toFinish)continue;
      const score=wait+c.price/c.gain;
      if(score<bestScore){best=c.o;bestScore=score;}
    }
    return best;
  }
  for(let sec=1;goalTime===null && sec<=86400;sec++){
    let prompt=profile==='D'?(sec<=25?1:0):Math.floor(sec*cps+1e-9)-Math.floor((sec-1)*cps+1e-9);
    for(let j=1;j<=prompt&&goalTime===null;j++){
      game.advance(Math.round((sec-1+j/prompt)*1000));if(goalTime===null)game.makePresent();
    }
    game.advance(sec*1000); if(goalTime!==null)break;
    if(profile==='D'){
      const window=options.visibleSeconds??10;
      live=sec<25+window||((sec-25)%period<window && sec>=25);game.visible(live);
      if(sec===25)execute({type:'b',i:0,item:bs[0],price:game.buildingPrice(bs[0])});
      else if(sec>25&&(sec-25)%period===0)for(let j=0;j<6;j++){if(!execute(pick()))break;}
    } else if(sec%(options.latePeriod&&first[6]!==undefined?options.latePeriod:period)===0)execute(pick());
    if(sec%15===0)samples.push({t:sec,life:s.lifetimePresents,pps:s.presentsPerSecond});
  }
  assert.notEqual(goalTime,null,'policy did not reach the goal within 24 h');
  assert.equal(round(final.life-final.bank),spent);
  assert.equal(round(Object.values(rewards).reduce((a,b)=>a+b,0)),final.life);
  assert.equal(s.purchasedUpgrades.size,Object.keys(whenUp).length);
  assert.equal(round(byBuilding.reduce((a,b)=>a+b,0)),rewards.building);
  const observed=final.hidden?25+Math.ceil((goalTime-25)/period)*period:goalTime;
  return {profile,seed,options,goal,goalTime,observed,clicks,spent,rewards,byBuilding,final,unlocks,afford,first,whenUp,buys,bonusEvents,milestones,samples,returns,whenEligible};
}
module.exports={run,profiles,short};
