"use strict";
const views = [...document.querySelectorAll('[data-view]')];
views.forEach(b=>b.addEventListener('click',()=>{
 const v=b.dataset.view;views.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 document.getElementById('production-rows').hidden=v!=='workshop';document.querySelector('.progress-card').hidden=v!=='workshop';document.getElementById('stats-panel').hidden=v!=='stats';document.getElementById('options-panel').hidden=v!=='options';
 hideUpgradeInfo();hideBuildingInfo();document.querySelector('.workshop').scrollTop=0;
 if(window.matchMedia('(max-width:760px)').matches) document.querySelector('.workshop').scrollIntoView({block:'start'});
}));
// Extra icons expand in normal flow.
const traySection=document.querySelector('.store-upgrades'),tray=document.getElementById('upgrade-tray'),expandButton=document.getElementById('upgrade-expand');
let trayPinned=false,trayHover=false,trayKeyboard=false,hoverBlocked=false;
let trayHoverTimer=0,trayHeldHeight=0;
function cancelTrayHover(){clearTimeout(trayHoverTimer);trayHoverTimer=0;}
function syncTray(){
 const cards=upgradeCards.filter(e=>e.card.parentNode===ui.upgradeGrid&&!e.card.hidden);
 const cols=Math.max(1,Math.floor((tray.clientWidth-8+3)/51));
 const extra=cards.length>cols;
 const expanded=(extra||trayHeldHeight>53)&&(trayPinned||trayHover||trayKeyboard);
 traySection.classList.toggle('is-expanded',expanded);expandButton.setAttribute('aria-expanded',String(expanded));
 expandButton.querySelector('.expand-arrow').hidden=!extra&&!expanded;
 // Retain the occupied space during an active purchase sequence. This never
 // limits eligibility or hides unlocked upgrades; it keeps Buildings from jumping up.
 if(expanded){
  const cap=Math.min(document.documentElement.clientHeight*.36,262);
  trayHeldHeight=Math.min(cap,Math.max(trayHeldHeight,tray.scrollHeight));
  tray.style.minHeight=`${trayHeldHeight}px`;
 }else{trayHeldHeight=0;tray.style.removeProperty('min-height');}
 cards.forEach((e,i)=>{e.card.dataset.overflow=String(i>=cols);e.button.tabIndex=(expanded||i<cols)?0:-1;});
 // Purchased icons are moved to a hidden legacy list, not interactive in the Store.
 if(!expanded){tray.scrollTop=0;if(previewedUpgrade?.button.closest('#upgrade-grid')&&previewedUpgrade.card.dataset.overflow==='true')hideUpgradeInfo();}
}
function collapseTray(){cancelTrayHover();trayPinned=false;trayHover=false;trayKeyboard=false;hoverBlocked=true;syncTray();}
traySection.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!hoverBlocked){cancelTrayHover();trayHoverTimer=setTimeout(()=>{trayHoverTimer=0;trayHover=true;syncTray();},150);}});
traySection.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){cancelTrayHover();trayHover=false;hoverBlocked=false;syncTray();}});
traySection.addEventListener('pointerdown',e=>{if(e.target.closest('.upgrade-icon')&&traySection.classList.contains('is-expanded')){trayPinned=true;syncTray();}});
expandButton.addEventListener('click',()=>{if(traySection.classList.contains('is-expanded'))collapseTray();else{trayPinned=true;hoverBlocked=false;syncTray();}});
traySection.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')&&e.target!==expandButton){trayKeyboard=true;syncTray();}});
traySection.addEventListener('focusout',()=>{queueMicrotask(()=>{if(!traySection.contains(document.activeElement)&&!upgradeInfo.panel.contains(document.activeElement)){trayKeyboard=false;syncTray();}});});
document.addEventListener('pointerdown',e=>{if(!traySection.contains(e.target)&&!upgradeInfo.panel.contains(e.target)&&!ui.shop.contains(e.target)){cancelTrayHover();trayPinned=false;trayKeyboard=false;trayHover=false;syncTray();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(traySection.contains(document.activeElement))expandButton.focus({preventScroll:true});collapseTray();}});
new ResizeObserver(syncTray).observe(traySection);

