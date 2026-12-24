// main.js — Emberfall Vale game state machine and fixed-step loop.
// States: on foot / driving the steam-cart / sailing the skiff, each with
// its own movement feel; a six-delivery quest chain ties the valley together.

import { WORLD, LANDMARKS, ROADS, QUESTS, NPC_HOMES, landmarkById, generateProps, isWater, isOnBridge } from './world.js';
import { Input } from './input.js';
import {
  drawTerrain, drawLandmarkStructures, drawProp, drawBuilding, drawCharacter,
  drawSteamCart, drawSkiff, drawShard, drawQuestBeacon, drawLandmarkLabel,
  drawRouteLine, drawBirds,
} from './render.js';
import {
  drawTitleAndQuest, drawMinimap, drawFullMap, drawStatusBars,
  drawPromptAndControls, drawToast, drawPausedOrWon,
} from './hud.js';
import { sfxPickup, sfxDeliver, sfxShard, sfxHorn, sfxSplash } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const statusEl = document.getElementById('status');

const { props, buildings, lamps, shards } = generateProps();
const npcs = NPC_HOMES.map((n, i) => ({ ...n, x: n.x, y: n.y, angle: i, walk: i * 2, timer: i }));

const state = {
  t: 0, elapsed: 0, mode: 'foot', paused: false, showMap: false,
  player: { x: 560, y: 1910, vx: 0, vy: 0, facing: 1, walk: 0, angle: 0, hopT: 0 },
  cart: { x: 700, y: 1905, angle: -0.15, speed: 0, wheel: 0 },
  skiff: { x: 575, y: 2255, angle: 0.2, speed: 0 },
  camera: { x: 560, y: 1850, zoom: 0.68 },
  questIndex: 0, phase: 'pickup', carrying: false,
  coins: 0, shards: 0, stamina: 1, speedRatio: 0,
  prompt: '', toast: '', toastT: 0, waypoint: null, route: [], target: null,
  dusk: 0.12, particles: [],
};

function currentQuest() {
  const q = QUESTS[Math.min(state.questIndex, QUESTS.length - 1)];
  return { ...q, fromName: landmarkById(q.from).name, toName: landmarkById(q.to).name };
}

function questTarget() {
  if (state.phase === 'done') return null;
  const q = QUESTS[state.questIndex];
  return landmarkById(state.phase === 'pickup' ? q.from : q.to);
}

// ---- Route finding over the road graph (Dijkstra on road waypoints) ------
const roadNodes = [];
const roadEdges = new Map();
for (const road of ROADS) {
  let prev = -1;
  for (const [x, y] of road) {
    let idx = roadNodes.findIndex((n) => Math.hypot(n[0] - x, n[1] - y) < 30);
    if (idx < 0) { idx = roadNodes.length; roadNodes.push([x, y]); roadEdges.set(idx, []); }
    if (prev >= 0 && prev !== idx) {
      const d = Math.hypot(roadNodes[idx][0] - roadNodes[prev][0], roadNodes[idx][1] - roadNodes[prev][1]);
      roadEdges.get(prev).push([idx, d]);
      roadEdges.get(idx).push([prev, d]);
    }
    prev = idx;
  }
}

function findRouteTo(tx, ty) {
  const start = nearestNode(state.player.x, state.player.y);
  const goal = nearestNode(tx, ty);
  const dist = new Map([[start, 0]]);
  const came = new Map();
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => (dist.get(a) ?? 1e18) - (dist.get(b) ?? 1e18));
    const cur = queue.shift();
    if (cur === goal) break;
    for (const [next, w] of roadEdges.get(cur) || []) {
      const nd = (dist.get(cur) ?? 1e18) + w;
      if (nd < (dist.get(next) ?? 1e18)) {
        dist.set(next, nd);
        came.set(next, cur);
        queue.push(next);
      }
    }
  }
  const path = [];
  let cur = goal;
  while (cur !== undefined && cur !== start) { path.unshift(roadNodes[cur]); cur = came.get(cur); }
  return [[state.player.x, state.player.y], ...path, [tx, ty]];
}

