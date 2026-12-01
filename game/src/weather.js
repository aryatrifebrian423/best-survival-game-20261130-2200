// Emberfall Isle — weather. One job: the Ash Storm (when it comes, how hard it
// hits, what it looks like) and the wind that carries the ash.
import { WEATHER } from './config.js';

/** Human forecast line for the HUD: when the next storm is due. */
export function stormForecast(state) {
  const w = state.world;
  if (w.stormActive) return `ASH STORM — ${Math.ceil(w.stormT)}s left`;
  if (state.world.day < 3) return 'Storms begin Day 3';
  return `Next storm ~ Day ${w.nextStormDay}`;
}

/** 0..1: how much the storm is hurting right now (warmth drain + visibility). */
export function stormSeverity(state) {
  return state.world.stormActive ? state.world.storm : 0;
}

/** Extra warmth drain per second while the storm rages and you are exposed. */
export function stormWarmthDrain(state) {
  if (!state.world.stormActive) return 0;
  const sheltered = state.world.structures.some(
    (s) => s.kind === 'shelter' && Math.hypot(s.x - state.player.x, s.y - state.player.y) < 130,
  );
  if (sheltered) return 0;
  return WEATHER.stormWarmthDrain * state.world.storm;
}

/** Screen-space ash streaks for the render loop: fast, diagonal, wind-blown. */
export function stormStreaks(state, count) {
  const out = [];
  const w = state.world;
  for (let i = 0; i < count; i += 1) {
    const t = (state.time * (0.35 + w.storm * 0.5) + i * 0.6180339887) % 1;
    out.push({
      x: ((i * 197.3 + state.time * 60 * (1 + w.wind)) % 1360) - 40,
      y: t * 860 - 30,
      len: 26 + w.storm * 42,
      alpha: 0.25 + w.storm * 0.45,
    });
  }
  return out;
}
