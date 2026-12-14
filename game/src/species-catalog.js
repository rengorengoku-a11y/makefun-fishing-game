// species-catalog.js — the 48 fish of Tideglass Harbor.
// Each species carries its own rarity, size range, gold value, home spots,
// favourite hours and weather, preferred bait, fight strength, and a drawn
// look (hue + body shape + pattern) so every fish reads as itself on screen.
//
// Row shape: [name, rarity, minCm, maxCm, value, spots, hours, weathers,
//             bait, hue, shape, pattern, strength]
//   rarity 0 Common · 1 Uncommon · 2 Rare · 3 Epic · 4 Legendary
//   spots  indexes into SPOTS (spots-and-weather.js)
//   hours  dawn/day/dusk/night · weathers clear/breeze/rain/storm/fog
//   bait   index into BAITS (tackle-shop.js) · strength 1 (gentle) .. 10

export const RARITIES = [
  { name: "Common", color: "#b8c7c9", weight: 100 },
  { name: "Uncommon", color: "#7fd08a", weight: 46 },
  { name: "Rare", color: "#5fb6e8", weight: 20 },
  { name: "Epic", color: "#c792ea", weight: 8 },
  { name: "Legendary", color: "#ffd166", weight: 2.6 },
];

const ROWS = [
  // ---- Common (16): the harbour's everyday catch -------------------------
  ["Harbour Sprat", 0, 8, 16, 4, [0, 1, 6], ["dawn", "day"], ["clear", "breeze"], 0, 200, "slim", "plain", 1],
  ["Pier Perch", 0, 14, 28, 7, [0, 1, 3], ["day", "dusk"], ["clear", "breeze", "fog"], 0, 96, "round", "stripes", 2],
  ["Mudskipper", 0, 9, 18, 5, [1, 4], ["day"], ["clear", "rain"], 4, 42, "round", "spots", 1],
  ["Reed Minnow", 0, 6, 12, 3, [1, 6], ["dawn", "day"], ["clear"], 4, 130, "slim", "band", 1],
  ["Channel Sardine", 0, 12, 22, 6, [0, 2, 5], ["dawn", "dusk"], ["breeze", "rain"], 1, 210, "slim", "plain", 2],
  ["Barnacle Blenny", 0, 10, 20, 6, [0, 3, 7, 4], ["day", "night"], ["clear", "fog"], 0, 28, "round", "spots", 2],
  ["Mangrove Goby", 0, 11, 21, 7, [4, 1], ["dusk", "night"], ["rain", "fog"], 1, 70, "round", "band", 2],
  ["Lagoon Darter", 0, 9, 17, 6, [6, 1], ["dawn", "day"], ["clear", "breeze"], 6, 175, "slim", "stripes", 2],
  ["Foam Herring", 0, 15, 27, 8, [5, 2, 0], ["dawn"], ["breeze", "storm"], 5, 195, "slim", "plain", 3],
  ["Copper Wrasse", 0, 16, 30, 9, [3, 5, 7], ["day"], ["clear"], 1, 24, "round", "band", 3],
  ["Silt Catfish", 0, 22, 44, 11, [4, 2, 1], ["night", "dusk"], ["rain", "fog"], 3, 48, "long", "plain", 4],
  ["Tidepool Gunnel", 0, 13, 25, 7, [3, 0], ["dawn", "dusk"], ["fog", "clear"], 0, 150, "eel", "stripes", 2],
  ["Brine Mullet", 0, 18, 34, 9, [0, 6, 2], ["day", "dusk"], ["breeze"], 4, 190, "slim", "plain", 3],
  ["Pebble Sole", 0, 15, 29, 8, [1, 6, 3, 4], ["day"], ["clear", "fog"], 0, 36, "flat", "spots", 2],
  ["Lantern Anchovy", 0, 7, 14, 5, [0, 6, 7], ["night"], ["clear", "fog"], 2, 52, "slim", "glow", 1],
  ["Kelp Pipefish", 0, 12, 24, 7, [5, 3, 1], ["day", "dusk"], ["breeze", "rain"], 6, 120, "eel", "band", 2],
  // ---- Uncommon (14) ------------------------------------------------------
  ["Amber Trout", 1, 24, 46, 18, [1, 6], ["dawn", "dusk"], ["clear", "breeze"], 6, 34, "slim", "spots", 4],
  ["Storm Mackerel", 1, 26, 48, 20, [5, 2], ["dawn", "day"], ["storm", "breeze"], 5, 205, "slim", "stripes", 5],
  ["Violet Grunt", 1, 20, 38, 17, [3, 7, 0], ["dusk", "night"], ["clear", "fog"], 1, 272, "round", "band", 4],
  ["Jade Puffer", 1, 18, 34, 19, [4, 6], ["day"], ["clear", "rain"], 7, 145, "round", "spots", 3],
  ["Silver Pikelet", 1, 28, 52, 22, [2, 1], ["dawn", "day"], ["breeze", "fog"], 5, 180, "long", "plain", 5],
  ["Coral Snapper", 1, 25, 47, 23, [5, 3, 6], ["day", "dusk"], ["clear"], 1, 8, "round", "stripes", 5],
  ["Mooneye", 1, 19, 36, 18, [6, 7], ["night"], ["clear", "fog"], 2, 220, "slim", "glow", 4],
  ["Rusty Grouper", 1, 30, 58, 26, [3, 7, 4], ["day", "dusk"], ["rain", "clear"], 7, 18, "round", "spots", 6],
  ["Glass Eel", 1, 34, 66, 21, [4, 2, 7], ["night"], ["rain", "fog"], 3, 165, "eel", "glow", 4],
  ["Saffron Bream", 1, 22, 41, 19, [0, 6, 1], ["day"], ["clear", "breeze"], 4, 46, "flat", "band", 4],
  ["Thunder Cod", 1, 32, 60, 25, [5, 2], ["dusk", "night"], ["storm", "rain"], 3, 215, "long", "spots", 6],
  ["Orchid Betta", 1, 12, 22, 24, [4, 6], ["dawn"], ["clear", "fog"], 6, 318, "flat", "stripes", 3],
  ["Ironjaw Barracuda", 1, 40, 78, 28, [2, 5], ["day", "dusk"], ["breeze", "storm"], 5, 198, "long", "stripes", 7],
  ["Bellfin Tetra", 1, 10, 19, 16, [7, 6], ["dawn", "night"], ["fog", "clear"], 2, 262, "flat", "glow", 3],
  // ---- Rare (10) ----------------------------------------------------------
  ["Ember Koi", 2, 30, 58, 55, [6, 1], ["dawn", "dusk"], ["clear"], 4, 16, "round", "diamond", 5],
  ["Abyss Lanternfish", 2, 16, 32, 62, [2, 7], ["night"], ["fog", "rain"], 2, 238, "round", "glow", 5],
  ["Gale Marlin", 2, 90, 170, 95, [5, 2], ["day"], ["storm", "breeze"], 5, 208, "long", "stripes", 9],
  ["Pearl Sturgeon", 2, 70, 130, 88, [2, 4], ["dusk", "night"], ["rain", "fog"], 7, 40, "long", "spots", 8],
  ["Crimson Lionfish", 2, 22, 40, 58, [3, 5], ["day", "dusk"], ["clear"], 1, 352, "spiky", "stripes", 6],
  ["Frostscale Salmon", 2, 45, 85, 72, [1, 2], ["dawn"], ["rain", "breeze"], 6, 190, "slim", "spots", 7],
  ["Umbral Ray", 2, 55, 110, 80, [6, 2, 7], ["night", "dusk"], ["fog", "clear"], 3, 255, "flat", "diamond", 8],
  ["Golden Mahi", 2, 50, 95, 76, [5, 0], ["day"], ["clear", "breeze"], 5, 58, "flat", "plain", 8],
  ["Thornback Skate", 2, 48, 92, 66, [3, 2], ["dusk"], ["rain", "storm"], 3, 84, "flat", "spots", 7],
  ["Choirfish", 2, 26, 48, 64, [7, 6], ["dawn", "night"], ["fog"], 2, 288, "round", "glow", 6],
  // ---- Epic (5) -----------------------------------------------------------
  ["Storm Leviathan Pup", 3, 110, 210, 210, [5, 2], ["day", "dusk"], ["storm"], 3, 222, "long", "diamond", 10],
  ["Aurora Serpent", 3, 95, 180, 240, [6, 7], ["night"], ["clear", "fog"], 2, 158, "eel", "glow", 9],
  ["Bellkeeper Carp", 3, 65, 120, 195, [7], ["dawn", "dusk"], ["fog", "clear"], 7, 44, "round", "diamond", 9],
  ["Magma Grouper", 3, 80, 150, 225, [3, 5], ["dusk", "night"], ["storm", "rain"], 7, 12, "round", "spots", 10],
  ["Mirror Moonfish", 3, 60, 115, 205, [6, 2], ["night"], ["clear"], 6, 205, "flat", "glow", 8],
  // ---- Legendary (3) ------------------------------------------------------
  ["The Tideglass Whale-Shark", 4, 240, 420, 650, [2, 5], ["dawn"], ["storm", "breeze"], 3, 186, "long", "diamond", 10],
  ["Old Bellmother", 4, 180, 320, 720, [7], ["night"], ["fog"], 7, 276, "round", "glow", 10],
  ["First Light Kirin Fish", 4, 150, 260, 680, [6, 1], ["dawn"], ["clear"], 6, 48, "slim", "diamond", 10],
];

export const SPECIES = ROWS.map((r, i) => ({
  id: i,
  name: r[0],
  rarity: r[1],
  rarityName: RARITIES[r[1]].name,
  minCm: r[2],
  maxCm: r[3],
  value: r[4],
  spots: r[5],
  hours: r[6],
  weathers: r[7],
  bait: r[8],
  hue: r[9],
  shape: r[10],
  pattern: r[11],
  strength: r[12],
}));

export const speciesById = (id) => SPECIES[id];

export function speciesAtSpot(spotIndex) {
  return SPECIES.filter((s) => s.spots.includes(spotIndex));
}

export function catalogCounts() {
  const byRarity = RARITIES.map((_, r) => SPECIES.filter((s) => s.rarity === r).length);
  return { total: SPECIES.length, byRarity };
}
