'use strict';
const fs=require('node:fs'),path=require('node:path');
const {run}=require('./simulator/treat-replay.cjs'),cfg=require('./simulator/recommended.json'),approved=require('./final-config.cjs'),{policies,summarize}=require('./experiment.cjs'),{seedList}=require('./simulator/economy.cjs');
const runs=[];const median=a=>{a=a.slice().sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
// A purchase between ordinary ticks must not backdate its new global bonus.
// This matches the shipping implementation; no economy parameters change.
for(const configuration of [{id:'control',treats:[]},approved])for(const p of policies){
 for(const seed of seedList){
  const r=run({...cfg,...configuration,attention:{kind:p.profile,seed:seed^0xabc87f63}},p.profile,seed,{cps:p.cps});
  runs.push(summarize(r,configuration,p,seed));
 }
 console.log(configuration.id,p.name,'complete');
}
const rows=policies.map(p=>{
 const before=runs.filter(x=>x.config==='control'&&x.policy===p.name),after=runs.filter(x=>x.config===approved.id&&x.policy===p.name);
 return {policy:p.name,replicates:after.length,controlMedianSeconds:median(before.map(x=>x.time)),treatMedianSeconds:median(after.map(x=>x.time)),medianManualShare:median(after.map(x=>x.manualShare)),medianTreatsPurchased:median(after.map(x=>x.treatCount)),medianReindeerStageSeconds:median(after.map(x=>x.late[0])),medianStarStageSeconds:median(after.map(x=>x.late[3]))};
});
const folder=path.resolve(__dirname,'../results');
fs.writeFileSync(path.join(folder,'comparative-simulations.json'),JSON.stringify({config:approved,policies,seeds:seedList,runCount:runs.length,rows,runs}));
fs.writeFileSync(path.join(folder,'comparative-summary.csv'),Object.keys(rows[0]).join(',')+'\n'+rows.map(r=>Object.values(r).join(',')).join('\n')+'\n');
console.log(JSON.stringify(rows,null,2));
