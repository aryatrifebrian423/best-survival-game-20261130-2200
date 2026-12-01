// Emberfall Isle — creatures. One job: what the four threats (and one harmless
// moth) do: chase, throw, lurk, flee fire, and drop what the player needs.
import { CREATURE_DEFS, PLAYER } from './config.js';
import { range } from './rng.js';

let nextId = 1;

export function spawnCreature(state, kind, x, y) {
  const def = CREATURE_DEFS[kind];
  const c = {
    id: nextId, kind, name: def.name, x, y,
    hp: def.hp, maxHp: def.hp, speed: def.speed,
    radius: def.radius, damage: def.damage,
    vx: 0, vy: 0, attackT: 0, wanderA: range(state.rng, 0, Math.PI * 2),
    wanderT: 0, flash: 0, dead: false, throwT: range(state.rng, 0.5, 1.5),
    fleeT: 0, seed: range(state.rng, 0, 100),
  };
  nextId += 1;
  state.creatures.push(c);
  return c;
}

function distToPlayer(c, state) {
  return Math.hypot(state.player.x - c.x, state.player.y - c.y);
}

function moveToward(c, tx, ty, speed, dt) {
  const d = Math.hypot(tx - c.x, ty - c.y) || 1;
  c.x += ((tx - c.x) / d) * speed * dt;
  c.y += ((ty - c.y) / d) * speed * dt;
}

function moveAway(c, tx, ty, speed, dt) {
  const d = Math.hypot(tx - c.x, ty - c.y) || 1;
  c.x -= ((tx - c.x) / d) * speed * dt;
  c.y -= ((ty - c.y) / d) * speed * dt;
}

/** One creature's brain. Returns nothing; mutates the creature and the state. */
export function updateCreature(c, dt, state) {
  const p = state.player;
  const def = CREATURE_DEFS[c.kind];
  c.attackT -= dt;
  c.flash = Math.max(0, c.flash - dt * 4);
  c.fleeT = Math.max(0, c.fleeT - dt);
  const d = distToPlayer(c, state);
  const fireLight = state.world.lightAt(c.x, c.y, false);
  const hasCharm = state.player.crafted.includes('charm');
  const night = state.world.phase === 'night' || state.world.phase === 'dusk';

  if (c.kind === 'moth') {
    // Harmless: drifts around the nearest ember vent, glowing.
    c.wanderT -= dt;
    if (c.wanderT <= 0) {
      c.wanderT = range(state.rng, 1, 3);
      c.wanderA = range(state.rng, 0, Math.PI * 2);
    }
    c.x += Math.cos(c.wanderA) * c.speed * dt;
    c.y += Math.sin(c.wanderA) * c.speed * dt * 0.6;
    c.x = Math.max(40, Math.min(2360, c.x));
    c.y = Math.max(40, Math.min(1760, c.y));
    return;
  }

  if (c.kind === 'stalker') {
    // Night only: burns away at dawn. Firelight is a wall it will not cross.
    if (state.world.phase === 'day' || state.world.phase === 'dawn') {
      c.hp = 0;
      c.dead = true;
      state.floats.push({ x: c.x, y: c.y - 20, text: 'BURNED BY DAWN', color: '#ffb85a', t: 1.4, max: 1.4 });
      return;
    }
    if (fireLight > 40 && d > 60) {
      // circle the firelight's edge, waiting for the player to step out
      const ang = Math.atan2(c.y - p.y, c.x - p.x) + dt * 0.5;
      const r = 205;
      c.x = p.x + Math.cos(ang) * r;
      c.y = p.y + Math.sin(ang) * r;
      return;
    }
    if (d < def.attackRange + p.radius && c.attackT <= 0) {
      c.attackT = def.attackCooldown;
      damagePlayer(state, def.damage, 'Night Stalker');
    } else if (d > def.attackRange) {
      moveToward(c, p.x, p.y, c.speed, dt);
    }
    return;
  }

  if (c.kind === 'wolf') {
    // Pack hunter: chases within 430, slower and quicker to break off with a charm,
    // and will not step into a lit campfire's glow.
    const slowed = hasCharm ? 0.65 : 1;
    if (c.fleeT > 0) {
      moveAway(c, p.x, p.y, c.speed * 0.9, dt);
      return;
    }
    if (d < 430) {
      const fire = state.world.lightAt(c.x, c.y, false);
      if (fire > 60 && d > 90) {
        // pace at the edge of the firelight
        c.wanderT -= dt;
        if (c.wanderT <= 0) { c.wanderT = 0.7; c.wanderA = range(state.rng, 0, Math.PI * 2); }
        c.x += Math.cos(c.wanderA) * 40 * dt;
        c.y += Math.sin(c.wanderA) * 40 * dt;
      } else if (d < def.attackRange + p.radius && c.attackT <= 0) {
        c.attackT = def.attackCooldown;
        damagePlayer(state, def.damage, 'Ash Wolf');
        if (hasCharm && state.rng() < 0.4) c.fleeT = 2.5;
      } else if (d > def.attackRange) {
        moveToward(c, p.x, p.y, c.speed * slowed, dt);
      }
    } else {
      c.wanderT -= dt;
      if (c.wanderT <= 0) { c.wanderT = range(state.rng, 1, 2.5); c.wanderA = range(state.rng, 0, Math.PI * 2); }
      c.x += Math.cos(c.wanderA) * c.speed * 0.3 * dt;
      c.y += Math.sin(c.wanderA) * c.speed * 0.3 * dt;
    }
    return;
  }

  if (c.kind === 'imp') {
    // Keeps its distance and lobs burning coals; flees if the player closes in.
    if (d < 90) {
      moveAway(c, p.x, p.y, c.speed, dt);
    } else if (d > def.attackRange) {
      moveToward(c, p.x, p.y, c.speed * 0.8, dt);
    } else {
      c.wanderT -= dt;
      if (c.wanderT <= 0) { c.wanderT = range(state.rng, 0.8, 2); c.wanderA = range(state.rng, 0, Math.PI * 2); }
      c.x += Math.cos(c.wanderA) * 30 * dt;
      c.y += Math.sin(c.wanderA) * 30 * dt;
    }
    c.throwT -= dt;
    if (c.throwT <= 0 && d < def.attackRange + 40 && d > 60) {
      c.throwT = def.attackCooldown;
      const ang = Math.atan2(p.y - c.y, p.x - c.x);
      state.projectiles.push({
        kind: 'ember', x: c.x, y: c.y,
        vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260,
        damage: def.damage, life: 1.4, radius: 6, from: 'imp',
      });
      if (state.sfx) state.sfx.tone(300, 0.15, 'square', 0.08, 120);
    }
  }
}

