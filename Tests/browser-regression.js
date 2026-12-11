"use strict";
const KEY='santas-workshop-v1.7.1-christmas-treats',OLD='santas-workshop-v1.6.10-stability-usability';
const time=1800000000000;let frame,checks=[],issues=[];const host=document.getElementById('fixture'),result=document.getElementById('results'),status=document.getElementById('status');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function check(v,name,detail){checks.push({name,pass:!!v,...detail===undefined?{}:{detail}});if(!v)throw Error(name+' '+JSON.stringify(detail));}
const equal=(a,b,n)=>check(JSON.stringify(a)===JSON.stringify(b),n,{actual:a,expected:b});
function golden(seed,extra={}){return {version:1,randomState:seed,serial:1,previous:'',remainingMs:0,present:{id:'fixture',expiresAt:time+13000,placementSeed:seed},frenzy:null,click:null,savedAt:time,...extra};}
function save(seed,extra={}){return {version:3,presents:100000000,lifetimePresents:100000000,lifetimeManualPresents:50000000,buildingCounts:{elf:1000,station:1,belt:8},purchasedUpgrades:['cozy-mittens','golden-ribbon-gloves','enchanted-mittens','cranberry-gloves','evergreen-gloves','frostwoven-gloves','santas-golden-gloves','aurora-gloves'],playtime:{elapsedMs:1000,partial:false},milestone:{progress:100000000,completed:false},goldenPresents:golden(seed),...extra};}
async function load({seed=3,stored,storage,reduced=false,width=1366,height=768,now=time,fakeClock=true}={}){
 if(!fakeClock&&!storage&&!stored){now=Date.now();stored=save(seed,{goldenPresents:golden(seed,{savedAt:now,present:{id:'fixture',expiresAt:now+13000,placementSeed:seed}})});}
 if(frame?.contentWindow?.santaTest?.metrics.errors.length) issues.push(...frame.contentWindow.santaTest.metrics.errors);
 frame?.remove();const map=storage??new Map([[KEY,JSON.stringify(stored??save(seed))]]);window.santaFixtureConfig={storage:map,reduced,fakeClock,time:now};frame=document.createElement('iframe');frame.id='game';frame.title='Santa actual game';frame.style.width=width+'px';frame.style.height=height+'px';const ready=new Promise(r=>frame.onload=r);frame.src='fixture-game.html?case=automated';host.replaceChildren(frame);await ready;await sleep(70);return {w:frame.contentWindow,d:frame.contentDocument,t:frame.contentWindow.santaTest,storage:map};}
