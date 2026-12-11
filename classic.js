"use strict";

const CHRISTMAS_GOAL = 2_400_000_000;
const BUILDING_PRICE_MULTIPLIER = 1.15;
// Copy compatible earlier progress into this version; never change the older slot.
const LEGACY_SAVE_KEY = "santas-workshop-v1.6.4-twelve-building-test";
const LEGACY_SAVE_KEYS = ["santas-workshop-v1.7.0-golden-presents", "santas-workshop-v1.6.10-stability-usability", "santas-workshop-ui-final-after", LEGACY_SAVE_KEY];
const TEST_SAVE_KEY = "santas-workshop-v1.7.1-christmas-treats";
const freshPlaytest = window.location.search === "?playtest=fresh";
const demoPlaytest = window.location.search === "?playtest=demo";
const SAVE_KEY = freshPlaytest ? `${TEST_SAVE_KEY}-fresh` : demoPlaytest ? `${TEST_SAVE_KEY}-demo` : TEST_SAVE_KEY;
let unreadableCurrentSave = false;
const SAVE_VERSION = 3;
const SAVE_INTERVAL_MS = 5000;
const SAVE_MESSAGE = "Progress saves automatically in this browser.";

// IDs identify departments in saves and artwork. Display names may change independently.
const STANDARD_TIERS = [
  { requiredOwned: 1, priceMultiplier: 2, finish: "Workshop Bronze" },
  { requiredOwned: 7, priceMultiplier: 42, finish: "Cranberry Enamel" },
  { requiredOwned: 16, priceMultiplier: 165, finish: "Evergreen Lacquer" },
  { requiredOwned: 32, priceMultiplier: 1_200, finish: "Frosted Silver" },
  { requiredOwned: 45, priceMultiplier: 3_750, finish: "Heirloom Gold" },
  { requiredOwned: 70, priceMultiplier: 22_000, finish: "Aurora Pearl" }
];
const buildings = [
  {
    id: "elf", name: "Elf Worker", baseCost: 25, production: 1, unlockAt: 0,
    description: "A skilled elf builds gifts by hand at a workshop bench.",
    firstTierId: "elf-training-academy",
    tierNames: [
      "Elf Training Academy", "Master Elf Academy", "Toymaker Certifications",
      "North Pole Apprentices", "Santa’s Honor Guard", "Grand Academy of Toymakers"
    ]
  },
  {
    id: "station", name: "Wrapping Table", baseCost: 150, production: 5, unlockAt: 1_400,
    description: "A table stocked with ribbon and paper keeps gifts neatly wrapped.",
    firstTierId: "ribbon-mastery",
    tierNames: [
      "Ribbon Mastery", "Satin Bow Patterns", "Snowflake Stencils",
      "Velvet Ribbon Presses", "Heirloom Gift Wrap", "The Royal Ribbon Collection"
    ]
  },
  {
    id: "candy", name: "Candy Machine", baseCost: 325, production: 10, unlockAt: 7_000,
    description: "This machine turns batches of peppermint into stocking treats.",
    tierNames: [
      "Peppermint Molds", "Sugar Thermometers", "Candy Cane Cranks",
      "Striped Sugar Rollers", "Spun Sugar Wheels", "North Pole Confectionery"
    ]
  },
  {
    id: "belt", name: "Conveyor Belt", baseCost: 700, production: 20, unlockAt: 28_000,
    description: "A rolling belt moves finished gifts through the workshop.",
    firstTierId: "oiled-gears",
    tierNames: [
      "Oiled Gears", "Conveyor Overdrive", "Brass Sorting Arms",
      "Candy-Cane Rollers", "Tinsel Teletracks", "The Great Gift Loop"
    ]
  },
  {
    id: "toy", name: "Toy Factory", baseCost: 1_450, production: 36, unlockAt: 98_000,
    description: "The factory assembles Christmas toys and packs them for delivery.",
    plural: "Toy Factories",
    tierNames: [
      "Tin Soldier Patterns", "Wooden Train Jigs", "Nutcracker Lathes",
      "Dollhouse Workshops", "Heirloom Toy Plans", "Santa’s Toy Chest"
    ]
  },
  {
    id: "machine", name: "Gift Machine", baseCost: 3_000, production: 60, unlockAt: 320_000,
    description: "A gift press stamps, packages, and ribbons presents in one pass.",
    firstTierId: "turbo-gift-press",
    tierNames: [
      "Turbo Gift Press", "Perfect Assembly", "Clockwork Molds",
      "Evergreen Assembly Lines", "Santa’s Master Dies", "The North Pole Foundry"
    ]
  },
  {
    id: "magic", name: "Magic Workshop", baseCost: 12_000, production: 150, unlockAt: 1_250_000,
    description: "Enchanted tools put the finishing touches on gifts.",
    firstTierId: "enchanted-tools",
    tierNames: [
      "Enchanted Tools", "Aurora Amplifier", "Starlight Chisels",
      "Runes of Winter", "The Evergreen Grimoire", "Solstice Enchantments"
    ]
  },
  {
    id: "gingerbread", name: "Cookie Factory", baseCost: 40_000, production: 450, unlockAt: 5_500_000,
    description: "Warm ovens bake spiced cookies for Christmas gift boxes.",
    plural: "Cookie Factories",
    firstTierId: "extra-ovens",
    tierNames: [
      "Extra Ovens", "Midnight Bakers", "Molasses Mixers",
      "Sugar-Dusted Hearths", "The Royal Recipe Book", "The Longest Night Bake"
    ]
  },
  {
    id: "reindeer", name: "Reindeer Stable", baseCost: 150_000, production: 1_500, unlockAt: 26_000_000,
    description: "Reindeer crews get presents harnessed up for Christmas Eve.",
    firstTierId: "express-sleighs",
    tierNames: [
      "Express Sleighs", "Rudolph’s Flight Path", "Silver Bell Harnesses",
      "Aurora Navigation", "Star-Chart Dispatch", "Christmas Eve Airlift"
    ]
  },
  {
    id: "sleigh", name: "Santa's Sleigh", baseCost: 750_000, production: 7_500, unlockAt: 120_000_000,
    description: "Santa's sleigh carries whole loads of finished presents.",
    plural: "Santa's Sleighs",
    tierNames: [
      "Polished Runners", "Velvet Harnesses", "Silver Sleigh Bells",
      "Starlit Route Maps", "Royal Sleighworks", "Christmas Eve Express"
    ]
  },
  {
    id: "portal", name: "Gift Portal", baseCost: 3_500_000, production: 40_000, unlockAt: 320_000_000,
    description: "A magical doorway sends wrapped gifts wherever they're needed.",
    tierNames: [
      "Holly Archway", "Aurora Glass", "Snowglobe Lenses",
      "Silver Keyframes", "Starlight Passage", "The Midnight Gateway"
    ]
  },
  {
    id: "star", name: "Christmas Star", baseCost: 15_000_000, production: 200_000, unlockAt: 760_000_000,
    description: "Guiding starlight turns Christmas wishes into presents.",
    tierNames: [
      "Gilded Star Points", "Solstice Facets", "Starlight Filigree",
      "Aurora Prisms", "Celestial Crown", "The North Star"
    ]
  }
].map(building => ({ ...building, artwork: building.id, owned: 0, cost: building.baseCost }));

// Lifetime presents count all production. Purchases only change the spendable balance.
const game = {
  presents: 0,
  lifetimePresents: 0,
  lifetimeManualPresents: 0,
  scalingGloves: 0,
  presentsPerClick: 1,
  presentsPerSecond: 0,
  purchasedUpgrades: new Set(),
  playtimeMs: 0,
  playtimePartial: false
};

// Temporary rewards are a separate layer; permanent definitions above stay unchanged.
const goldenPresents = window.SantaGoldenPresents.create(undefined, Date.now());
let unbuffedPresentsPerSecond = 0;
let goldenView = null;
let goldenTimer = null;
let goldenLeaving = false;
let goldenFeedbackMessage = "";
let goldenFeedbackTimer = null;
let appliedGoldenModifiers = "1/1";

const ui = {
  clicker: document.getElementById("clicker"),
  presentButton: document.getElementById("present-button"),
  presentArt: document.getElementById("present-art"),
  presentCount: document.getElementById("present-count"),
  presentAmount: document.getElementById("present-amount"),
  perClick: document.getElementById("per-click"),
  perSecond: document.getElementById("per-second"),
  clickFeedback: document.getElementById("click-feedback"),
  presentLabels: document.getElementById("present-labels"),
  presentParticles: document.getElementById("present-particles"),
  upgradeFlashes: document.getElementById("upgrade-purchase-flashes"),
  manualTotal: document.getElementById("manual-total"),
  workshopBonus: document.getElementById("scaling-bonus"),
  gloveNext: document.getElementById("glove-next"),
  gloveProgress: document.getElementById("glove-progress"),
  gloveProgressCount: document.getElementById("glove-progress-count"),
  gloveOffer: document.getElementById("glove-offer"),
  buffList: document.getElementById("buff-list"),
  buildingList: document.getElementById("building-list"),
  purchaseQuantity: document.getElementById("purchase-quantity"),
  buildingScroll: document.querySelector(".building-scroll"),
  shop: document.getElementById("shop"),
  upgradeGrid: document.getElementById("upgrade-grid"),
  upgradeHeading: document.getElementById("available-upgrades-title"),
  upgradeCount: document.getElementById("upgrade-count"),
  upgradeEmpty: document.getElementById("upgrade-empty"),
  purchasedUpgrades: document.getElementById("purchased-upgrades"),
  purchasedGrid: document.getElementById("purchased-upgrade-grid"),
  purchasedEmpty: document.getElementById("purchased-empty"),
  productionRows: document.getElementById("production-rows"),
  lifetimeCount: document.getElementById("lifetime-count"),
  progress: document.getElementById("christmas-progress"),
  progressPercent: document.getElementById("progress-percent"),
  goalStatus: document.getElementById("goal-status"),
  playtime: document.getElementById("playtime"),
  victoryDialog: document.getElementById("victory-dialog"),
  victoryTime: document.getElementById("victory-time"),
  continuePlaying: document.getElementById("continue-playing"),
  saveStatus: document.getElementById("save-status"),
  resetButton: document.getElementById("reset-progress"),
  effectsToggle: document.getElementById("effects-toggle"),
  musicToggle: document.getElementById("music-toggle")
};

