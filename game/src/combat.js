// Emberfall Isle — combat projectiles and floating text. One job: the things
// that fly (imp embers) and the numbers that pop when anything lands.
import { damagePlayer } from './creatures.js';

export function updateProjectiles(state, dt) {
  for (const pr of state.projectiles) {
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    // ember trail
    if (state.rng() < 0.6) {
      state.particles.push({
        x: pr.x, y: pr.y, vx: 0, vy: -12, life: 0.35, max: 0.35,
        size: 3, color: '#ff9a3a', gravity: 0,
      });
    }
    const p = state.player;
    const d = Math.hypot(pr.x - p.x, pr.y - p.y);
    if (d < pr.radius + 14 && !p.dead) {
      pr.life = 0;
      damagePlayer(state, pr.damage, 'Ember Imp');
    }
    // embers fizzle out against campfire light
    if (state.world.lightAt(pr.x, pr.y, false) > 120) pr.life = Math.min(pr.life, 0.05);
  }
  state.projectiles = state.projectiles.filter((pr) => pr.life > 0);
}

export function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += (pt.gravity || 0) * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floats) {
    f.y -= 34 * dt;
    f.t -= dt;
  }
  state.floats = state.floats.filter((f) => f.t > 0);
}

/** Ambient ash + ember motes drifting over the isle, denser in a storm. */
export function spawnAmbient(state, dt) {
  const cam = state.camera;
  const density = state.world.stormActive ? 26 : 4;
  const n = Math.floor(density * dt * 4);
  for (let i = 0; i < n; i += 1) {
    const ember = state.rng() < (state.world.phase === 'night' ? 0.45 : 0.2);
    state.particles.push({
      x: cam.x + state.rng() * 1280,
      y: cam.y - 10,
      vx: state.world.wind * 22 + (state.rng() - 0.5) * 14,
      vy: ember ? -14 : 26 + state.rng() * 22,
      life: 2.6, max: 2.6,
      size: ember ? 2.5 : 1.8,
      color: ember ? '#ff9a3a' : '#9a938a',
      gravity: 0,
    });
  }
}
