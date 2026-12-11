'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const game=path.resolve(__dirname,'../..'),results=[];
function test(ok,label){assert.ok(ok,label);results.push(label);}
const CONV='santas-workshop-v1.7.1-conveyor-motion',ATM='santas-workshop-v1.7.1-atmosphere';
class El{
 constructor(){this.dataset={};this.children=[];this.attrs={};this.events={};this.style={setProperty(){}};this.disabled=false;this.hidden=false;this.classList={add(){},remove(){}};}
 addEventListener(t,fn){(this.events[t]??=[]).push(fn);}fire(t){for(const f of this.events[t]||[])f();}click(){if(!this.disabled)this.fire('click');}setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k];}
 append(e){this.appendChild(e);}appendChild(e){e.parent=this;this.children.push(e);e.isConnected=true;}remove(){this.isConnected=false;if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);}get lastElementChild(){return this.children.at(-1);}get childElementCount(){return this.children.length;}
 getContext(){return {globalCompositeOperation:'',drawImage(){}};}
}
function boot({reduced=false,storage=new Map(),denied=false,observers=true}={}){
 const nodes=Object.fromEntries(['clicker','gift-shower','aura-toggle','shower-toggle','conveyor-motion-toggle','track'].map(k=>[k,new El()]));
 const document=new El();document.hidden=false;document.getElementById=k=>nodes[k];document.querySelector=()=>nodes.track;document.createElement=()=>new El();let rId=0;const frames=new Map(),intervals=[];const intersections=[];
 const window=new El();window.matchMedia=()=>({matches:reduced,addEventListener(){}});let now=100;
 const context={document,window,game:{presentsPerSecond:160},localStorage:{getItem(k){if(denied)throw Error('denied');return storage.get(k)??null;},setItem(k,v){if(denied)throw Error('denied');storage.set(k,String(v));}},setInterval:f=>intervals.push(f),performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++rId,f);return rId;},cancelAnimationFrame:i=>frames.delete(i),MutationObserver:class{observe(){}},Image:class{decode(){return Promise.resolve();}}};
 if(observers){context.IntersectionObserver=class{constructor(cb){intersections.push(cb);}observe(){}};window.IntersectionObserver=context.IntersectionObserver;}
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(game,'conveyor-motion.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(game,'atmosphere.js'),'utf8'),context);
 return{nodes,context,document,window,storage,intervals,intersections,frames};
}
for(const reduced of [false,true]){
 const x=boot({reduced});const ns=x.nodes;
 for(const id of ['conveyor-motion-toggle','aura-toggle','shower-toggle']){test(!ns[id].disabled,`${reduced} default ${id} enabled`);test(ns[id].attrs['aria-pressed']==='true',`${reduced} default ${id} ON`);}
 test(ns.clicker.dataset.aura==='on',`${reduced} default glow`);test(ns['gift-shower'].children.length===5,`${reduced} density unchanged`);
 for(const [idx,id] of ['conveyor-motion-toggle','aura-toggle','shower-toggle'].entries()){
  ns[id].click();for(const [j,other] of ['conveyor-motion-toggle','aura-toggle','shower-toggle'].entries())test(ns[other].attrs['aria-pressed']===String(idx!==j),`${reduced} ${id} independent ${other}`);
  const y=boot({reduced,storage:x.storage});test(y.nodes[id].attrs['aria-pressed']==='false',`${reduced} ${id} OFF persists`);ns[id].click();
 }
 x.document.hidden=true;x.document.fire('visibilitychange');test(ns.clicker.dataset.atmospherePaused==='true',`${reduced} hidden atmosphere pause`);x.document.hidden=false;x.document.fire('visibilitychange');test(ns.clicker.dataset.atmospherePaused==='false',`${reduced} atmosphere resume`);
 for(const mask of Array.from({length:8},(_,i)=>i)){
  const vals=[!!(mask&1),!!(mask&2),!!(mask&4)],s=new Map([[CONV,vals[0]?'on':'off'],[ATM,JSON.stringify({aura:vals[1],shower:vals[2]})]]),z=boot({reduced,storage:s});
  for(const [i,id] of ['conveyor-motion-toggle','aura-toggle','shower-toggle'].entries()){test(!z.nodes[id].disabled,`${reduced}/${mask} ${id} enabled`);test(z.nodes[id].attrs['aria-pressed']===String(vals[i]),`${reduced}/${mask} ${id} restored`);}
 }
 const z=boot({reduced,denied:true});for(const id of ['conveyor-motion-toggle','aura-toggle','shower-toggle']){z.nodes[id].click();test(z.nodes[id].attrs['aria-pressed']==='false',`${reduced} storage unavailable ${id} still toggles`);}
}
for(const key of ['santas-workshop-v1.7.0-conveyor-motion','santas-workshop-v1.6.10-conveyor-motion','santas-workshop-ui-final-conveyor-motion','santas-workshop-v1.6.7-conveyor-motion'])for(const on of ['on','off']){const storage=new Map([[key,on]]),z=boot({reduced:true,storage});test(z.nodes['conveyor-motion-toggle'].attrs['aria-pressed']===String(on==='on'),key+on+' legacy restored');test(storage.get(CONV)===on,key+on+' migrated');test(storage.get(key)===on,key+on+' original retained');}
for(const legacy of ['santas-workshop-ui-atmosphere-v1','santas-workshop-v1.7.0-atmosphere'])for(const vals of [[false,true],[true,false],[false,false]]){const raw=JSON.stringify({aura:vals[0],shower:vals[1]});const storage=new Map([[legacy,raw]]),z=boot({reduced:true,storage});test(z.nodes['aura-toggle'].attrs['aria-pressed']===String(vals[0]),'legacy glow migrates');test(z.nodes['shower-toggle'].attrs['aria-pressed']===String(vals[1]),'legacy shower migrates');test(storage.get(legacy)===raw,'stable atmosphere unchanged');test(JSON.parse(storage.get(ATM)).aura===vals[0],'new atmosphere slot copied');}
const result={result:'PASS',assertions:results.length,scope:'Deterministic isolated animation-control script tests; browser rendering not verified in this session',checks:results};fs.writeFileSync(path.resolve(__dirname,'../results/animation-source-regression.json'),JSON.stringify(result,null,2));console.log('PASS',results.length,'animation-control assertions');