function nearestNode(x, y) {
  let best = 0, bestD = 1e18;
  roadNodes.forEach(([nx, ny], i) => {
    const d = (nx - x) ** 2 + (ny - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

// ---- Movement -------------------------------------------------------------
function blocked(x, y, radius, vehicle) {
  if (x < 40 || x > WORLD.w - 40 || y < 40 || y > WORLD.h - 30) return true;
  const water = isWater(x, y);
  if (vehicle === 'skiff') return !water && y < WORLD.seaY + 10;
  if (water && !isOnBridge(x, y)) return true;
  for (const b of buildings) {
    if (Math.hypot(x - b.x, y - b.y) < b.radius * b.s + radius) return true;
  }
  return false;
}

function moveWithCollision(entity, dx, dy, radius, vehicle) {
  if (!blocked(entity.x + dx, entity.y, radius, vehicle)) entity.x += dx;
  if (!blocked(entity.x, entity.y + dy, radius, vehicle)) entity.y += dy;
}

function updateOnFoot(dt) {
  const p = state.player;
  const axis = input.axis();
  const len = Math.hypot(axis.x, axis.y) || 1;
  const sprinting = input.sprint && state.stamina > 0.02 && (axis.x || axis.y);
  const topSpeed = sprinting ? 355 : 215;
  state.stamina = Math.max(0, Math.min(1, state.stamina + (sprinting ? -dt * 0.32 : dt * 0.22)));
  const accel = 1500;
  p.vx += (axis.x / len) * accel * dt;
  p.vy += (axis.y / len) * accel * dt;
  const friction = Math.pow(0.0018, dt);
  if (!axis.x) p.vx *= friction;
  if (!axis.y) p.vy *= friction;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > topSpeed) { p.vx *= topSpeed / speed; p.vy *= topSpeed / speed; }
  moveWithCollision(p, p.vx * dt, p.vy * dt, 20, 'foot');
  if (Math.abs(p.vx) > 12) p.facing = Math.sign(p.vx);
  if (speed > 20) {
    p.walk += dt * speed * 0.045;
    p.angle = Math.atan2(p.vy, p.vx);
  }
  state.speedRatio = Math.min(1, speed / 355);
  if (input.hop && p.hopT <= 0) p.hopT = 0.42;
  if (p.hopT > 0) p.hopT -= dt;
}

function updateCart(dt) {
  const c = state.cart;
  const axis = input.axis();
  if (axis.y < 0) c.speed += 430 * dt;
  else if (axis.y > 0) c.speed -= (c.speed > 0 ? 620 : 260) * dt;
  c.speed *= Math.pow(0.35, dt);
  c.speed = Math.max(-190, Math.min(560, c.speed));
  if (Math.abs(c.speed) > 8) {
    c.angle += axis.x * dt * 1.9 * Math.sign(c.speed) * Math.min(1, Math.abs(c.speed) / 240);
  }
  const nx = c.x + Math.cos(c.angle) * c.speed * dt;
  const ny = c.y + Math.sin(c.angle) * c.speed * dt;
  if (!blocked(nx, ny, 34, 'cart')) { c.x = nx; c.y = ny; }
  else c.speed *= -0.25;
  c.wheel += c.speed * dt / 21;
  state.player.x = c.x;
  state.player.y = c.y;
  state.player.angle = c.angle;
  state.player.facing = Math.cos(c.angle) >= 0 ? 1 : -1;
  state.speedRatio = Math.min(1, Math.abs(c.speed) / 560);
  state.stamina = Math.min(1, state.stamina + dt * 0.3);
  if (Math.abs(c.speed) > 260 && Math.random() < 0.65) spawnDust(c.x, c.y);
}

function updateSkiff(dt) {
  const b = state.skiff;
  const axis = input.axis();
  if (axis.y < 0) b.speed += 300 * dt;
  else if (axis.y > 0) b.speed -= 240 * dt;
  b.speed *= Math.pow(0.45, dt);
  b.speed = Math.max(-120, Math.min(390, b.speed));
  if (Math.abs(b.speed) > 6) b.angle += axis.x * dt * 1.5 * Math.sign(b.speed);
  const nx = b.x + Math.cos(b.angle) * b.speed * dt;
  const ny = b.y + Math.sin(b.angle) * b.speed * dt;
  if (!blocked(nx, ny, 30, 'skiff')) { b.x = nx; b.y = ny; }
  else b.speed *= -0.2;
  state.player.x = b.x;
  state.player.y = b.y;
  state.player.angle = b.angle;
  state.speedRatio = Math.min(1, Math.abs(b.speed) / 390);
  if (Math.abs(b.speed) > 140 && Math.random() < 0.5) spawnDust(b.x, b.y, 'rgba(255,255,255,');
}

function spawnDust(x, y, prefix = 'rgba(210,185,140,') {
  state.particles.push({
    x: x + (Math.random() - 0.5) * 50, y: y + 18 + Math.random() * 14,
    vx: (Math.random() - 0.5) * 40, vy: -18 - Math.random() * 30,
    life: 0.8, prefix,
  });
}

function updateNpcs(dt) {
  for (const n of npcs) {
    n.timer -= dt;
    if (n.timer <= 0) { n.angle = Math.random() * Math.PI * 2; n.timer = 2 + Math.random() * 3; }
    const home = NPC_HOMES[npcs.indexOf(n)];
    if (Math.hypot(n.x - home.x, n.y - home.y) > 190) n.angle = Math.atan2(home.y - n.y, home.x - n.x);
    n.x += Math.cos(n.angle) * 42 * dt;
    n.y += Math.sin(n.angle) * 42 * dt;
    n.walk += dt * 5.2;
  }
}

function updateQuest() {
  const target = questTarget();
  state.target = state.waypoint || target;
  if (state.target) state.route = findRouteTo(state.target.x, state.target.y);
  if (!target || state.phase === 'done') return;
  const d = Math.hypot(state.player.x - target.x, state.player.y - target.y);
  if (d > 105) return;
  const q = QUESTS[state.questIndex];
  if (state.phase === 'pickup') {
    state.phase = 'deliver';
    state.carrying = true;
    showToast(`📦 Picked up: ${q.item} — to ${landmarkById(q.to).name}!`);
    sfxPickup();
  } else {
    state.coins += q.reward;
    state.carrying = false;
    showToast(`🎉 Delivered ${q.item}! +${q.reward} coins`);
    sfxDeliver();
    state.questIndex++;
    state.phase = state.questIndex >= QUESTS.length ? 'done' : 'pickup';
  }
  const next = questTarget();
  statusEl.textContent = next
    ? `Quest: ${state.phase} at ${next.name}` : 'All parcels delivered.';
}

function showToast(text) {
  state.toast = text;
  state.toastT = 3.4;
}

function nearestVehicle() {
  const p = state.player;
  const dCart = Math.hypot(p.x - state.cart.x, p.y - state.cart.y);
  const dSkiff = Math.hypot(p.x - state.skiff.x, p.y - state.skiff.y);
  if (dCart < 195 && dCart <= dSkiff) return 'cart';
  if (dSkiff < 150) return 'skiff';
  return null;
}

function handleInteract() {
  if (state.mode === 'foot') {
    const v = nearestVehicle();
    if (v === 'cart') { state.mode = 'cart'; showToast('🚗 Steam-cart! W to roll, A/D to steer'); sfxHorn(); }
    if (v === 'skiff') { state.mode = 'skiff'; showToast('⛵ Skiff away! Sail the coast to Lighthouse Point'); sfxSplash(); }
  } else if (state.mode === 'cart') {
    state.mode = 'foot';
    state.player.x = state.cart.x + Math.cos(state.cart.angle + Math.PI / 2) * 78;
    state.player.y = state.cart.y + Math.sin(state.cart.angle + Math.PI / 2) * 78;
    state.cart.speed = 0;
  } else {
    // Step ashore: search a ring for dry land.
    for (let r = 70; r < 320; r += 36) {
      for (let a = 0; a < Math.PI * 2; a += 0.4) {
        const x = state.skiff.x + Math.cos(a) * r;
        const y = state.skiff.y + Math.sin(a) * r;
        if (!isWater(x, y) && y < WORLD.seaY) {
          state.player.x = x; state.player.y = y;
          state.mode = 'foot';
          state.skiff.speed = 0;
          return;
        }
      }
    }
    showToast('⛵ Sail closer to shore to step out');
  }
}

function resetGame() {
  Object.assign(state, {
    elapsed: 0, mode: 'foot', questIndex: 0, phase: 'pickup', carrying: false,
    coins: 0, shards: 0, stamina: 1, waypoint: null, paused: false,
  });
  state.player.x = 560; state.player.y = 1910; state.player.vx = 0; state.player.vy = 0;
  state.cart.x = 700; state.cart.y = 1905; state.cart.speed = 0; state.cart.angle = -0.15;
  state.skiff.x = 575; state.skiff.y = 2255; state.skiff.speed = 0;
  for (const s of shards) s.taken = false;
  showToast('🌋 A new day in Emberfall Vale — first parcel waits at Harbor Town');
}

function update(dt) {
  state.t += dt;
  if (state.paused) return;
  if (state.phase !== 'done') state.elapsed += dt;
  if (input.consumePress('KeyM')) state.showMap = !state.showMap;
  if (input.consumePress('KeyP')) state.paused = !state.paused;
  if (input.consumePress('KeyR')) resetGame();
  if (input.consumePress('KeyE')) handleInteract();
  if (input.mouse.wheel) {
    state.camera.zoom = Math.max(0.42, Math.min(1.15, state.camera.zoom - input.mouse.wheel * 0.07));
  }
  if (input.mouse.clicked && !state.showMap) {
    const wx = state.camera.x + (input.mouse.x - canvas.width / 2) / state.camera.zoom;
    const wy = state.camera.y + (input.mouse.y - canvas.height / 2) / state.camera.zoom;
    state.waypoint = { x: Math.max(60, Math.min(WORLD.w - 60, wx)), y: Math.max(60, Math.min(WORLD.h - 60, wy)) };
    showToast('📍 Waypoint set — follow the gold route');
  }
  if (state.waypoint && Math.hypot(state.player.x - state.waypoint.x, state.player.y - state.waypoint.y) < 70) {
    state.waypoint = null;
  }

  if (state.mode === 'foot') updateOnFoot(dt);
  else if (state.mode === 'cart') updateCart(dt);
  else updateSkiff(dt);
  updateNpcs(dt);
  updateQuest();

  for (const s of shards) {
    if (!s.taken && Math.hypot(state.player.x - s.x, state.player.y - s.y) < 62) {
      s.taken = true;
      state.shards++;
      state.coins += 15;
      showToast(`◆ Ember shard ${state.shards}/24 · +15 coins`);
      sfxShard();
    }
  }

  state.particles = state.particles.filter((pt) => (pt.life -= dt) > 0);
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
  if (state.toastT > 0) state.toastT -= dt;

  // Gentle day cycle: dusk warms the lamps and the lighthouse beam.
  if (!shotMode) state.dusk = 0.35 + 0.35 * Math.sin(state.t * 0.02);

  const v = state.mode === 'foot' ? nearestVehicle() : null;
  state.prompt = state.mode === 'cart' ? 'E — Step out of the steam-cart'
    : state.mode === 'skiff' ? 'E — Step ashore'
    : v === 'cart' ? 'E — Drive the steam-cart 🚗'
    : v === 'skiff' ? 'E — Sail the skiff ⛵' : '';

  // Camera glides after the courier, looking a little ahead of travel.
  const lookX = state.player.x + (state.mode === 'foot' ? state.player.vx * 0.35 : Math.cos(state.player.angle) * 90);
  const lookY = state.player.y + (state.mode === 'foot' ? state.player.vy * 0.35 : Math.sin(state.player.angle) * 90);
  const k = 1 - Math.pow(0.001, dt);
  state.camera.x += (lookX - state.camera.x) * k;
  state.camera.y += (lookY - state.camera.y) * k;
}

// ---- Drawing ---------------------------------------------------------------
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function draw() {
  const cw = canvas.width, ch = canvas.height;
  const zoom = state.camera.zoom;
  const view = {
    x: state.camera.x - cw / 2 / zoom,
    y: state.camera.y - ch / 2 / zoom,
    w: cw / zoom, h: ch / zoom,
  };
  ctx.fillStyle = '#14666e';
  ctx.fillRect(0, 0, cw, ch);
  ctx.save();
  ctx.translate(cw / 2, ch / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.camera.x, -state.camera.y);

  drawTerrain(ctx, view, state.t);
  drawRouteLine(ctx, state.route, state.t);
  const target = questTarget();
  if (target && state.phase !== 'done') drawQuestBeacon(ctx, target.x, target.y, state.t);
  if (state.waypoint) drawQuestBeacon(ctx, state.waypoint.x, state.waypoint.y, state.t, '#90e0ef');
  for (const s of shards) drawShard(ctx, s, state.t);

  const inView = (x, y, pad = 220) => x > view.x - pad && x < view.x + view.w + pad && y > view.y - pad && y < view.y + view.h + pad;
  for (const p of props) if (inView(p.x, p.y)) drawProp(ctx, p, state.t, state.dusk);
  drawLandmarkStructures(ctx, state.t, state.dusk);
  const sortedBuildings = [...buildings].sort((a, b) => a.y - b.y);
  for (const b of sortedBuildings) if (inView(b.x, b.y, 300)) drawBuilding(ctx, b);
  for (const lamp of lamps) if (inView(lamp.x, lamp.y)) drawProp(ctx, lamp, state.t, state.dusk);

  drawSkiff(ctx, state.skiff, state.t);
  drawSteamCart(ctx, state.cart, state.t);
  for (const n of npcs) {
    if (!inView(n.x, n.y)) continue;
    drawCharacter(ctx, n.x, n.y, {
      facing: Math.cos(n.angle) >= 0 ? 1 : -1, walk: n.walk,
      coat: n.color, hat: '#f7ead7', scale: 1.05,
    });
  }
  if (state.mode === 'foot') {
    const hop = state.player.hopT > 0 ? Math.sin((0.42 - state.player.hopT) / 0.42 * Math.PI) * 34 : 0;
    drawCharacter(ctx, state.player.x, state.player.y, {
      facing: state.player.facing, walk: state.player.walk,
      coat: '#e63946', hat: '#ffd166', parcel: state.carrying, scale: 1.45, hop,
    });
    // Name tag so the hero reads instantly.
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(16,34,30,0.85)';
    ctx.strokeText('⭐ WREN · COURIER', state.player.x, state.player.y - 148);
    ctx.fillStyle = '#ffd60a';
    ctx.fillText('⭐ WREN · COURIER', state.player.x, state.player.y - 148);
  } else {
    // Driver visible in the vehicle.
    drawCharacter(ctx, state.player.x - 6, state.player.y + 16, {
      facing: state.player.facing, walk: 0, coat: '#e63946',
      hat: '#ffd166', parcel: state.carrying, scale: 1.05,
    });
  }

  for (const pt of state.particles) {
    ctx.fillStyle = `${pt.prefix}${Math.max(0, pt.life) * 0.55})`;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 12 + (0.8 - pt.life) * 26, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBirds(ctx, state.t);
  for (const l of LANDMARKS) if (inView(l.x, l.y, 420)) drawLandmarkLabel(ctx, l, zoom);

  // Dusk wash over the world (HUD stays bright on top).
  if (state.dusk > 0.05) {
    ctx.fillStyle = `rgba(24,20,70,${state.dusk * 0.62})`;
    ctx.fillRect(view.x, view.y, view.w, view.h);
    ctx.fillStyle = `rgba(255,140,60,${state.dusk * 0.10})`;
    ctx.fillRect(view.x, view.y, view.w, view.h * 0.4);
  }
  ctx.restore();

  const q = currentQuest();
  const dist = target ? Math.hypot(state.player.x - target.x, state.player.y - target.y) / 9 : 0;
  drawTitleAndQuest(ctx, {
    quest: q, phase: state.phase, questIndex: state.questIndex,
    distance: dist, coins: state.coins, shards: state.shards, elapsed: state.elapsed,
  });
  const hudState = { ...state, target: state.target, route: state.route, t: state.t };
  drawMinimap(ctx, hudState, cw);
  drawStatusBars(ctx, state, ch);
  drawPromptAndControls(ctx, state, cw, ch);
  if (state.toastT > 0) drawToast(ctx, state.toast, cw);
  if (state.showMap) drawFullMap(ctx, hudState, cw, ch);
  drawPausedOrWon(ctx, { ...state, phase: state.phase }, cw, ch);
}

// ---- Screenshot staging (?shot=cover|drive|map|night) ----------------------
const shotMode = new URLSearchParams(location.search).get('shot');
function stageShot(name) {
  state.t = 12.5;
  if (name === 'cover') {
    Object.assign(state, { questIndex: 4, phase: 'deliver', carrying: true, coins: 330, shards: 13, elapsed: 486, dusk: 0.14, mode: 'foot' });
    state.player.x = 1215; state.player.y = 1075; state.player.facing = 1; state.player.walk = 1.2;
    state.cart.x = 1385; state.cart.y = 1005; state.cart.angle = -0.3;
    state.camera.x = 1310; state.camera.y = 940; state.camera.zoom = 0.52;
  } else if (name === 'drive') {
    Object.assign(state, { questIndex: 3, phase: 'deliver', carrying: true, coins: 260, shards: 11, elapsed: 402, dusk: 0.3, mode: 'cart' });
    state.cart.x = 1910; state.cart.y = 1152; state.cart.angle = 0.04; state.cart.speed = 470;
    state.player.x = state.cart.x; state.player.y = state.cart.y; state.player.facing = 1;
    state.camera.x = 1980; state.camera.y = 1120; state.camera.zoom = 0.7;
    state.speedRatio = 0.84;
    for (let i = 0; i < 16; i++) spawnDust(state.cart.x - i * 16, state.cart.y + 10);
  } else if (name === 'map') {
    Object.assign(state, { questIndex: 1, phase: 'deliver', carrying: true, coins: 95, shards: 4, elapsed: 168, dusk: 0.18, mode: 'foot', showMap: true });
    state.player.x = 900; state.player.y = 1200; state.player.facing = 1;
    state.cart.x = 1010; state.cart.y = 1265; state.cart.angle = 0.5;
    state.camera.x = 960; state.camera.y = 1180; state.camera.zoom = 0.66;
  } else if (name === 'night') {
    Object.assign(state, { questIndex: 5, phase: 'deliver', carrying: true, coins: 455, shards: 19, elapsed: 731, dusk: 0.95, mode: 'foot' });
    state.player.x = 445; state.player.y = 1975; state.player.facing = -1; state.player.walk = 2.1;
    state.cart.x = 835; state.cart.y = 1875; state.cart.angle = 2.95;
    state.skiff.x = 560; state.skiff.y = 2265; state.skiff.angle = -0.4;
    state.camera.x = 400; state.camera.y = 1915; state.camera.zoom = 0.76;
  }
  updateQuest();
  const v = state.mode === 'foot' ? nearestVehicle() : null;
  state.prompt = state.mode === 'cart' ? 'E — Step out of the steam-cart'
    : v === 'cart' ? 'E — Drive the steam-cart 🚗' : state.prompt;
  draw();
}
if (shotMode) stageShot(shotMode);

// ---- Fixed-step loop (60 Hz logic, render every frame) ---------------------
let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += dt;
  if (shotMode) {
    // Screenshot staging holds the composed frame still (only the clock
    // breathes, so water, smoke and beacons stay alive in the render).
    state.t += dt;
    accumulator = 0;
  }
  while (accumulator >= STEP) {
    update(STEP);
    accumulator -= STEP;
  }
  draw();
  input.endFrame();
}
requestAnimationFrame(frame);
