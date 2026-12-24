// render.js — draws the living valley: terrain districts, roads, river and
// sea, the volcano and lighthouse, towns, props, people and vehicles.
// Everything is vector shapes on one canvas; no image assets at all.

import { WORLD, LANDMARKS, ROADS, RIVER, BRIDGES } from './world.js';

const ROOFS = ['#c0392b', '#e67e22', '#8e44ad', '#2471a3', '#b03a2e', '#ca6f1e'];
const WALLS = ['#f7ead7', '#fdebd0', '#f5e6cc', '#fdf2e0', '#f9e8d2'];
const STALLS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff8fa3', '#f4845f'];

export function drawTerrain(ctx, view, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  g.addColorStop(0, '#7fb069');
  g.addColorStop(0.55, '#8fbf6f');
  g.addColorStop(1, '#a7c957');
  ctx.fillStyle = g;
  ctx.fillRect(view.x, view.y, view.w, view.h);

  // District tints so each region reads at a glance, even shrunk.
  blob(ctx, 640, 560, 560, 430, 'rgba(27,77,62,0.35)');      // Pinewood deep green
  blob(ctx, 1650, 420, 520, 380, 'rgba(90,70,60,0.40)');     // Ember ash field
  blob(ctx, 2480, 1640, 560, 420, 'rgba(238,201,80,0.38)');  // Sunfield gold
  blob(ctx, 2860, 540, 420, 340, 'rgba(160,140,190,0.30)');  // Ruins violet
  blob(ctx, 560, 1850, 480, 330, 'rgba(244,220,170,0.45)');  // Harbor sand
  blob(ctx, 1380, 1240, 430, 330, 'rgba(180,220,120,0.35)'); // Windmill meadow

  drawFarmFields(ctx);
  drawSeaAndLake(ctx, t);
  drawRiver(ctx, t);
  drawRoads(ctx);
  drawBridges(ctx);
}

function blob(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFarmFields(ctx) {
  const fields = [
    [2150, 1450, 300, 190, '#e9c46a'], [2520, 1420, 320, 180, '#f4a261'],
    [2180, 1720, 290, 180, '#a7c957'], [2540, 1700, 300, 190, '#e76f51'],
    [1200, 1420, 260, 170, '#dde5a0'],
  ];
  for (const [x, y, w, h, color] of fields) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,0.35)';
    ctx.lineWidth = 3;
    for (let i = 1; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 10, y + (h / 7) * i);
      ctx.lineTo(x + w - 10, y + (h / 7) * i);
      ctx.stroke();
    }
  }
}

function drawSeaAndLake(ctx, t) {
  // Beach, then the southern sea with moving wave scallops.
  ctx.fillStyle = '#f2dcab';
  ctx.fillRect(0, WORLD.seaY - 46, WORLD.w, 60);
  const sea = ctx.createLinearGradient(0, WORLD.seaY, 0, WORLD.h);
  sea.addColorStop(0, '#2a9d8f');
  sea.addColorStop(1, '#14666e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, WORLD.seaY, WORLD.w, WORLD.h - WORLD.seaY);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= WORLD.w; x += 90) {
      const y = WORLD.seaY + 36 + row * 62 + Math.sin(t * 1.6 + x / 130 + row) * 7;
      ctx.arc(x + 45, y, 42, Math.PI * 1.08, Math.PI * 1.92);
    }
    ctx.stroke();
  }
  // Crystal Lake with sparkle.
  const lake = ctx.createRadialGradient(2280, 620, 40, 2280, 640, 340);
  lake.addColorStop(0, '#caf0f8');
  lake.addColorStop(0.6, '#48cae4');
  lake.addColorStop(1, '#0096c7');
  ctx.fillStyle = lake;
  ctx.beginPath();
  ctx.ellipse(2280, 640, 330, 200, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 26; i++) {
    const x = 2020 + ((i * 173) % 520), y = 520 + ((i * 97) % 230);
    const tw = 2.5 + Math.sin(t * 3 + i * 1.7) * 1.8;
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, tw), 0, Math.PI * 2); ctx.fill();
  }
  // Harbor docks reaching into the sea.
  ctx.fillStyle = '#8a5a33';
  for (const dx of [430, 560, 690]) ctx.fillRect(dx, WORLD.seaY - 30, 34, 150);
  ctx.fillStyle = '#a9713f';
  for (const dx of [430, 560, 690]) for (let i = 0; i < 6; i++) ctx.fillRect(dx - 4, WORLD.seaY - 24 + i * 26, 42, 7);
}

