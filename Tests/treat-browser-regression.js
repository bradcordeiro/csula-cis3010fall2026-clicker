'use strict';
// Test-only iframe, clock and save slots. This script is never loaded by index.html.
const KEY='santas-workshop-v1.7.1-christmas-treats',OLD='santas-workshop-v1.7.0-golden-presents',TIME=1800000000000;
const IDS=['gingerbread-cookies','candy-canes','iced-sugar-cookies','peppermint-bark','christmas-pudding','yule-log-cake'].map(x=>'treat-'+x);
const POWERS=[5,5,5,5,5,10],PRICES=[2500,20000,175000,1500000,12500000,25000000],GATES=PRICES.map(x=>x/20);
let frame,checks=[],issues=[];
function check(pass,name,detail){checks.push({pass:!!pass,name,detail});if(!pass)throw Error(name+' '+JSON.stringify(detail));}
const near=(a,b,name)=>check(Math.abs(a-b)<.0011,name,{actual:a,expected:b});
const golden=(seed=3,extra={})=>({version:1,randomState:seed,serial:7,previous:'',remainingMs:100000,present:null,frenzy:null,click:null,savedAt:TIME,...extra});
const save=(ids=[],extra={})=>({version:3,presents:100000000,lifetimePresents:1000000000,lifetimeManualPresents:50000000,buildingCounts:{elf:1000,station:1,belt:8},purchasedUpgrades:['cozy-mittens','golden-ribbon-gloves','enchanted-mittens',...ids],playtime:{elapsedMs:0,partial:false},milestone:{progress:1e9,completed:false},goldenPresents:golden(),...extra});
async function load(s=save(),{width=1280,storage,at=TIME}={}){
 if(frame?.contentWindow?.santaTest?.metrics.errors.length)issues.push(...frame.contentWindow.santaTest.metrics.errors);
 frame?.remove();const map=storage??new Map([[KEY,JSON.stringify(s)]]);
 window.santaFixtureConfig={time:at,fakeClock:true,reduced:false,storage:map};
 frame=document.createElement('iframe');frame.id='game';frame.title='Actual shipping game in test isolation';frame.style.width=width+'px';
 const ready=new Promise(r=>frame.onload=r);frame.src='fixture-game.html?case=automated';document.getElementById('fixture').replaceChildren(frame);await ready;
 // Defer scripts have run before load; images still have their own readiness checks below.
 return {t:frame.contentWindow.santaTest,d:frame.contentDocument,w:frame.contentWindow,storage:map};
}
function output(result){document.getElementById('status').textContent=result;document.getElementById('results').textContent=JSON.stringify({result,assertions:checks.length,failed:checks.filter(c=>!c.pass).length,checks,issues,method:'Actual shipping HTML/CSS/JavaScript in Chrome iframe fixtures. Fixture clock, visibility and save Map are isolated. Programmatic DOM events except separate native-input review. No normal-game testing hooks.'},null,2);}
async function run(){checks=[];issues=[];document.getElementById('run').disabled=true;output('RUNNING');try{
 for(let mask=0;mask<64;mask++){
  const ids=IDS.filter((_,i)=>mask&(1<<i)),factor=POWERS.reduce((x,p,i)=>mask&(1<<i)?x*(1+p/100):x,1),c=await load(save(ids)),s=c.t.snapshot();
  near(c.t.treatFactor(),factor,'ownership factor '+mask);near(s.pps,1165*factor,'total PPS '+mask);near(s.ppc,30+Math.floor(s.pps*.01),'glove PPS benefit '+mask);
  c.d.querySelector('[data-view="stats"]').click();
  for(const id of ids){const icon=c.d.querySelector('.collection-icon[data-upgrade="'+id+'"]');check(icon?.dataset.collected==='true','collected treat inspectable '+mask+'/'+id);check(!c.d.querySelector('#upgrade-grid [data-upgrade="'+id+'"]'),'purchased removed from Store '+mask+'/'+id);}
  c.t.save();const reloaded=await load(null,{storage:c.storage});near(reloaded.t.treatFactor(),factor,'reload no duplicate '+mask);
 }
 for(let i=0;i<6;i++){
  let c=await load(save([],{presents:PRICES[i],lifetimePresents:GATES[i]-.001,lifetimeManualPresents:0,buildingCounts:{elf:100}}));const selector='#upgrade-grid [data-upgrade="'+IDS[i]+'"]';check(c.d.querySelector(selector).hidden,'locked boundary '+i);
  c=await load(save([],{presents:PRICES[i]-1,lifetimePresents:GATES[i],lifetimeManualPresents:0,buildingCounts:{elf:100}}));check(c.d.querySelector(selector).dataset.status==='unaffordable','unaffordable revealed '+i);const plays=c.t.metrics.plays.length;c.t.buyUpgrade(IDS[i]);near(c.t.snapshot().presents,PRICES[i]-1,'unaffordable no spend '+i);check(c.t.metrics.plays.length===plays,'unaffordable silent '+i);
  c=await load(save([],{presents:PRICES[i],lifetimePresents:GATES[i],lifetimeManualPresents:0,buildingCounts:{elf:100}}));check(c.d.querySelector(selector).dataset.status==='available','affordable highlighted '+i);
  c.d.getElementById('upgrade-expand').click();const button=c.d.querySelector(selector+' button');button.dispatchEvent(new c.w.PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));button.dispatchEvent(new c.w.MouseEvent('click',{bubbles:true,detail:1}));
  near(c.t.snapshot().presents,PRICES[i],'touch info no accidental purchase '+i);check(!c.d.getElementById('upgrade-info').hidden,'touch opens information '+i);check(c.d.getElementById('upgrade-info-effect').textContent.includes(POWERS[i]+'%'),'correct effect '+i);check(!c.d.getElementById('upgrade-info-effect').textContent.includes('per click'),'no erroneous click-gain text '+i);
  c.d.getElementById('upgrade-info-buy').click();near(c.t.snapshot().presents,0,'touch Buy deduction '+i);near(c.t.snapshot().pps,100*(1+POWERS[i]/100),'immediate effect '+i);check(c.t.metrics.plays.length===1,'one purchase sound '+i);check(c.t.buyUpgrade(IDS[i])!==true,'duplicate blocked '+i);
  c.d.querySelector('[data-view="stats"]').click();const collected=c.d.querySelector('.collection-icon[data-upgrade="'+IDS[i]+'"]');collected.click();check(c.d.getElementById('upgrade-info-status').textContent==='Purchased.','Stats purchased tooltip '+i);check(c.d.getElementById('upgrade-info-buy').hidden,'collection read-only '+i);
 }
 // Absolute deadline migration with original saved preferences.
 const oldSave=save([],{goldenPresents:golden(3,{frenzy:{start:TIME,end:TIME+10000},click:{start:TIME,end:TIME+13000}})}),raw=JSON.stringify(oldSave),storage=new Map([[OLD,raw],[OLD+'-audio',JSON.stringify({music:true,effects:false})],['santas-workshop-v1.7.0-conveyor-motion','off'],['santas-workshop-v1.7.0-atmosphere',JSON.stringify({aura:false,shower:true})]]);
 let c=await load(null,{storage,at:TIME+5000});near(c.t.snapshot().pps,1165*7,'v1.7.0 buff survives migration');check(c.storage.get(OLD)===raw,'original save untouched');const g=c.t.snapshot().golden;check(g.frenzy.end===TIME+10000&&g.click.end===TIME+13000,'original buff deadlines retained');
 for(const [id,pressed] of [['music-toggle','true'],['effects-toggle','false'],['conveyor-motion-toggle','false'],['aura-toggle','false'],['shower-toggle','true']])check(c.d.getElementById(id).getAttribute('aria-pressed')===pressed,'v1.7.0 preference copied '+id);
 c.t.advance(8000);check(c.t.snapshot().modifiers.production===1&&c.t.snapshot().modifiers.clicking===1,'migrated deadlines expire normally');
 // All new images decode and retain original Store dimensions, also at mobile width.
 for(const width of [1280,390,320]){
  c=await load(save(),{width});c.d.getElementById('upgrade-expand').click();
  for(const id of IDS){const img=c.d.querySelector('#upgrade-grid [data-upgrade="'+id+'"] img');await img.decode();check(img.naturalWidth===96&&img.naturalHeight===96,'96px artwork '+width+'/'+id);const box=img.getBoundingClientRect();check(box.width===box.height&&box.width>0&&box.width<=52,'Store icon aspect/size '+width+'/'+id);}
  check(c.d.documentElement.scrollWidth<=width,'no horizontal overflow '+width);
 }
 check(!issues.length&&!c.t.metrics.errors.length,'no application errors');output('PASS');
 }catch(e){issues.push(e.stack||String(e));output('FAIL');}finally{document.getElementById('run').disabled=false;}}
document.getElementById('run').onclick=run;
