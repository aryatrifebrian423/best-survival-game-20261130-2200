// Emberfall Isle — the island. One job: generate the isle from its seed (three
// biomes, resource nodes, the day clock, the weather) and answer where things are.
import { BIOMES, DAY_FRACTION, DAY_LENGTH, NODE_KINDS, TILE, WEATHER, WORLD } from './config.js';
import { makeRng, range, rangeInt, valueNoise2D } from './rng.js';

export class World {
  constructor(seedText) {
    this.seedText = seedText;
    this.seed = 0;
    // derive a numeric seed from the text without importing the hash twice
    let h = 2166136261;
    for (let i = 0; i < seedText.length; i += 1) { h ^= seedText.charCodeAt(i); h = Math.imul(h, 16777619); }
    this.seed = h >>> 0;
    this.rng = makeRng(seedText);
    this.nodes = [];
    this.structures = []; // {kind:'campfire'|'shelter', x, y, lit, fuel}
    this.dayTime = 0.08; // start early morning of day 1
    this.day = 1;
    this.phase = 'day';
    this.storm = 0; // 0..1 strength
    this.stormT = 0;
    this.stormActive = false;
    this.nextStormDay = 3;
    this.wind = 0;
    this._genNodes();
  }

  _genNodes() {
    const rng = this.rng;
    const count = 210;
    for (let i = 0; i < count; i += 1) {
      const x = range(rng, 80, WORLD.width - 80);
      const y = range(rng, 80, WORLD.height - 80);
      // keep the landing clearing (centre) free of nodes
      if (Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) < 150) continue;
      const biome = this.biomeAt(x, y);
      const kind = biome.nodes[Math.floor(rng() * biome.nodes.length)];
      const def = NODE_KINDS[kind];
      this.nodes.push({
        id: i, kind, x, y, hp: def.hp, maxHp: def.hp, radius: def.radius,
        regrowT: 0, sway: rng() * Math.PI * 2,
      });
    }
  }

  biomeAt(x, y) {
    const n = valueNoise2D(x / 760, y / 760, this.seed);
    if (n < 0.36) return BIOMES[0];
    if (n < 0.66) return BIOMES[1];
    return BIOMES[2];
  }

  /** 0 = midnight start of cycle; day portion first, then night. */
  phaseAt(dayTime) {
    if (dayTime < 0.55) return 'day';
    if (dayTime < DAY_FRACTION) return 'dusk';
    if (dayTime < 0.97) return 'night';
    return 'dawn';
  }

  /** Advance the clock; returns 'night' on the tick the night begins, 'dawn' at dawn. */
  update(dt, state) {
    const prevPhase = this.phase;
    this.dayTime += dt / DAY_LENGTH;
    if (this.dayTime >= 1) {
      this.dayTime -= 1;
      this.day += 1;
    }
    this.phase = this.phaseAt(this.dayTime);
    // weather: an Ash Storm may roll in from day 3 onward
    if (!this.stormActive && this.day >= this.nextStormDay && this.phase === 'day') {
      if (this.rng() < 0.004 * dt * 60) this._startStorm(state);
    }
    if (this.stormActive) {
      this.stormT -= dt;
      this.storm = Math.min(1, this.storm + dt * 0.2);
      if (this.stormT <= 0) {
        this.stormActive = false;
        this.nextStormDay = this.day + 1 + Math.floor(this.rng() * 2);
      }
    } else {
      this.storm = Math.max(0, this.storm - dt * 0.1);
    }
    this.wind = Math.sin(state.time * 0.11) * 0.6 + (this.stormActive ? 1.4 : 0);
    // nodes regrow after a minute
    for (const node of this.nodes) {
      if (node.hp <= 0) {
        node.regrowT -= dt;
        if (node.regrowT <= 0) node.hp = node.maxHp;
      }
    }
    if (prevPhase !== 'night' && this.phase === 'night') return 'night';
    if (prevPhase !== 'dawn' && this.phase === 'dawn') return 'dawn';
    return null;
  }

  _startStorm(state) {
    this.stormActive = true;
    this.stormT = range(this.rng, WEATHER.stormMinLength, WEATHER.stormMaxLength);
    state.log.push('ASH STORM — the sky turns to cinders. Find shelter or fire!');
    state.banner = { text: 'ASH STORM', sub: 'Warmth drains fast — get to fire or shelter', t: 3.5 };
    if (state.sfx) state.sfx.storm();
  }

  nearestNode(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const node of this.nodes) {
      if (node.hp <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestD) { bestD = d; best = node; }
    }
    return best;
  }

  /** Warmth sources near a point: lit campfires and shelters. Returns 0..1. */
  warmthAt(x, y) {
    let w = 0;
    for (const s of this.structures) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (s.kind === 'campfire' && s.lit && d < 200) w = Math.max(w, 1 - d / 200);
      if (s.kind === 'shelter' && d < 130) w = Math.max(w, 0.85);
    }
    return w;
  }

  /** Light radius at a point (for the Night Stalker + the render darkness mask). */
  lightAt(x, y, hasTorch) {
    let r = hasTorch ? 130 : 0;
    for (const s of this.structures) {
      if (s.kind === 'campfire' && s.lit) {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < 200) r = Math.max(r, 200 - d);
      }
    }
    return r;
  }

  addStructure(kind, x, y) {
    const s = { kind, x, y, lit: kind === 'campfire', fuel: kind === 'campfire' ? 240 : 0 };
    this.structures.push(s);
    return s;
  }

  /** Deterministic per-tile ground shade so the terrain never looks flat. */
  tileShade(tx, ty) {
    return valueNoise2D(tx * 0.7 + 13.7, ty * 0.7 + 7.1, this.seed);
  }
}

export { TILE };
