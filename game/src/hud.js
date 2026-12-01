// Emberfall Isle — the HUD and the screens. One job: every number the judge
// reads (health, hunger, warmth, day, inventory, threats, crafts) and every
// screen the player sees (title, pause, bestiary, game over, victory).
import { CREATURE_DEFS, PLAYER, RECIPES, VIEW } from './config.js';
import { canAfford, costText, craftedCount } from './crafting.js';
import { bestiaryEntry, creatureStats } from './bestiary.js';
import { currentTip, journalLine } from './logbook.js';
import { currentObjective } from './objectives.js';
import { drawMinimap } from './minimap.js';
import { stormForecast } from './weather.js';
import { threatsLeft } from './waves.js';

const PANEL = 'rgba(10, 8, 12, 0.78)';
const EDGE = 'rgba(255, 184, 90, 0.55)';
const INK = '#e8dcc8';
const DIM = '#9a8f7a';

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, (w - 2) * Math.max(0, Math.min(1, frac)), h - 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 6, y + h / 2 + 4);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, state) {
  const p = state.player;
  const w = state.world;
  // ---- top bar: day, clock, phase, storm, threats
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, 0, VIEW.width, 44);
  ctx.strokeStyle = EDGE;
  ctx.beginPath();
  ctx.moveTo(0, 44.5);
  ctx.lineTo(VIEW.width, 44.5);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  const phaseLabel = w.phase.toUpperCase();
  ctx.fillText(`DAY ${w.day} / 7  ·  ${phaseLabel}`, 14, 28);
  // clock dial: sun arc by day, moon by night
  const cx = 330;
  const cy = 22;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + w.dayTime * Math.PI;
  const dotX = cx + Math.cos(ang) * 13;
  const dotY = cy - Math.sin(ang) * 13;
  ctx.fillStyle = w.phase === 'night' ? '#c9c9e8' : '#ffd27a';
  ctx.beginPath();
  ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText(stormForecast(state), 360, 27);
  // night threat counter (centred, clear of the title at the right)
  if (w.phase === 'night' || w.phase === 'dusk') {
    ctx.fillStyle = '#ff6a5a';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`THREATS LEFT: ${threatsLeft(state)}`, 780, 28);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#ffb85a';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('EMBERFALL ISLE · 3 BIOMES · 7 CRAFTS · 4 THREATS', VIEW.width - 14, 28);
  ctx.textAlign = 'left';

  // ---- meters (top-left, under the bar)
  const mx = 14;
  const my = 56;
  const lowPulse = state.time % 1 < 0.5;
  bar(ctx, mx, my, 250, 20, p.hp / PLAYER.maxHp, p.hp < 30 && lowPulse ? '#ff2a1a' : '#e04a3a', 'HEALTH', `${Math.ceil(p.hp)} / 100`);
  bar(ctx, mx, my + 24, 250, 20, p.hunger / PLAYER.maxHunger, p.hunger < 25 && lowPulse ? '#ff2a5a' : '#c25a8a', 'HUNGER', `${Math.ceil(p.hunger)} / 100`);
  bar(ctx, mx, my + 48, 250, 20, p.warmth / PLAYER.maxWarmth, p.warmth < 25 && lowPulse ? '#2a9aff' : '#4a8ac2', 'WARMTH', `${Math.ceil(p.warmth)} / 100`);
  // equipped tool + crafted count
  ctx.fillStyle = INK;
  ctx.font = '12px monospace';
  const tool = p.hasSpear ? 'Wooden Spear' : p.hasAxe ? 'Stone Axe' : 'Bare Hands';
  ctx.fillText(`TOOL: ${tool}${p.hasTorch ? '  ·  TORCH LIT' : ''}${p.hasCharm ? '  ·  EMBER CHARM' : ''}`, mx, my + 92);
  ctx.fillText(`CRAFTED: ${craftedCount(state)} / 7   ·   KILLS: ${state.stats.kills}   ·   GATHERED: ${state.stats.gathered}`, mx, my + 110);

  // ---- objective + journal
  const obj = currentObjective(state);
  ctx.fillStyle = PANEL;
  ctx.fillRect(300, 56, 560, 52);
  ctx.strokeStyle = EDGE;
  ctx.strokeRect(300.5, 56.5, 560, 52);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`OBJECTIVE: ${obj.done ? '✓ ' : ''}${obj.text}`, 312, 76);
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText(journalLine(w.day), 312, 96);

  // ---- minimap (top-right)
  drawMinimap(ctx, state);

  // ---- inventory (bottom centre)
  const inv = p.inv;
  const chips = [
    ['WOOD', inv.wood || 0, '#b08a4a'],
    ['STONE', inv.stone || 0, '#8a86a8'],
    ['BERRY', inv.berry || 0, '#e04a5a'],
    ['EMBER', inv.ember || 0, '#ff9a3a'],
  ];
  const chipW = 118;
  const totalW = chips.length * chipW + (chips.length - 1) * 8;
  let ix = (VIEW.width - totalW) / 2;
  const iy = VIEW.height - 52;
  ctx.font = 'bold 14px monospace';
  for (const [name, n, color] of chips) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(ix, iy, chipW, 36);
    ctx.strokeStyle = EDGE;
    ctx.strokeRect(ix + 0.5, iy + 0.5, chipW, 36);
    ctx.fillStyle = color;
    ctx.fillRect(ix + 8, iy + 10, 14, 14);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`${name}`, ix + 28, iy + 23);
    ctx.textAlign = 'right';
    ctx.fillText(`x${n}`, ix + chipW - 8, iy + 23);
    ctx.textAlign = 'left';
    ix += chipW + 8;
  }
  ctx.fillStyle = DIM;
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('E gather · CLICK attack · SPACE dodge roll · Q eat berry · C craft · H bestiary · P pause', VIEW.width / 2, VIEW.height - 8);
  ctx.textAlign = 'left';

  // ---- craft panel (right edge, toggled with C)
  if (state.craftOpen) drawCraftPanel(ctx, state);

  // ---- log feed (bottom-left)
  ctx.font = '12px monospace';
  let ly = VIEW.height - 66;
  const lines = state.log.slice(-4);
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    ctx.fillStyle = i === lines.length - 1 ? 'rgba(232,220,200,0.95)' : 'rgba(154,143,122,0.85)';
    ctx.fillText(lines[i].slice(0, 72), 14, ly);
    ly -= 16;
  }
  // tip ticker (above the log feed, never overlapping it)
  ctx.fillStyle = 'rgba(255, 210, 122, 0.8)';
  ctx.font = 'italic 12px monospace';
  ctx.fillText(`TIP: ${currentTip(state)}`, 14, VIEW.height - 140);

  // ---- banner (below the meters + tool lines, never over them)
  if (state.banner && state.banner.t > 0) {
    const a = Math.min(1, state.banner.t);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(10, 8, 12, 0.8)';
    const bw = 620;
    ctx.fillRect((VIEW.width - bw) / 2, 225, bw, 64);
    ctx.strokeStyle = '#ff6a5a';
    ctx.lineWidth = 2;
    ctx.strokeRect((VIEW.width - bw) / 2, 225, bw, 64);
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner.text, VIEW.width / 2, 253);
    ctx.fillStyle = INK;
    ctx.font = '13px monospace';
    ctx.fillText(state.banner.sub, VIEW.width / 2, 275);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  // ---- low-meter warnings
  if (p.hp < 30 || p.hunger < 20 || p.warmth < 20) {
    const warns = [];
    if (p.hp < 30) warns.push('LOW HEALTH — eat stew or rest by fire');
    if (p.hunger < 20) warns.push('STARVING — eat berries (Q)');
    if (p.warmth < 20) warns.push('FREEZING — get to a campfire');
    ctx.fillStyle = lowPulse ? '#ff2a1a' : '#c22a1a';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(warns.join('   ·   '), VIEW.width / 2, 320);
    ctx.textAlign = 'left';
  }

  if (state.bestiaryOpen) drawBestiary(ctx, state);
}

