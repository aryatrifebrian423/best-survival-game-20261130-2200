// Emberfall Isle — the night wave director. One job: when dusk falls, decide
// what the dark sends, trickle it in from the treeline, and count what is left.
import { WAVES } from './config.js';
import { spawnCreature } from './creatures.js';
import { range } from './rng.js';

export function startNightWave(state) {
  const night = Math.min(state.world.day, 7);
  const plan = WAVES[night] || WAVES[7];
  const queue = [];
  for (let i = 0; i < plan.wolf; i += 1) queue.push('wolf');
  for (let i = 0; i < plan.imp; i += 1) queue.push('imp');
  for (let i = 0; i < plan.stalker; i += 1) queue.push('stalker');
  // shuffle the queue with the seeded rng so the order is fair but fixed
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(state.rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  state.wave = { active: true, queue, spawnT: 1.5, total: queue.length, remaining: queue.length, night };
  state.banner = {
    text: `NIGHT ${night} — THE DARK WAKES`,
    sub: `${queue.length} threats stalk the isle. Fire is your wall.`,
    t: 4,
  };
  state.log.push(`Night ${night}: ${plan.wolf} Ash Wolves, ${plan.imp} Ember Imps, ${plan.stalker} Night Stalker${plan.stalker === 1 ? '' : 's'}.`);
  if (state.sfx) state.sfx.howl();
}

function spawnEdge(state, kind) {
  const p = state.player;
  const ang = range(state.rng, 0, Math.PI * 2);
  const dist = range(state.rng, 420, 620);
  const x = Math.max(40, Math.min(2360, p.x + Math.cos(ang) * dist));
  const y = Math.max(40, Math.min(1760, p.y + Math.sin(ang) * dist));
  spawnCreature(state, kind, x, y);
}

export function updateWave(state, dt) {
  const w = state.wave;
  if (!w.active) return;
  if (w.queue.length > 0) {
    w.spawnT -= dt;
    if (w.spawnT <= 0) {
      w.spawnT = range(state.rng, 1.2, 2.6);
      spawnEdge(state, w.queue.shift());
    }
  }
  const alive = state.creatures.filter((c) => !c.dead && c.kind !== 'moth').length;
  w.remaining = alive + w.queue.length;
  if (w.queue.length === 0 && alive === 0) {
    w.active = false;
    state.log.push(`Night ${state.world.day} cleared — the isle is quiet again.`);
  }
}

/** Threats still standing, for the HUD's night counter. */
export function threatsLeft(state) {
  return state.creatures.filter((c) => !c.dead && c.kind !== 'moth').length + state.wave.queue.length;
}
