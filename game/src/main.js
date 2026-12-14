// main.js — Tideglass Harbor game loop, input and state machine.
// Cast (charge + release) -> wait for the bobber -> strike the bite ->
// read the thrash through the fight -> land it in the creel -> sell,
// upgrade, unlock, repeat across 8 spots, 4 hours and 5 weathers.

import { makeRng, clamp } from "./rng.js";
import { SPECIES } from "./species-catalog.js";
import { SPOTS } from "./spots-and-weather.js";
import { rollBite, rollSizeCm, catchValue, startFight, tickFight } from "./cast-and-reel.js";
import {
  newAngler, gearOf, baitLure, recordCatch, sellCreel,
  buyRod, buyLine, buyBait, unlockSpot, advanceClock,
} from "./angler-state.js";
import {
  W, H, WATER_Y, drawSky, drawWater, drawPierAndAngler, drawFish,
  drawSplash, drawLineAndBobber, drawWeatherOverlay, text, panel,
} from "./harbor-art.js";
import {
  drawTopBar, drawDayPanel, drawFightHud, drawCastMeter, drawPrompt,
  drawCatchBanner, drawBottomBar, drawLogScreen, drawShopScreen, drawHelp,
} from "./hud-panels.js";
import { sfx, setMuted, isMuted } from "./sound.js";
import { setupShot, SHOT_NAMES } from "./shot-scenes.js";

const params = new URLSearchParams(location.search);
const seed = params.get("seed") || "tideglass-1";
const shot = params.get("shot");

const game = {
  seed,
  rng: makeRng(seed),
  a: null,
  mode: "idle",           // idle|charging|castFly|waiting|bite|fight|banner|log|shop
  returnMode: "idle",
  time: 0,
  castPower: 0,
  castDir: 1,
  castT: 0,
  bobber: { x: 640, y: WATER_Y + 90 },
  pendingFish: null,
  biteIn: 0,
  biteWindow: 0,
  fight: null,
  banner: null,
  bannerT: 0,
  message: "Hold SPACE to charge — release in the gold!",
  shopMessage: "",
  help: false,
  shotMode: null,
  keys: new Set(),
  mouseHeld: false,
};
game.a = newAngler(game.rng);

// Restore a saved harbour (never in shot mode; shots must stay canonical).
if (!shot && !params.get("fresh")) {
  try {
    const saved = localStorage.getItem("tideglass-harbor-save");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.collection && parsed.collection.length === SPECIES.length)
        game.a = parsed;
    }
  } catch (err) { /* fresh harbour */ }
}
if (shot && SHOT_NAMES.includes(shot)) setupShot(shot, game);

function save() {
  if (game.shotMode) return;
  try { localStorage.setItem("tideglass-harbor-save", JSON.stringify(game.a)); }
  catch (err) { /* storage unavailable; play on */ }
}

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = W;
canvas.height = H;

function castContext(power) {
  const a = game.a;
  return {
    spot: a.spot, hour: a.hour, weather: a.weather, bait: a.bait,
    baitLure: baitLure(a), castPower: power,
    rodTier: a.rodTier, lineTier: a.lineTier,
  };
}

function beginCharge() {
  if (game.mode !== "idle") return;
  game.mode = "charging";
  game.castPower = 0;
  game.castDir = 1;
}

function releaseCast() {
  if (game.mode !== "charging") return;
  const a = game.a;
  const power = clamp(game.castPower * (0.72 + 0.28 * gearOf(a).castPowerMax / 1.85), 0, 1);
  game.castPower = power;
  game.mode = "castFly";
  game.castT = 0;
  game.bobber = {
    x: 520 + power * 400,
    y: WATER_Y + 46 + power * 170,
  };
  sfx.cast();
  game.message = power > 0.78 ? "A long cast — deep water, heavy shadows…" :
    power > 0.45 ? "A clean cast into the harbour glass." : "A short, gentle cast.";
}

function landCast() {
  const a = game.a;
  const ctxCast = castContext(game.castPower);
  const sp = rollBite(game.rng, ctxCast);
  game.pendingFish = sp
    ? { species: sp, cm: rollSizeCm(game.rng, sp, ctxCast) }
    : null;
  game.biteIn = game.rng.range(1.4, 4.2);
  game.mode = "waiting";
  sfx.splash();
}

