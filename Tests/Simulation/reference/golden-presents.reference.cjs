"use strict";

// New feature rules and presentation. Existing building/upgrade data stays in classic.js.
(() => {
  const RULES = Object.freeze({ min: 75, max: 225, fps: 30, lifeMs: 13000,
    frenzy: 7, frenzyMs: 10000, click: 77, clickMs: 13000,
    luckyBank: 0.15, luckySeconds: 900, luckyFlat: 13, clickPool: 0.10, suppressRepeat: 0.80 });
  const REWARDS = ["frenzy", "lucky", "click"];
  const validTime = n => Number.isFinite(n) && n >= 0;
  const copy = value => JSON.parse(JSON.stringify(value));

  // Inverse CDF of the exact per-logical-frame fifth-power hazard. One deadline,
  // rather than a rendering loop, gives the same distribution at any display FPS.
  const minFrame = RULES.min * RULES.fps, span = (RULES.max - RULES.min) * RULES.fps;
  const cdf = [];
  let survival = 1;
  for (let frame = 1; frame <= span; frame++) {
    survival *= 1 - (frame / span) ** 5;
    cdf.push(1 - survival);
  }
  function waitingDelay(random) {
    const u = random();
    let left = 0, right = cdf.length - 1;
    while (left < right) {
      const middle = (left + right) >>> 1;
      if (cdf[middle] < u) left = middle + 1; else right = middle;
    }
    return (minFrame + left + 1) * 1000 / RULES.fps;
  }
  function selectReward(random, previous) {
    const pool = ["frenzy", "lucky"];
    if (random() < RULES.clickPool) pool.push("click");
    if (previous && random() < RULES.suppressRepeat && pool.includes(previous)) pool.splice(pool.indexOf(previous), 1);
    return pool[Math.floor(random() * pool.length)];
  }
  function luckyAmount(bank, pps) {
    return Math.floor(Math.min(bank * RULES.luckyBank, pps * RULES.luckySeconds)) + RULES.luckyFlat;
  }
  function seed() {
    const value = new Uint32Array(1);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) return crypto.getRandomValues(value)[0];
    return (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
  }

  function create(initialSeed = seed(), now = Date.now()) {
    let state, clock = now, visible = false, dirty = true, history = [], lastSavedAt = now;
    function random() {
      state.randomState = (Math.imul(1664525, state.randomState) + 1013904223) >>> 0;
      return state.randomState / 4294967296;
    }
    function newWait() { state.remainingMs = waitingDelay(random); }
    function reset(time = Date.now(), value = seed()) {
      state = { version: 1, randomState: value >>> 0, serial: 0, previous: "", remainingMs: 0,
        present: null, frenzy: null, click: null };
      clock = time; history = []; dirty = true; newWait();
    }
    reset(now, initialSeed);
    function modifiers(time) {
      return { production: state.frenzy && time < state.frenzy.end ? RULES.frenzy : 1,
        clicking: state.click && time < state.click.end ? RULES.click : 1 };
    }
    function update(time, allowed) {
      let changed = false;
      const elapsed = Math.max(0, time - clock);
      if (!state.present && visible) state.remainingMs = Math.max(0, state.remainingMs - elapsed);
      clock = time; visible = allowed;
      for (const name of ["frenzy", "click"]) {
        if (state[name] && time >= state[name].end) { state[name] = null; changed = dirty = true; }
      }
      if (state.present && time >= state.present.expiresAt) {
        state.present = null; newWait(); changed = dirty = true;
      }
      if (!state.present && state.remainingMs <= 0 && allowed) {
        state.serial++;
        state.present = { id: `${state.randomState.toString(36)}-${state.serial}`, expiresAt: time + RULES.lifeMs,
          placementSeed: state.randomState };
        changed = dirty = true;
      }
      return changed;
    }
    function claim(id, bank, pps, time) {
      if (!state.present || id !== state.present.id || !validTime(time) || time >= state.present.expiresAt || !validTime(bank) || !validTime(pps)) return null;
      // Consume before changing money or running any UI/audio code. A stale event cannot claim twice.
      state.present = null;
      const reward = selectReward(random, state.previous);
      state.previous = reward;
      let amount = 0;
      if (reward === "lucky") amount = luckyAmount(bank, pps);
      else {
        const duration = reward === "frenzy" ? RULES.frenzyMs : RULES.clickMs;
        const current = state[reward];
        if (current && current.end > time) current.end += duration;
        else state[reward] = { start: time, end: time + duration };
        if (reward === "frenzy") {
          const interval = state.frenzy;
          const prior = history.at(-1);
          if (prior && prior.end >= interval.start) prior.end = interval.end;
          else history.push({ ...interval });
        }
      }
      newWait(); clock = time; dirty = true;
      return { reward, amount };
    }
    function productionSeconds(from, to) {
      // Only the extra Frenzy output is integrated. The baseline's completed-second
      // production cadence and purchase accounting stay unchanged.
      let extraMs = 0;
      for (const range of history) extraMs += Math.max(0, Math.min(to, range.end) - Math.max(from, range.start));
      return (to - from + (RULES.frenzy - 1) * extraMs) / 1000;
    }
    function prune(through) { history = history.filter(range => range.end > through); }
    function snapshot(time) {
      const result = copy(state);
      result.remainingMs = Math.max(0, result.remainingMs - (!result.present && visible ? Math.max(0, time - clock) : 0));
      result.savedAt = time;
      return result;
    }
    function load(saved, time) {
      const interval = value => value === null || (value && validTime(value.start) && validTime(value.end) && value.end >= value.start);
      const valid = saved && saved.version === 1 && Number.isInteger(saved.randomState) && saved.randomState >= 0 && saved.randomState <= 0xffffffff &&
        Number.isSafeInteger(saved.serial) && saved.serial >= 0 && ["", ...REWARDS].includes(saved.previous) &&
        validTime(saved.remainingMs) && saved.remainingMs <= RULES.max * 1000 && validTime(saved.savedAt) && interval(saved.frenzy) && interval(saved.click) &&
        (saved.present === null || (saved.present && typeof saved.present.id === "string" && saved.present.id.length <= 64 &&
          validTime(saved.present.expiresAt) && saved.present.expiresAt <= saved.savedAt + RULES.lifeMs && Number.isInteger(saved.present.placementSeed)));
      if (!valid) return false;
      state = copy(saved); delete state.savedAt; clock = time; history = []; dirty = false; lastSavedAt = time;
      // Closing is not time to earn presents. Deadlines are kept, never restarted.
      // A clock rollback cannot resurrect a collectible or extend a buff on refresh.
      if (time < saved.savedAt) { state.present = null; state.frenzy = state.click = null; newWait(); dirty = true; }
      if (state.present && time >= state.present.expiresAt) { state.present = null; newWait(); dirty = true; }
      for (const name of ["frenzy", "click"]) {
        if (state[name] && time >= state[name].end) { state[name] = null; dirty = true; }
      }
      if (state.frenzy) history.push({ start: Math.max(time, state.frenzy.start), end: state.frenzy.end });
      return true;
    }
    function nextWake(time) {
      const times = [state.frenzy?.end, state.click?.end, state.present?.expiresAt].filter(Number.isFinite);
      if (!state.present && visible) times.push(time + Math.max(0, state.remainingMs - Math.max(0, time - clock)));
      return times.length ? Math.min(...times) : Infinity;
    }
    return { update, claim, snapshot, load, reset, modifiers, productionSeconds, prune, nextWake,
      peek: () => copy(state), get dirty() { return dirty; },
      needsCheckpoint: time => time - lastSavedAt >= 5000,
      saved(time) { dirty = false; lastSavedAt = time; } };
  }

  function mount({ onClaim, onLayout }) {
    const button = document.createElement("button");
    button.type = "button"; button.className = "golden-present"; button.hidden = true;
    button.setAttribute("aria-label", "Collect Golden Present");
    button.title = "Golden Present — click or press G to collect a surprise Christmas reward";
    const art = document.createElement("img"); art.src = "art/gothic/store-ui/present.png"; art.alt = ""; art.draggable = false;
    button.append(art); document.body.append(button);
    let currentId = null, position = null, layoutPending = false;
    const intersect = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
    function overlaps(a, b, margin = 8) { return a.left < b.right + margin && a.right > b.left - margin && a.top < b.bottom + margin && a.bottom > b.top - margin; }
    function findPosition(placementSeed = 1) {
      const size = innerWidth <= 600 ? 80 : 96;
      const bar = document.querySelector(".topline").getBoundingClientRect();
      const viewport = { left: 10, top: Math.max(10, bar.bottom + 8), right: document.documentElement.clientWidth - 10, bottom: innerHeight - 10 };
      const regions = [document.getElementById("clicker"), document.querySelector(".workshop")].map(e => intersect(e.getBoundingClientRect(), viewport));
      const excluded = ["#present-button", ".stats", ".game-header", ".topline", ".secondary-view:not([hidden])", ".upgrade-info:not([hidden])", ".building-info:not([hidden])", "dialog[open]"]
        .flatMap(selector => [...document.querySelectorAll(selector)]).filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect());
      const fits = p => regions.some(r => p.left >= r.left && p.top >= r.top && p.right <= r.right && p.bottom <= r.bottom) && !excluded.some(r => overlaps(p, r));
      if (position && position.size === size && fits(position)) return position;
      let r = placementSeed >>> 0;
      const random = () => { r = (Math.imul(1664525, r) + 1013904223) >>> 0; return r / 4294967296; };
      // Random safe candidates, then a bounded grid for unusually constrained layouts.
      for (const region of regions) {
        if (region.right - region.left < size || region.bottom - region.top < size) continue;
        const points = Array.from({ length: 32 }, () => [region.left + random() * (region.right - region.left - size), region.top + random() * (region.bottom - region.top - size)]);
        for (let y = region.top; y + size <= region.bottom; y += 16) for (let x = region.left; x + size <= region.right; x += 16) points.push([x, y]);
        for (const [x, y] of points) {
          const p = { left: x, top: y, right: x + size, bottom: y + size, size };
          if (fits(p)) return p;
        }
      }
      return null;
    }
    function render(present, hidden) {
      if (!present || hidden) { button.hidden = true; if (!present) { currentId = null; position = null; } return; }
      if (present.id !== currentId) { currentId = present.id; position = null; }
      position = findPosition(present.placementSeed);
      button.hidden = !position;
      if (position) { button.style.left = `${position.left}px`; button.style.top = `${position.top}px`; }
    }
    button.addEventListener("click", event => { event.preventDefault(); if (currentId) onClaim(currentId, event); });
    document.addEventListener("keydown", event => {
      if (event.key?.toLowerCase() !== "g" || event.repeat || event.altKey || event.ctrlKey || event.metaKey || button.hidden) return;
      if (event.target?.isContentEditable || event.target?.closest?.("input, textarea, select, [contenteditable=true]")) return;
      event.preventDefault(); onClaim(currentId, event);
    });
    function layout() {
      if (layoutPending) return; layoutPending = true;
      requestAnimationFrame(() => { layoutPending = false; onLayout(); });
    }
    addEventListener("resize", layout); addEventListener("scroll", layout, { capture: true, passive: true });
    document.addEventListener("focusin", layout); document.addEventListener("pointerdown", layout); document.addEventListener("pointerover", layout);
    return { render, canPlace: () => !!findPosition(), button };
  }

  const api = { RULES, create, waitingDelay, selectReward, luckyAmount, mount };
  if (typeof module === "object" && module.exports) module.exports = api;
  else window.SantaGoldenPresents = api;
})();