const upgradeInfo = {
  panel: document.getElementById("upgrade-info"),
  artwork: document.getElementById("upgrade-info-art"),
  name: document.getElementById("upgrade-info-name"),
  description: document.getElementById("upgrade-info-description"),
  cost: document.getElementById("upgrade-info-cost"),
  requirement: document.getElementById("upgrade-info-requirement"),
  effect: document.getElementById("upgrade-info-effect"),
  status: document.getElementById("upgrade-info-status"),
  actions: document.getElementById("upgrade-info-actions"),
  buy: document.getElementById("upgrade-info-buy"),
  close: document.getElementById("upgrade-info-close")
};

const buildingInfo = {
  panel: document.getElementById("building-info"),
  artwork: document.getElementById("building-info-art"),
  name: document.getElementById("building-info-name"),
  description: document.getElementById("building-info-description"),
  owned: document.getElementById("building-info-owned"),
  each: document.getElementById("building-info-each"),
  production: document.getElementById("building-info-production"),
  share: document.getElementById("building-info-share"),
  upgrades: document.getElementById("building-info-upgrades"),
  next: document.getElementById("building-info-next"),
  lot: document.getElementById("building-info-lot"),
  price: document.getElementById("building-info-price"),
  gain: document.getElementById("building-info-gain"),
  status: document.getElementById("building-info-status"),
  actions: document.getElementById("building-info-actions"),
  close: document.getElementById("building-info-close")
};

const groupedNumbers = new Intl.NumberFormat("en-US");
const abbreviatedNumbers = new Intl.NumberFormat("en-US", {
  notation: "compact", compactDisplay: "long", maximumFractionDigits: 2
});
// Short labels leave room for the gift artwork. Persistent feedback keeps the exact reward.
const shortRewards = new Intl.NumberFormat("en-US", {
  notation: "compact", maximumFractionDigits: 2, roundingMode: "floor"
});
const shortReward = amount => amount < 1000 ? formatPresents(amount) : shortRewards.format(amount);
const formatNumber = (number) => groupedNumbers.format(number);
const formatDisplay = (number) => number >= 1_000_000 ? abbreviatedNumbers.format(number) : formatNumber(number);
// Keep the fractional amounts in game state and show only whole presents.
const formatPresents = (amount) => formatNumber(Math.floor(amount));
const displayPresents = (amount) => formatDisplay(Math.floor(amount));
// Preserve the existing precision when crediting or spending presents.
const roundPresents = (number) => Number(number.toFixed(3));

function formatPercent(amount, total) {
  if (!amount || !total) return "0%";
  const precision = amount < total / 100 ? 10_000 : 100;
  const percent = Math.floor(amount * 100 * precision / total) / precision;
  return percent ? `${percent}%` : "<0.0001%";
}

let purchaseQuantity = 1;

const cozyMittens = {
  id: "cozy-mittens", name: "Cozy Mittens", lifetimeRequired: 5000, cost: 340,
  clickPower: 6, description: "A warm pair of mittens makes gift wrapping easier.",
  effect: "Raise base presents per click from 1 to 6."
};
const goldenGloves = {
  id: "golden-ribbon-gloves", name: "Golden Ribbon Gloves", lifetimeRequired: 250000, cost: 2700,
  clickPower: 30, prerequisite: cozyMittens, description: "Golden gloves speed up hand-wrapped gifts.",
  effect: "Raise base presents per click from 6 to 30."
};
// Each owned tier is an independent doubling. A higher tier never requires a lower one.
for (const building of buildings) {
  building.upgrades = STANDARD_TIERS.map(({ requiredOwned, priceMultiplier, finish }, index) => {
    const tier = index + 1;
    const id = tier === 1 && building.firstTierId ? building.firstTierId : `classic-${building.id}-${tier}`;
    // The approved Icon-Index.csv maps the PNGs to these existing upgrade IDs.
    const artwork = `art/upgrades/standard/${id}.png`;
    return {
      id, tier, building, requiredOwned, name: building.tierNames[index],
      cost: building.baseCost * priceMultiplier, artwork,
      description: `Tier ${tier} of ${STANDARD_TIERS.length} · ${finish} · ${building.name}`,
      effect: `Double the current production of every ${building.name}.`
    };
  });
}
const standardUpgrades = STANDARD_TIERS.flatMap((_, index) => buildings.map(b => b.upgrades[index]));
// Each milestone refers only to presents actually awarded by manual clicks.
const scalingGloves = [
  { id: "enchanted-mittens", name: "Enchanted Mittens", manualRequired: 750, cost: 2_500 },
  { id: "cranberry-gloves", name: "Cranberry Gloves", manualRequired: 7_500, cost: 12_500 },
  { id: "evergreen-gloves", name: "Evergreen Gloves", manualRequired: 75_000, cost: 100_000 },
  { id: "frostwoven-gloves", name: "Frostwoven Gloves", manualRequired: 750_000, cost: 750_000 },
  { id: "santas-golden-gloves", name: "Santa's Golden Gloves", manualRequired: 7_500_000, cost: 4_000_000 },
  { id: "aurora-gloves", name: "Aurora Gloves", manualRequired: 50_000_000, cost: 12_000_000 }
].map((glove, index) => ({
  ...glove,
  description: `${STANDARD_TIERS[index].finish} · Clicking upgrade`,
  effect: "Add 1% of automatic presents per second to every manual click."
}));
const clickingUpgrades = [cozyMittens, goldenGloves, ...scalingGloves];
// Treat bonuses are derived from owned IDs, never accumulated or stored separately.
const treatUpgrades = [
  {
    "id": "treat-gingerbread-cookies",
    "name": "Gingerbread Cookies",
    "cost": 2500,
    "power": 5,
    "lifetimeRequired": 125,
    "flavor": "A warm batch keeps every department in good spirits."
  },
  {
    "id": "treat-candy-canes",
    "name": "Candy Canes",
    "cost": 20000,
    "power": 5,
    "lifetimeRequired": 1000,
    "flavor": "A little peppermint puts a spring in every elf’s step."
  },
  {
    "id": "treat-iced-sugar-cookies",
    "name": "Iced Sugar Cookies",
    "cost": 175000,
    "power": 5,
    "lifetimeRequired": 8750,
    "flavor": "Snowflake icing, shared around the whole workshop."
  },
  {
    "id": "treat-peppermint-bark",
    "name": "Peppermint Bark",
    "cost": 1500000,
    "power": 5,
    "lifetimeRequired": 75000,
    "flavor": "A crisp little break for a very busy Christmas Eve."
  },
  {
    "id": "treat-christmas-pudding",
    "name": "Christmas Pudding",
    "cost": 12500000,
    "power": 5,
    "lifetimeRequired": 625000,
    "flavor": "A spoonful of tradition for everyone on the night shift."
  },
  {
    "id": "treat-yule-log-cake",
    "name": "Yule Log Cake",
    "cost": 25000000,
    "power": 10,
    "lifetimeRequired": 1250000,
    "flavor": "One festive slice, and the whole workshop glows a little brighter."
  }
].map(treat => ({
  ...treat, treat: true, artwork: `art/upgrades/treats/${treat.id}.png`,
  description: treat.flavor,
  effect: `All departments produce ${treat.power}% more presents.`
}));
const upgrades = [...standardUpgrades, ...clickingUpgrades, ...treatUpgrades];
function treatProductionMultiplier() {
  return treatUpgrades.reduce((factor, upgrade) => hasUpgrade(upgrade) ? factor * (1 + upgrade.power / 100) : factor, 1);
}
const hasUpgrade = upgrade => game.purchasedUpgrades.has(upgrade.id);
const upgradeArtwork = upgrade => upgrade.artwork ?? `art/upgrades/${upgrade.id}.png`;

// These former effects have no equivalent purchase in this experiment.
// Even when a display name or illustration is reused, its new doubling has a different ID.
const retiredUpgradeIds = new Set([
  "master-elf-academy", "golden-wrapping-paper", "conveyor-overdrive", "perfect-assembly",
  "aurora-amplifier", "midnight-bakers", "rudolphs-flight-path", "christmas-spirit"
]);

function buildingName(building, quantity) {
  return quantity === 1 ? building.name : (building.plural ?? `${building.name}s`);
}

function describeOwnership(building, requiredOwned) {
  return `Own ${formatNumber(requiredOwned)} ${buildingName(building, requiredOwned)}`;
}

function describeUpgradeRequirement(upgrade) {
  if (upgrade.manualRequired !== undefined) {
    return `Wrap ${formatPresents(upgrade.manualRequired)} lifetime presents by hand.`;
  }
  let requirement = upgrade.building
    ? describeOwnership(upgrade.building, upgrade.requiredOwned)
    : `Earn ${formatPresents(upgrade.lifetimeRequired)} lifetime presents`;
  if (upgrade.prerequisite) requirement += ` and buy ${upgrade.prerequisite.name}`;
  return `${requirement}.`;
}

const MAX_VISIBLE_BUILDINGS = 8;

// Reuse the store artwork in each production department.
const workshopRows = buildings.map(({ artwork }) => {
  const row = document.createElement("li");
  row.className = `production-row production-${artwork}`;
  row.innerHTML = `
    <div class="production-heading">
      <div class="department-name">
        <span class="department-icon sprite sprite-${artwork}" aria-hidden="true"></span>
        <h2></h2>
      </div>
      <div class="production-totals">
        <span class="production-rate"></span>
        <strong class="production-owned"></strong>
      </div>
    </div>
    <div class="production-track" style="--figure-slots: ${MAX_VISIBLE_BUILDINGS}" aria-hidden="true"></div>
    <span class="production-purchase-glow" aria-hidden="true"></span>
  `;
  ui.productionRows.appendChild(row);
  return {
    element: row,
    name: row.querySelector("h2"),
    track: row.querySelector(".production-track"),
    purchaseGlow: row.querySelector(".production-purchase-glow"),
    owned: row.querySelector(".production-owned"),
    production: row.querySelector(".production-rate"),
    lastOwned: null,
    lastUnlocked: null,
    lastProduction: null
  };
});

function renderProductionRow(row, building, unlocked) {
  const production = buildingOutput(building);
  if (row.lastOwned === building.owned && row.lastUnlocked === unlocked && row.lastProduction === production) return;
  row.lastOwned = building.owned;
  row.lastUnlocked = unlocked;
  row.lastProduction = production;

  row.element.classList.toggle("is-locked", !unlocked);
  row.name.textContent = unlocked ? building.name : "???";
  row.owned.textContent = unlocked ? `${formatNumber(building.owned)} owned` : "";
  row.production.textContent = unlocked
    ? `${formatDisplay(production)} ${production === 1 ? "present" : "presents"} / sec`
    : "Locked";
  row.production.title = unlocked ? `${formatNumber(production)} presents per second` : "";

  const visibleBuildings = unlocked ? Math.min(building.owned, MAX_VISIBLE_BUILDINGS) : 0;
  while (row.track.childElementCount < visibleBuildings) {
    const figure = document.createElement("span");
    figure.className = "production-figure";
    figure.innerHTML = `<span class="sprite sprite-${building.artwork}"></span>`;
    row.track.appendChild(figure);
  }
  while (row.track.childElementCount > visibleBuildings) {
    row.track.removeChild(row.track.lastElementChild);
  }
}

