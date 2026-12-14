// cast-and-reel.js — the heart of Tideglass Harbor: who bites, and the
// "read the thrash" fight. A hooked fish telegraphs every surge with a
// direction arrow a beat before it lunges. Haul against the arrow and the
// tension spikes toward a snap; ease off (or steer with it) and the fish
// tires. Mashing reel loses big fish; reading the thrash lands them.
// All functions here are pure and seeded — the tests drive them directly.

import { SPECIES, RARITIES } from "./species-catalog.js";
import { SPOTS, hourById, weatherById } from "./spots-and-weather.js";
import { clamp } from "./rng.js";

// How likely a cast is to get a bite at all, before species are weighed.
export function biteChance(ctx) {
  const spot = SPOTS[ctx.spot];
  const p = 0.62 * spot.bite * hourById(ctx.hour).bite *
    weatherById(ctx.weather).bite * (ctx.baitLure || 1) *
    (0.8 + 0.35 * clamp(ctx.castPower ?? 0.6, 0, 1));
  return clamp(p, 0.05, 0.97);
}

// Weight of one species in the bite table for this exact cast. Spot is a
// hard gate; hour, weather, bait and cast depth bend the odds.
export function speciesWeight(sp, ctx) {
  if (!sp.spots.includes(ctx.spot)) return 0;
  let w = RARITIES[sp.rarity].weight;
  if (sp.hours.includes(ctx.hour)) w *= 2.6; else w *= 0.22;
  if (sp.weathers.includes(ctx.weather)) w *= 2.1; else w *= 0.45;
  if (sp.bait === ctx.bait) w *= 2.4;
  // Long casts reach the deep, heavy fish; short casts skim the shallows.
  const depthFit = 1 - Math.abs(clamp(ctx.castPower ?? 0.6, 0, 1) -
    clamp(sp.maxCm / 260, 0.08, 1)) * 0.55;
  w *= Math.max(0.25, depthFit);
  // Better tackle slightly raises the ceiling of what will commit.
  w *= 1 + sp.rarity * 0.06 * ((ctx.rodTier || 0) + (ctx.lineTier || 0));
  return w;
}

export function catchTable(ctx) {
  return SPECIES
    .map((sp) => ({ species: sp, weight: speciesWeight(sp, ctx) }))
    .filter((row) => row.weight > 0)
    .sort((a, b) => b.weight - a.weight);
}

export function rollBite(rng, ctx) {
  if (!rng.chance(biteChance(ctx))) return null;
  const table = catchTable(ctx);
  if (!table.length) return null;
  return rng.weighted(table, (row) => row.weight).species;
}

// Size skews small; a perfect cast and favourite conditions fatten the roll.
export function rollSizeCm(rng, sp, ctx) {
  const luck = Math.pow(rng.next(), 1.6);
  const bonus = (sp.hours.includes(ctx.hour) ? 0.06 : 0) +
    (sp.bait === ctx.bait ? 0.05 : 0) +
    0.08 * clamp(ctx.castPower ?? 0.6, 0, 1);
  const t = clamp(luck + bonus, 0, 1);
  return Math.round((sp.minCm + (sp.maxCm - sp.minCm) * t) * 10) / 10;
}

export function catchValue(sp, cm) {
  const span = Math.max(1, sp.maxCm - sp.minCm);
  const t = clamp((cm - sp.minCm) / span, 0, 1);
  return Math.max(1, Math.round(sp.value * (0.55 + 1.5 * t)));
}

// ---------------------------------------------------------------------------
// The fight. State is plain data so the renderer, the tests and the shot
// scenes all drive the same machine.
//   phase: "calm" (reel freely) -> "tell" (arrow shows) -> "surge" (lunge)
//   input: -1 ease · 0 hold · +1 haul ; steer: -1 left · +1 right
// ---------------------------------------------------------------------------
export function startFight(sp, cm, gear) {
  const sizeT = clamp((cm - sp.minCm) / Math.max(1, sp.maxCm - sp.minCm), 0, 1);
  return {
    speciesId: sp.id,
    cm,
    strength: sp.strength * (0.75 + 0.6 * sizeT),
    stamina: 55 + sp.strength * 14 + sizeT * 60,
    staminaMax: 55 + sp.strength * 14 + sizeT * 60,
    distance: 62 + sizeT * 30,       // metres of line out; land at <= 0
    tension: 22,
    tensionMax: gear.tensionMax,
    reelPower: gear.reelPower,
    phase: "calm",
    phaseT: 0,
    surgeDir: 0,                     // -1 left, +1 right, 0 straight out
    tellDir: 0,
    nextSurgeIn: 1.6,
    elapsed: 0,
    outcome: null,                   // "landed" | "snapped" | "escaped"
    reads: 0,                        // surges read correctly
    surges: 0,
  };
}

