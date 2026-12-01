// Emberfall Isle — the minimap. One job: the whole isle at a glance in the
// corner: biomes, the survivor, threats in red, fire and shelter in gold.
import { WORLD } from './config.js';

const MAP_W = 196;
const MAP_H = 147;
const MAP_X = 1280 - MAP_W - 14;
const MAP_Y = 86;

export function drawMinimap(ctx, state) {
  const sx = MAP_W / WORLD.width;
  const sy = MAP_H / WORLD.height;
  ctx.save();
  // panel
  ctx.fillStyle = 'rgba(12, 10, 14, 0.78)';
  ctx.fillRect(MAP_X - 6, MAP_Y - 6, MAP_W + 12, MAP_H + 26);
  ctx.strokeStyle = 'rgba(255, 184, 90, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(MAP_X - 6, MAP_Y - 6, MAP_W + 12, MAP_H + 26);
  ctx.fillStyle = '#ffb85a';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL ISLE', MAP_X, MAP_Y - 10 + 6);
  // biome wash: sample the noise field on a coarse grid
  const step = 8;
  for (let gx = 0; gx < WORLD.width; gx += step * 10) {
    for (let gy = 0; gy < WORLD.height; gy += step * 10) {
      const b = state.world.biomeAt(gx, gy);
      ctx.fillStyle = b.id === 'ashwood' ? '#4d6328' : b.id === 'shore' ? '#8a4a22' : '#3a3448';
      ctx.globalAlpha = 0.85;
      ctx.fillRect(MAP_X + gx * sx, MAP_Y + gy * sy, step * 10 * sx + 1, step * 10 * sy + 1);
    }
  }
  ctx.globalAlpha = 1;
  // resource nodes as faint dots
  ctx.fillStyle = 'rgba(220, 220, 200, 0.35)';
  for (const n of state.world.nodes) {
    if (n.hp <= 0) continue;
    ctx.fillRect(MAP_X + n.x * sx - 1, MAP_Y + n.y * sy - 1, 2, 2);
  }
  // structures in gold
  for (const s of state.world.structures) {
    ctx.fillStyle = s.kind === 'campfire' ? '#ff9a3a' : '#ffd27a';
    ctx.beginPath();
    ctx.arc(MAP_X + s.x * sx, MAP_Y + s.y * sy, s.kind === 'campfire' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // threats in red, moths in pale gold
  for (const c of state.creatures) {
    if (c.dead) continue;
    ctx.fillStyle = c.kind === 'moth' ? 'rgba(255, 184, 90, 0.8)' : '#ff4a3a';
    ctx.beginPath();
    ctx.arc(MAP_X + c.x * sx, MAP_Y + c.y * sy, c.kind === 'stalker' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // the survivor, white with a dark ring
  const p = state.player;
  ctx.fillStyle = '#0c0a0e';
  ctx.beginPath();
  ctx.arc(MAP_X + p.x * sx, MAP_Y + p.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(MAP_X + p.x * sx, MAP_Y + p.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // caption: where you are
  const biome = state.world.biomeAt(p.x, p.y);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(biome.name.toUpperCase(), MAP_X + MAP_W / 2, MAP_Y + MAP_H + 14);
  ctx.restore();
}