function strike() {
  if (game.mode === "bite" && game.pendingFish) {
    const { species, cm } = game.pendingFish;
    game.fight = startFight(species, cm, gearOf(game.a));
    game.mode = "fight";
    game.message = `${species.name} on the line — read the thrash!`;
    sfx.bite();
  } else if (game.mode === "waiting") {
    game.mode = "idle";
    game.pendingFish = null;
    game.message = "Struck at shadows. The fish were not fooled.";
    finishCast();
  }
}

function finishCast() {
  const events = advanceClock(game.a, game.rng);
  if (events.includes("newday"))
    game.message = `Harbour bell! Day ${game.a.day} dawns; creel sold.`;
  else if (events.includes("weather"))
    game.message = `Weather turns: ${game.a.weather}. ${game.a.hour} light on the water.`;
  save();
}

function endFight() {
  const fight = game.fight;
  const sp = SPECIES[fight.speciesId];
  if (fight.outcome === "landed") {
    const isNew = game.a.collection[sp.id].count === 0;
    const entry = {
      speciesId: sp.id, cm: fight.cm, rarity: sp.rarity,
      value: catchValue(sp, fight.cm),
      reads: fight.reads, surges: fight.surges, isNew,
    };
    const filled = recordCatch(game.a, game.rng, entry);
    game.banner = entry;
    game.bannerT = 0;
    game.mode = "banner";
    game.message = filled.length
      ? `Market order filled! +${filled[0].reward} gold bonus.`
      : `${sp.name} in the creel — ${entry.value} gold of fish.`;
    sfx.landed();
    if (filled.length) setTimeout(() => sfx.coin(), 350);
  } else if (fight.outcome === "snapped") {
    game.mode = "idle";
    game.message = `SNAP! The ${sp.name} took your bait and your pride. Ease on the surge!`;
    sfx.snap();
  } else {
    game.mode = "idle";
    game.message = `The ${sp.name} slipped the hook and melted into the deep.`;
  }
  game.fight = null;
  game.pendingFish = null;
  finishCast();
}

function fightInput() {
  const k = game.keys;
  const haul = (k.has("arrowup") || k.has("w") || game.mouseHeld) ? 1
    : (k.has("arrowdown") || k.has("s")) ? -1 : 0;
  const steer = (k.has("arrowleft") || k.has("a")) ? -1
    : (k.has("arrowright") || k.has("d")) ? 1 : 0;
  return { haul, steer };
}

function update(dt) {
  if (game.shotMode) return;               // canonical frozen showcase
  game.time += dt;
  const a = game.a;

  if (game.mode === "charging") {
    game.castPower += game.castDir * dt * 0.85;
    if (game.castPower >= 1) { game.castPower = 1; game.castDir = -1; }
    if (game.castPower <= 0) { game.castPower = 0; game.castDir = 1; }
  } else if (game.mode === "castFly") {
    game.castT += dt / 0.72;
    if (game.castT >= 1) landCast();
  } else if (game.mode === "waiting") {
    game.biteIn -= dt;
    if (game.biteIn <= 0) {
      if (game.pendingFish) {
        game.mode = "bite";
        game.biteWindow = 0.95;
        sfx.bite();
      } else {
        game.mode = "idle";
        game.message = "Not a nibble. Try another hour, bait or spot (1-8).";
        finishCast();
      }
    }
  } else if (game.mode === "bite") {
    game.biteWindow -= dt;
    if (game.biteWindow <= 0) {
      game.mode = "idle";
      game.pendingFish = null;
      game.message = "Too slow — it spat the hook. Strike when BITE! flashes.";
      finishCast();
    }
  } else if (game.mode === "fight" && game.fight) {
    const events = tickFight(game.rng, game.fight, fightInput(), dt);
    for (const e of events) {
      if (e === "tell") sfx.tell();
      else if (e === "surge") sfx.surge();
      else if (e === "read") sfx.read();
    }
    if (game.fight.outcome) endFight();
  } else if (game.mode === "banner") {
    game.bannerT += dt;
    if (game.bannerT > 3.4) { game.mode = "idle"; game.banner = null; }
  }
  void a;
}

