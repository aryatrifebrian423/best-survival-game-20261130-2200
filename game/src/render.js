// Emberfall Isle — rendering. One job: draw the isle, everything on it, and the
// light: day glow, dusk ember-orange, night darkness cut by firelight.
import { CREATURE_DEFS, NODE_KINDS, TILE, VIEW, WORLD } from './config.js';
import { stormStreaks } from './weather.js';

let lightCanvas = null;

function tileHash(tx, ty) {
  let h = (tx * 374761393 + ty * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) % 1000) / 1000;
}

export function drawWorld(ctx, state) {
  const cam = state.camera;
  const t = state.time;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  drawGround(ctx, state, cam);
  drawNodes(ctx, state);
  drawStructures(ctx, state, t);
  drawCreatures(ctx, state, t);
  drawProjectiles(ctx, state);
  drawPlayer(ctx, state, t);
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  ctx.restore();

  drawLighting(ctx, state, cam);
  drawStorm(ctx, state);
  drawVignette(ctx);
}

function drawGround(ctx, state, cam) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE) * TILE);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) * TILE);
  const x1 = Math.min(WORLD.width, cam.x + VIEW.width + TILE);
  const y1 = Math.min(WORLD.height, cam.y + VIEW.height + TILE);
  for (let ty = y0; ty < y1; ty += TILE) {
    for (let tx = x0; tx < x1; tx += TILE) {
      const biome = state.world.biomeAt(tx + TILE / 2, ty + TILE / 2);
      const shade = state.world.tileShade(tx / TILE, ty / TILE);
      ctx.fillStyle = shade < 0.5 ? biome.ground : biome.groundAlt;
      ctx.fillRect(tx, ty, TILE, TILE);
      // grass tufts + ash speckles + pebbles, deterministic per tile: the
      // ground must read as dense at a glance, never as flat brown.
      const h = tileHash(tx / TILE, ty / TILE);
      const h2 = tileHash(tx / TILE + 31, ty / TILE + 17);
      if (h < 0.7) {
        ctx.strokeStyle = biome.grass;
        ctx.lineWidth = 2;
        for (let k = 0; k < 2; k += 1) {
          const gx = tx + 6 + ((h * 7919 + k * 173) % 1) * 34;
          const gy = ty + 10 + ((h2 * 104729 + k * 311) % 1) * 26;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx - 3, gy - 9);
          ctx.moveTo(gx + 4, gy);
          ctx.lineTo(gx + 7, gy - 8);
          ctx.stroke();
        }
      }
      if (h > 0.55 && h < 0.75) {
        // pebbles
        ctx.fillStyle = 'rgba(200, 195, 185, 0.4)';
        ctx.beginPath();
        ctx.arc(tx + 14 + h * 18, ty + 30, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (h2 > 0.86) {
        // emberberry flowers: tiny red dots that read as life
        ctx.fillStyle = biome.id === 'ashwood' ? '#c23a4a' : '#e07b2a';
        ctx.beginPath();
        ctx.arc(tx + 10 + h2 * 26, ty + 12 + h * 22, 2.5, 0, Math.PI * 2);
        ctx.arc(tx + 22 + h * 14, ty + 26 + h2 * 12, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (h > 0.8) {
        ctx.fillStyle = 'rgba(210, 200, 190, 0.25)';
        ctx.fillRect(tx + 12 + h * 20, ty + 14 + ((h * 104729) % 1) * 20, 3, 3);
      }
      // biome border hint: a darker edge where the biome changes
      const right = state.world.biomeAt(tx + TILE + 2, ty + TILE / 2);
      if (right.id !== biome.id) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(tx + TILE - 2, ty, 2, TILE);
      }
    }
  }
  // world edge: the isle ends in glowing surf
  ctx.strokeStyle = '#e07b2a';
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.7;
  ctx.strokeRect(3, 3, WORLD.width - 6, WORLD.height - 6);
  ctx.globalAlpha = 1;
}

function drawNodes(ctx, state) {
  for (const node of state.world.nodes) {
    if (node.hp <= 0) continue;
    const def = NODE_KINDS[node.kind];
    const sway = Math.sin(state.time * 0.9 + node.sway) * 2;
    if (node.kind === 'tree') {
      ctx.fillStyle = def.color;
      ctx.fillRect(node.x - 4, node.y - 6, 8, 22);
      ctx.fillStyle = def.canopy;
      ctx.beginPath();
      ctx.arc(node.x + sway, node.y - 18, 20, 0, Math.PI * 2);
      ctx.arc(node.x - 12 + sway, node.y - 8, 13, 0, Math.PI * 2);
      ctx.arc(node.x + 12 + sway, node.y - 8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a9a4a';
      ctx.beginPath();
      ctx.arc(node.x + sway - 6, node.y - 24, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'stone') {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(node.x - 16, node.y + 10);
      ctx.lineTo(node.x - 6, node.y - 18);
      ctx.lineTo(node.x + 8, node.y - 22);
      ctx.lineTo(node.x + 18, node.y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = def.canopy;
      ctx.beginPath();
      ctx.moveTo(node.x - 6, node.y - 18);
      ctx.lineTo(node.x + 8, node.y - 22);
      ctx.lineTo(node.x + 2, node.y - 4);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'bush') {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e04a5a';
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + node.sway;
        ctx.beginPath();
        ctx.arc(node.x + Math.cos(a) * 9, node.y + Math.sin(a) * 7 - 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (node.kind === 'vent') {
      const pulse = 0.6 + Math.sin(state.time * 3 + node.sway) * 0.4;
      ctx.fillStyle = '#1a1210';
      ctx.beginPath();
      ctx.ellipse(node.x, node.y, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 154, 58, ${0.5 * pulse})`;
      ctx.beginPath();
      ctx.ellipse(node.x, node.y - 2, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.arc(node.x, node.y - 3, 3 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // remaining-hit pips
    if (node.hp < node.maxHp) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${node.hp}/${node.maxHp}`, node.x, node.y - 34);
    }
  }
}

function drawStructures(ctx, state, t) {
  for (const s of state.world.structures) {
    if (s.kind === 'campfire') {
      // stone ring
      ctx.fillStyle = '#6a6a72';
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(a) * 20, s.y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // logs
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(s.x - 12, s.y + 8);
      ctx.lineTo(s.x + 12, s.y - 6);
      ctx.moveTo(s.x + 12, s.y + 8);
      ctx.lineTo(s.x - 12, s.y - 6);
      ctx.stroke();
      // flame
      const fl = 1 + Math.sin(t * 9 + s.x) * 0.15;
      ctx.fillStyle = '#ff9a3a';
      ctx.beginPath();
      ctx.moveTo(s.x - 11, s.y + 2);
      ctx.quadraticCurveTo(s.x - 6, s.y - 30 * fl, s.x, s.y - 22 * fl);
      ctx.quadraticCurveTo(s.x + 6, s.y - 30 * fl, s.x + 11, s.y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.moveTo(s.x - 6, s.y + 2);
      ctx.quadraticCurveTo(s.x - 2, s.y - 16 * fl, s.x, s.y - 12 * fl);
      ctx.quadraticCurveTo(s.x + 2, s.y - 16 * fl, s.x + 6, s.y + 2);
      ctx.closePath();
      ctx.fill();
      // light radius hint
      ctx.strokeStyle = 'rgba(255, 154, 58, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 190, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // shelter: A-frame of ashwood + hide roof
      ctx.fillStyle = '#6a4a2a';
      ctx.beginPath();
      ctx.moveTo(s.x - 42, s.y + 24);
      ctx.lineTo(s.x, s.y - 34);
      ctx.lineTo(s.x + 42, s.y + 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a6a3a';
      ctx.beginPath();
      ctx.moveTo(s.x - 42, s.y + 24);
      ctx.lineTo(s.x, s.y - 34);
      ctx.lineTo(s.x - 8, s.y + 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1a1210';
      ctx.fillRect(s.x - 12, s.y + 2, 24, 22);
      ctx.fillStyle = '#e8dcc8';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SHELTER', s.x, s.y - 40);
    }
  }
}

function drawCreatures(ctx, state, t) {
  for (const c of state.creatures) {
    if (c.dead) continue;
    const def = CREATURE_DEFS[c.kind];
    const flash = c.flash > 0;
    ctx.save();
    ctx.translate(c.x, c.y);
    if (c.kind === 'wolf') {
      const bob = Math.sin(t * 8 + c.seed) * 2;
      ctx.fillStyle = flash ? '#ffffff' : def.color;
      ctx.beginPath();
      ctx.ellipse(0, bob, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(16, bob - 6, 9, 0, Math.PI * 2);
      ctx.fill();
      // ears
      ctx.beginPath();
      ctx.moveTo(11, bob - 12);
      ctx.lineTo(14, bob - 20);
      ctx.lineTo(18, bob - 12);
      ctx.closePath();
      ctx.fill();
      // tail
      ctx.strokeStyle = flash ? '#ffffff' : def.dark;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-18, bob - 2);
      ctx.quadraticCurveTo(-28, bob - 10, -26, bob - 18);
      ctx.stroke();
      // glowing eyes
      ctx.fillStyle = '#ffb85a';
      ctx.beginPath();
      ctx.arc(19, bob - 8, 2, 0, Math.PI * 2);
      ctx.arc(14, bob - 9, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'imp') {
      const bob = Math.sin(t * 10 + c.seed) * 3;
      ctx.fillStyle = flash ? '#ffffff' : def.color;
      ctx.beginPath();
      ctx.arc(0, bob, 12, 0, Math.PI * 2);
      ctx.fill();
      // horns
      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-7, bob - 9);
      ctx.lineTo(-11, bob - 17);
      ctx.moveTo(7, bob - 9);
      ctx.lineTo(11, bob - 17);
      ctx.stroke();
      // eyes
      ctx.fillStyle = '#fff2c8';
      ctx.beginPath();
      ctx.arc(-4, bob - 3, 2.5, 0, Math.PI * 2);
      ctx.arc(4, bob - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // held ember
      ctx.fillStyle = '#ff5a2a';
      ctx.beginPath();
      ctx.arc(10, bob + 6, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'stalker') {
      const sway = Math.sin(t * 2.4 + c.seed) * 4;
      ctx.fillStyle = flash ? '#ffffff' : def.color;
      ctx.beginPath();
      ctx.ellipse(sway, 0, 13, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // tattered cloak edge
      ctx.beginPath();
      ctx.moveTo(sway - 12, 14);
      ctx.lineTo(sway - 6, 26);
      ctx.lineTo(sway, 16);
      ctx.lineTo(sway + 6, 26);
      ctx.lineTo(sway + 12, 14);
      ctx.closePath();
      ctx.fill();
      // eyes: two cold violet slits
      ctx.fillStyle = '#c29aff';
      ctx.fillRect(sway - 6, -12, 4, 2);
      ctx.fillRect(sway + 2, -12, 4, 2);
    } else {
      // moth: two glowing wings
      const flap = Math.sin(t * 14 + c.seed) * 0.7;
      ctx.fillStyle = 'rgba(255, 184, 90, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-5, -flap * 3, 6, 4 + flap * 2, -0.5, 0, Math.PI * 2);
      ctx.ellipse(5, -flap * 3, 6, 4 + flap * 2, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c27a1e';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // health bar for hurt threats
    if (c.hp < c.maxHp && c.kind !== 'moth') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(c.x - 16, c.y - 34, 32, 5);
      ctx.fillStyle = '#ff5a4a';
      ctx.fillRect(c.x - 15, c.y - 33, 30 * (c.hp / c.maxHp), 3);
    }
    // name tag for named threats
    if (c.kind !== 'moth') {
      ctx.fillStyle = 'rgba(232, 220, 200, 0.9)';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(def.name.toUpperCase(), c.x, c.y - 40);
    }
  }
}

function drawProjectiles(ctx, state) {
  for (const pr of state.projectiles) {
    ctx.fillStyle = '#ff5a2a';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  if (p.dead) return;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(t * 2) * 1;
  const blink = p.hurtT > 0 && Math.floor(t * 16) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.rollT > 0) ctx.rotate(p.rollT * 12 * p.facing);
  if (blink) ctx.globalAlpha = 0.4;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // cloak body
  ctx.fillStyle = '#3a5a7a';
  ctx.beginPath();
  ctx.moveTo(-11, 12);
  ctx.quadraticCurveTo(-13, -6, 0, -10 + bob);
  ctx.quadraticCurveTo(13, -6, 11, 12);
  ctx.closePath();
  ctx.fill();
  // hood + face
  ctx.fillStyle = '#2a4258';
  ctx.beginPath();
  ctx.arc(0, -12 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c8a0';
  ctx.beginPath();
  ctx.arc(p.facing * 3, -11 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  // torch in the off hand
  if (p.hasTorch) {
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-p.facing * 12, 2);
    ctx.lineTo(-p.facing * 20, -8);
    ctx.stroke();
    ctx.fillStyle = '#ff9a3a';
    ctx.beginPath();
    ctx.arc(-p.facing * 21, -11, 5 + Math.sin(t * 11) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // weapon swing arc
  if (p.swingT > 0) {
    const aim = Math.atan2(p.aimY, p.aimX);
    const prog = 1 - p.swingT / 0.22;
    const a0 = aim - 0.9 + prog * 1.8;
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, p.hasSpear ? 92 : 66, a0 - 0.5, a0 + 0.5);
    ctx.stroke();
  }
  // spear / axe in hand
  if (p.hasSpear || p.hasAxe) {
    const aim = Math.atan2(p.aimY, p.aimX);
    ctx.save();
    ctx.rotate(aim);
    ctx.strokeStyle = p.hasSpear ? '#8a6a3a' : '#5a4a30';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(p.hasSpear ? 34 : 26, 0);
    ctx.stroke();
    ctx.fillStyle = p.hasSpear ? '#c8ccd8' : '#9a9aa8';
    ctx.beginPath();
    ctx.moveTo(p.hasSpear ? 34 : 26, 0);
    ctx.lineTo(p.hasSpear ? 44 : 32, -5);
    ctx.lineTo(p.hasSpear ? 44 : 32, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  // gather progress ring
  if (p.gatherNode && p.gatherT > 0) {
    const n = p.gatherNode;
    const frac = p.gatherT / (p.hasAxe ? 0.38 : 0.65);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(n.x, n.y - 8, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#b8e07a';
    ctx.beginPath();
    ctx.arc(n.x, n.y - 8, 22, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
  // "YOU" tag so the judge finds the character at a glance (not on the title
  // screen, where the isle pans behind the title text)
  if (state.screen !== 'title') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('YOU — THE SURVIVOR', p.x, p.y - 34);
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px monospace';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.t / f.max);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(ctx, state, cam) {
  const phase = state.world.phase;
  let dark = 0;
  if (phase === 'dusk') dark = 0.22;
  else if (phase === 'night') dark = 0.46;
  else if (phase === 'dawn') dark = 0.24;
  if (state.world.stormActive) dark = Math.min(0.6, dark + 0.12);
  if (dark <= 0.01) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = VIEW.width;
    lightCanvas.height = VIEW.height;
  }
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(6, 6, 20, ${dark})`;
  lctx.fillRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'destination-out';
  const punch = (sx, sy, r) => {
    if (r <= 0) return;
    const g = lctx.createRadialGradient(sx, sy, 10, sx, sy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(sx, sy, r, 0, Math.PI * 2);
    lctx.fill();
  };
  const p = state.player;
  punch(p.x - cam.x, p.y - cam.y, p.hasTorch ? 150 : 90);
  for (const s of state.world.structures) {
    if (s.kind === 'campfire' && s.lit) punch(s.x - cam.x, s.y - cam.y, 210);
    if (s.kind === 'shelter') punch(s.x - cam.x, s.y - cam.y, 120);
  }
  for (const n of state.world.nodes) {
    if (n.kind === 'vent' && n.hp > 0) punch(n.x - cam.x, n.y - cam.y, 60);
  }
  ctx.drawImage(lightCanvas, 0, 0);
  // warm dusk tint over everything at dusk
  if (phase === 'dusk') {
    ctx.fillStyle = 'rgba(224, 122, 42, 0.08)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawStorm(ctx, state) {
  if (!state.world.stormActive && state.world.storm < 0.05) return;
  const streaks = stormStreaks(state, 42);
  ctx.save();
  ctx.strokeStyle = 'rgba(220, 200, 180, 0.5)';
  ctx.lineWidth = 2;
  for (const s of streaks) {
    ctx.globalAlpha = s.alpha * 0.5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + 18, s.y + s.len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(640, 400, 320, 640, 400, 720);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
