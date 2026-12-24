// hud.js — the quest card, the minimap that matches the world, the full
// map overlay, and the status bars. Big type: readable even shrunk.

import { WORLD, LANDMARKS, ROADS, RIVER } from './world.js';
import { roundRect, pathOf } from './render.js';

const INK = '#ffffff';
const PANEL = 'rgba(16,34,30,0.82)';
const GOLD = '#ffd60a';

function panel(ctx, x, y, w, h, r = 18) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,10,0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export function drawTitleAndQuest(ctx, state) {
  const { quest, phase, distance, coins, shards, elapsed } = state;
  panel(ctx, 18, 16, 452, 168);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('🌋 EMBERFALL VALE', 38, 58);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Open-world courier · walk, drive, sail', 40, 84);

  ctx.fillStyle = '#90e0ef';
  ctx.font = '800 19px system-ui, sans-serif';
  const step = phase === 'pickup' ? '📦 PICK UP' : phase === 'deliver' ? '🎯 DELIVER' : '🏆 COMPLETE';
  ctx.fillText(`QUEST ${Math.min(state.questIndex + 1, 6)}/6 · ${step}`, 40, 116);
  ctx.fillStyle = INK;
  ctx.font = '800 23px system-ui, sans-serif';
  const targetName = phase === 'pickup' ? quest.fromName : quest.toName;
  ctx.fillText(phase === 'done' ? 'Every parcel delivered!' : `${quest.item} → ${targetName}`, 40, 146);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText(phase === 'done' ? 'Press R to ride the valley again.'
    : `${quest.note}  ·  ${Math.round(distance)} m`, 40, 170);

  // Coin / shard / clock strip under the quest card.
  panel(ctx, 18, 196, 452, 46, 14);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = GOLD;
  ctx.fillText(`🪙 ${coins}`, 40, 227);
  ctx.fillStyle = '#ffab5e';
  ctx.fillText(`◆ ${shards}/24 shards`, 150, 227);
  ctx.fillStyle = INK;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(elapsed % 60)).padStart(2, '0');
  ctx.fillText(`⏱ ${mm}:${ss}`, 356, 227);
}

export function drawMinimap(ctx, state, cw) {
  const w = 330, h = 248, x = cw - w - 18, y = 16;
  panel(ctx, x - 8, y - 8, w + 16, h + 44, 18);
  ctx.fillStyle = GOLD;
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🗺  VALE MAP', x + 4, y + 20);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('M = full map', x + 150, y + 20);
  drawMapCanvas(ctx, state, x, y + 30, w, h - 30, true);
}