function output(state='RUNNING'){result.textContent=JSON.stringify({result:state,assertions:checks.length,failed:checks.filter(c=>!c.pass).length,checks,issues,method:'Actual game in isolated iframe fixtures. Timers advanced through a test-only Date clock; production/reward/save/UI functions are the shipping implementation. Reduced-motion and document-hidden states emulated where stated.'},null,2);status.textContent=state;}
async function until(fn,name,limit=10000){const end=performance.now()+limit;while(!fn()&&performance.now()<end)await sleep(100);check(fn(),name);}
function rectangle(e){const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};}
function overlap(a,b){return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}
async function run(){checks=[];issues=[];document.getElementById('run').disabled=true;output();try{
 let c=await load();let s=c.t.snapshot();check(c.d.querySelector('.golden-present')&&!c.d.querySelector('.golden-present').hidden,'Golden Present appears');
 const m=s.manual;c.d.querySelector('.golden-present').click();const after=c.t.snapshot(),amount=Math.floor(Math.min(s.presents*.15,s.pps*900))+13;
 equal(after.presents,s.presents+amount,'Lucky bank and effective PPS formula');equal(after.life,s.life+amount,'Lucky lifetime');equal(after.manual,m,'Lucky excludes manual');c.t.claim();equal(c.t.snapshot().presents,after.presents,'No duplicate claim');check(!c.t.snapshot().golden.present,'Claim removes present');
 c=await load({storage:c.storage});equal(c.t.snapshot().presents,after.presents,'Consumed reward survives reload');check(c.d.querySelector('.golden-present').hidden,'Reload does not restore claimed gift');
 for(const seed of [0,1978]){
  c=await load({seed});s=c.t.snapshot();c.d.querySelector('.golden-present').click();const r=c.t.snapshot();
  equal(r.pps,seed===0?s.pps*7:s.pps,'Correct temporary PPS '+seed);const expected=(30+Math.floor(r.pps*.06))*(seed===1978?77:1);equal(r.ppc,expected,'Correct full manual formula '+seed);
  const field=seed===0?'production-label':'rate-label';check(c.d.getElementById(field).textContent.includes(seed===0?'×7':'×77'),'Temporary multiplier existing label '+seed);
  const before=c.t.snapshot();for(let i=0;i<100;i++)c.d.getElementById('present-button').click();equal(c.t.snapshot().manual-before.manual,expected*100,'100 rapid clicks counted '+seed);check(c.d.querySelectorAll('.present-label').length<=8,'Floating labels bounded '+seed);check(c.t.metrics.plays.every(v=>!v.src?.includes('click')),'Main present remains silent '+seed);
  const raw=c.storage.get(KEY);c=await load({storage:new Map([[KEY,raw]]),now:time+5000});equal(c.t.snapshot().modifiers,seed===0?{production:7,clicking:1}:{production:1,clicking:77},'Unexpired buff loads '+seed);c.t.advance(seed===0?5000:8000);equal(c.t.snapshot().modifiers,{production:1,clicking:1},'Original absolute buff expiry '+seed);
  c=await load({storage:new Map([[KEY,raw]]),now:time+20000});equal(c.t.snapshot().modifiers,{production:1,clicking:1},'Closed time does not restore full buff '+seed);equal(c.t.snapshot().presents,JSON.parse(raw).presents,'No offline production '+seed);
 }
 c=await load({seed:0});s=c.t.snapshot();c.t.advance(250);c.t.claim();c.t.advance(750);equal(c.t.snapshot().presents-s.presents,s.pps*5.5,'Partial first production tick');c.t.advance(10000);equal(c.t.snapshot().presents-s.presents,s.pps*71,'Exact 10s bonus across delayed calls');
 c=await load();s=c.t.snapshot();c.t.advance(13000);equal(c.t.snapshot().presents,s.presents+s.pps*13,'Miss has no reward or penalty');check(!c.t.snapshot().golden.present,'Miss disappears');check(c.t.snapshot().golden.remainingMs>=75000,'Waiting restarts after miss');
 c=await load();s=c.t.snapshot();c.t.advance(12999);c.t.claim();check(c.t.snapshot().life>s.life+s.pps*12,'12.999s can collect');c=await load();c.t.advance(13000);s=c.t.snapshot();c.t.claim();equal(c.t.snapshot().life,s.life,'13.000s cannot collect');
 // Current progress and preferences migrate while legacy data remains untouched.
 const legacy=save(3);delete legacy.goldenPresents;const storage=new Map([[OLD,JSON.stringify(legacy)],[OLD+'-audio',JSON.stringify({effects:false,music:true})],['santas-workshop-v1.6.10-conveyor-motion','off'],['santas-workshop-ui-atmosphere-v1',JSON.stringify({aura:false,shower:true})]]);
 c=await load({storage,reduced:true});equal(c.t.snapshot().presents,legacy.presents,'v1.6.10a balance migrates');equal(c.t.snapshot().manual,legacy.lifetimeManualPresents,'Manual history migrates');equal(c.storage.get(OLD),JSON.stringify(legacy),'Stable progress unchanged');equal(c.t.snapshot().upgrades,legacy.purchasedUpgrades,'Purchased upgrades migrate');
 for(const [id,pressed] of [['conveyor-motion-toggle','false'],['aura-toggle','false'],['shower-toggle','true'],['effects-toggle','false'],['music-toggle','true']]){equal(c.d.getElementById(id).getAttribute('aria-pressed'),pressed,'Setting restored '+id);check(!c.d.getElementById(id).disabled,'Control enabled '+id);}
 equal(c.storage.get(OLD+'-audio'),JSON.stringify({effects:false,music:true}),'Stable audio unchanged');
 // All animation states independent even with reduced motion.
 for(const reduced of [false,true]){
  c=await load({reduced});for(const id of ['conveyor-motion-toggle','aura-toggle','shower-toggle']){const b=c.d.getElementById(id);check(!b.disabled&&b.getAttribute('aria-pressed')==='true','Default ON '+reduced+'/'+id);b.click();equal(b.getAttribute('aria-pressed'),'false','Toggle OFF '+reduced+'/'+id);b.click();equal(b.getAttribute('aria-pressed'),'true','Toggle ON '+reduced+'/'+id);}
  check(!c.d.querySelector('.golden-present').hidden,'Golden Present works reduced motion '+reduced);
 }
 // Zero-start and existing building/upgrade loops are exercised in fixtures.
 c=await load({stored:save(3,{presents:1e13,lifetimePresents:1e13,buildingCounts:{},purchasedUpgrades:[],goldenPresents:golden(3,{present:null,remainingMs:200000})})});
 const meta=c.t.metadata();equal(meta.buildings.length,12,'12 buildings');equal(meta.upgrades.length,86,'86 permanent upgrades');
 for(let i=0;i<12;i++){
  const b=meta.buildings[i],before=c.t.snapshot(),quantity=i%2?10:1;c.t.buyBuilding(i,quantity);const result=c.t.snapshot();const price=Array.from({length:quantity},(_,j)=>Math.ceil(b.cost*1.15**j)).reduce((a,b)=>a+b,0);
  equal(result.owned[i],quantity,'Ownership '+b.id);equal(before.presents-result.presents,price,'Rounded bulk price '+b.id);equal(result.life,before.life,'Spending leaves lifetime '+b.id);
 }
 for(const u of meta.upgrades){if(u.building){const bi=meta.buildings.findIndex(b=>b.id===u.building);const need=u.owned-c.t.snapshot().owned[bi];if(need>0)c.t.buyBuilding(bi,need);}const before=c.t.snapshot(),success=c.t.buyUpgrade(u.id);check(success===true,'Upgrade buys '+u.id);equal(before.presents-c.t.snapshot().presents,u.cost,'Upgrade price '+u.id);equal(c.t.snapshot().life,before.life,'Upgrade preserves lifetime '+u.id);check(c.t.buyUpgrade(u.id)!==true,'One-time purchase '+u.id);}
 check(c.t.snapshot().upgrades.length===86,'All 86 purchased');
 // Geometry at the requested practical sizes.
 for(const [width,height] of [[1920,1080],[1366,768],[1024,768],[390,844],[320,740]]){
  c=await load({width,height});const gift=c.d.querySelector('.golden-present');if(gift.hidden&&width<=600){c.d.querySelector('.workshop').scrollIntoView();c.t.service();await sleep(70);}await until(()=>!gift.hidden,'Visible safe target '+width);const r=rectangle(gift);check(r.left>=0&&r.top>=0&&r.right<=width&&r.bottom<=height,'Target within viewport '+width,r);check(r.width===(width<=600?80:96),'Stable hit area '+width,r.width);
  for(const selector of ['#present-button','.stats','#shop','.topline','.game-header'])check(!overlap(r,rectangle(c.d.querySelector(selector))),'Does not cover '+selector+' at '+width);
  check(c.d.documentElement.scrollWidth<=width,'No horizontal overflow '+width);
 }
 c=await load({stored:save(3,{lifetimePresents:2399999999,presents:100})});c.t.claim();check(c.t.progress().dialog,'Lucky triggers victory dialog');equal(c.t.progress().value,2400000000,'Victory progress cap');c.d.getElementById('continue-playing').click();check(!c.t.progress().dialog,'Continue Playing closes dialog');const life=c.t.snapshot().life;c.d.getElementById('present-button').click();check(c.t.snapshot().life>life,'Continue Playing still earns');
 check(c.t.metrics.errors.length===0&&issues.length===0,'No application errors across fixtures');output('PASS');
 }catch(e){issues.push(e.stack||String(e));output('FAIL');}finally{document.getElementById('run').disabled=false;}}
document.getElementById('run').onclick=run;document.getElementById('scene').onclick=()=>load({fakeClock:false});