// Build the shop once. Updating the existing buttons preserves keyboard focus.
const shopCards = buildings.map((building, index) => {
  const card = document.createElement("li");
  card.className = "building-card";
  card.setAttribute("data-building", building.id);
  card.innerHTML = `
    <div class="building-top">
      <span class="store-icon" aria-hidden="true"><span class="sprite sprite-${building.artwork}"></span></span>
      <div>
        <h3></h3>
        <span class="building-rate"></span>
        <span class="building-owned"></span>
      </div>
      <button class="building-details" type="button" aria-haspopup="dialog" aria-controls="building-info" aria-expanded="false" aria-label="${building.name} details" hidden>ⓘ</button>
    </div>
    <div class="tier-progress" hidden>
      <span class="tier-count"></span>
      <span class="tier-next"></span>
      <span class="tier-state"></span>
    </div>
    <button class="buy-button" type="button"></button>
  `;
  const button = card.querySelector(".buy-button");
  button.addEventListener("click", () => buyBuilding(index));
  const entry = {
    building, card, button, details: card.querySelector(".building-details"),
    name: card.querySelector("h3"), rate: card.querySelector(".building-rate"),
    owned: card.querySelector(".building-owned"), progress: card.querySelector(".tier-progress"),
    tierCount: card.querySelector(".tier-count"), nextTier: card.querySelector(".tier-next"),
    tierState: card.querySelector(".tier-state")
  };
  button.addEventListener("focus", () => showBuildingInfo(entry));
  button.addEventListener("blur", () => { if (!buildingInfoPinned && previewedBuilding === entry) hideBuildingInfo(); });
  card.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showBuildingInfo(entry);
  });
  card.addEventListener("pointerleave", () => {
    if (previewedBuilding === entry && !buildingInfoPinned) hideBuildingInfo();
  });
  card.addEventListener("contextmenu", event => {
    if (!isBuildingUnlocked(building)) return;
    event.preventDefault();
    showBuildingInfo(entry, true);
  });
  entry.details.addEventListener("click", () => {
    if (previewedBuilding === entry && buildingInfoPinned) hideBuildingInfo();
    else showBuildingInfo(entry, true);
  });
  ui.buildingList.appendChild(card);
  return entry;
});

let previewedUpgrade = null;
let previewPinned = false;
let previewedBuilding = null;
let buildingInfoPinned = false;
const coarsePointer = window.matchMedia?.("(hover: none) and (pointer: coarse)");

function attachInfoTriggers(entry) {
  const { button } = entry;
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showUpgradeInfo(entry);
  });
  button.addEventListener("pointerleave", () => {
    if (!previewPinned && previewedUpgrade === entry && !button.matches(":focus-visible")) hideUpgradeInfo();
  });
  button.addEventListener("focus", () => showUpgradeInfo(entry));
  button.addEventListener("blur", () => {
    if (!previewPinned && previewedUpgrade === entry) hideUpgradeInfo();
  });
}

const upgradeCards = [...upgrades].sort((a,b) => a.cost-b.cost).map(upgrade => {
  const card = document.createElement("li");
  card.className = "upgrade-card";
  card.setAttribute("data-upgrade", upgrade.id);
  const artwork = upgradeArtwork(upgrade);
  card.innerHTML = `
    <button class="upgrade-icon" type="button" aria-label="${upgrade.name}" aria-controls="upgrade-info">
      <img src="${artwork}" width="52" height="52" alt="">
      ${upgrade.tier ? `<span class="tier-badge" aria-hidden="true">${upgrade.tier}/6</span>` : ""}
      <span class="upgrade-label">${upgrade.name}</span>
      ${clickingUpgrades.includes(upgrade) ? '<span class="upgrade-click-gain"></span>' : ""}
      <span class="upgrade-price" title="${formatPresents(upgrade.cost)} presents">${displayPresents(upgrade.cost)} presents</span>
    </button>
  `;
  const button = card.querySelector("button");
  const gainLabel = clickingUpgrades.includes(upgrade) ? card.querySelector(".upgrade-click-gain") : null;
  const entry = { upgrade, card, button, artwork, gainLabel, lastStatus: null, highlighted: false };
  attachInfoTriggers(entry);
  let pointerType;
  button.addEventListener("pointerdown", event => { pointerType = event.pointerType; });
  button.addEventListener("pointercancel", () => { pointerType = undefined; });
  button.addEventListener("click", event => {
    const pointer = (event.detail > 0 && pointerType) || event.pointerType;
    pointerType = undefined;
    const needsConfirmation = pointer === "touch" || pointer === "pen" ||
      (!pointer && event.detail > 0 && coarsePointer?.matches);
    const status = getUpgradeStatus(upgrade);
    if (status === "available" && !needsConfirmation) purchaseFromIcon(entry);
    else showUpgradeInfo(entry, needsConfirmation || status === "purchased");
  });
  button.addEventListener("animationend", event => {
    if (event.animationName === "upgrade-ready") card.classList.remove("newly-affordable");
  });
  card.hidden = true;
  ui.upgradeGrid.appendChild(card);
  return entry;
});

const clickingToolCards = clickingUpgrades.map(upgrade => {
  const card = document.createElement("li");
  const artwork = upgradeArtwork(upgrade);
  card.innerHTML = `
    <button class="buff-icon" type="button" aria-label="${upgrade.name}" aria-controls="upgrade-info">
      <img src="${artwork}" width="32" height="32" alt="">
    </button>
  `;
  const button = card.querySelector("button");
  const entry = { upgrade, card, button, artwork, isBuff: true };
  attachInfoTriggers(entry);
  button.addEventListener("click", () => showUpgradeInfo(entry, true));
  button.addEventListener("animationend", event => {
    if (event.animationName === "buff-ready") button.classList.remove("newly-active");
  });
  card.hidden = true;
  ui.buffList.appendChild(card);
  return entry;
});

function renderClickingTools(highlightedUpgrade) {
  let anyPurchased = false;
  for (const { upgrade, card, button } of clickingToolCards) {
    const active = hasUpgrade(upgrade);
    card.hidden = !active;
    anyPurchased ||= active;
    if (active && upgrade === highlightedUpgrade) button.classList.add("newly-active");
    if (!active) button.classList.remove("newly-active");
  }
  ui.buffList.hidden = !anyPurchased;
}

function renderClickingProgress() {
  const manual = game.lifetimeManualPresents;
  const bonus = workshopClickBonus(game.presentsPerSecond, game.scalingGloves);
  const multiplier = goldenPresents.modifiers(Date.now()).clicking;
  ui.manualTotal.textContent = displayPresents(manual);
  ui.manualTotal.title = `${formatPresents(manual)} lifetime presents wrapped by hand`;
  ui.workshopBonus.textContent = `+${shortReward(bonus * multiplier)} · ${game.scalingGloves}% of PPS${multiplier === 1 ? "" : ` ×${multiplier}`}`;
  ui.workshopBonus.title = `${formatPresents(baseClickPower())} base + ${formatPresents(bonus)} from automatic production${multiplier === 1 ? "" : `; complete reward ×${multiplier} = ${formatPresents(game.presentsPerClick)} per click`}`;

  const next = scalingGloves.find(glove => manual < glove.manualRequired);
  ui.gloveNext.textContent = next ? `Next glove · ${next.name}`
    : (game.scalingGloves === scalingGloves.length ? "Glove collection complete" : "All six glove milestones reached");
  ui.gloveProgress.hidden = !next;
  ui.gloveProgressCount.hidden = !next;
  if (next) {
    const goal = next.manualRequired;
    const exact = `${formatPresents(manual)} of ${formatPresents(goal)} lifetime presents wrapped by hand`;
    ui.gloveProgressCount.textContent = `${shortReward(manual)} / ${shortReward(goal)}`;
    ui.gloveProgressCount.title = exact;
    ui.gloveProgress.max = goal;
    ui.gloveProgress.value = manual;
    ui.gloveProgress.setAttribute("aria-valuetext", exact);
  }

  // Show one Store offer here. All eligible choices stay in the existing Store grid.
  const offer = clickingUpgrades.find(upgrade => getUpgradeStatus(upgrade) === "available")
    ?? clickingUpgrades.find(upgrade => getUpgradeStatus(upgrade) === "unaffordable");
  ui.gloveOffer.hidden = !offer;
  if (offer) {
    const gain = clickGainFromPurchase(offer);
    const price = canAfford(offer.cost) ? "Affordable" : `Need ${shortReward(Math.ceil(offer.cost - game.presents))} more`;
    ui.gloveOffer.textContent = `${offer.name} · +${shortReward(gain)}/click · ${price}`;
    ui.gloveOffer.title = `In the Store · ${formatPresents(offer.cost)} presents · +${formatPresents(gain)} per click at current production`;
  }
}

function isUpgradeUnlocked(upgrade) {
  if (upgrade.manualRequired !== undefined) return game.lifetimeManualPresents >= upgrade.manualRequired;
  if (upgrade.prerequisite && !game.purchasedUpgrades.has(upgrade.prerequisite.id)) return false;
  return upgrade.building
    ? upgrade.building.owned >= upgrade.requiredOwned
    : game.lifetimePresents >= upgrade.lifetimeRequired;
}

function getUpgradeStatus(upgrade) {
  if (hasUpgrade(upgrade)) return "purchased";
  if (!isUpgradeUnlocked(upgrade)) return "locked";
  return game.presents >= upgrade.cost ? "available" : "unaffordable";
}

function buildingOutput(building) {
  return roundPresents(building.owned * building.effectiveProduction);
}