function drawMapCanvas(ctx, state, x, y, w, h, compact) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const mx = (wx) => x + wx * sx, my = (wy) => y + wy * sy;
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.clip();
  ctx.fillStyle = '#79a95c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(27,77,62,0.5)';
  ctx.beginPath(); ctx.ellipse(mx(640), my(560), 560 * sx, 430 * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(238,201,80,0.55)';
  ctx.beginPath(); ctx.ellipse(mx(2480), my(1640), 560 * sx, 420 * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#48cae4';
  ctx.beginPath(); ctx.ellipse(mx(2280), my(640), 330 * sx, 200 * sy, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1d7a8c';
  ctx.fillRect(x, my(WORLD.seaY), w, h - (WORLD.seaY * sy));
  ctx.strokeStyle = '#48cae4';
  ctx.lineWidth = Math.max(3, 60 * sx);
  ctx.lineCap = 'round';
  pathOf(ctx, RIVER.map(([px, py]) => [mx(px), my(py)]));
  ctx.stroke();
  ctx.strokeStyle = '#e6cf9a';
  ctx.lineWidth = Math.max(2.5, 44 * sx);
  for (const road of ROADS) {
    pathOf(ctx, road.map(([px, py]) => [mx(px), my(py)]));
    ctx.stroke();
  }
  // Volcano triangle.
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.moveTo(mx(1320), my(600)); ctx.lineTo(mx(1650), my(230)); ctx.lineTo(mx(1980), my(600));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff6d00';
  ctx.beginPath(); ctx.ellipse(mx(1650), my(262), 60 * sx + 3, 14 * sy + 2, 0, 0, Math.PI * 2); ctx.fill();

  // The gold route to the quest target.
  if (state.route && state.route.length > 1) {
    ctx.strokeStyle = '#5d3a00';
    ctx.lineWidth = compact ? 5 : 8;
    pathOf(ctx, state.route.map(([px, py]) => [mx(px), my(py)]));
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = compact ? 3.4 : 5.5;
    ctx.setLineDash([2, compact ? 9 : 14]);
    ctx.lineDashOffset = -state.t * 40;
    pathOf(ctx, state.route.map(([px, py]) => [mx(px), my(py)]));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const l of LANDMARKS) {
    ctx.fillStyle = l.color;
    ctx.strokeStyle = '#14342b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx(l.x), my(l.y), compact ? 6 : 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!compact) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(10,25,20,0.85)';
      ctx.lineWidth = 4;
      ctx.font = '800 21px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label = `${l.icon} ${l.name}`;
      const lx = Math.max(x + 118, Math.min(x + w - 118, mx(l.x)));
      ctx.strokeText(label, lx, my(l.y) - 18);
      ctx.fillText(label, lx, my(l.y) - 18);
    }
  }

  // Quest target star and the player arrow.
  if (state.target) {
    const tx = mx(state.target.x), ty = my(state.target.y);
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(state.t * 3) * 0.15;
      const r = (i % 2 ? 8 : 17) * (compact ? 0.8 : 1.25);
      const px = tx + Math.cos(a) * r, py = ty + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  const px = mx(state.player.x), py = my(state.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.player.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c1121f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, compact ? -11 : -16);
  ctx.lineTo(compact ? 8 : 11, compact ? 9 : 13);
  ctx.lineTo(0, compact ? 4 : 6);
  ctx.lineTo(compact ? -8 : -11, compact ? 9 : 13);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
}

export function drawFullMap(ctx, state, cw, ch) {
  ctx.fillStyle = 'rgba(10,24,20,0.72)';
  ctx.fillRect(0, 0, cw, ch);
  const w = Math.min(cw - 160, (ch - 190) * (WORLD.w / WORLD.h));
  const h = w * (WORLD.h / WORLD.w);
  const x = (cw - w) / 2, y = (ch - h) / 2 + 26;
  panel(ctx, x - 18, y - 74, w + 36, h + 104, 22);
  ctx.fillStyle = GOLD;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🗺  MAP OF EMBERFALL VALE', cw / 2, y - 28);
  drawMapCanvas(ctx, state, x, y, w, h, false);
  ctx.fillStyle = INK;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Gold dotted line = your route · ★ = quest target · white arrow = you · M closes', cw / 2, y + h + 34);
}

export function drawStatusBars(ctx, state, ch) {
  const x = 18, y = ch - 118;
  panel(ctx, x, y, 330, 100, 16);
  ctx.textAlign = 'left';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = INK;
  const mode = state.mode === 'cart' ? '🚗 Driving the steam-cart'
    : state.mode === 'skiff' ? '⛵ Sailing the skiff' : '🥾 On foot — Wren the courier';
  ctx.fillText(mode, x + 18, y + 32);
  bar(ctx, x + 18, y + 46, 294, 15, state.stamina, '#06d6a0', 'Stamina');
  bar(ctx, x + 18, y + 72, 294, 15, state.speedRatio, '#ffb703', 'Speed');
}

function bar(ctx, x, y, w, h, ratio, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, ratio)) * w;
  if (fw > 4) { roundRect(ctx, x, y, fw, h, h / 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(label, x + 8, y + h - 3.5);
}

export function drawPromptAndControls(ctx, state, cw, ch) {
  if (state.prompt) {
    ctx.font = '900 25px system-ui, sans-serif';
    const w = ctx.measureText(state.prompt).width + 56;
    panel(ctx, cw / 2 - w / 2, ch - 118, w, 58, 29);
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, cw / 2, ch - 80);
  }
  panel(ctx, cw - 392, ch - 118, 374, 100, 16);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 17.5px system-ui, sans-serif';
  ctx.fillText('WASD move · Shift sprint · Space hop', cw - 372, ch - 84);
  ctx.fillText('E drive / sail / step out · M map', cw - 372, ch - 56);
  ctx.fillText('Click = waypoint · wheel zoom · P pause', cw - 372, ch - 28);
}

export function drawToast(ctx, toast, cw) {
  if (!toast) return;
  ctx.font = '900 30px system-ui, sans-serif';
  const w = ctx.measureText(toast).width + 64;
  panel(ctx, cw / 2 - w / 2, 118, w, 64, 32);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.fillText(toast, cw / 2, 160);
}

export function drawPausedOrWon(ctx, state, cw, ch) {
  if (!state.paused && state.phase !== 'done') return;
  ctx.fillStyle = 'rgba(10,24,20,0.62)';
  ctx.fillRect(0, 0, cw, ch);
  panel(ctx, cw / 2 - 340, ch / 2 - 170, 680, 340, 26);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(state.phase === 'done' ? '🏆 VALE DELIVERED!' : '⏸ PAUSED', cw / 2, ch / 2 - 78);
  ctx.fillStyle = INK;
  ctx.font = '700 23px system-ui, sans-serif';
  if (state.phase === 'done') {
    const mm = Math.floor(state.elapsed / 60), ss = Math.floor(state.elapsed % 60);
    ctx.fillText(`All 6 parcels delivered in ${mm}m ${ss}s`, cw / 2, ch / 2 - 24);
    ctx.fillText(`🪙 ${state.coins} coins · ◆ ${state.shards}/24 ember shards`, cw / 2, ch / 2 + 18);
    ctx.fillText('The lighthouse keeper reads the star chart tonight.', cw / 2, ch / 2 + 62);
    ctx.fillStyle = GOLD;
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillText('Press R to ride Emberfall Vale again', cw / 2, ch / 2 + 122);
  } else {
    ctx.fillText('Press P to keep riding', cw / 2, ch / 2 + 6);
  }
}
