'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const game=path.resolve(__dirname,'../..');const G=require(path.join(game,'golden-presents.js'));
let checks=0;const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;},ok=(v,label)=>{assert.ok(v,label);checks++;};
const now=1_800_000_000_000;
function snap(seed,extra={}){return {version:1,randomState:seed,serial:1,previous:'',remainingMs:0,present:{id:'fixture',expiresAt:now+13000,placementSeed:seed},frenzy:null,click:null,savedAt:now,...extra};}
function seeded(seed,extra){const g=G.create(1,now);eq(g.load(snap(seed,extra),now),true,'valid fixture loads');g.update(now,true);return g;}
const found={};for(let seed=0;seed<10000&&!['lucky','frenzy','click'].every(k=>found[k]!==undefined);seed++){let s=seed;const r=G.selectReward(()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;},'');found[r]??=seed;}
for(const r of ['lucky','frenzy','click'])ok(found[r]!==undefined,'fixture exists '+r);
const l=seeded(found.lucky);eq(l.claim('fixture',100000,10,now),{reward:'lucky',amount:9013},'Lucky cap');eq(l.claim('fixture',100000,10,now),null,'duplicate claim blocked');
eq(G.luckyAmount(100,1000),28,'bank limit');eq(G.luckyAmount(0,0),13,'zero PPS still +13');eq(G.luckyAmount(9,1000),14,'Lucky floors variable amount');
const expired=seeded(found.lucky);eq(expired.claim('fixture',100,10,now+13000),null,'exact expiry cannot claim');expired.update(now+13000,true);eq(expired.peek().present,null,'expired object removed');ok(expired.peek().remainingMs>=75000,'new wait after miss');
const justBefore=seeded(found.lucky);ok(justBefore.claim('fixture',100,10,now+12999),'12.999s claim valid');
for(const [reward,duration] of [['frenzy',10000],['click',13000]]){
 const g=seeded(found[reward]);eq(g.claim('fixture',1000,50,now).reward,reward,'correct reward');eq(g.modifiers(now),{production:reward==='frenzy'?7:1,clicking:reward==='click'?77:1},'correct multiplier');
 const save=g.snapshot(now+2500),loaded=G.create(2,now+2500);ok(loaded.load(save,now+2500),'active buff load');eq(loaded.modifiers(now+duration-1),g.modifiers(now+duration-1),'load keeps same expiry');eq(loaded.modifiers(now+duration),{production:1,clicking:1},'expiry not extended');
 const long=G.create(3,now+500000);ok(long.load(save,now+500000),'load after closing');eq(long.modifiers(now+500000),{production:1,clicking:1},'closed game cannot restore full buff');
}
const f=seeded(found.frenzy);f.claim('fixture',0,1,now+250);
eq(f.productionSeconds(now,now+1000),5.5,'partial start has 250ms normal and 750ms x7');
f.update(now+11000,true);eq(f.modifiers(now+11000),{production:1,clicking:1},'expired output ordinary');
eq(f.productionSeconds(now,now+11000),71,'delayed collection splits exact 10s Frenzy');
f.prune(now+11000);eq(f.productionSeconds(now+11000,now+12000),1,'old history cannot repeat');
const activeSave=snap(found.click,{frenzy:{start:now-1000,end:now+9000}});const combo=G.create(1,now);ok(combo.load(activeSave,now),'combo save');combo.update(now,true);combo.claim('fixture',100,100,now);eq(combo.modifiers(now),{production:7,clicking:77},'different multipliers coexist');
const repeat=seeded(found.frenzy,{frenzy:{start:now-2000,end:now+8000}});repeat.claim('fixture',0,100,now);eq(repeat.peek().frenzy.end,now+18000,'same Frenzy adds duration');eq(repeat.modifiers(now).production,7,'no x49 for same reward');
const pause=G.create(22,now);pause.update(now,true);pause.update(now+50000,false);const before=pause.snapshot(now+50000).remainingMs;pause.update(now+999999,false);eq(pause.snapshot(now+999999).remainingMs,before,'hidden waiting does not advance');pause.update(now+1000000,true);eq(pause.snapshot(now+1000000).remainingMs,before,'resuming does not catch up');
const pending=G.create(11,now);pending.update(now,true);const waiting=pending.snapshot(now+30000);const resumed=G.create(99,now+999999);ok(resumed.load(waiting,now+999999),'pending wait load');eq(resumed.snapshot(now+999999).remainingMs,waiting.remainingMs,'closed time does not advance wait');
const reload=seeded(found.click);const same=G.create(999,now+5000);ok(same.load(reload.snapshot(now),now+5000),'present load');eq(same.claim('fixture',123,15,now+5000).reward,'click','refresh does not reroll');
const stale=G.create(999,now+15000);ok(stale.load(snap(found.click),now+15000),'expired present load');eq(stale.peek().present,null,'closed present expires without reward');ok(stale.peek().remainingMs>=75000,'no immediate offline present');
const rollback=G.create(1,now-100);ok(rollback.load(snap(found.click),now-100),'clock rollback safe');eq(rollback.peek().present,null,'rollback cannot restore collectible');ok(rollback.peek().remainingMs>=75000,'rollback cannot farm spawn');
const invalid=G.create(1,now);eq(invalid.load({bad:true},now),false,'invalid extension ignored');eq(invalid.load({...snap(1),remainingMs:-1},now),false,'negative interval rejected');
const samples=[];let random=123;for(let i=0;i<50000;i++){const delay=G.waitingDelay(()=>{random=(Math.imul(1664525,random)+1013904223)>>>0;return random/4294967296;});ok(delay>=75000&&delay<=225000,'interval bounds');samples.push(delay/1000);}const mean=samples.reduce((a,b)=>a+b,0)/samples.length;ok(Math.abs(mean-121.157839096)<.15,'expected waiting mean');
// Exact reward rules exercised with deterministic independent uniforms.
for(const prev of ['', 'lucky','frenzy','click']){
 const counts={lucky:0,frenzy:0,click:0};let v=12345;for(let i=0;i<100000;i++){const r=G.selectReward(()=>{v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296;},prev);counts[r]++;}
 const expected={'':[.4833333333,.4833333333,.0333333333],lucky:[.0966666667,.8566666667,.0466666667],frenzy:[.8566666667,.0966666667,.0466666667],click:[.4966666667,.4966666667,.0066666667]}[prev];
 ['lucky','frenzy','click'].forEach((r,i)=>ok(Math.abs(counts[r]/100000-expected[i])<.006,'conditional reward odds '+prev+'/'+r));
}
fs.writeFileSync(path.resolve(__dirname,'../results/engine-regression.json'),JSON.stringify({result:'PASS',assertions:checks,fixtureSeeds:found,sampledMeanSeconds:mean,spawnSamples:50000,selectionSamples:400000},null,2));console.log('PASS',checks,'engine assertions; fixture seeds',found,'mean',mean);