function recalculateProduction() {
  let total = 0;
  const treatMultiplier = treatProductionMultiplier();
  for (const building of buildings) {
    building.purchasedTiers = building.upgrades.filter(hasUpgrade).length;
    building.effectiveProduction = building.production * 2 ** building.purchasedTiers;
    // Sum the original exact department rates before the common multiplier.
    total += building.owned * building.effectiveProduction;
    building.effectiveProduction *= treatMultiplier;
  }
  total *= treatMultiplier;
  unbuffedPresentsPerSecond = total;
  const modifiers = goldenPresents.modifiers(Date.now());
  for (const building of buildings) building.effectiveProduction *= modifiers.production;
  game.presentsPerSecond = total * modifiers.production;
  game.scalingGloves = scalingGloves.filter(hasUpgrade).length;
  game.presentsPerClick = (baseClickPower() + workshopClickBonus(game.presentsPerSecond, game.scalingGloves)) * modifiers.clicking;
  appliedGoldenModifiers = `${modifiers.production}/${modifiers.clicking}`;
}

function baseClickPower() {
  return hasUpgrade(goldenGloves) ? goldenGloves.clickPower : hasUpgrade(cozyMittens) ? cozyMittens.clickPower : 1;
}

function workshopClickBonus(automaticPPS, count) {
  // Combine the percentages first. Two gloves at 150 PPS award three bonus presents.
  return Math.floor(automaticPPS * count * 0.01);
}

function clickGainFromPurchase(upgrade) {
  if (hasUpgrade(upgrade) || !clickingUpgrades.includes(upgrade)) return 0;
  if (upgrade.manualRequired !== undefined) {
    const nextPower = (baseClickPower() + workshopClickBonus(game.presentsPerSecond, game.scalingGloves + 1)) * goldenPresents.modifiers(Date.now()).clicking;
    return nextPower - game.presentsPerClick;
  }
  return (upgrade.clickPower - baseClickPower()) * goldenPresents.modifiers(Date.now()).clicking;
}

let victoryPending = false;
let playtimeStartedAt = null;
let playtimeDisplayTimer = null;

function currentPlaytimeMs() {
  if (playtimeStartedAt === null) return game.playtimeMs;
  return game.playtimeMs + Math.floor(performance.now() - playtimeStartedAt);
}

function resumePlaytime() {
  if (playtimeStartedAt !== null || document.hidden ||
      game.lifetimePresents === 0 || game.lifetimePresents >= CHRISTMAS_GOAL) return;
  playtimeStartedAt = performance.now();
  playtimeDisplayTimer = setInterval(renderPlaytime, 1000);
}

function pausePlaytime() {
  if (playtimeStartedAt === null) return;
  game.playtimeMs = currentPlaytimeMs();
  playtimeStartedAt = null;
  clearInterval(playtimeDisplayTimer);
  playtimeDisplayTimer = null;
}

function renderPlaytime() {
  const seconds = Math.floor(currentPlaytimeMs() / 1000);
  const clock = `${formatNumber(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`;
  let label = game.lifetimePresents >= CHRISTMAS_GOAL ? "Completion time" : "Active playtime";
  if (game.playtimePartial) label = "Tracked since update";
  const text = `${label} ${clock}`;
  if (ui.playtime.textContent !== text) ui.playtime.textContent = text;
}

function earnPresents(amount) {
  const wasComplete = game.lifetimePresents >= CHRISTMAS_GOAL;
  game.presents = roundPresents(game.presents + amount);
  game.lifetimePresents = roundPresents(game.lifetimePresents + amount);
  progressNeedsSaving = true;
  // Only a live crossing can queue the panel. Loading a completed save skips it.
  if (!wasComplete && game.lifetimePresents >= CHRISTMAS_GOAL) {
    pausePlaytime();
    victoryPending = true;
    writeProgress();
  } else {
    resumePlaytime();
  }
}

