// Emberfall Isle — the game itself. One job: hold the whole state, step it
// forward (clock, player, creatures, waves, objectives), and draw each frame.
import { DAY_LENGTH, VIEW, WIN_DAYS, WORLD } from './config.js';
import { World } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { updateCreature, spawnCreature } from './creatures.js';
import { updateProjectiles, updateParticles, spawnAmbient } from './combat.js';
import { startNightWave, updateWave } from './waves.js';
import { createObjectives, updateObjectives } from './objectives.js';
import { drawWorld } from './render.js';
import { drawHud, drawTitle, drawPause, drawGameOver, drawWin } from './hud.js';
import { makeRng } from './rng.js';
import { loadBest, saveBest } from './save.js';

export function createGame(seedText, sfx) {
  const world = new World(seedText);
  const state = {
    seedText,
    rng: makeRng(seedText),
    time: 0,
    world,
    player: createPlayer(),
    creatures: [],
    projectiles: [],
    particles: [],
    floats: [],
    log: ['Day 1 — Washed up on Emberfall Isle. The volcano never sleeps here.'],
    kills: {},
    gathered: {},
    crafted: [],
    objectives: createObjectives(),
    wave: { active: false, queue: [], spawnT: 0, total: 0, remaining: 0, night: 0 },
    stats: { gathered: 0, crafted: 0, kills: 0, nightsSurvived: 0 },
    camera: { x: 0, y: 0 },
    shake: 0,
    banner: null,
    screen: 'title', // title | play | pause | over | win
    over: false,
    overReason: '',
    won: false,
    craftOpen: false,
    bestiaryOpen: false,
    frozen: false, // staged screenshot scenes render one frozen frame
    sfx: sfx || null,
    best: loadBest(),
    muted: false,
  };
  // a few ember moths drift over the vents from the start
  for (let i = 0; i < 5; i += 1) {
    const vent = world.nodes.find((n) => n.kind === 'vent');
    if (!vent) break;
    spawnCreature(state, 'moth', vent.x + (state.rng() - 0.5) * 120, vent.y + (state.rng() - 0.5) * 120);
  }
  return state;
}

/** Step the simulation one frame. Input is the live Input or a scene autopilot. */
export function updateGame(state, dt, input) {
  if (state.frozen || state.screen === 'title') {
    state.time += dt;
    spawnAmbient(state, dt);
    updateParticles(state, dt);
    return;
  }
  if (state.screen !== 'play') return;
  state.time += dt;
  if (state.banner) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  state.shake = Math.max(0, state.shake - dt * 20);

  // clock + weather + phase changes
  const transition = state.world.update(dt, state);
  if (transition === 'night') {
    startNightWave(state);
  } else if (transition === 'dawn') {
    state.stats.nightsSurvived += 1;
    state.log.push(`Dawn of Day ${state.world.day} — night ${state.stats.nightsSurvived} survived.`);
    if (state.sfx) state.sfx.dawn();
    if (state.stats.nightsSurvived >= WIN_DAYS) {
      state.won = true;
      state.screen = 'win';
      saveBest(state.stats, true);
      if (state.sfx) state.sfx.win();
      return;
    }
  }

  updatePlayer(state.player, dt, input, state);
  if (state.over) {
    state.screen = 'over';
    saveBest(state.stats, false);
    return;
  }
  for (const c of state.creatures) {
    if (!c.dead) updateCreature(c, dt, state);
  }
  state.creatures = state.creatures.filter((c) => !c.dead || c.kind === 'moth');
  // moths drift back in over time
  const moths = state.creatures.filter((c) => c.kind === 'moth').length;
  if (moths < 4 && state.rng() < dt * 0.2) {
    const vents = state.world.nodes.filter((n) => n.kind === 'vent' && n.hp > 0);
    if (vents.length > 0) {
      const v = vents[Math.floor(state.rng() * vents.length)];
      spawnCreature(state, 'moth', v.x, v.y - 20);
    }
  }
  updateWave(state, dt);
  updateProjectiles(state, dt);
  updateParticles(state, dt);
  spawnAmbient(state, dt);
  updateObjectives(state);

  // camera follows the survivor, clamped to the isle
  const p = state.player;
  const tx = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  const ty = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
  state.camera.x += (tx - state.camera.x) * Math.min(1, dt * 6);
  state.camera.y += (ty - state.camera.y) * Math.min(1, dt * 6);
  if (state.shake > 0) {
    state.camera.x += (state.rng() - 0.5) * state.shake;
    state.camera.y += (state.rng() - 0.5) * state.shake;
  }
}

/** Draw the current screen: the world + HUD, or a title/pause/end screen. */
export function renderGame(ctx, state) {
  if (state.screen === 'title') {
    // title over a live, slowly panning view of the isle
    state.camera.x = WORLD.width / 2 - VIEW.width / 2 + Math.sin(state.time * 0.05) * 120;
    state.camera.y = WORLD.height / 2 - VIEW.height / 2 + Math.cos(state.time * 0.04) * 80;
    drawWorld(ctx, state);
    drawTitle(ctx, state, state.best);
    return;
  }
  drawWorld(ctx, state);
  if (state.screen === 'play') drawHud(ctx, state);
  else if (state.screen === 'pause') { drawHud(ctx, state); drawPause(ctx, state); }
  else if (state.screen === 'over') drawGameOver(ctx, state);
  else if (state.screen === 'win') drawWin(ctx, state);
}

export { DAY_LENGTH };
