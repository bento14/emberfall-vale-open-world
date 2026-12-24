// world.js — the Emberfall Vale map data: landmarks, roads, river, quests,
// and the seeded prop scatter (trees, houses, stalls, lamps) that fills it.

export const WORLD = { w: 3200, h: 2400, seaY: 2120 };

export const LANDMARKS = [
  { id: 'harbor',   name: 'Harbor Town',     x: 560,  y: 1850, icon: '⚓', color: '#ffd166' },
  { id: 'lighthouse', name: 'Lighthouse Point', x: 250, y: 1990, icon: '🗼', color: '#ff8fa3' },
  { id: 'market',   name: 'Market Square',   x: 920,  y: 1580, icon: '🧺', color: '#ffb703' },
  { id: 'pinewood', name: 'Pinewood',        x: 640,  y: 560,  icon: '🌲', color: '#80ed99' },
  { id: 'ember',    name: 'Ember Peak',      x: 1650, y: 400,  icon: '🌋', color: '#ff6b35' },
  { id: 'lake',     name: 'Crystal Lake',    x: 2280, y: 640,  icon: '💎', color: '#90e0ef' },
  { id: 'ruins',    name: 'Old Ruins',       x: 2860, y: 540,  icon: '🏛', color: '#e0aaff' },
  { id: 'windmill', name: 'Windmill Hill',   x: 1380, y: 1240, icon: '🌾', color: '#f4e285' },
  { id: 'sunfield', name: 'Sunfield Farms',  x: 2480, y: 1640, icon: '🌻', color: '#ffd60a' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road network: polylines the route line and minimap both follow.
export const ROADS = [
  [[560, 1850], [720, 1720], [920, 1580], [1150, 1400], [1380, 1240], [1750, 1180], [2050, 1150], [2320, 1380], [2480, 1640]],
  [[920, 1580], [820, 1150], [700, 820], [640, 560], [980, 430], [1380, 380], [1650, 560]],
  [[1650, 560], [1950, 520], [2280, 760], [2580, 640], [2860, 540]],
  [[560, 1850], [400, 1940], [250, 1990]],
  [[2480, 1640], [2300, 1900], [2050, 1980], [1600, 1980], [1100, 1920], [760, 1880], [560, 1850]],
  [[1380, 1240], [1500, 900], [1650, 560]],
];

// River from Crystal Lake down to the sea, with two plank bridges.
export const RIVER = [[2280, 760], [2180, 980], [2070, 1150], [2100, 1420], [2030, 1750], [2060, 1980], [2050, 2140]];
export const BRIDGES = [{ x: 2070, y: 1150 }, { x: 2030, y: 1750 }];

export const QUESTS = [
  { item: 'Fish crates',   from: 'harbor',   to: 'market',     reward: 40,  note: 'Fresh catch for the morning stalls.' },
  { item: 'Tool chest',    from: 'market',   to: 'pinewood',   reward: 55,  note: 'The woodcutters snapped their last saw.' },
  { item: 'Pine timber',   from: 'pinewood', to: 'windmill',   reward: 60,  note: 'A new sail beam for the old mill.' },
  { item: 'Flour sacks',   from: 'windmill', to: 'sunfield',   reward: 70,  note: 'Harvest bread starts with good flour.' },
  { item: 'Glass lanterns', from: 'sunfield', to: 'ruins',     reward: 90,  note: 'Light the dig before dusk falls.' },
  { item: 'Star chart',    from: 'ruins',    to: 'lighthouse', reward: 140, note: 'Tonight the keeper reads the sky.' },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function distToRoads(x, y) {
  let best = 1e9;
  for (const road of ROADS)
    for (let i = 0; i + 1 < road.length; i++)
      best = Math.min(best, distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]));
  return best;
}

export function distToRiver(x, y) {
  let best = 1e9;
  for (let i = 0; i + 1 < RIVER.length; i++)
    best = Math.min(best, distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  return best;
}

export function isWater(x, y) {
  if (y > WORLD.seaY) return true;
  const lake = ((x - 2280) / 330) ** 2 + ((y - 640) / 200) ** 2;
  if (lake < 1) return true;
  if (distToRiver(x, y) < 42 && !BRIDGES.some((b) => Math.hypot(x - b.x, y - b.y) < 95)) return true;
  return false;
}

export function isOnBridge(x, y) {
  return BRIDGES.some((b) => Math.hypot(x - b.x, y - b.y) < 95);
}

// Deterministic scatter so every visit (and every screenshot) matches.
export function generateProps() {
  const rnd = mulberry32(20261224);
  const props = [];
  const clear = (x, y, pad = 46) =>
    x > 60 && x < WORLD.w - 60 && y > 60 && y < WORLD.seaY - 30 &&
    !isWater(x, y) && distToRoads(x, y) > pad &&
    LANDMARKS.every((l) => Math.hypot(x - l.x, y - l.y) > 120) &&
    Math.hypot(x - 1650, y - 400) > 330;

  const scatter = (kind, count, area, scale = [0.8, 1.3]) => {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 40) {
      const x = area.x + rnd() * area.w, y = area.y + rnd() * area.h;
      if (!clear(x, y)) continue;
      props.push({ kind, x, y, s: scale[0] + rnd() * (scale[1] - scale[0]), hue: rnd(), seed: rnd() * 9 });
      placed++;
    }
  };

  scatter('pine', 240, { x: 120, y: 120, w: 1150, h: 950 });
  scatter('pine', 60, { x: 1850, y: 120, w: 1250, h: 700 });
  scatter('oak', 130, { x: 120, y: 700, w: 2950, h: 1350 });
  scatter('flower', 220, { x: 120, y: 300, w: 2950, h: 1750 }, [0.7, 1.2]);
  scatter('rock', 90, { x: 120, y: 120, w: 2950, h: 1900 });
  scatter('grass', 260, { x: 80, y: 120, w: 3040, h: 1950 }, [0.7, 1.4]);
  scatter('mushroom', 36, { x: 200, y: 250, w: 1000, h: 800 });

  // Buildings cluster around the towns; each is a collision circle too.
  const buildings = [];
  const town = (cx, cy, count, spread, kind) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.5;
      const r = spread * (0.45 + rnd() * 0.75);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.72;
      if (isWater(x, y) || distToRoads(x, y) < 52) continue;
      buildings.push({ kind, x, y, s: 0.85 + rnd() * 0.5, hue: rnd(), seed: rnd() * 9, radius: 44 });
    }
  };
  town(560, 1830, 14, 300, 'house');
  town(920, 1560, 12, 270, 'house');
  town(2480, 1620, 9, 300, 'barn');
  town(640, 580, 6, 220, 'cabin');
  for (let i = 0; i < 8; i++)
    buildings.push({ kind: 'stall', x: 800 + (i % 4) * 86, y: 1480 + Math.floor(i / 4) * 150, s: 1, hue: rnd(), seed: rnd() * 9, radius: 34 });

  // Street lamps march along the main road.
  const lamps = [];
  for (const road of ROADS)
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 260);
      for (let s = 1; s < steps; s++)
        lamps.push({ kind: 'lamp', x: ax + (bx - ax) * (s / steps) + 34, y: ay + (by - ay) * (s / steps) - 20, s: 1, hue: 0, seed: s });
    }

  // Ember shards: 24 secrets rewarding the scenic route.
  const shards = [];
  let guard = 0;
  while (shards.length < 24 && guard++ < 4000) {
    const x = 140 + rnd() * 2920, y = 140 + rnd() * 1900;
    if (!isWater(x, y) && distToRoads(x, y) > 90) shards.push({ x, y, taken: false, seed: rnd() * 9 });
  }

  props.sort((a, b) => a.y - b.y);
  return { props, buildings, lamps, shards };
}

export const NPC_HOMES = [
  { name: 'Mara the fisher', x: 520, y: 1900, color: '#ef476f' },
  { name: 'Old Fen', x: 640, y: 1780, color: '#118ab2' },
  { name: 'Pippa', x: 920, y: 1620, color: '#ffd166' },
  { name: 'Bram', x: 860, y: 1500, color: '#06d6a0' },
  { name: 'Sella', x: 1380, y: 1300, color: '#c77dff' },
  { name: 'Tomas', x: 2480, y: 1700, color: '#f4845f' },
  { name: 'Wren', x: 660, y: 620, color: '#80ed99' },
  { name: 'Keeper Ilo', x: 300, y: 2030, color: '#90e0ef' },
];
