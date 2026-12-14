// tackle-shop.js — rods, lines, baits and market orders. Gear is not a
// stat sticker: rod power stretches the cast, line strength raises the
// tension ceiling before a snap, and bait decides who shows up hungry.

export const RODS = [
  { name: "Driftwood Rod", price: 0, power: 1.0, reel: 1.0, blurb: "Found on the pier. Honest wood." },
  { name: "Bamboo Whisper", price: 90, power: 1.15, reel: 1.1, blurb: "Bends like it is listening." },
  { name: "Harbour Carbon", price: 240, power: 1.3, reel: 1.22, blurb: "Stiff spine, soft tip." },
  { name: "Reef Runner", price: 520, power: 1.45, reel: 1.36, blurb: "Built for marlin weather." },
  { name: "Bellbronze Rod", price: 1050, power: 1.62, reel: 1.52, blurb: "Cast from a chapel bell." },
  { name: "Tideglass Master", price: 2200, power: 1.85, reel: 1.75, blurb: "Sea-glass core. Sings at dawn." },
];

export const LINES = [
  { name: "Twine Line", price: 0, tension: 100, blurb: "Snaps if you bully it." },
  { name: "Braided Silk", price: 70, tension: 122, blurb: "Forgives one bad surge." },
  { name: "Kelpweave Line", price: 190, tension: 148, blurb: "Harvested, not made." },
  { name: "Stormwire", price: 430, tension: 180, blurb: "Hums before it breaks." },
  { name: "Moonthread", price: 900, tension: 220, blurb: "Spun for leviathans." },
];

export const BAITS = [
  { name: "Garden Worm", price: 0, lure: 1.0, blurb: "Perch cannot resist." },
  { name: "Harbour Shrimp", price: 60, lure: 1.12, blurb: "Snapper and wrasse bait." },
  { name: "Glow Minnow", price: 150, lure: 1.2, blurb: "For things that hunt light." },
  { name: "Squid Strip", price: 260, lure: 1.28, blurb: "Deep-water dinner bell." },
  { name: "Corn Dough", price: 110, lure: 1.08, blurb: "Koi and bream go silly." },
  { name: "Silver Spoon", price: 340, lure: 1.34, blurb: "Flash for fast predators." },
  { name: "Night Fly", price: 480, lure: 1.4, blurb: "Tied under a full moon." },
  { name: "Royal Crab", price: 750, lure: 1.5, blurb: "Only the old ones bite this." },
];

// Market orders: the harbour kitchen posts three at a time. Fill one for a
// bonus well above the fish's shelf price. Generated from the seeded rng.
export function makeOrders(rng, speciesPool, count = 3) {
  const orders = [];
  const used = new Set();
  let guard = 0;
  while (orders.length < count && guard++ < 200) {
    const kind = rng.pick(["species", "species", "rarity", "big"]);
    if (kind === "species") {
      const sp = rng.pick(speciesPool.filter((s) => s.rarity <= 2));
      if (used.has("sp" + sp.id)) continue;
      used.add("sp" + sp.id);
      const need = sp.rarity === 2 ? 1 : rng.int(2, 4);
      orders.push({
        kind, speciesId: sp.id, need, have: 0,
        label: `Catch ${need} × ${sp.name}`,
        reward: Math.round(sp.value * need * 1.9) + 15,
      });
    } else if (kind === "rarity") {
      const rarity = rng.int(1, 3);
      if (used.has("ra" + rarity)) continue;
      used.add("ra" + rarity);
      const names = ["Common", "Uncommon", "Rare", "Epic"];
      const need = rarity >= 3 ? 1 : rng.int(2, 3);
      orders.push({
        kind, rarity, need, have: 0,
        label: `Land ${need} ${names[rarity]} fish`,
        reward: [0, 90, 220, 520][rarity] * need,
      });
    } else {
      const cm = rng.pick([60, 80, 100, 130]);
      if (used.has("big" + cm)) continue;
      used.add("big" + cm);
      orders.push({
        kind, minCm: cm, need: 1, have: 0,
        label: `One fish over ${cm} cm`,
        reward: cm * 3,
      });
    }
  }
  return orders;
}

export function orderMatches(order, catchEntry) {
  if (order.kind === "species") return catchEntry.speciesId === order.speciesId;
  if (order.kind === "rarity") return catchEntry.rarity >= order.rarity;
  return catchEntry.cm >= order.minCm;
}

export const shopCounts = () => ({
  rods: RODS.length, lines: LINES.length, baits: BAITS.length,
});
