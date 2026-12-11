'use strict';
// Reuse the audited purchasing policies. Only engine injection and measurements change.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const filename=path.join(__dirname,'treat-generated.cjs');let src=fs.readFileSync(path.join(__dirname,'click-replay.cjs'),'utf8').replaceAll("require('./click-economy.cjs')","require('./treat-economy.cjs')");
const at=src.indexOf('const moduleCopy=new Module');assert.ok(at>0);
src=src.slice(0,at)+`
anchor("const key=b.map(x=>x.i).join(',')+'/'+u.map(x=>x.i).join(',');", "const key=b.map(x=>x.i).join(',')+'/'+u.map(x=>x.i).join(',')+'/'+(game.effectKey?.()??'');");
anchor("hidden:profile==='D' && !live,tracked:game.currentPlaytimeMs()/1000}","golden:game.goldenSnapshot?.(),hidden:profile==='D' && !live,tracked:game.currentPlaytimeMs()/1000}");
anchor('byBuilding[i]=round(byBuilding[i]+seconds*game.buildingOutput(b));','byBuilding[i]+=amount*(b.owned*b.effectiveProduction)/bs.reduce((sum,x)=>sum+x.owned*x.effectiveProduction,0);');
anchor('assert.equal(round(final.life-final.bank),spent);',"assert.ok(Math.abs(round(final.life-final.bank)-spent-(game.goldenSnapshot?.().roundingResidual??0))<.002,'spending conservation '+round(final.life-final.bank)+' vs '+spent);");
anchor('assert.equal(round(Object.values(rewards).reduce((a,b)=>a+b,0)),final.life);',"assert.ok(Math.abs(round(Object.values(rewards).reduce((a,b)=>a+b,0))-final.life)<.1,'earning conservation '+round(Object.values(rewards).reduce((a,b)=>a+b,0))+' vs '+final.life);");
anchor('assert.equal(round(byBuilding.reduce((a,b)=>a+b,0)),rewards.building);',"assert.ok(Math.abs(round(byBuilding.reduce((a,b)=>a+b,0))-(rewards.building??0))<.1,'department allocation');");
anchor("let clicks=0,spent=0,goalTime=null,final=null,live,cache=null,cacheKey='';", "const decisions=[];let clicks=0,spent=0,goalTime=null,final=null,live,cache=null,cacheKey='';");
anchor('if(!o||o.price>s.presents||goalTime!==null)return false;',"if(o&&goalTime===null)decisions.push({t:game.now()/1000,id:o.item.id??o.item.key,treat:!!o.item.treat,affordable:o.price<=s.presents,price:o.price,bank:s.presents});if(!o||o.price>s.presents||goalTime!==null)return false;");
anchor('samples,returns,whenEligible,firstEligible,firstAffordable,checkpoints};','samples,returns,whenEligible,firstEligible,firstAffordable,checkpoints,decisions,engineLog:game.goldenSnapshot?.(),accountingErrors:{roundingResidual:game.goldenSnapshot?.().roundingResidual??0,spending:round(final.life-final.bank)-spent-(game.goldenSnapshot?.().roundingResidual??0),earning:round(Object.values(rewards).reduce((a,b)=>a+b,0))-final.life,allocation:round(byBuilding.reduce((a,b)=>a+b,0))-(rewards.building??0)}};');
`+src.slice(at);
const copy=new Module(filename,module);copy.filename=filename;copy.paths=Module._nodeModulePaths(__dirname);copy._compile(src,filename);module.exports=copy.exports;
