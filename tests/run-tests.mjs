// run-tests.mjs — Tideglass Harbor balance & correctness tests.
//   node tests/run-tests.mjs
// Drives the real game modules: catalog coverage, catch tables for every
// spot/hour/weather, thrash-fight math bounds, economy, seeded
// determinism, and a simulated multi-day session of auto-angled casts.

import assert from "node:assert/strict";
import { makeRng } from "../game/src/rng.js";
import { SPECIES, RARITIES, speciesAtSpot, catalogCounts } from "../game/src/species-catalog.js";
import { SPOTS, HOURS, WEATHERS } from "../game/src/spots-and-weather.js";
import { RODS, LINES, BAITS, makeOrders, orderMatches } from "../game/src/tackle-shop.js";
import {
  biteChance, catchTable, rollBite, rollSizeCm, catchValue,
  startFight, tickFight, autoAnglerInput, simulateCast,
} from "../game/src/cast-and-reel.js";
import {
  newAngler, gearOf, recordCatch, sellCreel, buyRod, buyBait,
  unlockSpot, advanceClock, collectionProgress,
} from "../game/src/angler-state.js";

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log("  ok -", name); };

console.log("catalog");
check("48 species, rarity spread 16/14/10/5/3", () => {
  const c = catalogCounts();
  assert.equal(c.total, 48);
  assert.deepEqual(c.byRarity, [16, 14, 10, 5, 3]);
});
check("every species is sane (size, value, strength, look)", () => {
  const shapes = new Set(["slim", "round", "long", "flat", "spiky", "eel"]);
  const patterns = new Set(["plain", "stripes", "spots", "band", "glow", "diamond"]);
  for (const sp of SPECIES) {
    assert.ok(sp.minCm < sp.maxCm && sp.value > 0, sp.name);
    assert.ok(sp.strength >= 1 && sp.strength <= 10, sp.name);
    assert.ok(shapes.has(sp.shape) && patterns.has(sp.pattern), sp.name);
    assert.ok(sp.spots.length >= 1 && sp.hours.length >= 1 && sp.weathers.length >= 1);
    assert.ok(sp.bait >= 0 && sp.bait < BAITS.length);
  }
  assert.equal(new Set(SPECIES.map((s) => s.name)).size, 48, "names unique");
});
check("8 spots, each with at least 9 resident species", () => {
  assert.equal(SPOTS.length, 8);
  SPOTS.forEach((spot, i) => {
    const n = speciesAtSpot(i).length;
    assert.ok(n >= 9, `${spot.name} has ${n}`);
  });
});
check("shop depth: 6 rods, 5 lines, 8 baits, rising prices/power", () => {
  assert.equal(RODS.length, 6); assert.equal(LINES.length, 5); assert.equal(BAITS.length, 8);
  for (let i = 1; i < RODS.length; i++) assert.ok(RODS[i].power > RODS[i - 1].power);
  for (let i = 1; i < LINES.length; i++) assert.ok(LINES[i].tension > LINES[i - 1].tension);
});

console.log("catch tables");
check("every spot/hour/weather combo has a non-empty table + sane bite chance", () => {
  for (let spot = 0; spot < 8; spot++)
    for (const hour of HOURS)
      for (const weather of WEATHERS) {
        const ctx = { spot, hour: hour.id, weather: weather.id, bait: 0, baitLure: 1, castPower: 0.7 };
        assert.ok(catchTable(ctx).length >= 6, `${spot}/${hour.id}/${weather.id}`);
        const p = biteChance(ctx);
        assert.ok(p > 0.05 && p < 0.98);
      }
});
check("favourite hour/weather/bait beats off-conditions for a rare fish", () => {
  const mahi = SPECIES.find((s) => s.name === "Golden Mahi");
  const good = catchTable({ spot: 5, hour: "day", weather: "clear", bait: 5, castPower: 0.8 })
    .find((r) => r.species.id === mahi.id).weight;
  const bad = catchTable({ spot: 5, hour: "night", weather: "storm", bait: 0, castPower: 0.2 })
    .find((r) => r.species.id === mahi.id).weight;
  assert.ok(good > bad * 8, `${good} vs ${bad}`);
});
check("size/value rolls stay in range and value grows with size", () => {
  const rng = makeRng("sizes");
  for (const sp of SPECIES) {
    for (let i = 0; i < 40; i++) {
      const cm = rollSizeCm(rng, sp, { hour: sp.hours[0], bait: sp.bait, castPower: 0.8 });
      assert.ok(cm >= sp.minCm && cm <= sp.maxCm, sp.name);
    }
    assert.ok(catchValue(sp, sp.maxCm) > catchValue(sp, sp.minCm));
  }
});

