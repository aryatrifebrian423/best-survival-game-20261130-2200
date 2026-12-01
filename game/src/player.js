// Emberfall Isle — the survivor. One job: movement, dodge roll, gathering,
// eating, and the three meters (health / hunger / warmth) that decide survival.
import { NODE_KINDS, PLAYER, WORLD } from './config.js';
import { killCreature } from './creatures.js';

export function createPlayer() {
  return {
    x: WORLD.width / 2, y: WORLD.height / 2 + 40,
    vx: 0, vy: 0, facing: 1, aimX: 1, aimY: 0,
    hp: PLAYER.maxHp, hunger: PLAYER.maxHunger, warmth: PLAYER.maxWarmth,
    inv: { wood: 0, stone: 0, berry: 0, ember: 0 },
    crafted: [], // recipe ids owned (spear/axe/torch/charm persist; campfire/shelter/stew are used)
    hasSpear: false, hasAxe: false, hasTorch: false, hasCharm: false,
    swingT: 0, swingCd: 0, gatherT: 0, gatherNode: null,
    rollT: 0, rollCd: 0, rollX: 0, rollY: 0,
    hurtT: 0, dead: false, walkPhase: 0, moving: false,
  };
}

export function updatePlayer(p, dt, input, state) {
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.rollCd = Math.max(0, p.rollCd - dt);
  p.swingT = Math.max(0, p.swingT - dt);
  if (p.dead) return;

  // aim follows the mouse (screen space -> world space via camera)
  const wx = input.mouseX + state.camera.x;
  const wy = input.mouseY + state.camera.y;
  const dx = wx - p.x;
  const dy = wy - p.y;
  const dl = Math.hypot(dx, dy);
  if (dl > 4) { p.aimX = dx / dl; p.aimY = dy / dl; p.facing = dx >= 0 ? 1 : -1; }

  // dodge roll: Space, brief invulnerability, quick reposition
  if (input.down('Space') && p.rollCd <= 0 && p.rollT <= 0) {
    const mv = input.moveVector();
    const mx = mv.x !== 0 || mv.y !== 0 ? mv.x : p.aimX;
    const my = mv.x !== 0 || mv.y !== 0 ? mv.y : p.aimY;
    const l = Math.hypot(mx, my) || 1;
    p.rollX = mx / l;
    p.rollY = my / l;
    p.rollT = PLAYER.rollTime;
    p.rollCd = PLAYER.rollCooldown;
  }

  let mx = 0;
  let my = 0;
  if (p.rollT > 0) {
    p.rollT -= dt;
    mx = p.rollX * (PLAYER.rollSpeed / PLAYER.speed);
    my = p.rollY * (PLAYER.rollSpeed / PLAYER.speed);
  } else {
    const mv = input.moveVector();
    mx = mv.x;
    my = mv.y;
  }
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) p.walkPhase += dt * 10;
  const speed = PLAYER.speed * (p.rollT > 0 ? 1 : 1);
  p.x = Math.max(24, Math.min(WORLD.width - 24, p.x + mx * speed * dt));
  p.y = Math.max(24, Math.min(WORLD.height - 24, p.y + my * speed * dt));

  // gathering: hold E near a node, or click it
  const node = state.world.nearestNode(p.x, p.y, 56);
  p.gatherNode = node;
  if (node && (input.down('KeyE') || input.mouseDown)) {
    const gatherTime = p.hasAxe ? PLAYER.axeGatherTime : PLAYER.gatherTime;
    p.gatherT += dt;
    if (p.gatherT >= gatherTime) {
      p.gatherT = 0;
      gatherNode(state, node);
    }
  } else {
    p.gatherT = 0;
  }

  // attack: click (or J) swings the spear / fists toward the mouse
  if ((input.consumeClick() || input.down('KeyJ')) && p.swingCd <= 0) {
    p.swingT = 0.22;
    p.swingCd = PLAYER.attackCooldown;
    swing(state);
  }

  // meters: hunger always drains; warmth drains at night / in storms, regens by fire
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt);
  const night = state.world.phase === 'night' || state.world.phase === 'dusk';
  const warm = state.world.warmthAt(p.x, p.y);
  const inShelter = state.world.structures.some((s) => s.kind === 'shelter' && Math.hypot(s.x - p.x, s.y - p.y) < 130);
  let warmthDrain = 0;
  if (night) warmthDrain = PLAYER.warmthNightDrain;
  if (state.world.stormActive) warmthDrain += 2.2;
  if (p.hasTorch) warmthDrain *= 0.5;
  if (warm > 0) warmthDrain = 0;
  if (warmthDrain > 0) p.warmth = Math.max(0, p.warmth - warmthDrain * dt);
  else p.warmth = Math.min(PLAYER.maxWarmth, p.warmth + PLAYER.warmthDayRegen * dt);
  if (inShelter && warm > 0) p.warmth = Math.min(PLAYER.maxWarmth, p.warmth + 6 * dt);

  // healing by a lit campfire inside a shelter; starving / freezing hurts
  if (inShelter && warm > 0.5 && p.hp < PLAYER.maxHp) {
    p.hp = Math.min(PLAYER.maxHp, p.hp + PLAYER.healNearShelter * dt);
  }
  if (p.hunger <= 0) p.hp -= PLAYER.starveDamage * dt;
  if (p.warmth <= 0) p.hp -= PLAYER.freezeDamage * dt;
  if (p.hp <= 0) {
    p.hp = 0;
    p.dead = true;
    state.over = true;
    state.overReason = p.hunger <= 0
      ? 'Starved on the isle — hunger reached zero.'
      : 'Froze in the ash-night — warmth reached zero.';
    if (state.sfx) state.sfx.lose();
  }
}

