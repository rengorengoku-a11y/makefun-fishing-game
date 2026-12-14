// shot-scenes.js — deterministic showcase scenes for screenshots.
// Each ?shot= mode seeds a rich, honest game state (real collection, real
// day log, a real fight object mid-thrash) and renders through the exact
// same drawing code as live play. Nothing here is a mock-up image.

import { SPECIES } from "./species-catalog.js";
import { catchValue, startFight } from "./cast-and-reel.js";
import { gearOf } from "./angler-state.js";

function entry(speciesId, cm, reads = 3, surges = 4) {
  const sp = SPECIES[speciesId];
  return {
    speciesId, cm, rarity: sp.rarity, value: catchValue(sp, cm),
    reads, surges, isNew: false,
  };
}

// Fill the collection log with `found` species at believable counts.
function fillCollection(a, rng, found) {
  const order = rng.shuffle(SPECIES.map((s) => s.id));
  // Always include a spread of rarities so the log screen sings.
  const must = [32, 36, 40, 41, 44, 30, 34, 38, 24, 27];
  const chosen = [...new Set([...must, ...order])].slice(0, found);
  for (const id of chosen) {
    const sp = SPECIES[id];
    a.collection[id] = {
      count: sp.rarity >= 3 ? rng.int(1, 2) : rng.int(1, 14),
      bestCm: Math.round((sp.minCm + (sp.maxCm - sp.minCm) * rng.range(0.45, 0.97)) * 10) / 10,
    };
  }
  a.totalCaught = a.collection.reduce((s, c) => s + c.count, 0);
  a.bestCm = Math.max(...a.collection.map((c) => c.bestCm));
}

function setDay(a, entries, earned) {
  a.dayLog = entries;
  a.creel = entries.slice(-4);
  a.dayEarned = earned;
}

export function setupShot(name, game) {
  const a = game.a;
  const rng = game.rng;
  game.shotMode = name;
  game.time = 7.35;

  if (name === "cover") {
    a.day = 6; a.hour = "dawn"; a.weather = "breeze"; a.spot = 0;
    a.gold = 1284; a.rodTier = 3; a.lineTier = 2; a.bait = 5;
    a.ownedBaits = [true, true, true, true, true, true, false, false];
    a.unlockedSpots = [true, true, true, true, true, true, false, false];
    a.ordersFilled = 11;
    fillCollection(a, rng, 31);
    setDay(a, [
      entry(0, 14.2), entry(16, 41.5), entry(11, 22.8), entry(26, 47.3),
      entry(4, 19.6), entry(37, 82.4), entry(21, 44.1),
    ], 386);
    a.orders = [
      { kind: "species", speciesId: 37, need: 2, have: 1, label: "Catch 2 × Golden Mahi", reward: 310 },
      { kind: "rarity", rarity: 2, need: 3, have: 2, label: "Land 3 Rare fish", reward: 660 },
      { kind: "big", minCm: 100, need: 1, have: 0, label: "One fish over 100 cm", reward: 300 },
    ];
    // Mid-thrash: a Golden Mahi lunging left, arrow up, tension climbing.
    const mahi = SPECIES[37];
    game.fight = startFight(mahi, 88.5, gearOf(a));
    game.fight.phase = "surge"; game.fight.surgeDir = -1; game.fight.tellDir = -1;
    game.fight.tension = 96; game.fight.distance = 34;
    game.fight.stamina = game.fight.staminaMax * 0.58;
    game.fight.reads = 3; game.fight.surges = 4;
    game.mode = "fight";
    game.message = "Golden Mahi on! Read the thrash!";
  } else if (name === "fight") {
    a.day = 9; a.hour = "dusk"; a.weather = "storm"; a.spot = 5;
    a.gold = 2140; a.rodTier = 4; a.lineTier = 3; a.bait = 3;
    a.ownedBaits = [true, true, true, true, true, true, true, false];
    a.unlockedSpots = [true, true, true, true, true, true, true, false];
    a.ordersFilled = 17;
    fillCollection(a, rng, 36);
    setDay(a, [
      entry(17, 44.9), entry(28, 61.2), entry(8, 25.4), entry(32, 141.7), entry(22, 52.6),
    ], 512);
    a.orders = [
      { kind: "species", speciesId: 40, need: 1, have: 0, label: "Catch 1 × Storm Leviathan Pup", reward: 414 },
      { kind: "rarity", rarity: 3, need: 1, have: 0, label: "Land 1 Epic fish", reward: 520 },
      { kind: "big", minCm: 130, need: 1, have: 1, label: "One fish over 130 cm", reward: 390 },
    ];
    const pup = SPECIES[40];
    game.fight = startFight(pup, 172.4, gearOf(a));
    game.fight.phase = "surge"; game.fight.surgeDir = 1; game.fight.tellDir = 1;
    game.fight.tension = 158; game.fight.distance = 47;
    game.fight.stamina = game.fight.staminaMax * 0.34;
    game.fight.reads = 6; game.fight.surges = 8;
    game.mode = "fight";
    game.message = "Storm Leviathan Pup — the line is singing!";
  } else if (name === "log") {
    a.day = 12; a.hour = "night"; a.weather = "fog"; a.spot = 6;
    a.gold = 1876; a.rodTier = 4; a.lineTier = 3; a.bait = 6;
    a.ownedBaits = [true, true, true, true, true, true, true, true];
    a.unlockedSpots = [true, true, true, true, true, true, true, false];
    a.ordersFilled = 23;
    fillCollection(a, rng, 39);
    setDay(a, [entry(41, 152.3), entry(30, 51.8), entry(14, 13.1)], 448);
    game.mode = "log";
  } else if (name === "shop") {
    a.day = 12; a.hour = "day"; a.weather = "clear"; a.spot = 3;
    a.gold = 1876; a.rodTier = 3; a.lineTier = 2; a.bait = 5;
    a.ownedBaits = [true, true, true, true, true, true, false, false];
    a.unlockedSpots = [true, true, true, true, true, true, false, false];
    a.ordersFilled = 23;
    fillCollection(a, rng, 39);
    setDay(a, [
      entry(9, 27.4), entry(25, 43.9), entry(34, 36.2), entry(38, 71.5), entry(18, 33.8),
    ], 512);
    a.creel = a.dayLog.slice();
    a.orders = [
      { kind: "species", speciesId: 34, need: 2, have: 1, label: "Catch 2 × Crimson Lionfish", reward: 235 },
      { kind: "rarity", rarity: 2, need: 3, have: 2, label: "Land 3 Rare fish", reward: 660 },
      { kind: "big", minCm: 100, need: 1, have: 0, label: "One fish over 100 cm", reward: 300 },
    ];
    game.mode = "shop";
    game.shopMessage = "Market bell rings at dusk — orders pay double shelf price.";
  }
  return game;
}

export const SHOT_NAMES = ["cover", "fight", "log", "shop"];