console.log("read-the-thrash fight");
check("auto-angler (eases + steers) lands most fish, even strong ones", () => {
  const rng = makeRng("fights");
  let landed = 0, total = 0;
  for (const sp of SPECIES) {
    for (let i = 0; i < 6; i++) {
      const fight = startFight(sp, (sp.minCm + sp.maxCm) / 2,
        { tensionMax: 180, reelPower: 1.4 });
      let guard = 0;
      while (!fight.outcome && guard++ < 4000)
        tickFight(rng, fight, autoAnglerInput(fight), 1 / 30);
      assert.ok(fight.outcome, sp.name);
      assert.ok(fight.tension >= 0 && fight.distance >= 0 && fight.stamina >= 0);
      total++; if (fight.outcome === "landed") landed++;
    }
  }
  assert.ok(landed / total > 0.8, `landed ${landed}/${total}`);
});
check("mashing haul into surges snaps lines on big fish", () => {
  const rng = makeRng("mash");
  const big = SPECIES.filter((s) => s.strength >= 9);
  let snapped = 0;
  for (const sp of big) {
    const fight = startFight(sp, sp.maxCm * 0.9, { tensionMax: 100, reelPower: 1 });
    let guard = 0;
    while (!fight.outcome && guard++ < 4000)
      tickFight(rng, fight, { haul: 1, steer: 0 }, 1 / 30);
    if (fight.outcome === "snapped") snapped++;
  }
  assert.ok(snapped >= big.length - 1, `snapped ${snapped}/${big.length}`);
});
check("reading the thrash beats mashing on the same seed", () => {
  const sp = SPECIES.find((s) => s.name === "Storm Leviathan Pup");
  const run = (inputOf) => {
    const rng = makeRng("duel");
    const fight = startFight(sp, 180, { tensionMax: 180, reelPower: 1.5 });
    let guard = 0;
    while (!fight.outcome && guard++ < 4000)
      tickFight(rng, fight, inputOf(fight), 1 / 30);
    return fight;
  };
  const read = run(autoAnglerInput);
  const mashed = run(() => ({ haul: 1, steer: 0 }));
  assert.equal(read.outcome, "landed");
  assert.ok(read.reads >= 3, `reads ${read.reads}`);
  assert.notEqual(mashed.outcome, "landed");
});

console.log("economy & orders");
check("sell, buy, unlock and order rewards move gold correctly", () => {
  const rng = makeRng("econ");
  const a = newAngler(rng);
  a.gold = 500;
  const entry = { speciesId: 0, cm: 14, rarity: 0, value: 6, reads: 1, surges: 1 };
  recordCatch(a, rng, entry);
  assert.equal(a.creel.length, 1);
  const sold = sellCreel(a);
  assert.equal(sold.total, 6);
  assert.equal(a.gold, 506);
  assert.match(buyRod(a, 1), /Bought/);
  assert.equal(a.rodTier, 1);
  assert.match(buyBait(a, 7), /more gold/);          // Royal Crab too dear
  assert.match(unlockSpot(a, 2), /Unlocked/);
  assert.equal(a.spot, 2);
  const orders = makeOrders(makeRng("orders"), SPECIES, 3);
  assert.equal(orders.length, 3);
  for (const o of orders) assert.ok(o.reward > 0 && o.need >= 1 && o.label.length > 5);
  assert.ok(orderMatches({ kind: "big", minCm: 50 }, { cm: 80 }));
  assert.ok(!orderMatches({ kind: "big", minCm: 50 }, { cm: 30 }));
});
check("clock turns hours and rolls the day with auto-sell", () => {
  const rng = makeRng("clock");
  const a = newAngler(rng);
  recordCatch(a, rng, { speciesId: 1, cm: 20, rarity: 0, value: 10, reads: 0, surges: 0 });
  let sawNewDay = false;
  for (let i = 0; i < 40 && !sawNewDay; i++)
    sawNewDay = advanceClock(a, rng).includes("newday");
  assert.ok(sawNewDay && a.day === 2 && a.creel.length === 0);
});

console.log("determinism & simulated session");
check("same seed replays identical bite sequence", () => {
  const seq = (seed) => {
    const rng = makeRng(seed);
    const out = [];
    for (let i = 0; i < 60; i++) {
      const sp = rollBite(rng, { spot: i % 8, hour: "dawn", weather: "rain", bait: 2, baitLure: 1.2, castPower: 0.75 });
      out.push(sp ? sp.id : -1);
    }
    return out.join(",");
  };
  assert.equal(seq("replay-7"), seq("replay-7"));
  assert.notEqual(seq("replay-7"), seq("replay-8"));
});
check("simulated 600-cast session: sane catch rate, value, rarity mix", () => {
  const rng = makeRng("session");
  const a = newAngler(rng);
  a.rodTier = 3; a.lineTier = 2;
  const gear = gearOf(a);
  let bites = 0, landed = 0, value = 0;
  const byRarity = [0, 0, 0, 0, 0];
  for (let i = 0; i < 600; i++) {
    const spot = i % 8;
    const ctx = {
      spot, hour: HOURS[i % 4].id, weather: WEATHERS[i % 5].id,
      bait: i % 8, baitLure: BAITS[i % 8].lure, castPower: 0.35 + (i % 7) * 0.1,
      rodTier: a.rodTier, lineTier: a.lineTier,
    };
    const r = simulateCast(rng, ctx, gear);
    if (r.outcome !== "no-bite") bites++;
    if (r.outcome === "landed") { landed++; value += r.value; byRarity[r.rarity]++; }
  }
  console.log(`    bites ${bites}/600 · landed ${landed} · value ${value}g · rarity ${byRarity.join("/")}`);
  assert.ok(bites > 300 && landed > 220, "session too empty");
  assert.ok(byRarity[0] > byRarity[2] && byRarity[2] > byRarity[4], "rarity pyramid");
  assert.ok(value / landed > 12 && value / landed < 160, "avg value sane");
  void collectionProgress(a);
  void RARITIES;
});

console.log(`\nAll ${passed} Tideglass Harbor tests passed.`);
