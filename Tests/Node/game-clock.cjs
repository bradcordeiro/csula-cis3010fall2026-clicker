// Read the supplied build in a private JavaScript context. Only the browser shell is simulated.
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
class Element {
  constructor() {
    this.children = []; this.parts = new Map(); this.style = {}; this.hidden = false;
    this.classList = {toggle(){}, add(){}, remove(){}}; this.attributes = {};
  }
  appendChild(child) {
    if(child.parentNode) child.remove();
    this.children.push(child); child.parentNode = this; return child;
  }
  insertBefore(child,next){
    if(!next)return this.appendChild(child);
    if(child.parentNode)child.remove();
    const index=this.children.indexOf(next);this.children.splice(index<0?this.children.length:index,0,child);child.parentNode=this;return child;
  }
  removeChild(child) {this.children.splice(this.children.indexOf(child),1); child.parentNode=null;}
  remove(){this.parentNode?.removeChild(this);}
  get lastElementChild(){return this.children.at(-1);}
  get childElementCount(){return this.children.length;}
  addEventListener() {}
  setAttribute(k,v){this.attributes[k]=v;}
  getAttribute(k){return this.attributes[k];}
  removeAttribute(k){delete this.attributes[k];}
  querySelector(key){if(!this.parts.has(key))this.parts.set(key,new Element()); return this.parts.get(key);}
  getAnimations(){return [];}
  getBoundingClientRect(){return {width:0,height:0};}
  replaceChildren(){for(const x of [...this.children])x.remove();}
  contains(){return false;}
  showModal(){}
}
function boot(program, onEarn = ()=>{}, sharedStorage, search = "", initialNow = 0) {
  let now=initialNow, nextId=0;
  const timers = new Map(), events = new Map();
  function schedule(fn, delay, repeat=0) {
    const id=++nextId; timers.set(id,{fn, at:now+delay,repeat}); return id;
  }
  function advance(to) {
    if(to < now)throw Error('Clock moved backwards');
    while(true) {
      let next=null, firstId=Infinity;
      for(const [id,x] of timers)
        if(x.at<=to && (!next || x.at<next.at || (x.at===next.at && id<firstId))) {
          next=x;firstId=id;
        }
      if(!next) break;
      now=next.at;
      if(next.repeat)next.at+=next.repeat; else timers.delete(firstId);
      next.fn();
    }
    now=to;
  }
  const document=new Element();
  document.hidden=false; document.documentElement={clientWidth:1280,clientHeight:900};
  document.getElementById=k=>document.querySelector(k); document.createElement=()=>new Element();
  document.addEventListener=(type,fn)=>events.set(type,fn);
  const window={location:{search},confirm:()=>true,addEventListener(){},matchMedia(){return {matches:true};},requestAnimationFrame(){}};
  window.SantaGoldenPresents=require(path.resolve(__dirname,"../../golden-presents.js"));
  const storage=sharedStorage ?? new Map();
  const context=vm.createContext({document,window,Audio:class{}, performance:{now:()=>now},
    Date:{now:()=>now}, localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    setInterval:(fn,ms)=>schedule(fn,ms,ms),setTimeout:(fn,ms)=>schedule(fn,ms),
    clearInterval:id=>timers.delete(id),clearTimeout:id=>timers.delete(id),matchMedia:window.matchMedia,onEarn});
  program.runInContext(context);
  const api=vm.runInContext(`(() => {
    // Suppress artwork, DOM painting and audio only after the game has initialized.
    render=()=>{ if (typeof scheduleGoldenPresent === "function") scheduleGoldenPresent(); }; renderPlaytime=()=>{}; renderClickingTools=()=>{};
    showPresentFeedback=()=>{}; showBuildingFeedback=()=>{};  playPurchaseSound=()=>{};
    let category='click';
    const originalCollect=collectProduction, originalEarn=earnPresents;
    collectProduction=function(){const prev=category;category='building';try{return originalCollect();}finally{category=prev;}};
    earnPresents=function(n){originalEarn(n);onEarn(category,n,game);};
    return {game, buildings, upgrades, goal:CHRISTMAS_GOAL, scale:BUILDING_PRICE_MULTIPLIER,
      buyBuilding, buyUpgrade, makePresent, recalculateProduction,
      buildingPrice: building => buildingPrice(building), nextBuildingCost,
      isBuildingUnlocked, isUpgradeUnlocked, hasUpgrade, buildingOutput, timedBonuses: [],
      currentPlaytimeMs, writeProgress, getMilestoneProgress, saveProgress, resetProgress, loadProgress, key:SAVE_KEY,
      ...(typeof goldenPresents !== "undefined" ? {goldenPresents,collectGoldenPresent,serviceGoldenPresents,collectProduction,unbuffedPPS:()=>unbuffedPresentsPerSecond} : {})};
  })()`, context);
  return Object.assign(api,{advance,now:()=>now,storage,context,timerCount:()=>timers.size,timers,visible:yes=>{
    if(document.hidden===!yes)return; document.hidden=!yes;events.get('visibilitychange')();
  }});
}
module.exports={boot};
