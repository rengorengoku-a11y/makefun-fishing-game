// angler-state.js — the angler's purse, creel, collection log and day.
// Owns economy rules (sell, buy, unlock) and order bookkeeping; the
// renderer only reads this state, never mutates it behind its back.

import { SPECIES } from "./species-catalog.js";
import { SPOTS, nextHour, rollWeather } from "./spots-and-weather.js";
import { RODS, LINES, BAITS, makeOrders, orderMatches } from "./tackle-shop.js";

export function newAngler(rng) {
  return {
    gold: 40,
    day: 1,
    hour: "dawn",
    weather: "breeze",
    castsThisHour: 0,
    spot: 0,
    unlockedSpots: [true, true, false, false, false, false, false, false],
    rodTier: 0,
    lineTier: 0,
    bait: 0,
    ownedBaits: [true, false, false, false, false, false, false, false],
    creel: [],            // today's unsold catch entries
    dayLog: [],           // every catch landed today (sold or not)
    dayEarned: 0,
    totalCaught: 0,
    totalEarned: 0,
    bestCm: 0,
    collection: SPECIES.map(() => ({ count: 0, bestCm: 0 })),
    orders: makeOrders(rng, SPECIES, 3),
    ordersFilled: 0,
    message: "",
  };
}

export const gearOf = (a) => ({
  tensionMax: LINES[a.lineTier].tension,
  reelPower: RODS[a.rodTier].reel,
  castPowerMax: RODS[a.rodTier].power,
});

export const baitLure = (a) => BAITS[a.bait].lure;

export function recordCatch(a, rng, entry) {
  a.creel.push(entry);
  a.dayLog.push(entry);
  a.totalCaught += 1;
  a.bestCm = Math.max(a.bestCm, entry.cm);
  const slot = a.collection[entry.speciesId];
  slot.count += 1;
  slot.bestCm = Math.max(slot.bestCm, entry.cm);
  // Market orders tick up the moment the fish lands.
  const filled = [];
  for (const order of a.orders) {
    if (order.have < order.need && orderMatches(order, entry)) {
      order.have += 1;
      if (order.have >= order.need) filled.push(order);
    }
  }
  for (const order of filled) {
    a.gold += order.reward;
    a.dayEarned += order.reward;
    a.totalEarned += order.reward;
    a.ordersFilled += 1;
    const i = a.orders.indexOf(order);
    a.orders.splice(i, 1, makeOrders(rng, SPECIES, 1)[0]);
  }
  return filled;
}

export function sellCreel(a) {
  const total = a.creel.reduce((sum, e) => sum + e.value, 0);
  const count = a.creel.length;
  a.creel = [];
  a.gold += total;
  a.dayEarned += total;
  a.totalEarned += total;
  return { count, total };
}

export function creelValue(a) {
  return a.creel.reduce((sum, e) => sum + e.value, 0);
}

// Buying returns a human sentence for the HUD, or null on success detail.
export function buyRod(a, tier) {
  if (tier <= a.rodTier) return "Already owned.";
  const rod = RODS[tier];
  if (a.gold < rod.price) return `Need ${rod.price - a.gold} more gold.`;
  a.gold -= rod.price;
  a.rodTier = tier;
  return `Bought ${rod.name}! Cast power up.`;
}

export function buyLine(a, tier) {
  if (tier <= a.lineTier) return "Already owned.";
  const line = LINES[tier];
  if (a.gold < line.price) return `Need ${line.price - a.gold} more gold.`;
  a.gold -= line.price;
  a.lineTier = tier;
  return `Spooled ${line.name}! Tension ceiling ${line.tension}.`;
}

export function buyBait(a, index) {
  if (a.ownedBaits[index]) { a.bait = index; return `Bait set: ${BAITS[index].name}.`; }
  const bait = BAITS[index];
  if (a.gold < bait.price) return `Need ${bait.price - a.gold} more gold.`;
  a.gold -= bait.price;
  a.ownedBaits[index] = true;
  a.bait = index;
  return `Bought ${bait.name}!`;
}

export function unlockSpot(a, index) {
  if (a.unlockedSpots[index]) { a.spot = index; return `Moved to ${SPOTS[index].name}.`; }
  const spot = SPOTS[index];
  if (a.gold < spot.unlock) return `${spot.name} needs ${spot.unlock - a.gold} more gold.`;
  a.gold -= spot.unlock;
  a.unlockedSpots[index] = true;
  a.spot = index;
  return `Unlocked ${spot.name}!`;
}

// The clock: every 4 casts the hour turns; a full turn ends the day and
// the creel auto-sells at the harbour bell.
export function advanceClock(a, rng) {
  a.castsThisHour += 1;
  const events = [];
  if (a.castsThisHour >= 4) {
    a.castsThisHour = 0;
    a.hour = nextHour(a.hour);
    events.push("hour");
    if (rng.chance(0.55)) {
      a.weather = rollWeather(rng, a.weather);
      events.push("weather");
    }
    if (a.hour === "dawn") {
      const sold = sellCreel(a);
      a.day += 1;
      a.dayLog = [];
      a.dayEarned = 0;
      events.push("newday");
      if (sold.count) events.push(`autosold:${sold.total}`);
    }
  }
  return events;
}

export function collectionProgress(a) {
  const found = a.collection.filter((c) => c.count > 0).length;
  return { found, total: SPECIES.length, pct: Math.round((found / SPECIES.length) * 100) };
}
