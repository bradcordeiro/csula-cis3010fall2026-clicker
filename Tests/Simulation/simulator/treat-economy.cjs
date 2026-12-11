'use strict';
// ANALYSIS ONLY. Uses the shipping v1.7.0 Golden Present rules. Never loaded by the game.
const base=require('./click-economy.cjs');
const G=require('../reference/golden-presents.reference.cjs');
const round=n=>Number(n.toFixed(3));
const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const copy=x=>JSON.parse(JSON.stringify(x));
function catalog(cfg){const c=base.catalog(cfg);for(const u of cfg.treats??[])c.us.push({...u,treat:true});return c;}
function boot(cfg,onEarn){
 const {bs,us}=catalog(cfg),purchased=new Set();
 const s={presents:0,lifetimePresents:0,manualPresents:0,presentsPerSecond:0,presentsPerClick:1,purchasedUpgrades:purchased,basePPS:0,global:1,manualBase:0,scalingGross:{},scalingRecoup:{}};
 const attention={kind:'B',seed:1,...cfg.attention};const detect=rng(attention.seed^0x7c631a57);
 const golden=cfg.golden?.enabled!==false,gp=G.create(attention.seed,0);gp.update(0,golden);
 let now=0,lastTick=null,nextTick=Infinity,claimAt=Infinity,focused=true,blockedUntil=-Infinity;
 const metrics={roundingResidual:0,spawned:0,caught:0,missed:0,counts:{lucky:0,frenzy:0,click:0},luckyGain:0,bonusAutomatic:0,treatGross:{},events:[],actions:[],discoveries:{},affordable:{},treats:[]};
 const has=u=>purchased.has(u.id),price=(b,n=b.owned)=>Math.ceil(b.baseCost*1.15**n);
 const baseClick=()=>purchased.has('golden-ribbon-gloves')?30:purchased.has('cozy-mittens')?6:1;
 const gloves=()=>us.filter(u=>u.scaling&&has(u)).length;
 function allowed(u){if(u.prerequisite&&!has(u.prerequisite))return false;return u.scaling?s.manualPresents>=u.manualRequired:u.building?u.building.owned>=u.requiredOwned:s.lifetimePresents>=u.lifetimeRequired;}
 const output=b=>round(b.owned*b.effectiveProduction);
 function recalculate(){let raw=0;s.global=us.filter(u=>u.treat&&has(u)).reduce((x,u)=>x*(1+u.power/100),1);const m=gp.modifiers(now);
  for(const b of bs){const unit=b.production*2**b.tiers.filter(has).length;raw+=b.owned*unit;b.effectiveProduction=unit*s.global*m.production;}
  s.basePPS=raw*s.global;s.presentsPerSecond=s.basePPS*m.production;s.presentsPerClick=(baseClick()+Math.floor(s.presentsPerSecond*gloves()*.01))*m.clicking;
 }
 function observe(){for(const u of us){if(!u.treat||has(u)||!allowed(u))continue;metrics.discoveries[u.id]??=now/1000;if(s.presents>=u.cost)metrics.affordable[u.id]??=now/1000;}}
 function earn(kind,amount){
  for(const u of us){if(!u.treat||!has(u))continue;const row=metrics.treatGross[u.id]??={automatic:0,manual:0,recoup:null};
   if(kind==='building')row.automatic+=amount*(1-1/(1+u.power/100));
   if(kind==='click')row.manual+=s.presentsPerClick-(baseClick()+Math.floor(s.presentsPerSecond/(1+u.power/100)*gloves()*.01))*gp.modifiers(now).clicking;
   if(row.recoup===null&&row.automatic+row.manual>=u.cost)row.recoup=now/1000;
  }
 const prior=s.lifetimePresents,priorBank=s.presents;s.presents=round(s.presents+amount);s.lifetimePresents=round(s.lifetimePresents+amount);metrics.roundingResidual=round(metrics.roundingResidual+round((s.lifetimePresents-prior)-(s.presents-priorBank)));if(kind==='click'){s.manualPresents=round(s.manualPresents+amount);s.manualBase+=baseClick()*gp.modifiers(now).clicking;}observe();onEarn(kind,round(s.lifetimePresents-prior),s);}
 function record(kind,id){if(cfg.trace)metrics.actions.push({kind,id,t:now,presents:s.presents,life:s.lifetimePresents,manual:s.manualPresents,pps:s.presentsPerSecond,ppc:s.presentsPerClick,owned:bs.map(b=>b.owned),upgrades:[...purchased]});}
 function plan(p){
  if(attention.kind==='D'){const sec=now/1000;const visit=sec<35?sec:25+Math.ceil((sec-25)/120)*120;claimAt=(visit===sec?sec:visit)*1000+1000;if(sec>=25&&(sec-25)%120<9)claimAt=now+1000;}
  else{if(detect()>=(attention.catchProbability??(attention.kind==='A'?.65:.95))){claimAt=Infinity;return;}claimAt=now+1000*(attention.kind==='A'?1+detect()*5:.75+detect()*1.25);}
  if(claimAt>=p.expiresAt)claimAt=Infinity;
 }
 function settle(){
  const before=gp.peek().present;gp.update(now,golden&&(!cfg.hiddenWhenAway||focused));const after=gp.peek().present;
  if(before&&!after){metrics.missed++;metrics.events.push({t:now/1000,id:before.id,reward:'missed'});claimAt=Infinity;}
  if(after&&after.id!==before?.id){metrics.spawned++;plan(after);}
  recalculate();
  if(lastTick!==null){const elapsed=Math.floor((now-lastTick)/1000);if(elapsed>0){const through=lastTick+elapsed*1000;const seconds=gp.productionSeconds(lastTick,through);lastTick=through;nextTick=through+1000;gp.prune(through);metrics.bonusAutomatic+=s.basePPS*(seconds-elapsed);earn('building',s.basePPS*seconds);}}
  else gp.prune(now);
 }
 function claim(){const present=gp.peek().present;if(!present)return;const before={bank:s.presents,pps:s.presentsPerSecond,basePPS:s.basePPS};const result=gp.claim(present.id,s.presents,s.presentsPerSecond,now);if(!result)return;metrics.caught++;metrics.counts[result.reward]++;claimAt=Infinity;blockedUntil=now+(attention.switchDelayMs??0);recalculate();if(result.reward==='lucky'){metrics.luckyGain+=result.amount;earn('golden-lucky',result.amount);}metrics.events.push({t:now/1000,id:present.id,reward:result.reward,...before,amount:result.amount,afterPPS:s.presentsPerSecond,clickPower:s.presentsPerClick});record('claim',present.id);}
 function advance(to){if(to<now)throw Error('Backwards clock');let guard=0;
  while(true){const next=Math.min(nextTick,Math.max(now+0.000001,gp.nextWake(now)),claimAt);if(next>to||!Number.isFinite(next)||s.lifetimePresents>=cfg.goal)break;if(++guard>1e5)throw Error('Scheduler loop');now=next;settle();if(s.lifetimePresents>=cfg.goal)break;if(claimAt<=now)claim();}
  now=to;if(s.lifetimePresents<cfg.goal)settle();
 }
 function buyBuilding(i){settle();const b=bs[i],cost=b.cost;if(s.lifetimePresents<b.unlockAt||s.presents<cost)return;s.presents=round(s.presents-cost);b.owned++;b.cost=price(b);recalculate();if(lastTick===null){lastTick=now;nextTick=now+1000;}observe();record('building',b.key);}
 function buyUpgrade(u){settle();if(!allowed(u)||has(u)||s.presents<u.cost)return;const before={pps:s.presentsPerSecond,ppc:s.presentsPerClick,basePPS:s.basePPS,bank:s.presents,global:s.global};s.presents=round(s.presents-u.cost);purchased.add(u.id);recalculate();observe();if(u.treat)metrics.treats.push({id:u.id,t:now/1000,cost:u.cost,power:u.power,life:s.lifetimePresents,bankBefore:before.bank,ppsBefore:before.pps,ppsAfter:s.presentsPerSecond,ppcBefore:before.ppc,ppcAfter:s.presentsPerClick,unbuffedBefore:before.basePPS,unbuffedAfter:s.basePPS,globalBefore:before.global,globalAfter:s.global});record('upgrade',u.id);return true;}
 return{game:s,buildings:bs,upgrades:us,goal:cfg.goal,scale:1.15,now:()=>now,currentPlaytimeMs:()=>0,timedBonuses:[],advance,makePresent(){settle();if(now<blockedUntil)return;earn('click',s.presentsPerClick);record('click');},nextBuildingCost:price,buildingPrice:b=>b.cost,isUpgradeUnlocked:allowed,isBuildingUnlocked:b=>s.lifetimePresents>=b.unlockAt,hasUpgrade:has,buildingOutput:output,recalculateProduction:recalculate,buyBuilding,buyUpgrade,visible(v){focused=v;settle();},effectKey:()=>Object.values(gp.modifiers(now)).join('/'),goldenSnapshot:()=>copy({...metrics,basePPS:s.basePPS,global:s.global}),initialGolden:()=>G.create(attention.seed,0).snapshot(0),claim,peek:()=>gp.peek()};
}
module.exports={...base,catalog,boot};