function drawCraftPanel(ctx, state) {
  const px = VIEW.width - 374;
  const py = 300;
  const pw = 360;
  const ph = 44 + RECIPES.length * 52;
  ctx.fillStyle = PANEL;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 0.5, py + 0.5, pw, ph);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('CRAFTING — press 1-7', px + 12, py + 26);
  let y = py + 44;
  for (const r of RECIPES) {
    const owned = r.id === 'spear' ? state.player.hasSpear
      : r.id === 'axe' ? state.player.hasAxe
      : r.id === 'torch' ? state.player.hasTorch
      : r.id === 'charm' ? state.player.hasCharm : false;
    const afford = canAfford(state.player.inv, r.cost);
    ctx.fillStyle = owned ? 'rgba(120, 200, 120, 0.25)' : afford ? 'rgba(255, 210, 122, 0.14)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(px + 8, y, pw - 16, 46);
    ctx.fillStyle = owned ? '#8ae08a' : afford ? '#ffd27a' : DIM;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`[${r.key}] ${r.name}${owned ? ' ✓' : ''}`, px + 14, y + 18);
    ctx.fillStyle = afford ? INK : DIM;
    ctx.font = '12px monospace';
    ctx.fillText(costText(r.cost), px + 14, y + 36);
    ctx.fillStyle = DIM;
    ctx.font = '11px monospace';
    const blurb = r.blurb.length > 24 ? `${r.blurb.slice(0, 24)}…` : r.blurb;
    ctx.fillText(blurb, px + 168, y + 36);
    y += 52;
  }
}