function showPendingVictory() {
  if (!victoryPending || document.hidden) return;
  victoryPending = false;
  hideUpgradeInfo();
  const seconds = Math.floor(game.playtimeMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  const label = game.playtimePartial ? "Time tracked since update" : "Completion time";
  ui.victoryTime.textContent = `${label} · ${formatNumber(minutes)} ${minutes === 1 ? "minute" : "minutes"}, ${remainder} ${remainder === 1 ? "second" : "seconds"}`;
  ui.victoryDialog.showModal();
}

const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
const feedbackAnimations = new Map();
const LABEL_POSITIONS = [
  [24, 20], [76, 20], [19, 30], [81, 30], [32, 15], [68, 15]
];
const MAX_PARTICLES = 6;
const MAX_UPGRADE_FLASHES = 4;
const GIFT_BOUNCE = [
  { scale: "1" },
  { scale: "1.018 0.955", offset: 0.22 },
  { scale: "0.992 1.024", offset: 0.64 },
  { scale: "1" }
];
const BUILDING_ARRIVAL = [{ scale: "0.9" }, { scale: "1" }];
const ROW_GLOW = [{ opacity: 0.9 }, { opacity: 0 }];
const PURCHASE_GLOW = [
  { boxShadow: "inset 0 0 0 2px #efc66a, inset 0 0 12px #efc66a66" },
  { boxShadow: "inset 0 0 0 2px transparent, inset 0 0 12px transparent" }
];
let nextLabelPosition = 0;
let clicksSinceParticles = 0;
let lastParticlesAt = -Infinity;

// Replace an animation in place so fast clicks never queue a series of bounces.
function playFeedback(element, keyframes, duration) {
  if (!element.animate) return;
  const current = feedbackAnimations.get(element);
  if (current?.keyframes === keyframes) {
    current.animation.currentTime = 0;
    current.animation.play();
    return;
  }
  current?.animation.cancel();
  const animation = element.animate(keyframes, { duration, easing: "ease-out" });
  const playback = { animation, keyframes };
  feedbackAnimations.set(element, playback);
  animation.onfinish = () => {
    if (animation.playState === "finished" && feedbackAnimations.get(element) === playback) {
      feedbackAnimations.delete(element);
    }
  };
}

function addTemporaryEffect(parent, element) {
  const remove = event => {
    if (event.target === element && !event.pseudoElement) element.remove();
  };
  element.addEventListener("animationend", remove);
  element.addEventListener("animationcancel", remove);
  parent.appendChild(element);
}

function showPresentFeedback(earned) {
  const still = reducedMotion?.matches;
  if (!still) playFeedback(ui.presentArt, GIFT_BOUNCE, 180);

  // Only the decorations are capped. The caller has already awarded this click.
  if (ui.presentLabels.childElementCount < (still ? 1 : LABEL_POSITIONS.length)) {
    const label = document.createElement("span");
    label.className = "present-label";
    label.textContent = `+${shortReward(earned)}`;
    const [left, top] = LABEL_POSITIONS[still ? 1 : nextLabelPosition];
    const horizontalJitter = still ? 0 : (Math.random() - 0.5) * 4;
    label.style.left = `${left + horizontalJitter}%`;
    label.style.top = `${top}%`;
    label.style.setProperty("--float-drift", left < 50 ? "-4px" : "4px");
    nextLabelPosition = (nextLabelPosition + 1) % LABEL_POSITIONS.length;
    addTemporaryEffect(ui.presentLabels, label);
  }

  if (still || ++clicksSinceParticles < 4 || ui.presentParticles.childElementCount > MAX_PARTICLES - 2) return;
  const now = performance.now();
  if (now - lastParticlesAt < 320) return;
  clicksSinceParticles = 0;
  lastParticlesAt = now;
  for (const className of ["present-particle", "present-particle present-particle--right"]) {
    const particle = document.createElement("span");
    particle.className = className;
    addTemporaryEffect(ui.presentParticles, particle);
  }
}

function showBuildingFeedback(index, previousFigure) {
  const row = workshopRows[index];
  playFeedback(shopCards[index].button, PURCHASE_GLOW, 320);
  playFeedback(row.purchaseGlow, ROW_GLOW, 360);

  const figure = row.track.lastElementChild;
  // At the display limit the row still glows, while its existing sprites keep working.
  if (!figure || figure === previousFigure || reducedMotion?.matches) return;
  playFeedback(figure, BUILDING_ARRIVAL, 250);
  const sparkle = document.createElement("span");
  sparkle.className = "building-sparkle";
  sparkle.textContent = "✦";
  addTemporaryEffect(figure, sparkle);
}

function showUpgradePurchase(artwork, bounds) {
  if (!bounds.width || !bounds.height || ui.upgradeFlashes.childElementCount >= MAX_UPGRADE_FLASHES) return;
  // The real icon moves to Purchased Upgrades immediately. Only its artwork fades here.
  const flash = document.createElement("span");
  flash.className = "upgrade-purchase-ghost";
  flash.style.left = `${bounds.left}px`;
  flash.style.top = `${bounds.top}px`;
  flash.style.width = `${bounds.width}px`;
  flash.style.height = `${bounds.height}px`;
  const icon = document.createElement("img");
  icon.src = artwork;
  icon.alt = "";
  flash.appendChild(icon);
  addTemporaryEffect(ui.upgradeFlashes, flash);
}

function clearInteractionFeedback() {
  for (const { animation } of feedbackAnimations.values()) animation.cancel();
  feedbackAnimations.clear();
  ui.presentLabels.replaceChildren();
  ui.presentParticles.replaceChildren();
  ui.upgradeFlashes.replaceChildren();
  nextLabelPosition = 0;
  clicksSinceParticles = 0;
  lastParticlesAt = -Infinity;
}

function makePresent() {
  collectProduction();
  const earned = game.presentsPerClick;
  // A winning click can save immediately inside earnPresents. Credit both totals in that snapshot.
  game.lifetimeManualPresents = roundPresents(game.lifetimeManualPresents + earned);
  earnPresents(earned);
  ui.clickFeedback.textContent = `+${formatPresents(earned)} ${earned === 1 ? "present" : "presents"} earned`;
  showPresentFeedback(earned);
  render();
  if (goldenPresents.dirty) saveProgress();
}

// A loaded game or the first purchase starts one clock for the whole workshop.
// Count elapsed seconds so a delayed timer still pays every tick while open.
let lastProductionTick = null;
let productionTimer = null;
// Keep the pre-purchase fraction of an unfinished tick at its old treat rate.
// This is session-only: loading begins a new clock and earns nothing offline.
let pendingTreatAdjustment = 0;

function startProduction() {
  if (productionTimer !== null || game.presentsPerSecond === 0) return;

  // Start from the current time, so a saved game earns nothing while closed.
  lastProductionTick = Date.now();
  productionTimer = setInterval(collectProduction, 1000);
}

function stopProduction() {
  clearInterval(productionTimer);
  productionTimer = null;
  lastProductionTick = null;
  pendingTreatAdjustment = 0;
}

function collectProduction() {
  const now = Date.now();
  const changed = syncGoldenPresents(now);
  if (lastProductionTick === null) {
    goldenPresents.prune(now);
    if (changed) { render(); writeProgress(); }
    return;
  }
  const elapsedSeconds = Math.floor((now - lastProductionTick) / 1000);
  if (elapsedSeconds < 1) {
    if (changed) { render(); writeProgress(); }
    return;
  }

  const through = lastProductionTick + elapsedSeconds * 1000;
  // Integrate only the new bonus at its real boundaries. Completed ordinary
  // seconds, base prices and the single existing production timer are preserved.
  const seconds = goldenPresents.productionSeconds(lastProductionTick, through);
  lastProductionTick = through;
  goldenPresents.prune(through);
  const earned = seconds * unbuffedPresentsPerSecond + pendingTreatAdjustment;
  pendingTreatAdjustment = 0;
  earnPresents(earned);
  render();
  // A production tick may discover a spawn/expiry before its timeout runs.
  // Checkpoint that transition immediately, rather than waiting for autosave.
  if (changed) writeProgress();
}

function goldenAllowed(now) {
  if (goldenLeaving || document.hidden || ui.victoryDialog.open) return false;
  const state = goldenPresents.snapshot(now);
  return state.present || state.remainingMs > 0 || !goldenView || goldenView.canPlace();
}

function syncGoldenPresents(now) {
  const previousPresent = goldenPresents.peek().present?.id;
  const changed = goldenPresents.update(now, !!goldenAllowed(now));
  if (goldenPresents.peek().present?.id && goldenPresents.peek().present.id !== previousPresent) showGoldenFeedback("Golden Present! Click it or press G to collect.");
  const modifiers = goldenPresents.modifiers(now);
  if (`${modifiers.production}/${modifiers.clicking}` !== appliedGoldenModifiers) recalculateProduction();
  return changed;
}

function scheduleGoldenPresent() {
  clearTimeout(goldenTimer);
  goldenTimer = null;
  if (goldenLeaving) return;
  const now = Date.now(), next = goldenPresents.nextWake(now);
  if (Number.isFinite(next)) goldenTimer = setTimeout(serviceGoldenPresents, Math.max(1, next - now));
}

function serviceGoldenPresents() {
  // This also runs from layout/visibility events, not just the timeout itself.
  // Cancel any outstanding wake before replacing its handle.
  clearTimeout(goldenTimer);
  goldenTimer = null;
  collectProduction();
  if (goldenPresents.dirty) writeProgress();
  renderGoldenPresent();
  scheduleGoldenPresent();
}

function collectGoldenPresent(id, event) {
  const restoreFocus = goldenView && (document.activeElement === goldenView.button || event?.type === "keydown");
  collectProduction();
  if (document.hidden || ui.victoryDialog.open) return;
  const result = goldenPresents.claim(id, game.presents, game.presentsPerSecond, Date.now());
  if (!result) return;
  recalculateProduction();
  if (result.reward === "lucky") {
    earnPresents(result.amount);
    showGoldenFeedback(`Lucky Gift! +${formatPresents(result.amount)} presents`);
  } else {
    const production = result.reward === "frenzy";
    showGoldenFeedback(production ? "Workshop Frenzy! Production ×7 for 10 seconds." : "Click Frenzy! Clicking ×77 for 13 seconds.");
  }
  // One save includes consumption, balances, RNG state and the original expiry.
  progressNeedsSaving = true;
  renderClickingTools();
  render();
  saveProgress();
  if (restoreFocus) ui.presentButton.focus({ preventScroll: true });
  if (event) playBackgroundMusic(event);
}

function clearGoldenFeedback() {
  clearTimeout(goldenFeedbackTimer);
  goldenFeedbackTimer = null;
  if (ui.clickFeedback.textContent === goldenFeedbackMessage) ui.clickFeedback.textContent = "Ready when you are.";
  goldenFeedbackMessage = "";
  ui.clickFeedback.removeAttribute("data-golden-feedback");
}

function showGoldenFeedback(message) {
  clearGoldenFeedback();
  goldenFeedbackMessage = message;
  ui.clickFeedback.textContent = message;
  ui.clickFeedback.setAttribute("data-golden-feedback", "true");
  goldenFeedbackTimer = setTimeout(clearGoldenFeedback, 3000);
}

function renderGoldenPresent() {
  // Keep this brief announcement readable even if the player keeps clicking.
  // It reuses the existing status message; no persistent widget is added.
  if (goldenFeedbackMessage) ui.clickFeedback.textContent = goldenFeedbackMessage;
  const now = Date.now(), modifiers = goldenPresents.modifiers(now);
  for (const [id, label, value, name] of [["production-label", "/ sec", modifiers.production, "Workshop Frenzy"], ["rate-label", "/ click", modifiers.clicking, "Click Frenzy"]]) {
    const element = document.getElementById(id);
    const text = value === 1 ? label : `${label} ×${value}`;
    if (element.textContent !== text) element.textContent = text;
    element.setAttribute("aria-label", value === 1 ? (id === "rate-label" ? "per click" : "per second") : `${label.slice(2)}, ${name} multiplied by ${value}`);
    if (value === 1) { element.removeAttribute("data-golden"); element.removeAttribute("title"); }
    else { element.setAttribute("data-golden", name); element.title = `${name} is active. This is a temporary multiplier.`; }
  }
  goldenView?.render(goldenPresents.peek().present, goldenLeaving || document.hidden || ui.victoryDialog.open);
}

function nextBuildingCost(building, owned = building.owned) {
  // Cookie Clicker-style price curve: one fixed 15% exponential increase per copy.
  // Calculate from the base price to avoid accumulating rounding errors.
  return Math.ceil(building.baseCost * Math.pow(BUILDING_PRICE_MULTIPLIER, owned));
}

function buildingPrice(building, quantity = 1) {
  // Sum the rounded price of every copy, just as if each were bought separately.
  let total = building.cost;
  for (let offset = 1; offset < quantity; offset += 1) {
    total += nextBuildingCost(building, building.owned + offset);
  }
  return total;
}

function canAfford(price) {
  return Number.isFinite(price) && price <= game.presents;
}

function isBuildingUnlocked(building) {
  return game.lifetimePresents >= building.unlockAt;
}

function buyBuilding(index) {
  const building = buildings[index];
  if (!building) return;

  // Pay any completed ticks at the old rate before adding a new building.
  collectProduction();
  const price = buildingPrice(building, purchaseQuantity);
  if (!isBuildingUnlocked(building) || !canAfford(price)) return;

  const previousFigure = workshopRows[index].track.lastElementChild;
  game.presents = roundPresents(game.presents - price);
  building.owned += purchaseQuantity;
  building.cost = nextBuildingCost(building);
  recalculateProduction();

  progressNeedsSaving = true;
  startProduction();
  ui.clickFeedback.textContent = purchaseQuantity === 1
    ? `Bought ${building.name}`
    : `Bought ${formatNumber(purchaseQuantity)} ${buildingName(building, purchaseQuantity)}`;
  render();
  showBuildingFeedback(index, previousFigure);
  // Visual confirmation only, after a successful purchase.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const card = shopCards[index].card;
    card.getAnimations().forEach(a => { if (a.id === "store-purchase") a.cancel(); });
    const pulse = card.animate([{ boxShadow: "inset 0 0 0 2px #f2d48b, inset 0 0 25px #f5e0a13d" }, { boxShadow: "inset 0 1px #c2c6ad55, inset 0 -2px #17292066" }], {duration: 260, easing: "ease-out"});
    pulse.id = "store-purchase";
  }
  saveProgress();
  playPurchaseSound();
}

function buyUpgrade(upgrade) {
  // Completed seconds still earn at the rate that was in effect before the upgrade.
  collectProduction();
  if (getUpgradeStatus(upgrade) !== "available") return;

  const previousPPS = unbuffedPresentsPerSecond;
  game.presents = roundPresents(game.presents - upgrade.cost);
  game.purchasedUpgrades.add(upgrade.id);
  recalculateProduction();
  if (upgrade.treat && lastProductionTick !== null) {
    const oldSeconds = goldenPresents.productionSeconds(lastProductionTick, Date.now());
    pendingTreatAdjustment += oldSeconds * (previousPPS - unbuffedPresentsPerSecond);
  }
  renderClickingTools(upgrade);
  progressNeedsSaving = true;
  ui.clickFeedback.textContent = `Bought ${upgrade.name}`;
  render();
  saveProgress();
  playPurchaseSound();
  return true;
}

function getMilestoneProgress() {
  return Math.min(game.lifetimePresents, CHRISTMAS_GOAL);
}

let progressNeedsSaving = false;
let lastSavedPlaytimeMs = 0;

function updateSaveStatus(message) {
  if (ui.saveStatus.textContent !== message) ui.saveStatus.textContent = message;
}

function saveProgress() {
  // Include every completed second before taking a snapshot. The production
  // clock records the latest tick, so the regular timer cannot pay it again.
  collectProduction();
  writeProgress();
}

function writeProgress() {
  if (unreadableCurrentSave) {
    updateSaveStatus("Saved progress could not be loaded. Reset Progress can start a new save.");
    return false;
  }
  const playtimeMs = currentPlaytimeMs();
  const saveTime = Date.now();
  if (!progressNeedsSaving && !goldenPresents.dirty && !goldenPresents.needsCheckpoint(saveTime) && playtimeMs === lastSavedPlaytimeMs) return;

  const progress = getMilestoneProgress();
  const save = {
    version: SAVE_VERSION,
    presents: game.presents,
    lifetimePresents: game.lifetimePresents,
    lifetimeManualPresents: game.lifetimeManualPresents,
    buildingCounts: Object.fromEntries(buildings.map(building => [building.id, building.owned])),
    purchasedUpgrades: [...game.purchasedUpgrades],
    playtime: { elapsedMs: playtimeMs, partial: game.playtimePartial },
    milestone: { progress, completed: progress === CHRISTMAS_GOAL },
    goldenPresents: goldenPresents.snapshot(saveTime)
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    progressNeedsSaving = false;
    goldenPresents.saved(saveTime);
    lastSavedPlaytimeMs = playtimeMs;
    updateSaveStatus(SAVE_MESSAGE);
    return true;
  } catch {
    updateSaveStatus("Browser storage is unavailable. Progress could not be saved.");
    return false;
  }
}

function isPresentAmount(value) {
  return Number.isFinite(value) && value >= 0;
}