function drawRiver(ctx, t) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#48cae4';
  ctx.lineWidth = 78;
  pathOf(ctx, RIVER);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 7;
  ctx.setLineDash([26, 44]);
  ctx.lineDashOffset = -t * 60;
  pathOf(ctx, RIVER);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoads(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 64;
    pathOf(ctx, road);
    ctx.stroke();
    ctx.strokeStyle = '#e6cf9a';
    ctx.lineWidth = 50;
    pathOf(ctx, road);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,85,40,0.55)';
    ctx.lineWidth = 5;
    ctx.setLineDash([30, 34]);
    pathOf(ctx, road);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBridges(ctx) {
  for (const b of BRIDGES) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = '#8a5a33';
    roundRect(ctx, -105, -40, 210, 80, 10);
    ctx.fill();
    ctx.fillStyle = '#a9713f';
    for (let i = 0; i < 9; i++) ctx.fillRect(-100 + i * 24, -36, 17, 72);
    ctx.fillStyle = '#6e4525';
    ctx.fillRect(-105, -46, 210, 10);
    ctx.fillRect(-105, 36, 210, 10);
    ctx.restore();
  }
}

export function pathOf(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- Landmark set pieces -------------------------------------------------

export function drawLandmarkStructures(ctx, t, dusk) {
  drawVolcano(ctx, t);
  drawLighthouse(ctx, t, dusk);
  drawWindmill(ctx, t);
  drawRuins(ctx);
  drawHarborCrane(ctx);
}

function drawVolcano(ctx, t) {
  const x = 1650, y = 430;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x + 26, y + 150, 330, 74, 0, 0, Math.PI * 2); ctx.fill();
  const cone = ctx.createLinearGradient(x - 320, y, x + 320, y);
  cone.addColorStop(0, '#6d597a');
  cone.addColorStop(0.5, '#8d6e63');
  cone.addColorStop(1, '#5d4a52');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - 330, y + 170);
  ctx.quadraticCurveTo(x - 150, y - 90, x - 78, y - 168);
  ctx.lineTo(x + 78, y - 168);
  ctx.quadraticCurveTo(x + 170, y - 80, x + 330, y + 170);
  ctx.closePath();
  ctx.fill();
  // Snow-and-ash cap and the glowing crater.
  ctx.fillStyle = '#e8e3da';
  ctx.beginPath();
  ctx.moveTo(x - 108, y - 118);
  ctx.quadraticCurveTo(x, y - 150, x + 108, y - 118);
  ctx.quadraticCurveTo(x + 60, y - 86, x, y - 104);
  ctx.quadraticCurveTo(x - 60, y - 86, x - 108, y - 118);
  ctx.fill();
  const lava = ctx.createRadialGradient(x, y - 168, 4, x, y - 168, 84);
  lava.addColorStop(0, '#ffe66d');
  lava.addColorStop(0.55, '#ff8500');
  lava.addColorStop(1, '#dc2f02');
  ctx.fillStyle = lava;
  ctx.beginPath(); ctx.ellipse(x, y - 168, 82, 26, 0, 0, Math.PI * 2); ctx.fill();
  // Lava ribbons running down the face.
  ctx.strokeStyle = '#ff6d00';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  for (const off of [-52, 0, 58]) {
    ctx.beginPath();
    ctx.moveTo(x + off, y - 150);
    ctx.quadraticCurveTo(x + off * 1.7, y - 30, x + off * 2.3, y + 120);
    ctx.stroke();
  }
  // Smoke puffs drifting from the crater.
  for (let i = 0; i < 6; i++) {
    const p = (t * 0.14 + i / 6) % 1;
    ctx.fillStyle = `rgba(240,240,245,${0.5 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(p * 7 + i) * 26 + p * 90, y - 190 - p * 170, 20 + p * 44, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLighthouse(ctx, t, dusk) {
  const x = 250, y = 1990;
  ctx.fillStyle = '#8d99ae';
  ctx.beginPath(); ctx.ellipse(x, y + 66, 118, 34, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#f1fa8c' : '#e63946';
    const wTop = 34 - i * 3, wBot = 40 - i * 3, yy = y + 58 - i * 44;
    ctx.beginPath();
    ctx.moveTo(x - wBot, yy); ctx.lineTo(x + wBot, yy);
    ctx.lineTo(x + wTop, yy - 44); ctx.lineTo(x - wTop, yy - 44);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#1d3557';
  roundRect(ctx, x - 30, y - 196, 60, 40, 8); ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath(); ctx.arc(x, y - 176, 15 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(x - 38, y - 196); ctx.lineTo(x, y - 238); ctx.lineTo(x + 38, y - 196);
  ctx.closePath(); ctx.fill();
  if (dusk > 0.25) {
    const a = Math.sin(t * 0.5) * 0.7;
    const beam = ctx.createLinearGradient(x, y - 176, x + Math.cos(a) * 620, y - 176 + Math.sin(a) * 620);
    beam.addColorStop(0, `rgba(255,230,120,${0.5 * dusk})`);
    beam.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y - 176);
    ctx.lineTo(x + Math.cos(a - 0.13) * 620, y - 176 + Math.sin(a - 0.13) * 620);
    ctx.lineTo(x + Math.cos(a + 0.13) * 620, y - 176 + Math.sin(a + 0.13) * 620);
    ctx.closePath(); ctx.fill();
  }
}

function drawWindmill(ctx, t) {
  const x = 1380, y = 1240;
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(x + 16, y + 92, 96, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7ead7';
  ctx.beginPath();
  ctx.moveTo(x - 56, y + 92); ctx.lineTo(x - 34, y - 110);
  ctx.lineTo(x + 34, y - 110); ctx.lineTo(x + 56, y + 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x - 48, y - 104); ctx.lineTo(x, y - 168); ctx.lineTo(x + 48, y - 104);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4037';
  roundRect(ctx, x - 17, y + 34, 34, 58, 14); ctx.fill();
  ctx.save();
  ctx.translate(x, y - 92);
  ctx.rotate(t * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#fdf6e3';
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(16, -128); ctx.lineTo(52, -128); ctx.lineTo(10, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRuins(ctx) {
  const x = 2860, y = 540;
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath(); ctx.ellipse(x, y + 96, 230, 46, 0, 0, Math.PI * 2); ctx.fill();
  const pillar = (px, h, broken) => {
    ctx.fillStyle = '#d8cfc0';
    ctx.fillRect(px - 20, y + 84 - h, 40, h);
    ctx.fillStyle = '#b8ab94';
    for (let i = 0; i < 4; i++) ctx.fillRect(px - 20 + i * 11, y + 84 - h, 4, h);
    if (!broken) { ctx.fillStyle = '#e6dcc8'; ctx.fillRect(px - 30, y + 74 - h, 60, 18); }
  };
  pillar(x - 170, 190, false);
  pillar(x - 86, 128, true);
  pillar(x + 86, 190, false);
  pillar(x + 170, 96, true);
  ctx.fillStyle = '#e6dcc8';
  ctx.fillRect(x - 200, y - 138, 400, 26);
  ctx.fillStyle = '#cbbfa5';
  ctx.fillRect(x - 230, y + 84, 460, 22);
  ctx.fillRect(x - 200, y + 60, 400, 24);
  // A fallen column and glowing runes.
  ctx.save();
  ctx.translate(x + 40, y + 130);
  ctx.rotate(0.2);
  ctx.fillStyle = '#d8cfc0';
  roundRect(ctx, -90, -20, 180, 40, 18); ctx.fill();
  ctx.restore();
}

function drawHarborCrane(ctx) {
  const x = 700, y = 1985;
  ctx.strokeStyle = '#6e4525';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 190); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 190); ctx.lineTo(x + 150, y - 150); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#3d2b1a';
  ctx.beginPath(); ctx.moveTo(x + 138, y - 152); ctx.lineTo(x + 138, y - 66); ctx.stroke();
  ctx.fillStyle = '#b07d4f';
  ctx.fillRect(x + 108, y - 66, 60, 52);
  ctx.strokeStyle = '#7a5327';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 108, y - 66, 60, 52);
}

// ---- Props, buildings, people, vehicles -----------------------------------

export function drawProp(ctx, p, t, dusk) {
  const { x, y, s } = p;
  if (p.kind === 'pine') {
    shadow(ctx, x, y, 30 * s);
    ctx.fillStyle = '#6e4525';
    ctx.fillRect(x - 5 * s, y - 18 * s, 10 * s, 20 * s);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#1b4332', '#2d6a4f', '#40916c'][i];
      const w = (46 - i * 11) * s, yy = y - 14 * s - i * 34 * s;
      ctx.beginPath();
      ctx.moveTo(x - w, yy); ctx.lineTo(x + w, yy); ctx.lineTo(x, yy - 52 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (p.kind === 'oak') {
    shadow(ctx, x, y, 34 * s);
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(x - 6 * s, y - 30 * s, 12 * s, 32 * s);
    const greens = ['#386641', '#6a994e', '#a7c957'];
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = greens[i % 3];
      const a = p.seed + i * 1.26;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 26 * s, y - 62 * s + Math.sin(a) * 18 * s, 30 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === 'flower') {
    const colors = ['#ff8fa3', '#ffd166', '#c77dff', '#ffffff', '#ff6b35'];
    ctx.fillStyle = colors[Math.floor(p.hue * colors.length) % colors.length];
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(p.seed + i * 2.4) * 12 * s, y + Math.sin(p.seed + i * 2.4) * 8 * s, 5.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.kind === 'grass') {
    ctx.strokeStyle = 'rgba(38,90,50,0.7)';
    ctx.lineWidth = 3;
    const sway = Math.sin(t * 2 + p.seed) * 4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 7 * s, y);
      ctx.quadraticCurveTo(x + i * 9 * s + sway, y - 14 * s, x + i * 13 * s + sway * 1.6, y - 24 * s);
      ctx.stroke();
    }
  } else if (p.kind === 'rock') {
    shadow(ctx, x, y, 22 * s);
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.moveTo(x - 24 * s, y);
    ctx.lineTo(x - 12 * s, y - 24 * s);
    ctx.lineTo(x + 10 * s, y - 30 * s);
    ctx.lineTo(x + 26 * s, y - 8 * s);
    ctx.lineTo(x + 20 * s, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 24 * s); ctx.lineTo(x + 10 * s, y - 30 * s); ctx.lineTo(x + 4 * s, y - 12 * s);
    ctx.closePath(); ctx.fill();
  } else if (p.kind === 'mushroom') {
    ctx.fillStyle = '#f7ead7';
    ctx.fillRect(x - 4 * s, y - 14 * s, 8 * s, 14 * s);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(x, y - 14 * s, 15 * s, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 6 * s, y - 20 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6 * s, y - 17 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'lamp') {
    ctx.strokeStyle = '#37474f';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 64); ctx.stroke();
    if (dusk > 0.2) {
      const glow = ctx.createRadialGradient(x, y - 70, 2, x, y - 70, 62);
      glow.addColorStop(0, `rgba(255,220,130,${0.75 * dusk})`);
      glow.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y - 70, 62, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = dusk > 0.2 ? '#ffe66d' : '#cfd8dc';
    ctx.beginPath(); ctx.arc(x, y - 70, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function shadow(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(20,40,25,0.22)';
  ctx.beginPath(); ctx.ellipse(x + r * 0.35, y + 4, r, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawBuilding(ctx, b) {
  const { x, y, s } = b;
  shadow(ctx, x, y + 34 * s, 62 * s);
  if (b.kind === 'stall') {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(x - 42, y - 6, 84, 40);
    ctx.fillStyle = '#f7ead7';
    ctx.fillRect(x - 38, y - 2, 76, 12);
    const c = STALLS[Math.floor(b.hue * STALLS.length) % STALLS.length];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : c;
      ctx.beginPath();
      ctx.moveTo(x - 52 + i * 17.5, y - 8);
      ctx.lineTo(x - 43 + i * 17.5, y - 52);
      ctx.lineTo(x - 26 + i * 17.5, y - 52);
      ctx.lineTo(x - 35 + i * 17.5, y - 8);
      ctx.closePath(); ctx.fill();
    }
    const goods = ['#ff8500', '#e63946', '#80ed99', '#ffd166'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = goods[i % 4];
      ctx.beginPath(); ctx.arc(x - 30 + i * 12, y + 20, 6, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const w = 104 * s, h = 74 * s;
  ctx.fillStyle = WALLS[Math.floor(b.hue * WALLS.length) % WALLS.length];
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  const roof = b.kind === 'barn' ? '#9d0208' : ROOFS[Math.floor(b.hue * ROOFS.length) % ROOFS.length];
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 14 * s, y - h / 2 + 6 * s);
  ctx.lineTo(x, y - h / 2 - 52 * s);
  ctx.lineTo(x + w / 2 + 14 * s, y - h / 2 + 6 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x, y - h / 2 - 52 * s);
  ctx.lineTo(x + w / 2 + 14 * s, y - h / 2 + 6 * s);
  ctx.lineTo(x, y - h / 2 + 6 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4037';
  roundRect(ctx, x - 13 * s, y + h / 2 - 40 * s, 26 * s, 40 * s, 10 * s);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.strokeStyle = '#8a5a33';
  for (const wx of [-32, 32]) {
    roundRect(ctx, x + wx * s - 11 * s, y - 12 * s, 22 * s, 22 * s, 4);
    ctx.fill(); ctx.stroke();
  }
  if (b.kind === 'cabin') {
    ctx.fillStyle = '#6e4525';
    ctx.fillRect(x + 26 * s, y - h / 2 - 44 * s, 16 * s, 34 * s);
  }
}

export function drawCharacter(ctx, x, y, opts) {
  const { facing = 1, walk = 0, coat = '#e63946', hat = '#ffd166', parcel = false, scale = 1, hop = 0 } = opts;
  shadow(ctx, x, y, 24 * scale);
  const bob = Math.abs(Math.sin(walk)) * 5 * scale;
  const yy = y - bob - hop;
  ctx.save();
  ctx.translate(x, yy);
  ctx.scale(facing * scale, scale);
  // Legs in stride.
  ctx.strokeStyle = '#264653';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const stride = Math.sin(walk) * 13;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(stride, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-stride, -2); ctx.stroke();
  // Coat body with a belt.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -24);
  ctx.quadraticCurveTo(-20, -62, 0, -66);
  ctx.quadraticCurveTo(20, -62, 17, -24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(-16, -36, 32, 7);
  // Swinging arm.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(6, -58); ctx.lineTo(16 - stride * 0.7, -34); ctx.stroke();
  // Head, hair, wide courier hat.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(2, -80, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath(); ctx.arc(-2, -86, 15, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(2, -92, 27, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -94, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1d3557';
  ctx.beginPath(); ctx.arc(10, -80, 2.6, 0, Math.PI * 2); ctx.fill();
  // Scarf fluttering behind.
  ctx.strokeStyle = '#2a9d8f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-6, -68);
  ctx.quadraticCurveTo(-26, -62 + Math.sin(walk * 1.4) * 5, -38, -50 + Math.sin(walk * 1.4 + 1) * 6);
  ctx.stroke();
  if (parcel) {
    ctx.fillStyle = '#b07d4f';
    ctx.fillRect(-34, -66, 26, 24);
    ctx.strokeStyle = '#7a5327';
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, -66, 26, 24);
    ctx.beginPath(); ctx.moveTo(-21, -66); ctx.lineTo(-21, -42); ctx.stroke();
  }
  ctx.restore();
}

export function drawSteamCart(ctx, cart, t) {
  const { x, y, angle, speed } = cart;
  shadow(ctx, x, y + 16, 62);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Wheels with spokes.
  for (const [wx, wy, r] of [[-42, 30, 21], [42, 30, 21], [-42, -30, 21], [42, -30, 21]]) {
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(wx, wy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a = cart.wheel + i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * (r - 4), wy - Math.sin(a) * (r - 4));
      ctx.lineTo(wx + Math.cos(a) * (r - 4), wy + Math.sin(a) * (r - 4));
      ctx.stroke();
    }
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(wx, wy, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Body, brass boiler, chimney, cargo bed.
  ctx.fillStyle = '#9d0208';
  roundRect(ctx, -66, -34, 132, 68, 16);
  ctx.fill();
  ctx.fillStyle = '#dc2f02';
  roundRect(ctx, -66, -34, 132, 30, 16);
  ctx.fill();
  const boiler = ctx.createLinearGradient(0, -26, 0, 26);
  boiler.addColorStop(0, '#ffe66d');
  boiler.addColorStop(0.5, '#f4a261');
  boiler.addColorStop(1, '#bc6c25');
  ctx.fillStyle = boiler;
  roundRect(ctx, 6, -25, 56, 50, 22);
  ctx.fill();
  ctx.fillStyle = '#37474f';
  ctx.fillRect(44, -13, 12, 26);
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, -62, -27, 44, 54, 8);
  ctx.fill();
  ctx.fillStyle = '#b07d4f';
  ctx.fillRect(-56, -20, 32, 17);
  ctx.fillRect(-56, 2, 32, 17);
  ctx.strokeStyle = '#7a5327';
  ctx.lineWidth = 3;
  ctx.strokeRect(-56, -20, 32, 17);
  ctx.strokeRect(-56, 2, 32, 17);
  // Headlamp.
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath(); ctx.arc(68, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Steam puffs scale with speed.
  if (Math.abs(speed) > 12) {
    for (let i = 0; i < 4; i++) {
      const p = (t * 1.7 + i / 4) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.65 * (1 - p)})`;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * 50 - Math.cos(angle) * p * 60,
              y + Math.sin(angle) * 50 - Math.sin(angle) * p * 60 - p * 66,
              9 + p * 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawSkiff(ctx, boat, t) {
  const { x, y, angle } = boat;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 14, 62, 18, angle, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 3);
  ctx.rotate(angle);
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.moveTo(-58, -20); ctx.lineTo(66, 0); ctx.lineTo(-58, 20);
  ctx.quadraticCurveTo(-72, 0, -58, -20);
  ctx.fill();
  ctx.fillStyle = '#a9713f';
  ctx.beginPath();
  ctx.moveTo(-50, -13); ctx.lineTo(52, 0); ctx.lineTo(-50, 13);
  ctx.quadraticCurveTo(-60, 0, -50, -13);
  ctx.fill();
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, -86); ctx.stroke();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(-2, -84); ctx.lineTo(48, -8); ctx.lineTo(-2, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(-2, -84); ctx.lineTo(-40, -12); ctx.lineTo(-2, -12);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawShard(ctx, shard, t) {
  if (shard.taken) return;
  const bob = Math.sin(t * 3 + shard.seed) * 6;
  const glow = ctx.createRadialGradient(shard.x, shard.y - 22 + bob, 2, shard.x, shard.y - 22 + bob, 40);
  glow.addColorStop(0, 'rgba(255,170,60,0.75)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(shard.x, shard.y - 22 + bob, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8500';
  ctx.save();
  ctx.translate(shard.x, shard.y - 22 + bob);
  ctx.rotate(Math.sin(t * 2 + shard.seed) * 0.3);
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(13, 0); ctx.lineTo(0, 20); ctx.lineTo(-13, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(13, 0); ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawQuestBeacon(ctx, x, y, t, color = '#ffd60a') {
  const pulse = 1 + Math.sin(t * 4) * 0.12;
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(x, y, 58 * pulse, 24 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 84 * pulse, 34 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  const beam = ctx.createLinearGradient(x, y - 320, x, y);
  beam.addColorStop(0, 'rgba(255,214,10,0)');
  beam.addColorStop(1, 'rgba(255,214,10,0.5)');
  ctx.fillStyle = beam;
  ctx.fillRect(x - 22, y - 320, 44, 320);
  // Bouncing marker diamond with an exclamation.
  const by = y - 150 + Math.sin(t * 3.4) * 12;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, by - 34); ctx.lineTo(x + 27, by); ctx.lineTo(x, by + 34); ctx.lineTo(x - 27, by);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5d3a00';
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, by + 2);
}

export function drawLandmarkLabel(ctx, landmark, zoom) {
  const size = Math.max(19, 25 / Math.sqrt(zoom));
  ctx.font = `800 ${size}px system-ui, sans-serif`;
  const label = `${landmark.icon} ${landmark.name}`;
  const w = ctx.measureText(label).width + 30;
  const x = landmark.x, y = landmark.y - 128;
  ctx.fillStyle = 'rgba(18,32,28,0.78)';
  roundRect(ctx, x - w / 2, y - size * 0.78, w, size * 1.56, size * 0.78);
  ctx.fill();
  ctx.strokeStyle = landmark.color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
}

export function drawRouteLine(ctx, points, t) {
  if (points.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(90,55,0,0.55)';
  ctx.lineWidth = 13;
  pathOf(ctx, points);
  ctx.stroke();
  ctx.strokeStyle = '#ffd60a';
  ctx.lineWidth = 8;
  ctx.setLineDash([4, 30]);
  ctx.lineDashOffset = -t * 90;
  pathOf(ctx, points);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawBirds(ctx, t) {
  ctx.strokeStyle = 'rgba(30,50,60,0.75)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = ((t * 46 + i * 470) % 3600) - 200;
    const y = 260 + (i % 3) * 130 + Math.sin(t * 1.3 + i * 2) * 26;
    const flap = Math.sin(t * 9 + i * 1.8) * 9;
    ctx.beginPath();
    ctx.moveTo(x - 17, y - flap);
    ctx.quadraticCurveTo(x, y + 5, x, y);
    ctx.quadraticCurveTo(x, y + 5, x + 17, y - flap);
    ctx.stroke();
  }
}

export { LANDMARKS };
