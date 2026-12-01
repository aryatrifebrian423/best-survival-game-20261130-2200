// Emberfall Isle — tuning, tables and names. One job: every number and name the
// rest of the game reads, so balance lives in exactly one place.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 2400, height: 1800 };
export const DAY_LENGTH = 120; // seconds per full day/night cycle
export const DAY_FRACTION = 0.62; // share of the cycle that is daylight
export const WIN_DAYS = 7; // survive this many nights to master the isle
export const TILE = 48;

export const PLAYER = {
  radius: 16,
  speed: 175,
  rollSpeed: 420,
  rollTime: 0.28,
  rollCooldown: 1.1,
  maxHp: 100,
  maxHunger: 100,
  maxWarmth: 100,
  gatherTime: 0.65,
  axeGatherTime: 0.38,
  attackRange: 72,
  attackArc: 1.9,
  attackCooldown: 0.42,
  spearDamage: 2,
  fistDamage: 1,
  hungerDrain: 0.55, // per second
  warmthNightDrain: 1.6, // per second at night away from fire
  warmthDayRegen: 1.2,
  starveDamage: 2.5, // hp per second at 0 hunger
  freezeDamage: 3.0, // hp per second at 0 warmth
  healNearShelter: 2.0, // hp per second resting by a lit campfire in a shelter
};

export const BIOMES = [
  {
    id: 'ashwood', name: 'Ashwood Forest', short: 'ASHWOOD',
    ground: '#46382a', groundAlt: '#52422f', grass: '#6b7a3a', grassAlt: '#7a8a44',
    tree: '#7a5a2e', canopy: '#4d6328', accent: '#8a9a4a',
    blurb: 'Charred pines, berry thickets, soft ash underfoot.',
    nodes: ['tree', 'tree', 'bush', 'tree', 'bush'],
  },
  {
    id: 'shore', name: 'Ember Shore', short: 'EMBER SHORE',
    ground: '#3a2f26', groundAlt: '#453529', grass: '#9a7a44', grassAlt: '#a8884e',
    tree: '#5a3a22', canopy: '#c25a1e', accent: '#e07b2a',
    blurb: 'Black sand, ember vents hissing, the tide glowing orange.',
    nodes: ['vent', 'stone', 'vent', 'bush', 'stone'],
  },
  {
    id: 'ridge', name: 'Obsidian Ridge', short: 'OBSIDIAN RIDGE',
    ground: '#2e2833', groundAlt: '#38303e', grass: '#6a6a78', grassAlt: '#7a7a88',
    tree: '#3a3230', canopy: '#4a4a58', accent: '#9a8ac2',
    blurb: 'Glass-sharp stone, wolf dens, cold wind off the peak.',
    nodes: ['stone', 'stone', 'tree', 'stone', 'vent'],
  },
];

export const NODE_KINDS = {
  tree: { name: 'Ashwood Pine', yields: { wood: 3 }, hp: 3, color: '#7a5a2e', canopy: '#4d6328', radius: 20 },
  stone: { name: 'Obsidian Shard', yields: { stone: 3 }, hp: 3, color: '#55506a', canopy: '#8a86a8', radius: 18 },
  bush: { name: 'Emberberry Bush', yields: { berry: 4 }, hp: 2, color: '#5d3a2a', canopy: '#a03a4a', radius: 16 },
  vent: { name: 'Ember Vent', yields: { ember: 2 }, hp: 2, color: '#c25a1e', canopy: '#ff9a3a', radius: 16 },
};

export const CREATURE_DEFS = {
  wolf: {
    name: 'Ash Wolf', role: 'Pack hunter of the Ridge', hp: 6, speed: 132, damage: 9,
    radius: 15, color: '#8a7a72', dark: '#5a4a42', attackRange: 30, attackCooldown: 1.1,
    drop: { ember: 0, meat: 0 }, xp: 1, blurb: 'Hunts in threes. Its howl calls the pack.',
  },
  imp: {
    name: 'Ember Imp', role: 'Fire-throwing scavenger', hp: 4, speed: 96, damage: 6,
    radius: 12, color: '#e07b2a', dark: '#8a3a10', attackRange: 210, attackCooldown: 1.6,
    drop: { ember: 2 }, xp: 1, blurb: 'Lobs burning coals. Drops the ember shards you need.',
  },
  stalker: {
    name: 'Night Stalker', role: 'Night-only apex shadow', hp: 12, speed: 158, damage: 14,
    radius: 17, color: '#2a2438', dark: '#171224', attackRange: 34, attackCooldown: 1.3,
    drop: { ember: 3 }, xp: 2, blurb: 'Fears firelight. Never seen before dusk, never survives dawn.',
  },
  moth: {
    name: 'Ember Moth', role: 'Harmless glow-moth', hp: 1, speed: 46, damage: 0,
    radius: 6, color: '#ffb85a', dark: '#c27a1e', attackRange: 0, attackCooldown: 0,
    drop: {}, xp: 0, blurb: 'Drifts over the vents. Where moths gather, embers are near.',
  },
};

