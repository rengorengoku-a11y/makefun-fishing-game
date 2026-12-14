// hud-panels.js — everything the angler reads: the top harbour bar, the
// day-log side panel, the tension meter with its thrash arrows, the cast
// power gauge, and the full-screen collection log, tackle shop and help.
// Panels stay at the edges; the water keeps the middle of the frame.

import { panel, text, roundRect, drawFish, W, H } from "./harbor-art.js";
import { SPECIES, RARITIES } from "./species-catalog.js";
import { SPOTS, HOURS, hourById, weatherById } from "./spots-and-weather.js";
import { RODS, LINES, BAITS } from "./tackle-shop.js";
import { collectionProgress, creelValue } from "./angler-state.js";
import { clamp } from "./rng.js";

export function drawTopBar(ctx, a, view) {
  panel(ctx, 10, 10, W - 20, 52, 0.78);
  text(ctx, "TIDEGLASS HARBOR", 26, 34, 25, "#ffe9b8", 800);
  text(ctx, "read the thrash · 48 species · 8 spots · 6 rods · 8 baits", 26, 54, 14.5, "#a8d8e8", 600);
  const hour = hourById(a.hour), weather = weatherById(a.weather);
  const mid = `${SPOTS[a.spot].name}  ·  ${SPOTS[a.spot].depth} deep  ·  Day ${a.day} ${hour.label} ${hour.clock}  ·  ${weather.icon} ${weather.label}`;
  text(ctx, mid, W / 2 + 40, 43, 19, "#eaf7fb", 700, "center");
  text(ctx, `◉ ${a.gold} gold`, W - 28, 34, 22, "#ffd166", 800, "right");
  text(ctx, `caught today ${a.dayLog.length} · worth ${a.dayEarned + creelValue(a)}g`, W - 28, 55, 14.5, "#a8d8e8", 600, "right");
}

// The side panel that proves the day was worth something: today's catch
// list with values, market orders, and collection progress.
export function drawDayPanel(ctx, a, view) {
  const x = 952, y = 72, w = 312;
  panel(ctx, x, y, w, 548, 0.84);
  text(ctx, "DAY LOG", x + 16, y + 30, 19, "#ffe9b8", 800);
  text(ctx, `Day ${a.day} · ${a.dayLog.length} landed`, x + w - 16, y + 30, 14.5, "#a8d8e8", 600, "right");
  let cy = y + 56;
  const rows = a.dayLog.slice(-7).reverse();
  if (!rows.length) text(ctx, "No catch yet — cast!", x + 16, cy + 6, 15, "#cfe8f2");
  for (const e of rows) {
    const sp = SPECIES[e.speciesId];
    drawFish(ctx, x + 34, cy + 2, 46, sp, 1, view.time * 0.6 + e.speciesId);
    text(ctx, sp.name, x + 66, cy + 2, 15, RARITIES[sp.rarity].color, 700);
    text(ctx, `${e.cm} cm`, x + 66, cy + 20, 13, "#9fc6d6", 600);
    text(ctx, `${e.value}g`, x + w - 16, cy + 10, 16, "#ffd166", 800, "right");
    cy += 34;
  }
  cy += 4;
  ctx.strokeStyle = "rgba(140,220,235,0.4)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 16, cy); ctx.lineTo(x + w - 16, cy); ctx.stroke();
  cy += 26;
  text(ctx, "MARKET ORDERS", x + 16, cy, 16, "#ffe9b8", 800);
  text(ctx, `${a.ordersFilled} filled`, x + w - 16, cy, 13.5, "#a8d8e8", 600, "right");
  cy += 8;
  for (const order of a.orders) {
    cy += 24;
    text(ctx, `• ${order.label}`, x + 16, cy, order.label.length > 27 ? 12.5 : 14.5, "#eaf7fb", 600);
    text(ctx, `${order.have}/${order.need} · +${order.reward}g`, x + w - 16, cy, 14, "#ffd166", 700, "right");
  }
  cy += 34;
  const prog = collectionProgress(a);
  text(ctx, `COLLECTION ${prog.found}/${prog.total} species · ${prog.pct}%`, x + 16, cy, 15.5, "#ffe9b8", 800);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x + 16, cy + 10, w - 32, 12, 6); ctx.fill();
  ctx.fillStyle = "#5fd0a5";
  roundRect(ctx, x + 16, cy + 10, (w - 32) * prog.found / prog.total, 12, 6); ctx.fill();
  cy += 48;
  text(ctx, `Creel ${a.creel.length} fish = ${creelValue(a)}g  ·  best ${a.bestCm} cm`, x + 16, cy, 14.5, "#cfe8f2", 600);
  text(ctx, `Rod: ${RODS[a.rodTier].name} · ${LINES[a.lineTier].name}`, x + 16, cy + 22, 13.5, "#9fc6d6", 600);
  text(ctx, `Bait: ${BAITS[a.bait].name}`, x + 16, cy + 42, 13.5, "#9fc6d6", 600);
}

