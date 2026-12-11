"use strict";
const {spawnSync}=require('node:child_process'),path=require('node:path');
for(const f of ['test-engine.cjs','test-gameplay.cjs','test-integration.cjs','test-animation.cjs','test-presentation.cjs','test-simulation.cjs']){
 const r=spawnSync(process.execPath,[path.join(__dirname,f)],{stdio:'inherit'});
 if(r.status!==0)process.exit(r.status??1);
}
console.log('All six isolated test suites passed. Browser rendering remains a separate check.');
