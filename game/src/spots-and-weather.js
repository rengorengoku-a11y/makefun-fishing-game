// spots-and-weather.js — the 8 fishing spots of Tideglass Harbor, the four
// hours of the day, and the five weathers that move through them. Spot depth
// and hour/weather together decide which fish are awake and biting.

export const SPOTS = [
  { name: "Lantern Pier", depth: "2 m", depthM: 2, unlock: 0, bite: 1.0, hue: 205,
    blurb: "Boards, lamplight, harbour sprat under your boots." },
  { name: "Reed Shallows", depth: "1 m", depthM: 1, unlock: 0, bite: 1.1, hue: 130,
    blurb: "Warm green water; trout rise at first light." },
  { name: "Deep Channel", depth: "18 m", depthM: 18, unlock: 120, bite: 0.85, hue: 222,
    blurb: "The shipping lane. Big shadows cruise below." },
  { name: "Lighthouse Rocks", depth: "6 m", depthM: 6, unlock: 200, bite: 0.95, hue: 28,
    blurb: "Foam, barnacles and copper wrasse in the surge." },
  { name: "Mangrove Hollow", depth: "3 m", depthM: 3, unlock: 320, bite: 1.05, hue: 96,
    blurb: "Roots like fingers; eels own the dark here." },
  { name: "Storm Reef", depth: "12 m", depthM: 12, unlock: 550, bite: 0.8, hue: 214,
    blurb: "Open-sea teeth. Marlin weather, snap weather." },
  { name: "Moonlit Lagoon", depth: "4 m", depthM: 4, unlock: 800, bite: 1.0, hue: 262,
    blurb: "Glass water that glows back at the moon." },
  { name: "Sunken Bell Tower", depth: "22 m", depthM: 22, unlock: 1400, bite: 0.75, hue: 276,
    blurb: "A drowned chapel. Something rings down there." },
];

export const HOURS = [
  { id: "dawn", label: "Dawn", clock: "05:40", bite: 1.25,
    sky: ["#2b3a67", "#e8907c", "#ffd9a0"], water: ["#31597e", "#16324f"], sun: 0.16 },
  { id: "day", label: "Day", clock: "11:20", bite: 1.0,
    sky: ["#6fc3e7", "#bfe8f5", "#eaf9ff"], water: ["#2e8fb8", "#14506e"], sun: 0.78 },
  { id: "dusk", label: "Dusk", clock: "18:50", bite: 1.2,
    sky: ["#3a2b5e", "#c65d7b", "#ffb37c"], water: ["#3d4a7a", "#1a2447"], sun: 0.2 },
  { id: "night", label: "Night", clock: "23:10", bite: 0.9,
    sky: ["#060b24", "#12224d", "#1d3468"], water: ["#10294d", "#060f26"], sun: 0.0 },
];

export const WEATHERS = [
  { id: "clear", label: "Clear", icon: "☀", bite: 1.0, waves: 0.35, rain: 0, fog: 0 },
  { id: "breeze", label: "Breeze", icon: "≋", bite: 1.1, waves: 0.6, rain: 0, fog: 0 },
  { id: "rain", label: "Rain", icon: "☂", bite: 1.18, waves: 0.55, rain: 1, fog: 0.1 },
  { id: "storm", label: "Storm", icon: "ϟ", bite: 0.82, waves: 1.0, rain: 1.6, fog: 0.05 },
  { id: "fog", label: "Fog", icon: "≡", bite: 1.06, waves: 0.25, rain: 0, fog: 0.75 },
];

export const hourById = (id) => HOURS.find((h) => h.id === id) || HOURS[0];
export const weatherById = (id) => WEATHERS.find((w) => w.id === id) || WEATHERS[0];

// Weather drifts every few casts; storms are rarer but wake the big fish.
export function rollWeather(rng, currentId) {
  const table = [
    ["clear", 34], ["breeze", 26], ["rain", 18], ["fog", 13], ["storm", 9],
  ].filter(([id]) => id !== currentId);
  return rng.weighted(table, ([, w]) => w)[0];
}

// One cast advances the harbour clock a quarter-turn of the day.
export function nextHour(hourId) {
  const i = HOURS.findIndex((h) => h.id === hourId);
  return HOURS[(i + 1) % HOURS.length].id;
}