export const RECIPES = [
  {
    id: 'campfire', name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 },
    blurb: 'Warmth + light. Wolves keep their distance; the Stalker will not enter its glow.',
    effect: 'Builds a lit fire: +warmth, +light radius 190, heals nearby.',
  },
  {
    id: 'spear', name: 'Wooden Spear', key: '2', cost: { wood: 3, stone: 1 },
    blurb: 'Reach and bite: double damage, longer swing, faster kills at night.',
    effect: 'Weapon: damage 1 -> 2, attack range 72 -> 96.',
  },
  {
    id: 'axe', name: 'Stone Axe', key: '3', cost: { wood: 2, stone: 2 },
    blurb: 'Fells pines and cracks obsidian nearly twice as fast.',
    effect: 'Tool: gather time 0.65s -> 0.38s.',
  },
  {
    id: 'torch', name: 'Torch', key: '4', cost: { wood: 1, ember: 1 },
    blurb: 'A fistful of fire. Pushes the dark back and slows your warmth drain.',
    effect: 'Carried light radius 130; warmth drain halved at night.',
  },
  {
    id: 'shelter', name: 'Shelter', key: '5', cost: { wood: 8, stone: 4 },
    blurb: 'Ashwood walls and a hide roof. Rest inside to mend wounds through the storm.',
    effect: 'Builds a shelter: heal 2 hp/s inside, blocks Ash Storm drain.',
  },
  {
    id: 'stew', name: 'Berry Stew', key: '6', cost: { berry: 3, ember: 1 },
    blurb: 'Emberberries simmered over coals. Hot, sweet, and mending.',
    effect: 'Eaten at once: +45 hunger, +18 health.',
  },
  {
    id: 'charm', name: 'Ember Charm', key: '7', cost: { ember: 3, stone: 2 },
    blurb: 'A shard worn close. Ash Wolves hesitate; the pack thins before it.',
    effect: 'Passive: wolves approach 35% slower and break off sooner.',
  },
];

export const WEATHER = {
  stormChancePerDay: 0.55,
  stormMinLength: 18,
  stormMaxLength: 30,
  stormWarmthDrain: 2.2,
};

export const WAVES = {
  // night number -> what the dark sends. Night 1 is a warning; night 7 is the siege.
  1: { wolf: 2, imp: 1, stalker: 0 },
  2: { wolf: 3, imp: 2, stalker: 1 },
  3: { wolf: 4, imp: 2, stalker: 1 },
  4: { wolf: 4, imp: 3, stalker: 1 },
  5: { wolf: 5, imp: 3, stalker: 2 },
  6: { wolf: 6, imp: 4, stalker: 2 },
  7: { wolf: 7, imp: 5, stalker: 3 },
};

export const TIPS = [
  'Gather by day. The Ridge wolves hunt at dusk.',
  'A campfire is a wall the Night Stalker will not cross.',
  'Ember Imps drop the shards every good recipe needs.',
  'Berry Stew mends more than berries alone ever will.',
  'Shelter + campfire: the only way to sleep through an Ash Storm.',
  'The Ember Charm thins the wolf pack before it reaches you.',
  'Torches halve the cold. Craft one before your first night.',
  'Moths gather where embers vent. Follow the glow.',
];

export const LOG_LINES = [
  'Day 1 — Washed up on Emberfall Isle. The volcano never sleeps here.',
  'The ash tastes of smoke and salt. Something howls on the Ridge.',
  'Found emberberries. Sour, but they keep the hunger down.',
  'An Ember Imp lobbed a coal at me. It dropped a shard when it fled.',
  'Built my first campfire. The dark pulled back a little.',
  'Night falls fast here. The Stalker owns the hours after dusk.',
  'The Ash Storm came without warning. Shelter is not a luxury.',
  'Seven nights. That is the price of leaving this isle.',
];