// Tension meter + the thrash telegraph. The arrow is the game: it shows
// where the fish will lunge a beat before it does.
export function drawFightHud(ctx, fight, fishPos, view) {
  const sp = SPECIES[fight.speciesId];
  const ratio = clamp(fight.tension / fight.tensionMax, 0, 1.15);
  const bx = 300, bw = 620, by = H - 64;
  panel(ctx, bx - 16, by - 46, bw + 32, 92, 0.85);
  text(ctx, `${sp.name} · ${fight.cm} cm · ${sp.rarityName}`, bx, by - 18, 19, RARITIES[sp.rarity].color, 800);
  text(ctx, `line out ${Math.max(0, fight.distance).toFixed(0)} m · reads ${fight.reads}/${fight.surges}`,
    bx + bw, by - 18, 15, "#a8d8e8", 700, "right");
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  roundRect(ctx, bx, by, bw, 20, 10); ctx.fill();
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, "#5fd0a5"); grad.addColorStop(0.62, "#ffd166"); grad.addColorStop(0.88, "#ff8a5c"); grad.addColorStop(1, "#ff4d4d");
  ctx.fillStyle = grad;
  roundRect(ctx, bx, by, bw * clamp(ratio, 0, 1), 20, 10); ctx.fill();
  // Snap zone hatch.
  ctx.fillStyle = "rgba(255,60,60,0.35)";
  ctx.fillRect(bx + bw * 0.92, by, bw * 0.08, 20);
  text(ctx, "TENSION — ease on the surge or the line snaps", bx, by + 40, 14.5,
    ratio > 0.85 ? "#ff9a8a" : "#cfe8f2", 700);
  // Fish stamina.
  const sx = bx + bw - 210;
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  roundRect(ctx, sx, by + 27, 210, 11, 5); ctx.fill();
  ctx.fillStyle = "#7fd0e8";
  roundRect(ctx, sx, by + 27, 210 * clamp(fight.stamina / fight.staminaMax, 0, 1), 11, 5); ctx.fill();
  text(ctx, "fish stamina", sx + 210, by + 24, 12, "#9fc6d6", 600, "right");

  // Thrash arrows around the fish.
  const dir = fight.phase === "tell" ? fight.tellDir : fight.phase === "surge" ? fight.surgeDir : 0;
  if (fight.phase === "tell" || fight.phase === "surge") {
    const surge = fight.phase === "surge";
    const pulse = 1 + Math.sin(view.time * (surge ? 16 : 9)) * 0.14;
    const label = dir < 0 ? "◀◀ THRASH LEFT — ease + steer ◀" :
      dir > 0 ? "THRASH RIGHT — ease + steer ▶ ▶▶" : "▼ THRASH OUT — EASE OFF ▼";
    ctx.save();
    ctx.translate(fishPos.x, fishPos.y - 118);
    ctx.scale(pulse, pulse);
    panel(ctx, -215, -30, 430, 48, surge ? 0.92 : 0.8);
    text(ctx, label, 0, 4, 21, surge ? "#ff9a8a" : "#ffd166", 800, "center");
    ctx.restore();
    // Direction chevrons beside the fish body.
    ctx.save();
    ctx.fillStyle = surge ? "#ff6b5c" : "#ffd166";
    const cx = fishPos.x + dir * 150, cyy = fishPos.y;
    for (let i = 0; i < 3; i++) {
      const ox = dir === 0 ? (i - 1) * 44 : dir * i * 34;
      const oy = dir === 0 ? i * 30 : 0;
      ctx.beginPath();
      if (dir === 0) {
        ctx.moveTo(cx + ox - 16, cyy + 66 + oy); ctx.lineTo(cx + ox + 16, cyy + 66 + oy);
        ctx.lineTo(cx + ox, cyy + 92 + oy);
      } else {
        ctx.moveTo(cx + ox, cyy - 24); ctx.lineTo(cx + ox + dir * 30, cyy);
        ctx.lineTo(cx + ox, cyy + 24);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  } else {
    text(ctx, "calm water — HAUL (hold ↑ / W or mouse) to win line", fishPos.x, fishPos.y - 104, 17, "#bfeee0", 700, "center");
  }
}

export function drawCastMeter(ctx, power, sweet) {
  const bx = 330, bw = 560, by = H - 92;
  panel(ctx, bx - 16, by - 44, bw + 32, 96, 0.85);
  text(ctx, "CAST POWER — release in the gold to reach the deep fish", bx, by - 16, 17, "#ffe9b8", 800);
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  roundRect(ctx, bx, by, bw, 22, 11); ctx.fill();
  ctx.fillStyle = "rgba(255, 209, 102, 0.55)";
  ctx.fillRect(bx + bw * sweet[0], by, bw * (sweet[1] - sweet[0]), 22);
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, "#5fd0a5"); grad.addColorStop(0.7, "#ffd166"); grad.addColorStop(1, "#ff8a5c");
  ctx.fillStyle = grad;
  roundRect(ctx, bx, by, bw * clamp(power, 0, 1), 22, 11); ctx.fill();
  text(ctx, `${Math.round(power * 42)} m`, bx + bw, by + 42, 16, "#eaf7fb", 800, "right");
  text(ctx, "hold SPACE / mouse to charge · release to cast", bx, by + 42, 14.5, "#cfe8f2", 600);
}

