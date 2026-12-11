'use strict';
const path=require('node:path'),fs=require('node:fs'),Module=require('node:module'),assert=require('node:assert/strict');
const {baseline,base,seedList}=require('./click-economy.cjs');
const file=path.join(__dirname,'prior-simulate.cjs');
let src=fs.readFileSync(file,'utf8');
function anchor(from,to){assert.equal(src.split(from).length,2,from);src=src.replace(from,()=>to);}
anchor("require('./engine.cjs')","require('./click-economy.cjs')");
anchor('const byBuilding=Array(7).fill(0);','const byBuilding=Array(program.ids.length).fill(0);');
anchor('for(let i=1;i<7;i++)','for(let i=1;i<bs.length;i++)');
anchor("const whenEligible={};",`const whenEligible={}, firstEligible={},firstAffordable={}, checkpoints={};
  let unpriced=[],ungated=[],pendingCheckpoint=0;
  const percentages=[.01,.1,.25,.5,.75,.9,1];
  function observe(t){
    for(let i=ungated.length-1;i>=0;i--){
      const u=ungated[i];
      if(!game.isUpgradeUnlocked(u))continue;
      firstEligible[u.id]=t;unpriced.push(u);ungated.splice(i,1);
    }
    for(let i=unpriced.length-1;i>=0;i--){
      const u=unpriced[i];if(s.presents<u.cost)continue;
      firstAffordable[u.id]=t;unpriced.splice(i,1);
    }
    while(pendingCheckpoint<percentages.length && s.lifetimePresents>=goal*percentages[pendingCheckpoint]){
      const fraction=percentages[pendingCheckpoint++];
      checkpoints[fraction]={t,life:s.lifetimePresents,pps:s.presentsPerSecond,manual:s.manualPresents,clickPower:s.presentsPerClick,output:bs.map(game.buildingOutput)};
    }
  }`);
anchor('    checkAfford(t);\n    if(before<goal','    checkAfford(t);if(options.audit)observe(t);\n    if(before<goal');
anchor('  unlocks[0]=0;live=true;','  unlocks[0]=0;live=true;ungated=us.slice();');
anchor('    checkAfford(t);cache=null;return true;','    checkAfford(t);if(options.audit)observe(t);cache=null;return true;');
anchor('beforePPS:rate,pps:s.presentsPerSecond,life,cash:s.presents,clickPower:s.presentsPerClick});','beforePPS:rate,pps:s.presentsPerSecond,life,cash:s.presents,clickPower:s.presentsPerClick, id:o.item.id??o.item.key,tier:o.item.tier??null});');
anchor('samples,returns,whenEligible};','samples,returns,whenEligible,firstEligible,firstAffordable,checkpoints};');
anchor('options.latePeriod&&first[6]!==undefined','options.latePeriod&&first[options.lateIndex??6]!==undefined');
anchor('const old=s.presents, rate=s.presentsPerSecond, life=s.lifetimePresents, t=round(game.now()/1000);',
       'const old=s.presents, rate=s.presentsPerSecond, life=s.lifetimePresents, t=round(game.now()/1000), beforeClickPower=s.presentsPerClick;');
anchor('beforePPS:rate,pps:s.presentsPerSecond,life,cash:s.presents,clickPower:s.presentsPerClick, id:o.item.id??o.item.key,tier:o.item.tier??null});',
       'beforePPS:rate,pps:s.presentsPerSecond,life,cash:s.presents,clickPower:s.presentsPerClick,beforeClickPower,manual:s.manualPresents,id:o.item.id??o.item.key,tier:o.item.tier??null});');
anchor('samples.push({t:sec,life:s.lifetimePresents,pps:s.presentsPerSecond});',
       'samples.push({t:sec,life:s.lifetimePresents,pps:s.presentsPerSecond,manual:s.manualPresents,clickPower:s.presentsPerClick});');
anchor('final={pps:state.presentsPerSecond,clickPower:state.presentsPerClick,life:state.lifetimePresents,',
       'final={manual:state.manualPresents,manualBase:state.manualBase,scalingGross:{...state.scalingGross},scalingRecoup:{...state.scalingRecoup},pps:state.presentsPerSecond,clickPower:state.presentsPerClick,life:state.lifetimePresents,');
const moduleCopy=new Module(file,module);moduleCopy.filename=file;moduleCopy.paths=Module._nodeModulePaths(__dirname);moduleCopy._compile(src,file);
const run=(cfg,profile,seed=1,extras={})=>moduleCopy.exports.run(cfg,profile,{measure:false,audit:true,seed,...extras});
module.exports={run};
if(require.main===module){for(const cfg of [baseline,base])for(const p of ['B','C','A','D']){
 const g=run(cfg,p,seedList[63]);console.log(cfg.id,p,g.goalTime,g.first,Object.keys(g.whenUp).length,g.final.pps);
}}