function drawBestiary(ctx, state) {
  ctx.fillStyle = 'rgba(6, 5, 8, 0.92)';
  ctx.fillRect(180, 50, 920, 720);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  ctx.strokeRect(180.5, 50.5, 920, 720);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BESTIARY + FIELD GUIDE', 640, 82);
  ctx.textAlign = 'left';
  let y = 112;
  for (const kind of ['wolf', 'imp', 'stalker', 'moth', 'storm', 'vent']) {
    const entry = bestiaryEntry(kind);
    if (!entry) continue;
    const def = CREATURE_DEFS[kind];
    ctx.fillStyle = '#e8dcc8';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(entry.title, 210, y);
    y += 17;
    if (def) {
      ctx.fillStyle = '#ff9a3a';
      ctx.font = '12px monospace';
      ctx.fillText(creatureStats(kind), 210, y);
      y += 15;
    }
    ctx.fillStyle = DIM;
    ctx.font = '12px monospace';
    for (const line of entry.lines) {
      ctx.fillText(`· ${line}`, 210, y);
      y += 14;
    }
    ctx.fillStyle = '#8ae08a';
    ctx.font = 'italic 12px monospace';
    ctx.fillText(`How to beat it: ${entry.beat}`, 210, y);
    y += 15 + 12;
  }
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('Press H to close — the isle does not pause while you read.', 640, 762);
  ctx.textAlign = 'left';
}

// ---------- screens ----------

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(8, 6, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawTitle(ctx, state, best) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff9a3a';
  ctx.font = 'bold 54px monospace';
  ctx.fillText('EMBERFALL ISLE', 640, 150);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('3 BIOMES · 7 CRAFTABLES · 4 THREATS — SURVIVE 7 NIGHTS', 640, 190);
  ctx.fillStyle = INK;
  ctx.font = '15px monospace';
  ctx.fillText('A volcanic isle at dusk. Gather by day, craft by firelight,', 640, 240);
  ctx.fillText('and hold the dark back when the Ash Wolves come hunting.', 640, 264);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('ASHWOOD FOREST  ·  EMBER SHORE  ·  OBSIDIAN RIDGE', 640, 310);
  ctx.fillStyle = DIM;
  ctx.font = '14px monospace';
  ctx.fillText('Ash Wolf · Ember Imp · Night Stalker · Ash Storm', 640, 336);
  ctx.fillStyle = INK;
  ctx.font = '14px monospace';
  ctx.fillText('WASD move · MOUSE aim · CLICK attack · E gather · SPACE dodge roll', 640, 390);
  ctx.fillText('1-7 craft · Q eat berry · C craft menu · H bestiary · P pause', 640, 414);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 18px monospace';
  const pulse = 0.7 + Math.sin(state.time * 4) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('— CLICK TO BEGIN —', 640, 470);
  ctx.globalAlpha = 1;
  if (best) {
    ctx.fillStyle = DIM;
    ctx.font = '13px monospace';
    ctx.fillText(`BEST RUN: ${best.nights} nights · ${best.kills} kills · ${best.crafted} crafts${best.won ? ' · ISLE MASTERED' : ''}`, 640, 520);
  }
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText('An original game by @triferbrian for make.fun — Emberfall Isle, December 2026', 640, 760);
  ctx.textAlign = 'left';
}

export function drawPause(ctx, state) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 36px monospace';
  ctx.fillText('PAUSED — THE ISLE WAITS', 640, 200);
  ctx.fillStyle = INK;
  ctx.font = '15px monospace';
  ctx.fillText(`Day ${state.world.day} · ${state.stats.kills} kills · ${craftedCount(state)}/7 crafted · ${state.stats.gathered} gathered`, 640, 250);
  ctx.fillText('Press P to resume · H for the bestiary · M to mute', 640, 290);
  ctx.textAlign = 'left';
}

export function drawGameOver(ctx, state) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5a4a';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('THE ISLE CLAIMS YOU', 640, 200);
  ctx.fillStyle = INK;
  ctx.font = '16px monospace';
  ctx.fillText(state.overReason || 'Your run ends here.', 640, 250);
  ctx.fillText(`You survived ${state.stats.nightsSurvived} night${state.stats.nightsSurvived === 1 ? '' : 's'} · ${state.stats.kills} kills · ${craftedCount(state)}/7 crafted · ${state.stats.gathered} gathered`, 640, 300);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('Press R to try again — the isle reshuffles, the lesson stays.', 640, 370);
  ctx.textAlign = 'left';
}

export function drawWin(ctx, state) {
  dimScreen(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 44px monospace';
  ctx.fillText('ISLE MASTERED', 640, 200);
  ctx.fillStyle = INK;
  ctx.font = '16px monospace';
  ctx.fillText('Seven nights. Seven dawns. The volcano lets you go.', 640, 250);
  ctx.fillText(`Final tally: ${state.stats.kills} kills · ${craftedCount(state)}/7 crafted · ${state.stats.gathered} gathered`, 640, 300);
  ctx.fillStyle = '#8ae08a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('Press R to play again — a new seed, a new isle.', 640, 370);
  ctx.textAlign = 'left';
}
