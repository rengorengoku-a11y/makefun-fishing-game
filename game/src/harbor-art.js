// harbor-art.js — every painted thing in Tideglass Harbor: dawn skies,
// glassy water, the pier and its angler, spot scenery, weather, and fish
// drawn from their catalog look (hue + shape + pattern) so a Crimson
// Lionfish never looks like a Harbour Sprat. Pure canvas, no images.

import { hourById, weatherById, SPOTS } from "./spots-and-weather.js";
import { clamp, lerp, makeVisualRng } from "./rng.js";

export const W = 1280;
export const H = 720;
export const WATER_Y = 348;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.fillStyle = `rgba(8, 24, 40, ${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(140, 220, 235, 0.55)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color = "#eaf7fb", weight = 600, align = "left") {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
  ctx.restore();
}

const hsl = (h, s, l, a = 1) => `hsla(${h}, ${s}%, ${l}%, ${a})`;

// ---------------------------------------------------------------- sky/water
export function drawSky(ctx, view) {
  const hour = hourById(view.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y + 40);
  grad.addColorStop(0, hour.sky[0]);
  grad.addColorStop(0.62, hour.sky[1]);
  grad.addColorStop(1, hour.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Sun or moon, low and theatrical at dawn/dusk.
  const sunX = view.hour === "dusk" ? 880 : 700;
  const sunY = WATER_Y - 30 - hour.sun * 190;
  if (view.hour === "night" || view.hour === "dawn") {
    const rng = makeVisualRng(view.seed + ":stars");
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 90; i++) {
      const x = rng.range(0, W), y = rng.range(0, 240), r = rng.range(0.6, 1.9);
      ctx.globalAlpha = (view.hour === "night" ? 0.95 : 0.4) * rng.range(0.3, 1);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (view.hour === "night") {
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath(); ctx.arc(1010, 108, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hour.sky[0];
    ctx.beginPath(); ctx.arc(1032, 96, 36, 0, Math.PI * 2); ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, "rgba(255, 226, 160, 0.95)");
    glow.addColorStop(0.25, "rgba(255, 190, 120, 0.45)");
    glow.addColorStop(1, "rgba(255, 170, 110, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }

  // Layered harbour hills + rooftops silhouette.
  ctx.fillStyle = "rgba(24, 44, 74, 0.55)";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 64)
    ctx.lineTo(x, WATER_Y - 46 - 34 * Math.sin(x * 0.004 + 1.7) - 14 * Math.sin(x * 0.013));
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  const rng = makeVisualRng(view.seed + ":town");
  ctx.fillStyle = "rgba(16, 34, 58, 0.8)";
  for (let x = 430; x < W - 30; x += rng.range(34, 58)) {
    const bw = rng.range(22, 40), bh = rng.range(20, 58);
    ctx.fillRect(x, WATER_Y - bh, bw, bh);
    ctx.beginPath();
    ctx.moveTo(x - 3, WATER_Y - bh);
    ctx.lineTo(x + bw / 2, WATER_Y - bh - 13);
    ctx.lineTo(x + bw + 3, WATER_Y - bh);
    ctx.closePath(); ctx.fill();
    if (view.hour !== "day") {
      ctx.fillStyle = "rgba(255, 205, 110, 0.95)";
      ctx.fillRect(x + bw * 0.3, WATER_Y - bh + 10, 5, 7);
      ctx.fillStyle = "rgba(16, 34, 58, 0.8)";
    }
  }
  drawSpotScenery(ctx, view);
}

function drawSpotScenery(ctx, view) {
  const t = view.time;
  ctx.save();
  if (view.spot === 3 || view.spot === 0) {
    // Lighthouse on its rocks, beam sweeping at dawn/dusk/night.
    const lx = 1152, base = WATER_Y + 6;
    ctx.fillStyle = "#26374d";
    ctx.beginPath();
    ctx.moveTo(lx - 74, base); ctx.lineTo(lx - 34, base - 34);
    ctx.lineTo(lx + 44, base - 30); ctx.lineTo(lx + 82, base);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#e8eef2" : "#d95f4b";
      const wTop = 30 - i * 2.4, wBot = 32.4 - i * 2.4, y = base - 30 - (i + 1) * 30;
      ctx.beginPath();
      ctx.moveTo(lx - wBot / 2, y + 30); ctx.lineTo(lx - wTop / 2, y);
      ctx.lineTo(lx + wTop / 2, y); ctx.lineTo(lx + wBot / 2, y + 30);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#1c2b3f";
    ctx.fillRect(lx - 15, base - 196, 30, 18);
    ctx.beginPath();
    ctx.moveTo(lx - 19, base - 196); ctx.lineTo(lx, base - 220); ctx.lineTo(lx + 19, base - 196);
    ctx.closePath(); ctx.fill();
    if (view.hour !== "day") {
      const ang = Math.sin(t * 0.35) * 0.5 + 2.75;
      const beam = ctx.createLinearGradient(lx, base - 188, lx + Math.cos(ang) * 520, base - 188 + Math.sin(ang) * 520);
      beam.addColorStop(0, "rgba(255, 240, 180, 0.5)");
      beam.addColorStop(1, "rgba(255, 240, 180, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx, base - 188);
      ctx.lineTo(lx + Math.cos(ang - 0.07) * 540, base - 188 + Math.sin(ang - 0.07) * 540);
      ctx.lineTo(lx + Math.cos(ang + 0.07) * 540, base - 188 + Math.sin(ang + 0.07) * 540);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath(); ctx.arc(lx, base - 187, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (view.spot === 4 || view.spot === 1) {
    // Reeds / mangrove roots along the far bank.
    const rng = makeVisualRng(view.seed + ":reeds" + view.spot);
    for (let i = 0; i < 130; i++) {
      const x = 360 + rng.range(0, 880);
      const hgt = rng.range(38, view.spot === 4 ? 120 : 74);
      const sway = Math.sin(t * 1.1 + x * 0.05) * 4;
      ctx.strokeStyle = hsl(view.spot === 4 ? 100 : 125, 38, rng.range(18, 34), 0.9);
      ctx.lineWidth = rng.range(2, 4.4);
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 8);
      ctx.quadraticCurveTo(x + sway, WATER_Y - hgt * 0.6, x + sway * 1.6, WATER_Y - hgt);
      ctx.stroke();
      if (rng.chance(0.3)) {
        ctx.fillStyle = "#7a4a2b";
        ctx.fillRect(x + sway * 1.6 - 2.5, WATER_Y - hgt - 14, 5, 16);
      }
    }
  }
  if (view.spot === 7) {
    // The drowned bell tower, tilted, bell visible in its arch.
    ctx.translate(980, WATER_Y + 4);
    ctx.rotate(-0.045);
    ctx.fillStyle = "rgba(30, 38, 66, 0.92)";
    ctx.fillRect(-42, -168, 84, 168);
    ctx.beginPath();
    ctx.moveTo(-52, -168); ctx.lineTo(0, -226); ctx.lineTo(52, -168);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255, 214, 130, 0.92)";
    ctx.beginPath();
    ctx.moveTo(-17, -96); ctx.lineTo(-17, -140);
    ctx.quadraticCurveTo(0, -158, 17, -140); ctx.lineTo(17, -96);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8a6a35";
    ctx.beginPath();
    ctx.moveTo(-11, -104); ctx.quadraticCurveTo(0, -142, 11, -104);
    ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.save();
  }
  if (view.spot === 2) {
    // Channel buoy bobbing mid-water.
    const bx = 900, by = WATER_Y + 26 + Math.sin(t * 1.6) * 5;
    ctx.fillStyle = "#d95f4b";
    ctx.beginPath();
    ctx.moveTo(bx - 22, by); ctx.lineTo(bx, by - 46); ctx.lineTo(bx + 22, by);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f2f5f7"; ctx.fillRect(bx - 13, by - 24, 26, 8);
    if (Math.sin(t * 2.4) > 0.4) {
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath(); ctx.arc(bx, by - 52, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawWater(ctx, view) {
  const hour = hourById(view.hour);
  const weather = weatherById(view.weather);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, hour.water[0]);
  grad.addColorStop(1, hour.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun/moon glitter path.
  const gx = view.hour === "night" ? 1010 : view.hour === "dusk" ? 880 : 700;
  const rng = makeVisualRng(view.seed + ":glitter");
  for (let i = 0; i < 150; i++) {
    const y = WATER_Y + 8 + Math.pow(rng.next(), 1.4) * (H - WATER_Y - 30);
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = gx + rng.range(-spread, spread) + Math.sin(view.time * 2 + y * 0.08) * 6;
    const wdt = rng.range(8, 44) * (0.5 + (y - WATER_Y) / 380);
    ctx.fillStyle = view.hour === "night"
      ? `rgba(210, 228, 255, ${rng.range(0.1, 0.4)})`
      : `rgba(255, 214, 150, ${rng.range(0.14, 0.5)})`;
    ctx.fillRect(x - wdt / 2, y, wdt, 2.4);
  }
  // Rolling wave strokes.
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 26 + row * 40;
    ctx.strokeStyle = `rgba(190, 235, 245, ${0.1 + row * 0.02})`;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.014 + view.time * (1.1 + weather.waves) + row * 1.7) *
        (3 + weather.waves * 7);
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Underwater god-ray wedges so the fish silhouette reads.
  ctx.fillStyle = "rgba(160, 225, 240, 0.05)";
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 180 + Math.sin(view.time * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 70, WATER_Y);
    ctx.lineTo(x + 190, H); ctx.lineTo(x + 60, H);
    ctx.closePath(); ctx.fill();
  }
}

// ------------------------------------------------------------------- pier
export function drawPierAndAngler(ctx, view) {
  const deckY = 468;
  // Posts + deck.
  ctx.fillStyle = "#4a3423";
  for (const x of [36, 150, 264, 356]) ctx.fillRect(x, deckY, 17, H - deckY);
  ctx.fillStyle = "#6b4a2e";
  ctx.fillRect(0, deckY - 16, 408, 18);
  ctx.strokeStyle = "rgba(40, 24, 12, 0.55)";
  ctx.lineWidth = 2;
  for (let x = 8; x < 408; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, deckY - 16); ctx.lineTo(x, deckY + 2); ctx.stroke();
  }
  // Lantern posts with warm glow (the pier earns its name).
  for (const x of [64, 330]) {
    ctx.fillStyle = "#33414f";
    ctx.fillRect(x, deckY - 128, 7, 114);
    const glow = ctx.createRadialGradient(x + 3, deckY - 140, 2, x + 3, deckY - 140, 62);
    glow.addColorStop(0, "rgba(255, 214, 130, 0.85)");
    glow.addColorStop(1, "rgba(255, 214, 130, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 60, deckY - 202, 126, 126);
    ctx.fillStyle = "#ffe3a1";
    roundRect(ctx, x - 7, deckY - 154, 21, 26, 5); ctx.fill();
    ctx.strokeStyle = "#22303f"; ctx.lineWidth = 2.4; ctx.stroke();
  }
  // Creel bucket + tackle box.
  ctx.fillStyle = "#2e7d8c";
  ctx.beginPath();
  ctx.moveTo(96, deckY - 16); ctx.lineTo(104, deckY - 58);
  ctx.lineTo(146, deckY - 58); ctx.lineTo(154, deckY - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8fd8e8"; ctx.fillRect(102, deckY - 64, 46, 8);
  ctx.fillStyle = "#c9553e";
  roundRect(ctx, 286, deckY - 46, 58, 30, 6); ctx.fill();
  ctx.fillStyle = "#8f3524"; ctx.fillRect(286, deckY - 46, 58, 9);

  // Angler: coat, hat, boots, rod bending with tension.
  const ax = 226, ay = deckY - 16;
  const lean = clamp((view.tension || 0) / 160, 0, 0.5);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(-lean * 0.24);
  ctx.strokeStyle = "#24344a"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-16, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -52); ctx.lineTo(22, 0); ctx.stroke();
  ctx.fillStyle = "#1b2739";
  ctx.fillRect(-28, -6, 24, 8); ctx.fillRect(14, -6, 26, 8);
  // Coat.
  ctx.fillStyle = "#e0a458";
  ctx.beginPath();
  ctx.moveTo(-19, -118); ctx.quadraticCurveTo(0, -128, 19, -118);
  ctx.lineTo(24, -48); ctx.quadraticCurveTo(0, -40, -24, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c47f3a"; ctx.fillRect(-24, -66, 48, 7);
  // Head + hat + scarf.
  ctx.fillStyle = "#f0c297";
  ctx.beginPath(); ctx.arc(2, -136, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2e7d8c";
  ctx.beginPath(); ctx.ellipse(2, -148, 27, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -148, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#d95f4b";
  roundRect(ctx, -12, -124, 30, 10, 5); ctx.fill();
  // Arms to the rod grip.
  ctx.strokeStyle = "#e0a458"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(12, -106); ctx.lineTo(48, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -94); ctx.lineTo(38, -76); ctx.stroke();
  ctx.fillStyle = "#f0c297";
  ctx.beginPath(); ctx.arc(50, -88, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: quadratic bend grows with tension; tip is the line anchor.
  const grip = { x: ax + 50, y: ay - 88 };
  const bend = clamp((view.tension || 0) / 130, 0, 1.15);
  const tip = {
    x: grip.x + 196 - bend * 66,
    y: grip.y - 128 + bend * 88 + (view.rodLift || 0),
  };
  const ctrl = { x: grip.x + 108, y: grip.y - 96 + bend * 26 };
  ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(grip.x - 26, grip.y + 14); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  // Reel.
  ctx.fillStyle = "#c9d6dd";
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 13, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5b7183"; ctx.lineWidth = 2.4; ctx.stroke();
  return tip;
}

// ------------------------------------------------------------------- fish
// Draws a fish centred at (x,y), length px long, facing `dir` (+1 right).
export function drawFish(ctx, x, y, len, sp, dir = 1, thrash = 0, alpha = 1) {
  const hgt = len * (sp.shape === "flat" ? 0.52 : sp.shape === "round" ? 0.5 :
    sp.shape === "eel" ? 0.2 : sp.shape === "spiky" ? 0.48 : sp.shape === "long" ? 0.3 : 0.36);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(thrash * 6) * 0.1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(thrash * 9) * len * 0.05;

  // Tail.
  ctx.fillStyle = hsl(sp.hue, 62, 34);
  ctx.beginPath();
  if (sp.shape === "eel") {
    ctx.moveTo(-len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.7 + wag, -len * 0.7, wag);
    ctx.quadraticCurveTo(-len * 0.62, hgt * 0.7 + wag, -len * 0.42, 0);
  } else {
    ctx.moveTo(-len * 0.36, 0);
    ctx.lineTo(-len * 0.58, -hgt * 0.72 + wag);
    ctx.quadraticCurveTo(-len * 0.46, wag * 0.4, -len * 0.58, hgt * 0.72 + wag);
  }
  ctx.closePath(); ctx.fill();

  // Body silhouette per shape.
  const body = new Path2D();
  if (sp.shape === "flat") {
    body.moveTo(-len * 0.42, 0);
    body.quadraticCurveTo(-len * 0.1, -hgt * 0.72, len * 0.3, -hgt * 0.4);
    body.quadraticCurveTo(len * 0.52, 0, len * 0.3, hgt * 0.42);
    body.quadraticCurveTo(-len * 0.1, hgt * 0.72, -len * 0.42, 0);
  } else if (sp.shape === "eel") {
    body.moveTo(-len * 0.48, wag * 0.4);
    body.quadraticCurveTo(0, -hgt * 0.85, len * 0.42, -hgt * 0.18);
    body.quadraticCurveTo(len * 0.56, 0, len * 0.42, hgt * 0.2);
    body.quadraticCurveTo(0, hgt * 0.8, -len * 0.48, wag * 0.4);
  } else {
    body.moveTo(-len * 0.42, 0);
    body.quadraticCurveTo(-len * 0.08, -hgt * 0.66, len * 0.3, -hgt * 0.34);
    body.quadraticCurveTo(len * 0.54, -hgt * 0.05, len * 0.48, hgt * 0.12);
    body.quadraticCurveTo(len * 0.2, hgt * 0.55, -len * 0.12, hgt * 0.44);
    body.quadraticCurveTo(-len * 0.34, hgt * 0.3, -len * 0.42, 0);
  }
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, hsl(sp.hue, 72, 58));
  grad.addColorStop(0.55, hsl(sp.hue, 66, 44));
  grad.addColorStop(1, hsl(sp.hue, 55, 30));
  ctx.fillStyle = grad;
  ctx.fill(body);
  ctx.strokeStyle = hsl(sp.hue, 70, 22, 0.8);
  ctx.lineWidth = Math.max(1.6, len * 0.012);
  ctx.stroke(body);

  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip(body);
  if (sp.pattern === "stripes") {
    ctx.fillStyle = hsl(sp.hue + 40, 80, 26, 0.55);
    for (let i = 0; i < 5; i++) {
      const bx = -len * 0.3 + i * len * 0.16;
      ctx.beginPath();
      ctx.moveTo(bx, -hgt * 0.7); ctx.lineTo(bx + len * 0.07, -hgt * 0.7);
      ctx.lineTo(bx + len * 0.02, hgt * 0.7); ctx.lineTo(bx - len * 0.05, hgt * 0.7);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.pattern === "spots") {
    const rng = makeVisualRng("spots" + sp.id);
    ctx.fillStyle = hsl(sp.hue + 30, 85, 78, 0.75);
    for (let i = 0; i < 26; i++) {
      ctx.beginPath();
      ctx.arc(rng.range(-len * 0.38, len * 0.42), rng.range(-hgt * 0.42, hgt * 0.42),
        rng.range(2.5, len * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === "band") {
    ctx.fillStyle = hsl(sp.hue + 150, 75, 62, 0.8);
    ctx.fillRect(len * 0.08, -hgt * 0.7, len * 0.13, hgt * 1.4);
    ctx.fillRect(-len * 0.28, -hgt * 0.7, len * 0.08, hgt * 1.4);
  } else if (sp.pattern === "diamond") {
    ctx.fillStyle = "rgba(255, 236, 180, 0.85)";
    for (let i = 0; i < 4; i++) {
      const cx = -len * 0.26 + i * len * 0.19, s = len * 0.055;
      ctx.beginPath();
      ctx.moveTo(cx, -s); ctx.lineTo(cx + s, 0); ctx.lineTo(cx, s); ctx.lineTo(cx - s, 0);
      ctx.closePath(); ctx.fill();
    }
  } else if (sp.pattern === "glow") {
    ctx.fillStyle = "rgba(170, 255, 240, 0.95)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.34 + i * len * 0.14, Math.sin(i * 1.4) * hgt * 0.16,
        Math.max(2.4, len * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(150, 255, 235, 0.22)";
    ctx.fillRect(-len * 0.5, -hgt * 0.7, len, hgt * 1.4);
  }
  // Belly light.
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.ellipse(len * 0.05, hgt * 0.3, len * 0.34, hgt * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dorsal fin (spikes for the lionfish look).
  ctx.fillStyle = hsl(sp.hue, 68, 38, 0.95);
  if (sp.shape === "spiky") {
    ctx.strokeStyle = hsl(sp.hue, 75, 30);
    ctx.lineWidth = Math.max(2, len * 0.016);
    for (let i = 0; i < 7; i++) {
      const fx = -len * 0.3 + i * len * 0.1;
      ctx.beginPath();
      ctx.moveTo(fx, -hgt * 0.34);
      ctx.lineTo(fx - len * 0.05, -hgt * (0.78 + 0.14 * Math.sin(i)));
      ctx.stroke();
    }
  } else if (sp.shape !== "eel" && sp.shape !== "flat") {
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, -hgt * 0.42);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 0.86, len * 0.18, -hgt * 0.36);
    ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.16, -hgt * 0.42);
    ctx.closePath(); ctx.fill();
  }
  // Pectoral fin, eye, mouth.
  ctx.fillStyle = hsl(sp.hue + 20, 70, 46, 0.9);
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.22, len * 0.085, hgt * 0.13, 0.7 + Math.sin(thrash * 8) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, Math.max(3, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#10222e";
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, Math.max(1.8, len * 0.026), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hsl(sp.hue, 60, 20, 0.9);
  ctx.lineWidth = Math.max(1.6, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.44, hgt * 0.08, len * 0.055, -0.5, 1.5);
  ctx.stroke();
  ctx.restore();
}

// Splash ring + droplets where the fish breaks the surface.
export function drawSplash(ctx, x, y, t, scale = 1) {
  ctx.save();
  ctx.strokeStyle = "rgba(230, 250, 255, 0.85)";
  for (let i = 0; i < 3; i++) {
    const r = ((t * 46 + i * 26) % 78) * scale;
    ctx.globalAlpha = 0.75 - r / (110 * scale);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.5, r * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(235, 252, 255, 0.95)";
  const rng = makeVisualRng("splash" + Math.floor(t * 6));
  for (let i = 0; i < 22; i++) {
    const a = rng.range(-2.6, -0.5), d = rng.range(14, 74) * scale;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, rng.range(1.6, 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLineAndBobber(ctx, tip, end, tension, showBobber) {
  const sag = clamp(120 - tension * 1.1, 4, 120);
  ctx.strokeStyle = tension > 95 ? "rgba(255, 120, 110, 0.95)" : "rgba(240, 250, 255, 0.92)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag * 0.4, end.x, end.y);
  ctx.stroke();
  if (showBobber) {
    ctx.fillStyle = "#e84c3d";
    ctx.beginPath(); ctx.arc(end.x, end.y, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#f6f9fa";
    ctx.beginPath(); ctx.arc(end.x, end.y, 9, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "#22303f"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(end.x, end.y, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(end.x - 1.6, end.y - 22, 3.2, 14);
  }
}

// Rain + fog overlays; deterministic streak positions from the seed.
export function drawWeatherOverlay(ctx, view) {
  const weather = weatherById(view.weather);
  if (weather.rain > 0) {
    const rng = makeVisualRng(view.seed + ":rain");
    ctx.strokeStyle = "rgba(200, 230, 250, 0.5)";
    ctx.lineWidth = 1.6;
    const n = Math.floor(150 * weather.rain);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = rng.range(-60, W), y0 = rng.range(0, H);
      const x = x0 + ((view.time * 130) % 90);
      const y = (y0 + view.time * 560) % (H + 40) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
  if (weather.fog > 0) {
    for (let i = 0; i < 6; i++) {
      const y = 120 + i * 92 + Math.sin(view.time * 0.3 + i * 2) * 12;
      const grad = ctx.createLinearGradient(0, y - 42, 0, y + 42);
      grad.addColorStop(0, "rgba(225, 238, 245, 0)");
      grad.addColorStop(0.5, `rgba(225, 238, 245, ${0.34 * weather.fog})`);
      grad.addColorStop(1, "rgba(225, 238, 245, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 42, W, 84);
    }
  }
  if (view.weather === "storm") {
    ctx.fillStyle = "rgba(10, 16, 34, 0.22)";
    ctx.fillRect(0, 0, W, H);
  }
}

export const spotHue = (spot) => SPOTS[spot].hue;
export { lerp, clamp };
