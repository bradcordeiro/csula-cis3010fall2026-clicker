"use strict";

(() => {
  // The game owns purchases and sprite counts. This file only paints its conveyor figures.
  const track = document.querySelector(".production-belt .production-track");
  const toggle = document.getElementById("conveyor-motion-toggle");
  if (!track || !toggle) return;

  const preferenceKey = "santas-workshop-v1.7.1-conveyor-motion";
  const frameWidth = 336;
  const frameHeight = 260;
  const framesPerSecond = 30;
  const framesPerSheet = 60;
  const frameCount = framesPerSheet * 2;
  const loopMs = frameCount * 1000 / framesPerSecond;
  const columns = 10;
  const phaseSpacing = 13;
  const assetDirectory = "art/gothic/conveyor/";

  let preference = null;
  try {
    for (const key of [preferenceKey, "santas-workshop-v1.7.0-conveyor-motion", "santas-workshop-v1.6.10-conveyor-motion", "santas-workshop-ui-final-conveyor-motion", "santas-workshop-v1.6.7-conveyor-motion"]) {
      const saved = localStorage.getItem(key);
      if (saved !== "on" && saved !== "off") continue;
      preference = saved === "on";
      if (key !== preferenceKey) {
        try { localStorage.setItem(preferenceKey, saved); } catch {}
      }
      break;
    }
  } catch {
    // The setting still works for this play session.
  }

  let visible = typeof IntersectionObserver !== "function";
  let sheets = null;
  let loading = false;
  let fallbackOnly = false;
  let figures = [];
  let request = 0;
  let startedAt = null;
  let pausedAt = 0;
  let previousFrame = -1;

  function motionEnabled() {
    // These decorative effects follow the player's explicit setting.
    return preference ?? true;
  }

  function renderPreference() {
    const enabled = motionEnabled();
    toggle.disabled = false;
    toggle.title = "Toggle decorative conveyor animation";
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = enabled ? "Conveyor: ON" : "Conveyor: OFF";
  }

  function pause() {
    if (startedAt !== null) pausedAt = (pausedAt + performance.now() - startedAt) % loopMs;
    startedAt = null;
    if (request) cancelAnimationFrame(request);
    request = 0;
  }

  function showStaticArt() {
    for (const { figure, canvas } of figures) {
      canvas.remove();
      figure.classList.remove("is-animated");
    }
    figures = [];
  }

  function fallback() {
    fallbackOnly = true;
    pause();
    showStaticArt();
    toggle.title = "Static conveyor artwork is active.";
  }

  async function loadSheets() {
    loading = true;
    try {
      sheets = await Promise.all([0, 1].map(async index => {
        const image = new Image();
        image.src = assetDirectory + "frames-" + index + ".webp";
        await image.decode();
        return image;
      }));
    } catch {
      fallback();
    }
    loading = false;
    updatePlayback();
  }

  function syncFigures() {
    const updated = [];
    for (const figure of track.children) {
      const existing = figures.find(entry => entry.figure === figure);
      if (existing) {
        updated.push(existing);
        continue;
      }
      const canvas = document.createElement("canvas");
      canvas.className = "conveyor-frame";
      canvas.width = frameWidth;
      canvas.height = frameHeight;
      const context = canvas.getContext("2d");
      if (!context) {
        fallback();
        return;
      }
      // Replace the whole frame, including transparent pixels, on each draw.
      context.globalCompositeOperation = "copy";
      updated.push({ figure, canvas, context });
      previousFrame = -1;
    }
    figures = updated;
  }

  function draw(timestamp) {
    request = 0;
    if (startedAt === null || !visible || document.hidden || !motionEnabled()) {
      pause();
      return;
    }
    const elapsed = pausedAt + Math.max(0, timestamp - startedAt);
    const frame = Math.floor(elapsed * framesPerSecond / 1000) % frameCount;
    if (frame !== previousFrame) {
      for (const [index, { figure, canvas, context }] of figures.entries()) {
        const staggeredFrame = (frame + index * phaseSpacing) % frameCount;
        const cell = staggeredFrame % framesPerSheet;
        const sheet = sheets[Math.floor(staggeredFrame / framesPerSheet)];
        context.drawImage(
          sheet, (cell % columns) * frameWidth, Math.floor(cell / columns) * frameHeight,
          frameWidth, frameHeight, 0, 0, frameWidth, frameHeight
        );
        if (!canvas.isConnected) {
          figure.appendChild(canvas);
          figure.classList.add("is-animated");
        }
      }
      previousFrame = frame;
    }
    request = requestAnimationFrame(draw);
  }

  function updatePlayback() {
    if (!motionEnabled() || !track.childElementCount || fallbackOnly) {
      pause();
      showStaticArt();
      return;
    }
    if (!visible || document.hidden) {
      pause();
      return;
    }
    if (!sheets) {
      if (!loading) void loadSheets();
      return;
    }

    syncFigures();
    if (!figures.length || startedAt !== null) return;
    previousFrame = -1;
    startedAt = performance.now();
    request = requestAnimationFrame(draw);
  }

  toggle.hidden = false;
  renderPreference();
  toggle.addEventListener("click", () => {
    preference = !motionEnabled();
    try {
      localStorage.setItem(preferenceKey, preference ? "on" : "off");
    } catch {
      // The current choice remains active in memory.
    }
    renderPreference();
    updatePlayback();
  });
  new MutationObserver(updatePlayback).observe(track, { childList: true });
  if (typeof IntersectionObserver === "function") {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }).observe(track);
  }
  document.addEventListener("visibilitychange", updatePlayback);
  window.addEventListener("pagehide", pause);
  window.addEventListener("pageshow", updatePlayback);
  updatePlayback();
})();