const flavors={
 elf:["An elf's education is never truly finished.","Graduation caps are officially pointy.","Certified in toys, tinsel and tiny tools.","Learning the trade, one ribbon at a time.","The finest gift makers on the nice list.","A degree in making Christmas happen."],
 station:["A good bow ties everything together.","Silky ribbons, spectacular results.","No two snowflakes need identical wrapping paper.","For presents dressed in their holiday best.","Some wrapping paper is too lovely to tear.","A ribbon worthy of a royal Christmas."],
 candy:["A little peppermint goes a long way.","Precisely the right degree of sweetness.","Keeping the holidays in good shape.","The stripes are not optional.","A sweet revolution in candy production.","The North Pole's sweetest export."],
 belt:["Christmas waits for no squeaky machinery.","The gifts are picking up speed.","A place for every present, every present in its place.","Even the rollers are dressed for Christmas.","All aboard the tinsel express.","Round and round until Christmas comes."],
 toy:["Every little soldier needs a pattern.","Next stop: under the Christmas tree.","A cracking good way to make toys.","Tiny houses, enormous holiday cheer.","Toys built to survive generations of play.","There is always room for one more toy."],
 machine:["Now wrapping presents at dangerously festive speeds.","Every ribbon in exactly the right place.","The finest mechanical gift-making precision.","Assembly lines that never lose their Christmas spirit.","Stamped with Santa's seal of approval.","The beating mechanical heart of Christmas."],
 magic:["When ordinary tools simply won't do.","A little northern light goes a long way.","Carved from the light of a winter star.","Ancient magic, modern Christmas deadlines.","A spell for almost every wrapping emergency.","The longest night holds the strongest magic."],
 gingerbread:["There is no such thing as too many cookies.","Baking while the rest of the world sleeps.","A very sticky kind of efficiency.","A dusting of sugar makes everything better.","Secret recipes, not-so-secret deliciousness.","One last batch before the sun comes up."],
 reindeer:["Special delivery on four hooves.","Fog is no longer an acceptable excuse.","You can hear Christmas coming.","The northern lights show the way home.","Every star marks another delivery route.","The skies are ready for Christmas Eve."],
 sleigh:["Less friction, more festive flight.","A comfortable ride for an extraordinary night.","The sound of Christmas overhead.","Every chimney has its place on the map.","Built for the busiest night of the year.","Next stop: everywhere."],
 portal:["Please mind the holly on your way through.","A window to a thousand Christmas mornings.","The world looks smaller through a snow globe.","Every doorway has its perfect key.","A shortcut through the winter sky.","Christmas is never too far away."],
 star:["A little gold makes the night brighter.","The longest night has a thousand faces.","Delicately woven from starlight.","Every color of the winter sky.","A crown for the brightest light of all.","Somewhere, every Christmas begins with a little light."]
};
const gloveFlavors=["Warm hands, faster wrapping.","Every ribbon deserves a golden touch.","A little enchantment at your fingertips.","As festive as they are practical.","A touch of evergreen magic.","Even the coldest night cannot slow these hands.","The finest gloves in Santa's workshop.","Woven from the northern lights themselves."];
window.upgradeFlavor=u=>u.treat?u.flavor:u.building?flavors[u.building.id]?.[u.tier-1]:gloveFlavors[clickingUpgrades.indexOf(u)];
// Collection uses read-only buttons. It never calls a purchase handler.
const collectionRoot=document.getElementById('collection-groups'),collectedOnly=document.getElementById('collected-only');
const collectionGroups=[{name:'Workshop upgrades',items:[...clickingUpgrades,...treatUpgrades].sort((a,b)=>a.cost-b.cost)},...buildings.map(b=>({name:b.name,building:b,items:b.upgrades}))].map(g=>{
 const section=document.createElement('section');section.className='collection-group';
 const heading=document.createElement('h3');heading.className='collection-group-heading';const label=document.createTextNode(g.name);heading.append(label);const total=document.createElement('span');heading.append(total);section.append(heading);
 const list=document.createElement('div');list.className='collection-icons';section.append(list);collectionRoot.append(section);
 const entries=g.items.map(upgrade=>{const button=document.createElement('button');button.type='button';button.className='collection-icon';button.dataset.upgrade=upgrade.id;
 const img=document.createElement('img');img.src=upgradeArtwork(upgrade);img.alt='';button.append(img);list.append(button);
 const entry={upgrade,button,card:button,artwork:upgradeArtwork(upgrade),isBuff:true};
 attachInfoTriggers(entry);button.addEventListener('click',()=>{if(getUpgradeStatus(upgrade)!=='locked')showUpgradeInfo(entry,true);});return entry;});
 return {...g,section,label,total,entries};
});
let collectionSignature='';
function syncCollection(){
 const sig=upgradeCards.map(e=>e.lastStatus).join(',')+'|'+buildings.map(b=>+isBuildingUnlocked(b)).join('')+'|'+collectedOnly.checked;
 if(sig===collectionSignature)return;collectionSignature=sig;
 document.getElementById('collection-total').textContent=`${game.purchasedUpgrades.size} / ${upgrades.length}`;
 for(const g of collectionGroups){let n=0;g.label.nodeValue=g.building&&!isBuildingUnlocked(g.building)?'Undiscovered department':g.name;
 for(const e of g.entries){
  const bought=hasUpgrade(e.upgrade),status=getUpgradeStatus(e.upgrade),revealed=status!=='locked';
  n+=+bought;e.button.dataset.collected=String(bought);e.button.dataset.revealed=String(revealed);
  e.button.hidden=collectedOnly.checked&&!bought;e.button.disabled=!revealed;
  e.button.setAttribute('aria-label',revealed?`${e.upgrade.name}, ${bought?'purchased':status==='available'?'available in the Store':'not yet affordable'}`:'Undiscovered upgrade');
  e.button.title=revealed?'':'Not yet discovered';
 }
 g.total.textContent=`${n} / ${g.entries.length}`;g.section.hidden=collectedOnly.checked&&!n;
 }
}
collectedOnly.addEventListener('change',()=>{hideUpgradeInfo();syncCollection();});
window.refreshClassicInterface=()=>{syncTray();syncCollection();};
window.refreshClassicInterface();