// Validate a candidate completely before it can change the running game.
function parseCompatibleSave(raw) {
  let save;
  try { save = JSON.parse(raw); } catch { return null; }
  if (!save || (save.version !== 2 && save.version !== SAVE_VERSION) ||
      !isPresentAmount(save.presents) || !isPresentAmount(save.lifetimePresents) ||
      !save.buildingCounts || typeof save.buildingCounts !== "object" || Array.isArray(save.buildingCounts)) return null;
  const counts = buildings.map(building => save.buildingCounts[building.id] ?? 0);
  if (!counts.every(count => Number.isSafeInteger(count) && count >= 0)) return null;
  const prices = buildings.map((building, index) => nextBuildingCost(building, counts[index]));
  if (prices.some(cost => !Number.isFinite(cost))) return null;
  return { save, counts, prices };
}

function loadProgress() {
  let selected = null;
  let migrated = false;
  try {
    const current = localStorage.getItem(SAVE_KEY);
    if (current !== null) {
      selected = parseCompatibleSave(current);
      if (!selected) {
        // Preserve unreadable data instead of replacing it on the next autosave.
        unreadableCurrentSave = true;
        updateSaveStatus("Saved progress could not be loaded. Reset Progress can start a new save.");
        return;
      }
    } else if (!freshPlaytest && !demoPlaytest) {
      for (const key of LEGACY_SAVE_KEYS) {
        const raw = localStorage.getItem(key);
        if (raw !== null) selected = parseCompatibleSave(raw);
        if (selected) { migrated = true; break; }
      }
    }
  } catch {
    updateSaveStatus("Browser storage is unavailable. Progress could not be loaded.");
    return;
  }
  if (!selected) return;
  const { save, counts, prices } = selected;
  // Loading restores a snapshot only. Time spent with the game closed earns nothing.
  game.presents = save.presents;
  game.lifetimePresents = save.lifetimePresents;
  game.lifetimeManualPresents = save.version === SAVE_VERSION && isPresentAmount(save.lifetimeManualPresents)
    ? Math.min(Math.floor(save.lifetimeManualPresents), Math.floor(game.lifetimePresents)) : 0;
  const savedPlaytimeMs = save.playtime?.elapsedMs;
  if (Number.isSafeInteger(savedPlaytimeMs) && savedPlaytimeMs >= 0) {
    game.playtimeMs = savedPlaytimeMs;
    game.playtimePartial = save.playtime.partial === true;
    lastSavedPlaytimeMs = savedPlaytimeMs;
  } else {
    game.playtimePartial = game.lifetimePresents > 0;
  }
  buildings.forEach((building, index) => {
    building.owned = counts[index];
    building.cost = prices[index];
  });
  const savedIds = Array.isArray(save.purchasedUpgrades) ? save.purchasedUpgrades : [];
  const savedUpgrades = new Set(savedIds.filter(id => !retiredUpgradeIds.has(id)));
  // Requirements and identifiers are unchanged; restore the original tool prerequisite order.
  for (const upgrade of upgrades) {
    if (savedUpgrades.has(upgrade.id) && isUpgradeUnlocked(upgrade)) game.purchasedUpgrades.add(upgrade.id);
  }
  // v1.7.0 already has Golden Presents: retain its RNG and original deadlines.
  // The engine safely initializes missing or invalid state from older versions.
  goldenPresents.load(save.goldenPresents, Date.now());
  if (migrated || save.version === 2) {
    progressNeedsSaving = true;
    writeProgress();
  }
}

function resetProgress() {
  if (!window.confirm("Reset all game progress in this version, including upgrades and playtime?")) {
    return;
  }

  unreadableCurrentSave = false;
  clearGoldenFeedback();
  goldenPresents.reset(Date.now());
  stopProduction();
  pausePlaytime();
  game.presents = 0;
  game.lifetimePresents = 0;
  game.lifetimeManualPresents = 0;
  game.playtimeMs = 0;
  game.playtimePartial = false;
  lastSavedPlaytimeMs = 0;
  game.purchasedUpgrades.clear();
  victoryPending = false;
  if (ui.victoryDialog.open) ui.victoryDialog.close();
  hideUpgradeInfo();
  hideBuildingInfo();
  ui.purchasedUpgrades.open = false;
  for (const entry of upgradeCards) entry.highlighted = false;
  buildings.forEach(building => {
    building.owned = 0;
    building.cost = building.baseCost;
  });
  recalculateProduction();
  // Persist an empty slot so a refresh after resetting cannot import the old playthrough again.
  progressNeedsSaving = true;

  clearInteractionFeedback();
  ui.clickFeedback.textContent = "Ready when you are.";
  renderClickingTools();
  render();
  if (writeProgress()) updateSaveStatus("Progress reset.");
}

let presentFitScheduled = false;

function queuePresentFit() {
  if (presentFitScheduled) return;
  presentFitScheduled = true;
  window.requestAnimationFrame(() => {
    presentFitScheduled = false;
    const { presentCount: line, presentAmount: amount } = ui;
    // Measure at the normal size so a shorter balance or wider column can grow again.
    amount.style.fontSize = "";
    const available = line.clientWidth - 2;
    const naturalWidth = amount.getBoundingClientRect().width;
    if (available > 0 && naturalWidth > available) {
      const normalSize = parseFloat(window.getComputedStyle(line).fontSize);
      amount.style.fontSize = `${normalSize * available / naturalWidth}px`;
    }
  });
}

function renderBuildingTiers(card, building, unlocked) {
  card.progress.hidden = !unlocked;
  if (!unlocked) return;
  const count = `${building.purchasedTiers}/${STANDARD_TIERS.length}`;
  if (card.tierCount.textContent !== count) card.tierCount.textContent = count;

  const next = building.upgrades.find(upgrade => !hasUpgrade(upgrade));
  const milestone = nextOwnershipMilestone(building);
  const remaining = building.upgrades.filter(u => !hasUpgrade(u));
  const status = !remaining.length ? "completed" : remaining.some(u => getUpgradeStatus(u) === "available") ? "available" : remaining.some(u => getUpgradeStatus(u) === "unaffordable") ? "unaffordable" : "locked";
  const message = milestone ? `Next milestone · ${milestone.requiredOwned} owned` : "";
  let offer = "";
  if (status === "completed") {
    offer = "Collection complete";
  } else if (status !== "locked") {
    const label = status === "available" ? "Affordable" : "Need more presents";
    offer = `${label} · ${next.name} · ${displayPresents(next.cost)} presents`;
  }
  if (card.nextTier.textContent !== message) card.nextTier.textContent = message;
  if (card.tierState.textContent !== offer) card.tierState.textContent = offer;
  card.tierState.title = status === "available" || status === "unaffordable"
    ? `${next.name} · ${formatPresents(next.cost)} presents` : "";
  if (card.progress.getAttribute("data-state") !== status) card.progress.setAttribute("data-state", status);
  card.progress.title = status === "completed" ? "All six upgrades purchased" : status === "locked" ? "More upgrades unlock with ownership" : offer;
  card.details.setAttribute("aria-label", `${building.name} details · ${count} upgrades · ${status}`);
}

function nextOwnershipMilestone(building) {
  return building.upgrades.find(upgrade => upgrade.requiredOwned > building.owned && !hasUpgrade(upgrade));
}

function render() {
  renderGoldenPresent();
  scheduleGoldenPresent();
  const balance = displayPresents(game.presents);
  if (ui.presentAmount.textContent !== balance) {
    ui.presentAmount.textContent = balance;
    queuePresentFit();
  }
  ui.presentCount.title = `${formatNumber(game.presents)} presents to spend`;
  const perClick = shortReward(game.presentsPerClick);
  const perSecond = formatDisplay(game.presentsPerSecond);
  if (ui.perClick.textContent !== perClick) ui.perClick.textContent = perClick;
  ui.perClick.title = `${formatPresents(game.presentsPerClick)} presents per click`;
  if (ui.perSecond.textContent !== perSecond) ui.perSecond.textContent = perSecond;
  ui.perSecond.title = `${formatNumber(game.presentsPerSecond)} presents per second`;
  ui.lifetimeCount.textContent = displayPresents(game.lifetimePresents);
  ui.lifetimeCount.title = `${formatNumber(game.lifetimePresents)} lifetime presents`;

  // Cap only the bar. The lifetime total keeps counting beyond the goal.
  const progressValue = getMilestoneProgress();
  // Round down so the label cannot say 100% before the goal is reached.
  const percent = formatPercent(progressValue, CHRISTMAS_GOAL);
  ui.progress.max = CHRISTMAS_GOAL;
  ui.progress.value = progressValue;
  ui.progress.textContent = percent;
  ui.progressPercent.textContent = percent;
  ui.progressPercent.title = `${formatNumber(game.lifetimePresents)} of ${formatPresents(CHRISTMAS_GOAL)} lifetime presents`;
  ui.progress.setAttribute("aria-valuetext", `${formatPresents(progressValue)} of ${formatPresents(CHRISTMAS_GOAL)} lifetime presents`);
  const goalReached = progressValue === CHRISTMAS_GOAL;
  const goalMessage = goalReached ? "Christmas Is Saved!" : "Every present counts.";
  if (ui.goalStatus.textContent !== goalMessage) ui.goalStatus.textContent = goalMessage;
  ui.goalStatus.classList.toggle("goal-reached", goalReached);

  const firstLockedIndex = buildings.findIndex(b => !isBuildingUnlocked(b));
  shopCards.forEach((entry, index) => {
    const { card, button, name, rate, owned } = entry;
    const building = buildings[index];
    const unlocked = isBuildingUnlocked(building);
    const cost = unlocked ? buildingPrice(building, purchaseQuantity) : null;
    const affordable = unlocked && canAfford(cost);
    const output = building.effectiveProduction;
    const rateLabel = unlocked
      ? `+${formatDisplay(output)} ${output === 1 ? "present" : "presents"} / sec each`
      : `Reveal at ${displayPresents(building.unlockAt)} lifetime presents`;
    if (rate.textContent !== rateLabel) rate.textContent = rateLabel;
    rate.title = unlocked ? `${formatNumber(output)} presents per second each`
      : `Reveal at ${formatPresents(building.unlockAt)} lifetime presents`;
    const nameLabel = unlocked ? building.name : "???";
    if (name.textContent !== nameLabel) name.textContent = nameLabel;
    const ownership = unlocked ? `${formatNumber(building.owned)}` : "";
    if (owned.textContent !== ownership) owned.textContent = ownership;
    card.classList.toggle("is-locked", !unlocked);
    card.hidden = !unlocked && index !== firstLockedIndex;
    workshopRows[index].element.hidden = !unlocked;
    card.classList.toggle("is-affordable", affordable);
    button.disabled = !affordable;
    entry.details.hidden = !unlocked;
    const buttonLabel = unlocked ? `${displayPresents(cost)}` : `Reveal at ${displayPresents(building.unlockAt)}`;
    if (button.textContent !== buttonLabel) button.textContent = buttonLabel;
    const accessibleLabel = unlocked
      ? `Buy ${purchaseQuantity} ${buildingName(building, purchaseQuantity)} for ${formatPresents(cost)} presents${affordable ? "" : " · Unaffordable"}`
      : `Locked. ${rate.title}`;
    if (button.getAttribute("aria-label") !== accessibleLabel) button.setAttribute("aria-label", accessibleLabel);
    button.removeAttribute("title");

    renderBuildingTiers(entry, building, unlocked);
    renderProductionRow(workshopRows[index], building, unlocked);
  });

  renderClickingProgress();
  renderUpgradeGrid();
  if (previewedBuilding) updateBuildingInfo();
  renderPlaytime();
  showPendingVictory();
}