function gatherNode(state, node) {
  const def = NODE_KINDS[node.kind];
  node.hp -= 1;
  for (const [res, n] of Object.entries(def.yields)) {
    state.player.inv[res] = (state.player.inv[res] || 0) + n;
    state.gathered[res] = (state.gathered[res] || 0) + n;
    state.stats.gathered += n;
    state.floats.push({ x: node.x, y: node.y - 24, text: `+${n} ${res.toUpperCase()}`, color: '#b8e07a', t: 1.0, max: 1.0 });
  }
  if (state.sfx) state.sfx.chop();
  // leaf / chip burst
  for (let i = 0; i < 6; i += 1) {
    const a = state.rng() * Math.PI * 2;
    state.particles.push({
      x: node.x, y: node.y - 10, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 30,
      life: 0.5, max: 0.5, size: 3, color: def.canopy, gravity: 120,
    });
  }
  if (node.hp <= 0) {
    node.regrowT = 60;
    state.log.push(`${def.name} harvested to the roots. It will regrow.`);
  }
}

/** Melee swing: hits creatures in range inside the aim arc, with knockback. */
export function swing(state) {
  const p = state.player;
  const range = p.hasSpear ? 96 : PLAYER.attackRange;
  const damage = p.hasSpear ? PLAYER.spearDamage : PLAYER.fistDamage;
  let hitAny = false;
  for (const c of state.creatures) {
    if (c.dead || c.kind === 'moth') continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d > range + c.radius) continue;
    const ang = Math.atan2(c.y - p.y, c.x - p.x);
    const aim = Math.atan2(p.aimY, p.aimX);
    let diff = Math.abs(ang - aim);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > PLAYER.attackArc / 2 + 0.25) continue;
    hitAny = true;
    c.hp -= damage;
    c.flash = 0.25;
    const kb = 90;
    c.x += Math.cos(ang) * kb * 0.12;
    c.y += Math.sin(ang) * kb * 0.12;
    state.floats.push({ x: c.x, y: c.y - 22, text: `-${damage}`, color: '#ffe08a', t: 0.8, max: 0.8 });
    for (let i = 0; i < 8; i += 1) {
      const a = state.rng() * Math.PI * 2;
      state.particles.push({
        x: c.x, y: c.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140,
        life: 0.4, max: 0.4, size: 3, color: '#ffd27a', gravity: 0,
      });
    }
    if (c.hp <= 0) killCreature(state, c);
  }
  if (state.sfx) state.sfx.tone(200, 0.08, 'square', hitAny ? 0.14 : 0.05, 90);
}

/** Eat berries straight from the pack (KeyQ): small, instant, always available. */
export function eatBerry(state) {
  const p = state.player;
  if ((p.inv.berry || 0) <= 0) return false;
  p.inv.berry -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + 14);
  p.hp = Math.min(PLAYER.maxHp, p.hp + 4);
  state.floats.push({ x: p.x, y: p.y - 26, text: '+14 HUNGER', color: '#ff9ab0', t: 1.0, max: 1.0 });
  if (state.sfx) state.sfx.eat();
  return true;
}