export function drawPrompt(ctx, main, sub, color = "#ffe9b8") {
  panel(ctx, W / 2 - 320, 84, 640, sub ? 86 : 58, 0.85);
  text(ctx, main, W / 2, 122, 27, color, 800, "center");
  if (sub) text(ctx, sub, W / 2, 152, 16.5, "#cfe8f2", 600, "center");
}

export function drawCatchBanner(ctx, entry, view) {
  const sp = SPECIES[entry.speciesId];
  const pop = 1 + Math.sin(Math.min(1, view.bannerT) * Math.PI) * 0.05;
  ctx.save();
  ctx.translate(W / 2 - 60, 238);
  ctx.scale(pop, pop);
  panel(ctx, -330, -86, 660, 172, 0.9);
  text(ctx, entry.isNew ? "NEW SPECIES!" : "LANDED!", 0, -48, 21, "#5fd0a5", 800, "center");
  drawFish(ctx, -180, 8, 210, sp, 1, view.time);
  text(ctx, sp.name, 28, -8, 30, RARITIES[sp.rarity].color, 800);
  text(ctx, `${sp.rarityName} · ${entry.cm} cm · worth ${entry.value} gold`, 28, 24, 18, "#eaf7fb", 700);
  text(ctx, `reads ${entry.reads}/${entry.surges} thrashes · in the creel (sell in shop)`, 28, 50, 15, "#a8d8e8", 600);
  ctx.restore();
}

export function drawBottomBar(ctx, a, view) {
  panel(ctx, 10, H - 46, 920, 36, 0.72);
  text(ctx, "SPACE/mouse cast & strike · ↑ haul · ↓ ease · ←/→ steer with the thrash · 1-8 spots · L log · B shop · H help · M mute",
    24, H - 22, 15, "#cfe8f2", 600);
  // Spot pips.
  SPOTS.forEach((spot, i) => {
    const x = 952 + i * 40, y = H - 28;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = i === a.spot ? "#ffd166" : a.unlockedSpots[i] ? "rgba(95,208,165,0.85)" : "rgba(120,140,155,0.6)";
    ctx.fill();
    text(ctx, String(i + 1), x, y + 5, 14, "#10222e", 800, "center");
  });
}

// ------------------------------------------------------------- log screen
export function drawLogScreen(ctx, a, view) {
  panel(ctx, 18, 70, W - 36, H - 92, 0.94);
  const prog = collectionProgress(a);
  text(ctx, "COLLECTION LOG — 48 species", 42, 112, 27, "#ffe9b8", 800);
  text(ctx, `${prog.found}/${prog.total} found · ${prog.pct}% complete · ${a.totalCaught} fish landed all-time · best ${a.bestCm} cm`,
    W - 42, 112, 17, "#a8d8e8", 700, "right");
  const cols = 8, cw = (W - 84) / cols, ch = 84;
  SPECIES.forEach((sp, i) => {
    const x = 42 + (i % cols) * cw, y = 128 + Math.floor(i / cols) * (ch + 6);
    const slot = a.collection[sp.id];
    const found = slot.count > 0;
    ctx.fillStyle = found ? "rgba(38, 84, 110, 0.75)" : "rgba(20, 36, 54, 0.75)";
    roundRect(ctx, x, y, cw - 8, ch, 10); ctx.fill();
    ctx.strokeStyle = RARITIES[sp.rarity].color;
    ctx.lineWidth = found ? 2 : 1;
    ctx.globalAlpha = found ? 0.95 : 0.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawFish(ctx, x + (cw - 8) / 2, y + 30, Math.min(96, 34 + sp.maxCm * 0.22), sp, 1,
      view.time * 0.5 + sp.id, found ? 1 : 0.22);
    text(ctx, found ? sp.name : "· · · unknown · · ·", x + (cw - 8) / 2, y + 64, 12.5,
      found ? "#eaf7fb" : "#7d97a8", 700, "center");
    text(ctx, found ? `${sp.rarityName} ×${slot.count} · best ${Math.round(slot.bestCm)}cm` : sp.rarityName,
      x + (cw - 8) / 2, y + 79, 11.5, RARITIES[sp.rarity].color, 600, "center");
  });
  text(ctx, "L / Esc — back to the water", 42, H - 34, 15, "#9fc6d6", 600);
  const byRarity = RARITIES.map((r, i) =>
    `${r.name} ${a.collection.filter((c, id) => SPECIES[id].rarity === i && c.count > 0).length}/${SPECIES.filter((s) => s.rarity === i).length}`);
  text(ctx, byRarity.join("   ·   "), W - 42, H - 34, 15, "#cfe8f2", 700, "right");
}