function renderUpgradeGrid() {
  let affordable = 0;
  let unlocked = 0;
  let purchased = 0;
  for (const entry of upgradeCards) {
    const { upgrade, card, button } = entry;
    const status = getUpgradeStatus(upgrade);
    if (status === "available") affordable += 1;
    if (status === "available" || status === "unaffordable") unlocked += 1;
    if (status === "purchased") purchased += 1;
    if (entry.gainLabel && (status === "available" || status === "unaffordable")) {
      const gain = `+${formatPresents(clickGainFromPurchase(upgrade))} per click`;
      if (entry.gainLabel.textContent !== gain) entry.gainLabel.textContent = gain;
    }
    if (entry.lastStatus === status) continue;

    if (status === "available" && !entry.highlighted) {
      // Existing affordable upgrades load with their steady glow.
      if (entry.lastStatus !== null) card.classList.add("newly-affordable");
      entry.highlighted = true;
    } else if (status !== "available") {
      card.classList.remove("newly-affordable");
    }
    entry.lastStatus = status;
    card.setAttribute("data-status", status);
    card.hidden = status === "locked";
    const list = status === "purchased" ? ui.purchasedGrid : ui.upgradeGrid;
    if (card.parentNode !== list) {
      const following = upgradeCards.find(other => other !== entry && other.card.parentNode === list && other.upgrade.cost > upgrade.cost);
      list.insertBefore(card, following?.card ?? null);
    }
    const label = status === "purchased"
      ? `${upgrade.name}, purchased`
      : `${upgrade.name}, ${formatPresents(upgrade.cost)} presents, ${status}`;
    button.setAttribute("aria-label", label);
  }

  const count = unlocked ? `${affordable} ready` : "None available";
  if (ui.upgradeCount.textContent !== count) ui.upgradeCount.textContent = count;
  ui.upgradeEmpty.hidden = unlocked > 0;
  const emptyMessage = unlocked ? "Unlocked upgrades need more presents." : "No upgrades available yet.";
  if (ui.upgradeEmpty.textContent !== emptyMessage) ui.upgradeEmpty.textContent = emptyMessage;
  ui.purchasedEmpty.hidden = purchased > 0;
  if (previewedUpgrade) updateUpgradeInfo();
  window.refreshClassicInterface?.();
}

function showUpgradeInfo(entry, pinned = false) {
  if (((previewPinned || buildingInfoPinned) && !pinned) || getUpgradeStatus(entry.upgrade) === "locked") return;
  hideBuildingInfo();
  hideUpgradeInfo();
  previewedUpgrade = entry;
  previewPinned = pinned;
  const { upgrade, button, artwork } = entry;

  upgradeInfo.artwork.src = artwork;
  upgradeInfo.name.textContent = upgrade.name;
  document.getElementById("upgrade-info-meta").textContent = upgrade.building ? `Tier ${upgrade.tier}/6 · ${STANDARD_TIERS[upgrade.tier-1].finish}` : upgrade.treat ? "" : "Clicking upgrade";
  upgradeInfo.description.textContent = window.upgradeFlavor?.(upgrade) || upgrade.description || "";
  upgradeInfo.cost.textContent = `${displayPresents(upgrade.cost)}`;
  upgradeInfo.cost.title = `${formatPresents(upgrade.cost)} presents`;
  upgradeInfo.panel.classList.toggle("collection-detail", !!entry.isBuff);
  upgradeInfo.requirement.textContent = describeUpgradeRequirement(upgrade);
  upgradeInfo.effect.textContent = upgrade.building ? `${buildingName(upgrade.building, 2)} are twice as efficient.` : upgrade.effect;

  upgradeInfo.actions.hidden = !pinned;
  upgradeInfo.panel.setAttribute("role", pinned ? "dialog" : "tooltip");
  if (pinned) {
    upgradeInfo.panel.setAttribute("aria-labelledby", "upgrade-info-name");
    button.setAttribute("aria-expanded", "true");
  } else {
    button.setAttribute("aria-describedby", "upgrade-info");
  }
  upgradeInfo.panel.hidden = false;
  updateUpgradeInfo();
  if (pinned && previewedUpgrade) upgradeInfo.close.focus({ preventScroll: true });
}

function updateUpgradeInfo() {
  const { upgrade } = previewedUpgrade;
  const status = getUpgradeStatus(upgrade);
  if (status === "locked") {
    hideUpgradeInfo();
    return;
  }

  const affordable = status === "available";
  if (clickingUpgrades.includes(upgrade)) {
    let effect = upgrade.effect;
    if (status !== "purchased") {
      const gain = clickGainFromPurchase(upgrade);
      effect += ` +${formatPresents(gain)} per click now.`;
      if (!gain && upgrade.manualRequired !== undefined) effect += " This gain grows with workshop production.";
    }
    if (upgradeInfo.effect.textContent !== effect) upgradeInfo.effect.textContent = effect;
  }
  let message = "Purchased.";
  if (affordable) message = previewedUpgrade.isBuff ? "Available in the Store." : previewPinned ? "Affordable." : "Affordable. Click to purchase.";
  if (status === "unaffordable") {
    const remaining = Math.ceil(upgrade.cost - game.presents);
    message = `Need ${formatPresents(remaining)} more ${remaining === 1 ? "present" : "presents"}.${previewedUpgrade.isBuff ? " Purchase in the Store." : ""}`;
  }
  upgradeInfo.cost.dataset.affordable = String(affordable);
  upgradeInfo.cost.dataset.purchased = String(status === "purchased");
  upgradeInfo.status.hidden = status !== "purchased" && !previewPinned;
  if (upgradeInfo.status.textContent !== message) upgradeInfo.status.textContent = message;
  upgradeInfo.buy.hidden = status === "purchased" || previewedUpgrade.isBuff;
  upgradeInfo.buy.disabled = !affordable;
  upgradeInfo.buy.textContent = `Buy · ${formatPresents(upgrade.cost)} presents`;
  positionUpgradeInfo();
}

function positionUpgradeInfo() {
  if (!previewedUpgrade) return;
  const { button, isBuff } = previewedUpgrade;
  const infoColumn = button.closest("#stats-panel") || (isBuff ? ui.clicker : ui.shop);
  if (!positionInfoPanel(upgradeInfo.panel, button, infoColumn, 274, isBuff)) {
    hideUpgradeInfo();
  }
}

function positionInfoPanel(panel, anchor, column, maxWidth, preferAbove = false) {
  const icon = anchor.getBoundingClientRect();
  const area = column.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const margin = 10;
  const gap = 10;
  if (!icon.width || icon.bottom <= 0 || icon.top >= clientHeight) return false;

  const width = Math.min(maxWidth, clientWidth - margin * 2);
  panel.style.width = `${width}px`;
  // Keep the panel alongside its column when there's room.
  const leftEdge = Math.min(icon.left, area.left);
  const rightEdge = Math.max(icon.right, area.right);
  const leftSpace = leftEdge - margin - gap;
  const rightSpace = clientWidth - rightEdge - margin - gap;
  let left;
  let top;

  if (leftSpace >= width || rightSpace >= width) {
    panel.style.maxHeight = `${clientHeight - margin * 2}px`;
    left = leftSpace >= width ? leftEdge - width - gap : rightEdge + gap;
    top = Math.max(margin, Math.min(icon.top, clientHeight - panel.offsetHeight - margin));
  } else {
    const above = icon.top - margin - gap;
    const below = clientHeight - icon.bottom - margin - gap;
    // Above the buff icons keeps the gift reachable on narrow screens.
    const useAbove = preferAbove && above >= 128;
    const placeBelow = below >= above && !useAbove;
    panel.style.maxHeight = `${Math.max(above, below, 0)}px`;
    left = Math.max(margin, Math.min(icon.left, clientWidth - width - margin));
    top = placeBelow ? icon.bottom + gap : icon.top - gap - panel.offsetHeight;
  }
  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
  return true;
}

function hideUpgradeInfo(restoreFocus = false) {
  if (!previewedUpgrade) return;
  const { button } = previewedUpgrade;
  if (restoreFocus && previewPinned) button.focus({ preventScroll: true });
  button.removeAttribute("aria-expanded");
  button.removeAttribute("aria-describedby");
  previewedUpgrade = null;
  previewPinned = false;
  upgradeInfo.panel.hidden = true;
  upgradeInfo.panel.removeAttribute("aria-labelledby");
}

function showBuildingInfo(entry, pinned = false) {
  if ((!pinned && (buildingInfoPinned || previewPinned)) || !isBuildingUnlocked(entry.building)) return;
  hideUpgradeInfo();
  hideBuildingInfo();
  previewedBuilding = entry;
  buildingInfoPinned = pinned;

  const { building, details } = entry;
  buildingInfo.artwork.className = `sprite sprite-${building.artwork}`;
  buildingInfo.name.textContent = building.name;
  buildingInfo.description.textContent = building.description;
  buildingInfo.actions.hidden = !pinned;
  document.getElementById("building-info-extra").hidden = !pinned;
  buildingInfo.panel.setAttribute("role", pinned ? "dialog" : "tooltip");
  if (pinned) {
    buildingInfo.panel.setAttribute("aria-labelledby", "building-info-name");
    details.setAttribute("aria-expanded", "true");
  } else {
    details.setAttribute("aria-describedby", "building-info");
  }
  buildingInfo.panel.hidden = false;
  updateBuildingInfo();
  if (pinned && previewedBuilding) buildingInfo.close.focus({ preventScroll: true });
}