// One tick of the fight. dt in seconds. Returns events for sound/flash.
export function tickFight(rng, fight, input, dt) {
  const events = [];
  if (fight.outcome) return events;
  fight.elapsed += dt;
  fight.phaseT += dt;
  const s = fight.strength;

  if (fight.phase === "calm") {
    fight.nextSurgeIn -= dt;
    if (fight.nextSurgeIn <= 0) {
      fight.phase = "tell";
      fight.phaseT = 0;
      fight.tellDir = rng.pick([-1, -1, 0, 1, 1]);
      events.push("tell");
    }
  } else if (fight.phase === "tell" && fight.phaseT >= 0.85) {
    fight.phase = "surge";
    fight.phaseT = 0;
    fight.surgeDir = fight.tellDir;
    fight.surges += 1;
    events.push("surge");
  } else if (fight.phase === "surge" && fight.phaseT >= 0.9) {
    fight.phase = "calm";
    fight.phaseT = 0;
    fight.nextSurgeIn = rng.range(1.5, 3.1) * (11 - s) / 8;
    fight.tellDir = 0;
    fight.surgeDir = 0;
  }

  const surging = fight.phase === "surge";
  const telling = fight.phase === "tell";
  // Reading the thrash: easing during a surge, or steering with the arrow,
  // bleeds tension and drains the fish. Hauling into a surge is how lines die.
  const steeredWith = surging && input.steer !== 0 && input.steer === fight.surgeDir;
  const eased = surging && input.haul < 0;
  if ((steeredWith || eased) && !fight.readThisSurge) {
    fight.readThisSurge = true;
    fight.reads += 1;
    events.push("read");
  }
  if (!surging) fight.readThisSurge = false;

  let tensionDelta = -16;                       // line relaxes on its own
  if (input.haul > 0) tensionDelta += 26 + s * 2.2;
  if (input.haul < 0) tensionDelta -= 30;
  if (telling) tensionDelta += s * 1.1;          // fish winds up
  if (surging) {
    tensionDelta += s * 6.5;
    if (input.haul > 0) tensionDelta += s * 7.5; // hauling into the lunge
    if (eased) tensionDelta -= s * 6.0;
    if (steeredWith) tensionDelta -= s * 4.5;
    if (input.steer !== 0 && input.steer === -fight.surgeDir && fight.surgeDir !== 0)
      tensionDelta += s * 3.5;                   // steering across the fish
  }
  fight.tension = clamp(fight.tension + tensionDelta * dt, 0, fight.tensionMax * 1.25);

  // Distance: hauling wins line in calm water, loses it in a surge.
  let distDelta = 0;
  if (input.haul > 0) distDelta -= (surging ? 1.2 : 7.5) * fight.reelPower;
  if (input.haul < 0) distDelta += surging ? 3.2 : 1.4;
  if (surging) distDelta += s * 0.85;
  fight.distance = clamp(fight.distance + distDelta * dt, 0, 130);

  // Stamina: correct reads and steady pressure tire the fish.
  let drain = 2.2;
  if (input.haul > 0 && !surging) drain += 5.5;
  if (steeredWith || eased) drain += 9;
  if (surging && input.haul > 0) drain -= 1.5;   // it wins that exchange
  fight.stamina = Math.max(0, fight.stamina - drain * dt);
  if (fight.stamina <= 0) fight.distance = Math.max(0, fight.distance - 26 * dt);

  if (fight.tension >= fight.tensionMax) fight.outcome = "snapped";
  else if (fight.distance <= 0.5) fight.outcome = "landed";
  else if (fight.elapsed > 75) fight.outcome = "escaped";
  if (fight.outcome) events.push(fight.outcome);
  return events;
}

// A competent auto-angler used by the tests (and the attract demo): eases
// and steers with every tell, hauls in the calm.
export function autoAnglerInput(fight) {
  if (fight.phase === "surge")
    return { haul: -1, steer: fight.surgeDir };
  if (fight.phase === "tell")
    return { haul: 0, steer: fight.tellDir };
  return { haul: fight.tension > fight.tensionMax * 0.72 ? 0 : 1, steer: 0 };
}

// Full simulated cast -> outcome, for balance tests.
export function simulateCast(rng, ctx, gear) {
  const sp = rollBite(rng, ctx);
  if (!sp) return { outcome: "no-bite" };
  const cm = rollSizeCm(rng, sp, ctx);
  const fight = startFight(sp, cm, gear);
  let guard = 0;
  while (!fight.outcome && guard++ < 4000)
    tickFight(rng, fight, autoAnglerInput(fight), 1 / 30);
  return {
    outcome: fight.outcome, speciesId: sp.id, rarity: sp.rarity, cm,
    value: fight.outcome === "landed" ? catchValue(sp, cm) : 0,
    reads: fight.reads, surges: fight.surges,
  };
}