// ------------------------------------------------------------ shop screen
export function drawShopScreen(ctx, a, view) {
  panel(ctx, 18, 70, W - 36, H - 92, 0.94);
  text(ctx, "TACKLE SHOP & MARKET — what the day was worth", 42, 112, 27, "#ffe9b8", 800);
  text(ctx, `◉ ${a.gold} gold · creel ${a.creel.length} fish = ${creelValue(a)}g · today earned ${a.dayEarned}g`,
    W - 42, 112, 17, "#ffd166", 700, "right");

  const col = (x, title) => text(ctx, title, x, 148, 18, "#a8e6f0", 800);
  // Rods + lines (click rows / Q,W,E.. handled in main via hit boxes).
  col(42, "RODS — cast power & reel");
  RODS.forEach((rod, i) => {
    const y = 160 + i * 46;
    const owned = i <= a.rodTier, current = i === a.rodTier;
    ctx.fillStyle = current ? "rgba(95,208,165,0.28)" : "rgba(38,84,110,0.55)";
    roundRect(ctx, 42, y, 372, 40, 9); ctx.fill();
    text(ctx, `${i + 1}. ${rod.name}`, 56, y + 18, 16, "#eaf7fb", 700);
    text(ctx, `power ×${rod.power} · reel ×${rod.reel} — ${rod.blurb}`, 56, y + 35, 12.5, "#9fc6d6", 600);
    text(ctx, current ? "EQUIPPED" : owned ? "owned" : `${rod.price}g`, 400, y + 25, 15,
      current ? "#5fd0a5" : "#ffd166", 800, "right");
  });
  col(42, "");
  text(ctx, "LINES — tension ceiling before a snap", 42, 462, 18, "#a8e6f0", 800);
  LINES.forEach((line, i) => {
    const y = 474 + i * 36;
    const current = i === a.lineTier;
    ctx.fillStyle = current ? "rgba(95,208,165,0.28)" : "rgba(38,84,110,0.55)";
    roundRect(ctx, 42, y, 372, 31, 8); ctx.fill();
    text(ctx, `${line.name} · ceiling ${line.tension}`, 56, y + 20, 14.5, "#eaf7fb", 700);
    text(ctx, current ? "SPOOLED" : i < a.lineTier ? "owned" : `${line.price}g`, 400, y + 20, 14,
      current ? "#5fd0a5" : "#ffd166", 800, "right");
  });

  // Baits + spots.
  col(438, "BAITS — who shows up hungry");
  BAITS.forEach((bait, i) => {
    const y = 160 + i * 40;
    const current = i === a.bait, owned = a.ownedBaits[i];
    ctx.fillStyle = current ? "rgba(95,208,165,0.28)" : "rgba(38,84,110,0.55)";
    roundRect(ctx, 438, y, 356, 34, 8); ctx.fill();
    text(ctx, `${bait.name} · lure ×${bait.lure}`, 452, y + 15, 14.5, "#eaf7fb", 700);
    text(ctx, bait.blurb, 452, y + 29, 11.5, "#9fc6d6", 600);
    text(ctx, current ? "ON HOOK" : owned ? "use" : `${bait.price}g`, 780, y + 21, 14,
      current ? "#5fd0a5" : "#ffd166", 800, "right");
  });
  text(ctx, "SPOTS — depth changes the catch", 438, 508, 18, "#a8e6f0", 800);
  SPOTS.forEach((spot, i) => {
    const x = 438 + (i % 2) * 182, y = 520 + Math.floor(i / 2) * 40;
    const current = i === a.spot, unlocked = a.unlockedSpots[i];
    ctx.fillStyle = current ? "rgba(255,209,102,0.3)" : "rgba(38,84,110,0.55)";
    roundRect(ctx, x, y, 174, 34, 8); ctx.fill();
    text(ctx, `${i + 1} ${spot.name}`, x + 10, y + 15, 13, "#eaf7fb", 700);
    text(ctx, unlocked ? `${spot.depth} · ${current ? "HERE" : "go"}` : `unlock ${spot.unlock}g`,
      x + 10, y + 29, 11.5, unlocked ? "#5fd0a5" : "#ffd166", 700);
  });

  // Orders + sell.
  col(818, "MARKET ORDERS");
  a.orders.forEach((order, i) => {
    const y = 160 + i * 58;
    ctx.fillStyle = "rgba(120, 84, 30, 0.5)";
    roundRect(ctx, 818, y, 420, 50, 9); ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,0.6)"; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, order.label, 834, y + 22, 16.5, "#ffe9b8", 700);
    text(ctx, `progress ${order.have}/${order.need}`, 834, y + 41, 13.5, "#cfe8f2", 600);
    text(ctx, `+${order.reward}g`, 1222, y + 31, 19, "#ffd166", 800, "right");
  });
  const sy = 344;
  ctx.fillStyle = a.creel.length ? "rgba(95,208,165,0.35)" : "rgba(38,84,110,0.55)";
  roundRect(ctx, 818, sy, 420, 64, 11); ctx.fill();
  ctx.strokeStyle = "#5fd0a5"; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `SELL CREEL — ${a.creel.length} fish for ${creelValue(a)} gold  [S]`, 1028, sy + 28, 19, "#eafff4", 800, "center");
  text(ctx, `today: ${a.dayLog.length} landed · earned ${a.dayEarned}g · orders filled ${a.ordersFilled}`,
    1028, sy + 50, 14.5, "#cfe8f2", 600, "center");
  text(ctx, "Click a row to buy / equip / travel · B or Esc to close", 818, sy + 94, 14.5, "#9fc6d6", 600);
  if (view.shopMessage)
    text(ctx, view.shopMessage, 818, sy + 122, 16, "#ffd166", 700);
  // Today's catch mini-list under orders.
  let cy = sy + 152;
  text(ctx, "TODAY'S CATCH", 818, cy, 16, "#a8e6f0", 800);
  for (const e of a.dayLog.slice(-5).reverse()) {
    cy += 26;
    const sp = SPECIES[e.speciesId];
    drawFish(ctx, 858, cy - 4, 42, sp, 1, view.time + sp.id);
    text(ctx, `${sp.name} · ${e.cm} cm`, 878, cy, 14.5, RARITIES[sp.rarity].color, 700);
    text(ctx, `${e.value}g`, 1222, cy, 15, "#ffd166", 800, "right");
  }
}

