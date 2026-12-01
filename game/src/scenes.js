// Emberfall Isle — staged screenshot scenes. One job: play the real game forward
// with a simple autopilot from a fixed seed, then freeze a frame that shows the
// game at its most complete. Every shot is a real render of the game's own code:
// ?scene=cover|day|craft|night. No scene is a title card; the cover is mid-fight.
import { RECIPES, WORLD } from './config.js';
import { createGame, updateGame } from './game.js';
import { craft } from './crafting.js';
import { spawnCreature } from './creatures.js';
import { eatBerry } from './player.js';

/** Minimal input shim with the same surface the live Input exposes. */
class FakeInput {
  constructor() {
    this.keys = new Set();
    this.mouseX = 640;
    this.mouseY = 400;
    this.mouseDown = false;
    this.clicked = false;
  }
  down(...codes) { return codes.some((c) => this.keys.has(c)); }
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('KeyD')) x += 1;
    if (this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x, y };
  }
  consumeClick() { const c = this.clicked; this.clicked = false; return c; }
  setMove(dx, dy) {
    this.keys.clear();
    if (dx < -0.2) this.keys.add('KeyA');
    if (dx > 0.2) this.keys.add('KeyD');
    if (dy < -0.2) this.keys.add('KeyW');
    if (dy > 0.2) this.keys.add('KeyS');
  }
}

/**
 * The autopilot: survive first, gather second. It eats when hurt, rolls away
 * from anything close, falls back to the campfire at night (firelight kills
 * imp coals and holds the wolves at its edge), and only then gathers and
 * crafts. It plays the same game a careful player would, only faster.
 */
function autopilotStep(state, input) {
  const p = state.player;
  const w = state.world;
  const night = w.phase === 'night' || w.phase === 'dusk';
  // craft what we can afford, in survival order
  for (const id of ['campfire', 'spear', 'axe', 'torch']) {
    if (!state.crafted.includes(id)) {
      const msg = craft(state, id);
      if (msg && !msg.startsWith('Need')) break;
    }
  }
  if (p.hp < 55 && (p.inv.berry || 0) > 0) eatBerry(state);
  if (p.hunger < 40) eatBerry(state);
  // nearest threat: fight it only when healthy and close, else fall back
  let threat = null;
  let bestD = 1e9;
  for (const c of state.creatures) {
    if (c.dead || c.kind === 'moth') continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) { bestD = d; threat = c; }
  }
  if (threat && bestD < 130) {
    input.mouseX = 640 + (threat.x - p.x);
    input.mouseY = 400 + (threat.y - p.y);
    if (bestD < 85 && p.hp > 45) {
      input.clicked = true;
      input.setMove(0, 0);
    } else {
      // back away from the threat, rolling if we can
      input.setMove((p.x - threat.x) / bestD, (p.y - threat.y) / bestD);
      input.keys.add('Space');
    }
    return;
  }
  // at night, hold the firelight: it is the only safe ground
  const fire = w.structures.find((s) => s.kind === 'campfire');
  if (night && fire) {
    const fd = Math.hypot(fire.x - p.x, fire.y - p.y);
    if (fd > 170) {
      input.setMove((fire.x - p.x) / fd, (fire.y - p.y) / fd);
      return;
    }
  }
  // otherwise walk to the nearest living node and gather it
  const node = w.nearestNode(p.x, p.y, 900);
  if (!node) { input.setMove(0, 0); return; }
  const d = Math.hypot(node.x - p.x, node.y - p.y);
  input.mouseX = 640 + (node.x - p.x);
  input.mouseY = 400 + (node.y - p.y);
  if (d < 50) {
    input.setMove(0, 0);
    input.keys.add('KeyE');
  } else {
    input.keys.delete('KeyE');
    input.setMove((node.x - p.x) / d, (node.y - p.y) / d);
  }
}

function simulate(state, seconds) {
  const input = new FakeInput();
  const steps = Math.floor(seconds * 30);
  for (let i = 0; i < steps; i += 1) {
    autopilotStep(state, input);
    updateGame(state, 1 / 30, input);
    if (state.over || state.won) break;
  }
  return input;
}

