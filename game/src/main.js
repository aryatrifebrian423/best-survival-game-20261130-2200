// Emberfall Isle — bootstrap. One job: wire the canvas, the input and the loop
// together, handle the screens' hotkeys, and stage a screenshot scene when the
// page is opened with ?scene=cover|day|craft|night.
import { VIEW } from './config.js';
import { createGame, renderGame, updateGame } from './game.js';
import { stageScene } from './scenes.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { craft } from './crafting.js';
import { eatBerry } from './player.js';
import { RECIPES } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const sfx = new Sfx();
const input = new Input(canvas);

const params = new URLSearchParams(window.location.search);
const sceneName = params.get('scene');
const seedParam = params.get('seed') || 'emberfall-isle-7';

let state;
if (sceneName && ['cover', 'day', 'craft', 'night'].includes(sceneName)) {
  // staged screenshot: the game plays itself forward, then freezes one frame
  state = stageScene(sceneName);
  state.sfx = null;
} else {
  state = createGame(seedParam, sfx);
}

function startGame() {
  if (state.screen !== 'title') return;
  sfx.unlock();
  state.screen = 'play';
  state.log.push('Move with WASD. Gather with E. Craft with 1-7.');
}

function restart() {
  const seed = `emberfall-run-${Math.floor(Math.random() * 1000000000)}`;
  state = createGame(seed, sfx);
  state.screen = 'play';
  sfx.unlock();
}

input.onKey = (code) => {
  sfx.unlock();
  if (code === 'Enter' && state.screen === 'title') { startGame(); return; }
  if (code === 'KeyR' && (state.screen === 'over' || state.screen === 'win')) { restart(); return; }
  if (code === 'KeyP' || code === 'Escape') {
    if (state.screen === 'play') { state.screen = 'pause'; state.bestiaryOpen = false; }
    else if (state.screen === 'pause') state.screen = 'play';
    return;
  }
  if (state.screen !== 'play') return;
  if (code === 'KeyC') { state.craftOpen = !state.craftOpen; sfx.click(); }
  else if (code === 'KeyH') { state.bestiaryOpen = !state.bestiaryOpen; sfx.click(); }
  else if (code === 'KeyM') { state.muted = !state.muted; sfx.enabled = !state.muted; }
  else if (code === 'KeyQ') { eatBerry(state); }
  else if (/^Digit[1-7]$/.test(code)) {
    const recipe = RECIPES[Number(code.slice(5)) - 1];
    if (recipe) {
      const msg = craft(state, recipe.id);
      if (msg) state.log.push(msg);
    }
  }
};

input.onClick = () => {
  sfx.unlock();
  if (state.screen === 'title') startGame();
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) updateGame(state, dt, input);
  renderGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
