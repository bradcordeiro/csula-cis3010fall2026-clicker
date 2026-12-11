'use strict';
// Synthetic geometry and input tests. These do not stand in for browser rendering.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.resolve(__dirname,'../../golden-presents.js'),'utf8');
let checks=0;const ok=(v,n)=>{assert.ok(v,n);checks++;};
const rect=(l,t,r,b)=>({left:l,top:t,right:r,bottom:b,width:r-l,height:b-t});
function fixture(width,height,blocked=false){
 class El{constructor(r=rect(0,0,0,0)){this.r=r;this.style={};this.events={};this.hidden=false;this.attributes={};}append(e){this.child=e;}setAttribute(k,v){this.attributes[k]=v;}addEventListener(k,f){this.events[k]=f;}getBoundingClientRect(){return this.r;}getClientRects(){return [this.r];}}
 const bar=new El(rect(0,0,width,40)),left=new El(rect(0,40,width<=600?width:width*.3,height)),work=new El(rect(width*.3,40,width-300,height));
 const primary=new El(rect(width<=600?60:40,210,width<=600?width-60:width*.3-40,Math.min(height-150,460))),stats=new El(rect(0,40,width<=600?width:width*.3,170)),head=new El(rect(width*.3,40,width-300,120));
 const excludes=blocked?[left,work]:[primary,stats,head,bar];let button,claimed=[],layoutCount=0;const listeners={};
 const document={documentElement:{clientWidth:width},body:{append(e){button=e;}},createElement:()=>new El(),querySelector:s=>s==='.topline'?bar:work,getElementById:()=>left,querySelectorAll:s=>s==='#present-button'?excludes:[],addEventListener:(t,f)=>listeners[t]=f};
 const window={};const ctx=vm.createContext({window,document,innerWidth:width,innerHeight:height,addEventListener:(t,f)=>listeners[t]=f,requestAnimationFrame:f=>f()});vm.runInContext(code,ctx);
 let view;view=window.SantaGoldenPresents.mount({onClaim(id,e){claimed.push([id,e.type]);view.render(null,false);},onLayout(){layoutCount++;}});
 return{view,button:()=>button,claimed,listeners,excludes,primary,layout:()=>layoutCount};
}
const overlap=(a,b)=>a.left<b.right+8&&a.right>b.left-8&&a.top<b.bottom+8&&a.bottom>b.top-8;
for(const [w,h] of [[1920,1080],[1366,768],[1024,768],[390,844],[320,740]]){
 const f=fixture(w,h);for(let i=0;i<100;i++){
  f.view.render({id:'gift-'+i,placementSeed:i},false);const b=f.button();ok(!b.hidden,'Synthetic target fits '+w);const size=w<=600?80:96;
  const r=rect(Number.parseFloat(b.style.left),Number.parseFloat(b.style.top),Number.parseFloat(b.style.left)+size,Number.parseFloat(b.style.top)+size);
  ok(r.left>=10&&r.top>=48&&r.right<=w-10&&r.bottom<=h-10,'Safe bounds '+w);ok(!f.excludes.some(e=>overlap(r,e.r)),'Excludes main present, totals, header '+w);
  const pos=JSON.stringify(b.style);f.view.render({id:'gift-'+i,placementSeed:i},false);ok(JSON.stringify(b.style)===pos,'Stable target across renders '+w);
 }
 f.view.render({id:'keyboard',placementSeed:33},false);f.listeners.keydown({key:'g',type:'keydown',target:{closest:()=>null},preventDefault(){}});ok(f.claimed.at(-1)[0]==='keyboard','G keyboard claim '+w);ok(f.button().hidden,'Consumed target hidden '+w);
 f.view.render({id:'typing',placementSeed:44},false);const before=f.claimed.length;f.listeners.keydown({key:'g',type:'keydown',target:{closest:()=>({})},preventDefault(){}});ok(f.claimed.length===before,'G does not intercept typing '+w);
 f.listeners.keydown({key:'g',type:'keydown',repeat:true,target:{closest:()=>null},preventDefault(){}});ok(f.claimed.length===before,'Repeated key ignored '+w);
 f.button().events.click({type:'click',preventDefault(){}});ok(f.claimed.length===before+1,'Native button click dispatch '+w);f.button().events.click({type:'click',preventDefault(){}});ok(f.claimed.length===before+1,'Stale native event ignored '+w);
 f.view.render({id:'hidden',placementSeed:1},true);ok(f.button().hidden,'Hidden state hides target '+w);
 f.listeners.resize();ok(f.layout()===1,'Resize rechecks placement '+w);
}
const impossible=fixture(320,420,true);ok(!impossible.view.canPlace(),'No safe space defers spawn');impossible.view.render({id:'bad-space',placementSeed:1},false);ok(impossible.button().hidden,'Never renders target on blocked controls');
fs.writeFileSync(path.resolve(__dirname,'../results/presentation-regression.json'),JSON.stringify({result:'PASS',assertions:checks,scope:'Synthetic bounding rectangles and event callbacks for actual shipping renderer: 500 placements, stable hit target, keyboard/typing guards, duplicate event and no-space behavior. No browser rendering, touchscreen or visual accessibility verification.'},null,2));console.log('PASS',checks,'synthetic presentation assertions');