function fishPosition() {
  const fight = game.fight;
  if (!fight) return game.bobber;
  const leap = fight.phase === "surge"
    ? Math.sin(clamp(fight.phaseT / 0.9, 0, 1) * Math.PI) * 64 : 0;
  return {
    x: clamp(405 + fight.distance * 6.1, 460, 812),
    y: WATER_Y + 96 + Math.sin(game.time * 2.2) * 10 - leap,
  };
}

function render() {
  const a = game.a;
  const view = {
    seed: game.seed, time: game.time, hour: a.hour, weather: a.weather,
    spot: a.spot, tension: game.fight ? game.fight.tension : 0,
    rodLift: game.mode === "charging" ? -game.castPower * 26 : 0,
    bannerT: game.bannerT, shopMessage: game.shopMessage,
  };
  drawSky(ctx, view);
  drawWater(ctx, view);

  const inScene = game.mode !== "log" && game.mode !== "shop";
  let fishPos = null;
  if (game.fight) {
    fishPos = fishPosition();
    const sp = SPECIES[game.fight.speciesId];
    const len = clamp(118 + game.fight.cm * 1.05, 150, 308);
    drawSplash(ctx, fishPos.x, WATER_Y + 74, game.time, len / 200);
    drawFish(ctx, fishPos.x, fishPos.y, len, sp,
      game.fight.surgeDir < 0 ? -1 : 1, game.time * 1.6);
    // Mouth point for the line.
    fishPos = { x: fishPos.x - len * 0.42, y: fishPos.y - 6, cx: fishPos.x, cy: fishPos.y };
  } else if (game.mode === "banner" && game.banner) {
    // The landed fish arcs over the pier bucket.
    const sp = SPECIES[game.banner.speciesId];
    drawFish(ctx, 470, 330 + Math.sin(game.time * 3) * 8,
      clamp(110 + game.banner.cm, 130, 260), sp, -1, game.time * 2);
  }

  const tip = drawPierAndAngler(ctx, view);

  if (game.fight && fishPos) {
    drawLineAndBobber(ctx, tip, fishPos, game.fight.tension, false);
  } else if (game.mode === "castFly") {
    const t = clamp(game.castT, 0, 1);
    const x = tip.x + (game.bobber.x - tip.x) * t;
    const y = tip.y + (game.bobber.y - tip.y) * t - Math.sin(t * Math.PI) * 150;
    drawLineAndBobber(ctx, tip, { x, y }, 6, true);
  } else if (game.mode === "waiting" || game.mode === "bite") {
    const dip = game.mode === "bite" ? 14 + Math.sin(game.time * 26) * 5
      : Math.sin(game.time * 2.4) * 4;
    const pos = { x: game.bobber.x, y: game.bobber.y + dip };
    drawSplash(ctx, pos.x, game.bobber.y + 6, game.time, 0.55);
    drawLineAndBobber(ctx, tip, pos, game.mode === "bite" ? 55 : 10, true);
  } else if (game.mode === "idle" || game.mode === "charging") {
    drawLineAndBobber(ctx, tip, { x: tip.x + 54, y: tip.y + 128 }, 4, true);
  }

  drawWeatherOverlay(ctx, view);
  drawTopBar(ctx, a, view);

  if (inScene) {
    drawDayPanel(ctx, a, view);
    // The tension/cast meters own the bottom strip while they are up.
    if (game.mode !== "fight" && game.mode !== "charging")
      drawBottomBar(ctx, a, view);
  }
  if (game.mode === "fight" && game.fight)
    drawFightHud(ctx, game.fight, { x: fishPos.cx, y: fishPos.cy }, view);
  if (game.mode === "charging") drawCastMeter(ctx, game.castPower, [0.68, 0.92]);
  if (game.mode === "bite")
    drawPrompt(ctx, "BITE!  STRIKE NOW!", "SPACE or click — before it spits the hook", "#ffd166");
  else if (game.mode === "waiting")
    drawPrompt(ctx, "…watch the bobber…", `${SPOTS[a.spot].name} · ${a.hour} · ${a.weather}`);
  else if (game.mode === "idle" && !game.shotMode)
    drawPrompt(ctx, game.message, "1-8 spots · L log · B shop · H help");
  if (game.mode === "banner" && game.banner) drawCatchBanner(ctx, game.banner, view);
  if (game.mode === "log") drawLogScreen(ctx, a, view);
  if (game.mode === "shop") drawShopScreen(ctx, a, view);
  if (game.help) drawHelp(ctx);
  if (isMuted()) text(ctx, "muted (M)", W - 24, 88, 14, "#9fc6d6", 600, "right");
  void panel;
}

