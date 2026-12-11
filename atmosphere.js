"use strict";
(() => {
  const panel = document.getElementById('clicker');
  const shower = document.getElementById('gift-shower');
  const auraToggle = document.getElementById('aura-toggle');
  const showerToggle = document.getElementById('shower-toggle');
  if (!panel || !shower || !auraToggle || !showerToggle) return;
  const key = 'santas-workshop-v1.7.1-atmosphere';
  const prefs = {aura:true,shower:true};
  try {
    for (const source of [key, 'santas-workshop-v1.7.0-atmosphere', 'santas-workshop-ui-atmosphere-v1']) {
      const raw = localStorage.getItem(source); if (raw === null) continue;
      let saved; try { saved = JSON.parse(raw); } catch { continue; }
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) continue;
      for (const k of Object.keys(prefs)) if (typeof saved[k] === 'boolean') prefs[k] = saved[k];
      if (source !== key) try { localStorage.setItem(key, JSON.stringify(prefs)); } catch {}
      break;
    }
  } catch {}
  let onscreen = true;
  let current = -1;
  function density(pps) {return pps<=0?0:pps<100?2:pps<1000?5:pps<10000?9:pps<100000?14:20;}
  function setCount(count) {
    if(count===current) return;
    current=count;
    while(shower.children.length>count) shower.lastElementChild.remove();
    while(shower.children.length<count){
      const i=shower.children.length;
      const lane=document.createElement('span');lane.className='gift-fall';
      const left=4+((i*37+13)%92);
      const size=20+(i*7%15);
      const duration=9+(i*3.7%8);
      lane.style.cssText=`--left:${left}%;--size:${size}px;--duration:${duration}s;--delay:${-((i*4.13+2)%duration)}s;--tumble:${2.5+(i%4)*.7}s;--opacity:${.34+(i%5)*.055}`;
      const img=document.createElement('img');img.src='art/gothic/store-ui/present.png';img.alt='';img.draggable=false;lane.append(img);shower.append(lane);
    }
  }
  function update(){
    const pps=typeof game==='object'?Math.max(0,game.presentsPerSecond||0):0;
    // These decorative effects follow the player's explicit settings.
    panel.dataset.aura=prefs.aura?'on':'off';
    panel.dataset.atmospherePaused=String(document.hidden||!onscreen);
    panel.style.setProperty('--aura-opacity',String(.53+.04*Math.min(6,Math.log10(pps+1))));
    setCount(prefs.shower?density(pps):0);
    for(const [k,btn,label] of [['aura',auraToggle,'Golden glow'],['shower',showerToggle,'Falling presents']]){
      const enabled=prefs[k];btn.setAttribute('aria-pressed',String(enabled));btn.disabled=false;btn.textContent=`${label}: ${enabled?'ON':'OFF'}`;
      btn.title='Toggle decorative effect';
    }
  }
  function toggle(k){prefs[k]=!prefs[k];try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}update();}
  auraToggle.addEventListener('click',()=>toggle('aura'));showerToggle.addEventListener('click',()=>toggle('shower'));
  document.addEventListener('visibilitychange',update);
  if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;update();}).observe(panel);
  update();setInterval(update,1000);
})();