function updateBuildingInfo() {
  const { building } = previewedBuilding;
  const production = buildingOutput(building);
  const milestone = nextOwnershipMilestone(building);
  const price = buildingPrice(building, purchaseQuantity);
  buildingInfo.owned.textContent = formatNumber(building.owned);
  buildingInfo.each.textContent = formatDisplay(building.effectiveProduction);
  buildingInfo.each.title = formatNumber(building.effectiveProduction);
  buildingInfo.production.textContent = formatDisplay(production);
  buildingInfo.production.title = formatNumber(production);
  buildingInfo.share.textContent = formatPercent(production, game.presentsPerSecond);
  const remaining = building.upgrades.filter(u => !hasUpgrade(u));
  const ready = remaining.filter(u => getUpgradeStatus(u) === "available").length;
  const eligible = remaining.filter(u => getUpgradeStatus(u) === "available" || getUpgradeStatus(u) === "unaffordable").length;
  buildingInfo.upgrades.textContent = `${building.purchasedTiers}/${STANDARD_TIERS.length} purchased · ${ready} affordable · ${eligible} unlocked`;
  buildingInfo.next.textContent = milestone ? describeOwnership(building, milestone.requiredOwned) : "All milestones reached";
  buildingInfo.lot.textContent = `Buy ${purchaseQuantity}`;
  buildingInfo.lot.hidden = purchaseQuantity === 1;
  buildingInfo.price.textContent = `${displayPresents(price)}`;
  buildingInfo.price.title = `${formatPresents(price)} presents`;
  buildingInfo.price.setAttribute("aria-label", `${formatPresents(price)} presents${canAfford(price) ? " — affordable" : " — unaffordable"}`);
  buildingInfo.price.dataset.affordable = String(canAfford(price));
  const gain = purchaseQuantity * building.effectiveProduction;
  buildingInfo.gain.textContent = `+${formatDisplay(gain)}`;
  buildingInfo.gain.title = formatNumber(gain);
  document.getElementById("building-info-gain-row").hidden = purchaseQuantity === 1;
  buildingInfo.status.textContent = canAfford(price) ? "Affordable." :
    `Need ${formatPresents(Math.ceil(price - game.presents))} more presents.`;
  positionBuildingInfo();
}

function positionBuildingInfo() {
  if (!previewedBuilding) return;
  const { card } = previewedBuilding;
  const anchor = card.getBoundingClientRect();
  const scrollArea = ui.buildingScroll.getBoundingClientRect();
  if (anchor.bottom <= scrollArea.top || anchor.top >= scrollArea.bottom ||
      !positionInfoPanel(buildingInfo.panel, card, ui.shop, 350)) hideBuildingInfo();
}

function hideBuildingInfo(restoreFocus = false) {
  if (!previewedBuilding) return;
  const { details } = previewedBuilding;
  const wasPinned = buildingInfoPinned;
  previewedBuilding = null;
  buildingInfoPinned = false;
  details.setAttribute("aria-expanded", "false");
  details.removeAttribute("aria-describedby");
  buildingInfo.panel.hidden = true;
  buildingInfo.panel.removeAttribute("aria-labelledby");
  if (restoreFocus && wasPinned) details.focus({ preventScroll: true });
}

function purchaseFromIcon(entry) {
  if (getUpgradeStatus(entry.upgrade) !== "available") return;
  const hadFocus = document.activeElement === entry.button || upgradeInfo.panel.contains(document.activeElement);
  const bounds = entry.button.getBoundingClientRect();
  hideUpgradeInfo();
  if (!buyUpgrade(entry.upgrade)) return;
  showUpgradePurchase(entry.artwork, bounds);
  if (hadFocus) ui.upgradeHeading.focus({ preventScroll: true });
}

upgradeInfo.buy.addEventListener("click", () => {
  if (previewPinned && !previewedUpgrade.isBuff) purchaseFromIcon(previewedUpgrade);
});
upgradeInfo.close.addEventListener("click", () => hideUpgradeInfo(true));
buildingInfo.close.addEventListener("click", () => hideBuildingInfo(true));
ui.purchaseQuantity.addEventListener("change", event => {
  if (event.target.name !== "purchase-quantity") return;
  purchaseQuantity = Number(event.target.value);
  render();
});
ui.purchasedUpgrades.addEventListener("toggle", () => {
  if (!ui.purchasedUpgrades.open && previewedUpgrade?.lastStatus === "purchased") hideUpgradeInfo();
});
document.addEventListener("pointerdown", event => {
  if (previewedUpgrade && !upgradeInfo.panel.contains(event.target) && !previewedUpgrade.button.contains(event.target)) {
    hideUpgradeInfo();
  }
  if (previewedBuilding && !buildingInfo.panel.contains(event.target) &&
      !previewedBuilding.card.contains(event.target) && !ui.purchaseQuantity.contains(event.target)) hideBuildingInfo();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  hideUpgradeInfo(true);
  hideBuildingInfo(true);
});
function positionStoreInfo() {
  positionUpgradeInfo();
  positionBuildingInfo();
}
window.addEventListener("resize", positionStoreInfo);
window.addEventListener("scroll", positionStoreInfo, { capture: true, passive: true });

// Audio preferences have their own save so a progress reset keeps the switches.
const AUDIO_KEY = `${TEST_SAVE_KEY}-audio`;
const AUDIO_VOLUMES = { music: 0.05, purchase: 0.50 };
const audioSettings = readAudioSettings();
const backgroundMusic = createAudioPlayer("audio/background-music.mp3", AUDIO_VOLUMES.music, true);
const purchaseSound = createAudioPlayer("audio/bong_001.ogg", AUDIO_VOLUMES.purchase);

function createAudioPlayer(path, volume, loop = false) {
  const player = new Audio();
  player.preload = loop ? "none" : "auto";
  player.volume = volume;
  player.loop = loop;
  player.src = path;
  return player;
}

function readAudioSettings() {
  const keys = [AUDIO_KEY, "santas-workshop-v1.7.0-golden-presents-audio", "santas-workshop-v1.6.10-stability-usability-audio", "santas-workshop-ui-final-after-audio", `${LEGACY_SAVE_KEY}-audio`,
    "santas-workshop-v1.6.2-staged-workshop-test-audio", "santas-workshop-audio"];
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object" || Array.isArray(saved) ||
          (typeof saved.effects !== "boolean" && typeof saved.music !== "boolean")) continue;
      const settings = { effects: saved.effects !== false, music: saved.music === true };
      if (key !== AUDIO_KEY) {
        try { localStorage.setItem(AUDIO_KEY, JSON.stringify(settings)); } catch {}
      }
      return settings;
    } catch { /* Try the next recognized preference slot. */ }
  }
  return { effects: true, music: false };
}

function renderAudioSettings() {
  ui.effectsToggle.setAttribute("aria-pressed", String(audioSettings.effects));
  ui.effectsToggle.textContent = `Sound Effects: ${audioSettings.effects ? "ON" : "OFF"}`;
  ui.musicToggle.setAttribute("aria-pressed", String(audioSettings.music));
  ui.musicToggle.textContent = `Music: ${audioSettings.music ? "ON" : "OFF"}`;
}

function toggleAudioSetting(setting) {
  audioSettings[setting] = !audioSettings[setting];
  renderAudioSettings();
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(audioSettings));
  } catch {
    // The switches still work for this play session.
  }

  if (setting === "music" && !audioSettings.music) {
    backgroundMusic.pause();
  } else if (setting === "effects" && !audioSettings.effects) {
    purchaseSound.pause();
  }
}

function playPurchaseSound() {
  if (!audioSettings.effects) return;
  // Each successful purchase restarts the single purchase player.
  purchaseSound.currentTime = 0;
  playAudio(purchaseSound);
}

let musicPlayPending = false;
function playBackgroundMusic(event) {
  if (!event.isTrusted || !audioSettings.music || !backgroundMusic.paused || musicPlayPending) return;
  // A saved ON preference still needs a user gesture. This never creates a click sound.
  if (ui.victoryDialog.contains(event.target)) return;
  musicPlayPending = true;
  try {
    Promise.resolve(backgroundMusic.play()).catch(() => {}).finally(() => {
      musicPlayPending = false;
      if (!audioSettings.music) backgroundMusic.pause();
    });
  } catch { musicPlayPending = false; }
}

function playAudio(player) {
  try {
    const pending = player.play();
    pending?.catch?.(() => {});
  } catch {
    // Optional audio must never interrupt a successful gameplay action.
  }
}

reducedMotion?.addEventListener?.("change", event => {
  if (event.matches) clearInteractionFeedback();
});
ui.effectsToggle.addEventListener("click", () => toggleAudioSetting("effects"));
ui.musicToggle.addEventListener("click", () => toggleAudioSetting("music"));
// The click reaches the document after the switch saves its new setting.
document.addEventListener("click", playBackgroundMusic);
ui.presentButton.addEventListener("click", makePresent);
ui.resetButton.addEventListener("click", resetProgress);
ui.continuePlaying.addEventListener("click", () => { ui.victoryDialog.close(); serviceGoldenPresents(); });
window.addEventListener("resize", queuePresentFit);
if (typeof ResizeObserver === "function") {
  const presentSizeObserver = new ResizeObserver(queuePresentFit);
  presentSizeObserver.observe(ui.presentCount);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pausePlaytime();
    saveProgress();
  } else {
    collectProduction();
    resumePlaytime();
    renderPlaytime();
    showPendingVictory();
  }
  serviceGoldenPresents();
});
window.addEventListener("pagehide", () => {
  goldenLeaving = true;
  collectProduction();
  pausePlaytime();
  writeProgress();
  // Also stop when navigating away to a page that keeps this one in memory.
  stopProduction();
  clearTimeout(goldenTimer);
  goldenTimer = null;
});
window.addEventListener("pageshow", () => {
  goldenLeaving = false;
  startProduction();
  resumePlaytime();
  showPendingVictory();
  serviceGoldenPresents();
});

if (freshPlaytest) document.getElementById("version-tag").textContent = "1.7.1 · FRESH PLAYTEST";
if (demoPlaytest) document.getElementById("version-tag").textContent = "1.7.1 · DEMO";
if (document.body?.append) goldenView = window.SantaGoldenPresents.mount({ onClaim: collectGoldenPresent, onLayout: serviceGoldenPresents });
loadProgress();
recalculateProduction();
renderAudioSettings();
startProduction();
resumePlaytime();
renderClickingTools();
render();
setInterval(saveProgress, SAVE_INTERVAL_MS);

// Lock the chosen first waiting time immediately, without touching earlier saves.
serviceGoldenPresents();