export function drawHelp(ctx) {
  panel(ctx, W / 2 - 420, 96, 840, 520, 0.95);
  const lines = [
    ["HOW TO FISH TIDEGLASS HARBOR", 28, "#ffe9b8", 800],
    ["1 · Hold SPACE (or mouse) to charge the cast, release in the gold.", 18, "#eaf7fb", 600],
    ["     Long casts reach deep, heavy fish; short casts skim the shallows.", 16, "#9fc6d6", 600],
    ["2 · Watch the bobber. When it plunges and BITE! flashes, strike fast.", 18, "#eaf7fb", 600],
    ["3 · READ THE THRASH: an arrow shows where the fish will lunge.", 18, "#ffd166", 700],
    ["     Ease off (↓) and steer WITH the arrow (←/→) during the surge.", 16, "#9fc6d6", 600],
    ["     Haul (↑) only in calm water. Hauling into a surge snaps the line.", 16, "#9fc6d6", 600],
    ["4 · Sell the creel in the shop (B), fill market orders, upgrade gear,", 18, "#eaf7fb", 600],
    ["     unlock 8 spots, and hunt all 48 species across hours & weather.", 16, "#9fc6d6", 600],
    ["Keys: 1-8 spots · L collection log · B shop · S sell · H help · M mute", 16, "#a8e6f0", 700],
    ["Dawn, rain and fog wake different fish. Storms wake the monsters.", 16, "#a8e6f0", 600],
  ];
  let y = 150;
  for (const [str, size, color, weight] of lines) {
    text(ctx, str, W / 2 - 380, y, size, color, weight);
    y += size + 17;
  }
}