// ------------------------------------------------------------------- input
function toggleOverlay(mode) {
  if (game.mode === mode) game.mode = game.returnMode === mode ? "idle" : game.returnMode;
  else if (["idle", "banner"].includes(game.mode)) {
    game.returnMode = "idle";
    game.mode = mode;
  }
  sfx.click();
}

window.addEventListener("keydown", (ev) => {
  const key = ev.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key))
    ev.preventDefault();
  if (ev.repeat) return;
  game.keys.add(key === " " ? "space" : key);
  if (game.shotMode) return;
  if (key === "h") { game.help = !game.help; return; }
  if (key === "m") { setMuted(!isMuted()); return; }
  if (key === "escape") {
    if (game.help) game.help = false;
    else if (game.mode === "log" || game.mode === "shop") game.mode = "idle";
    return;
  }
  if (key === "l") { toggleOverlay("log"); return; }
  if (key === "b") { toggleOverlay("shop"); return; }
  if (game.mode === "shop" && key === "s") {
    const sold = sellCreel(game.a);
    game.shopMessage = sold.count
      ? `Sold ${sold.count} fish for ${sold.total} gold. The kitchen thanks you.`
      : "Creel is empty — go catch something first.";
    if (sold.count) sfx.coin();
    save();
    return;
  }
  if (/^[1-8]$/.test(key) && game.mode === "idle") {
    game.message = unlockSpot(game.a, Number(key) - 1);
    save();
    return;
  }
  if (key === " ") {
    if (game.mode === "bite" || game.mode === "waiting") strike();
    else beginCharge();
  }
});
window.addEventListener("keyup", (ev) => {
  const key = ev.key.toLowerCase();
  game.keys.delete(key === " " ? "space" : key);
  if (key === " " && !game.shotMode) releaseCast();
});

function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * W / rect.width,
    y: (ev.clientY - rect.top) * H / rect.height,
  };
}

canvas.addEventListener("mousedown", (ev) => {
  if (game.shotMode) return;
  const pos = canvasPos(ev);
  game.mouseHeld = true;
  if (game.mode === "shop") { shopClick(pos); return; }
  if (game.mode === "log") { game.mode = "idle"; return; }
  // Spot pips along the bottom bar.
  if (pos.y > H - 52 && pos.x > 930 && game.mode === "idle") {
    const i = Math.floor((pos.x - 937) / 40);
    if (i >= 0 && i < 8) { game.message = unlockSpot(game.a, i); save(); }
    return;
  }
  if (game.mode === "bite" || game.mode === "waiting") strike();
  else beginCharge();
});
window.addEventListener("mouseup", () => {
  game.mouseHeld = false;
  if (!game.shotMode) releaseCast();
});

// Shop hit boxes mirror hud-panels.js layout exactly.
function shopClick(pos) {
  const a = game.a;
  const inBox = (x, y, w, h) => pos.x >= x && pos.x <= x + w && pos.y >= y && pos.y <= y + h;
  for (let i = 0; i < 6; i++)
    if (inBox(42, 160 + i * 46, 372, 40)) { game.shopMessage = buyRod(a, i); save(); return; }
  for (let i = 0; i < 5; i++)
    if (inBox(42, 474 + i * 36, 372, 31)) { game.shopMessage = buyLine(a, i); save(); return; }
  for (let i = 0; i < 8; i++)
    if (inBox(438, 160 + i * 40, 356, 34)) { game.shopMessage = buyBait(a, i); save(); return; }
  for (let i = 0; i < 8; i++) {
    const x = 438 + (i % 2) * 182, y = 520 + Math.floor(i / 2) * 40;
    if (inBox(x, y, 174, 34)) { game.shopMessage = unlockSpot(a, i); save(); return; }
  }
  if (inBox(818, 344, 420, 64)) {
    const sold = sellCreel(a);
    game.shopMessage = sold.count
      ? `Sold ${sold.count} fish for ${sold.total} gold. The kitchen thanks you.`
      : "Creel is empty — go catch something first.";
    if (sold.count) sfx.coin();
    save();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);

// Exposed for headless verification (state inspection only).
window.__tideglass = game;