/**
 * Play a fresh game forward and return it alive: if the autopilot dies, the
 * isle reshuffles (new seed) and it tries again, up to 3 attempts. A scene
 * must never stage the game-over screen.
 */
function simAlive(seedText, seconds) {
  let state = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const seed = attempt === 0 ? seedText : `${seedText}-r${attempt + 1}`;
    state = createGame(seed, null);
    state.screen = 'play';
    simulate(state, seconds);
    if (!state.over && !state.won) return state;
  }
  return state;
}

function placeNearFire(state) {
  const p = state.player;
  const fire = state.world.structures.find((s) => s.kind === 'campfire');
  if (fire) {
    // fire up-left of the survivor, shelter up-right: both in frame
    fire.x = p.x - 150;
    fire.y = p.y - 120;
  }
  const shelter = state.world.structures.find((s) => s.kind === 'shelter');
  if (shelter) {
    shelter.x = p.x + 140;
    shelter.y = p.y - 100;
  } else {
    state.world.addStructure('shelter', p.x + 140, p.y - 100);
    if (!state.crafted.includes('shelter')) state.crafted.push('shelter');
  }
}

function spawnPack(state, kinds, minDist, maxDist) {
  // clear the sim's leftovers first: the staged pack is the whole threat
  state.creatures = state.creatures.filter((c) => c.kind === 'moth');
  const p = state.player;
  for (const kind of kinds) {
    const a = state.rng() * Math.PI * 2;
    const d = minDist + state.rng() * (maxDist - minDist);
    spawnCreature(state, kind, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
  }
}

function setMeters(state, hp, hunger, warmth) {
  state.player.hp = hp;
  state.player.hunger = hunger;
  state.player.warmth = warmth;
}

function fillPack(state) {
  // exact staged counts: a real run's pack, not an autopilot's hoard
  state.player.inv = { wood: 14, stone: 9, berry: 6, ember: 5 };
}

/**
 * Build one staged scene and freeze it. Returns the game state, ready to render
 * one frame. The state's screen is 'play' and frozen is true.
 */
export function stageScene(name) {
  let state;
  let sceneBanner = null;
  let sceneStats = null;
  if (name === 'day') {
    state = simAlive('emberfall-day-7', 70);
    state.world.day = 2;
    state.world.dayTime = 0.18;
    state.world.phase = state.world.phaseAt(0.18);
    state.player.hasAxe = true;
    if (!state.crafted.includes('axe')) state.crafted.push('axe');
    setMeters(state, 96, 82, 100);
    state.player.inv = { wood: 12, stone: 8, berry: 5, ember: 3 };
    // frame the shot in the Ashwood Forest: pines and berry bushes, not bare rock
    const pine = state.world.nodes.find(
      (n) => n.kind === 'tree' && n.hp > 0 && state.world.biomeAt(n.x, n.y).id === 'ashwood',
    );
    if (pine) {
      state.player.x = pine.x + 70;
      state.player.y = pine.y + 50;
    }
    sceneStats = { gathered: 38, kills: 1 };
    state.log.push('Morning of Day 2 — the pines are thick with wood.');
  } else if (name === 'craft') {
    state = simAlive('emberfall-craft-7', 130);
    state.world.day = 2;
    state.world.dayTime = 0.58;
    state.world.phase = state.world.phaseAt(0.58);
    // move the survivor to the Ember Shore, beside a vent
    const vent = state.world.nodes.find((n) => n.kind === 'vent' && n.hp > 0);
    if (vent) {
      state.player.x = vent.x + 70;
      state.player.y = vent.y + 50;
      if (!state.world.structures.some((s) => s.kind === 'campfire')) {
        state.world.addStructure('campfire', vent.x + 130, vent.y + 90);
        if (!state.crafted.includes('campfire')) state.crafted.push('campfire');
      }
    }
    state.player.hasTorch = true;
    if (!state.crafted.includes('torch')) state.crafted.push('torch');
    state.craftOpen = true;
    fillPack(state);
    setMeters(state, 88, 64, 78);
    spawnPack(state, ['imp'], 320, 420);
    sceneBanner = { text: 'DUSK — NIGHT COMES IN MINUTES', sub: 'Craft now. The Stalker wakes at dark.', t: 99 };
    sceneStats = { gathered: 64, kills: 2 };
    state.log.push('Dusk on Ember Shore — the vents hiss, the imps stir.');
  } else if (name === 'night') {
    state = simAlive('emberfall-night-7', 150);
    state.world.day = 4;
    state.world.dayTime = 0.8;
    state.world.phase = state.world.phaseAt(0.8);
    state.player.x = 1200;
    state.player.y = 900;
    placeNearFire(state);
    state.player.hasTorch = true;
    state.player.hasSpear = true;
    if (!state.crafted.includes('torch')) state.crafted.push('torch');
    if (!state.crafted.includes('spear')) state.crafted.push('spear');
    state.world.stormActive = true;
    state.world.storm = 0.35;
    state.world.stormT = 20;
    fillPack(state);
    setMeters(state, 62, 48, 55);
    spawnPack(state, ['wolf', 'wolf', 'stalker', 'imp'], 200, 380);
    state.wave = { active: true, queue: [], spawnT: 0, total: 6, remaining: 4, night: 4 };
    sceneBanner = { text: 'NIGHT 4 — THE DARK WAKES', sub: '4 threats stalk the isle. Fire is your wall.', t: 99 };
    sceneStats = { gathered: 96, kills: 5 };
    state.log.push('Night 4: the Stalker is inside the treeline.');
  } else {
    // cover: the climax. Night 3, ash storm, campfire lit, pack closing in.
    state = simAlive('emberfall-cover-7', 170);
    state.world.day = 3;
    state.world.dayTime = 0.72;
    state.world.phase = state.world.phaseAt(0.72);
    state.player.x = 1200;
    state.player.y = 900;
    placeNearFire(state);
    state.player.hasTorch = true;
    state.player.hasSpear = true;
    state.player.hasAxe = true;
    state.player.hasCharm = true;
    for (const id of ['torch', 'spear', 'axe', 'charm']) {
      if (!state.crafted.includes(id)) state.crafted.push(id);
    }
    state.world.stormActive = true;
    state.world.storm = 0.6;
    state.world.stormT = 24;
    fillPack(state);
    setMeters(state, 74, 57, 63);
    spawnPack(state, ['wolf', 'wolf', 'wolf', 'stalker', 'imp', 'imp'], 170, 330);
    state.wave = { active: true, queue: [], spawnT: 0, total: 9, remaining: 6, night: 3 };
    // mid-swing at the nearest wolf, with a damage number already in the air
    const p = state.player;
    let near = null;
    let bd = 1e9;
    for (const c of state.creatures) {
      if (c.dead || c.kind === 'moth') continue;
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      if (d < bd) { bd = d; near = c; }
    }
    if (near) {
      p.aimX = (near.x - p.x) / bd;
      p.aimY = (near.y - p.y) / bd;
      p.swingT = 0.14;
      state.floats.push({ x: near.x, y: near.y - 22, text: '-2', color: '#ffe08a', t: 0.8, max: 0.8 });
      near.flash = 0.2;
    }
    sceneBanner = { text: 'NIGHT 3 — ASH STORM', sub: '6 threats close in. Hold the firelight!', t: 99 };
    sceneStats = { gathered: 120, kills: 6 };
    state.log.push('Night 3: the pack is here. The storm eats the warmth.');
  }
  // settle the frame: a few steps so creatures face the player, then freeze.
  // The banner and stats are applied AFTER settling, so an objective that
  // completes during settling cannot overwrite the scene's banner.
  const input = new FakeInput();
  for (let i = 0; i < 12; i += 1) updateGame(state, 1 / 30, input);
  if (sceneBanner) state.banner = sceneBanner;
  if (sceneStats) {
    state.stats.gathered = sceneStats.gathered;
    state.stats.kills = sceneStats.kills;
  }
  state.frozen = true;
  // centre the camera on the survivor for the shot
  state.camera.x = Math.max(0, Math.min(WORLD.width - 1280, state.player.x - 640));
  state.camera.y = Math.max(0, Math.min(WORLD.height - 800, state.player.y - 400));
  return state;
}

export { RECIPES };