/** Damage the player, with feedback. Shared by creatures, projectiles, weather. */
export function damagePlayer(state, amount, source) {
  const p = state.player;
  if (p.dead || state.over || state.won) return;
  if (p.rollT > 0) return; // dodge roll grants brief invulnerability
  p.hp -= amount;
  p.hurtT = 0.5;
  state.shake = Math.max(state.shake, 6);
  state.floats.push({ x: p.x, y: p.y - 26, text: `-${amount} ${source}`, color: '#ff6a5a', t: 1.1, max: 1.1 });
  if (state.sfx) state.sfx.hurt();
  if (p.hp <= 0) {
    p.hp = 0;
    p.dead = true;
    state.over = true;
    state.overReason = `Slain by ${source} on Night ${state.world.day}.`;
    if (state.sfx) state.sfx.lose();
  }
}

/** Kill a creature: drops, kill feed, counters. */
export function killCreature(state, c) {
  c.dead = true;
  const def = CREATURE_DEFS[c.kind];
  state.stats.kills += 1;
  state.kills[c.kind] = (state.kills[c.kind] || 0) + 1;
  for (const [res, n] of Object.entries(def.drop)) {
    if (n > 0) {
      state.player.inv[res] = (state.player.inv[res] || 0) + n;
      state.floats.push({ x: c.x, y: c.y - 34, text: `+${n} ${res.toUpperCase()}`, color: '#ffb85a', t: 1.2, max: 1.2 });
    }
  }
  state.log.push(`${def.name} slain. ${def.drop.ember ? `+${def.drop.ember} ember shards.` : ''}`);
  // burst of embers
  for (let i = 0; i < 14; i += 1) {
    const a = state.rng() * Math.PI * 2;
    state.particles.push({
      x: c.x, y: c.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120 - 40,
      life: 0.7, max: 0.7, size: 3, color: '#ff9a3a', gravity: 160,
    });
  }
  if (state.sfx) state.sfx.hit();
}
