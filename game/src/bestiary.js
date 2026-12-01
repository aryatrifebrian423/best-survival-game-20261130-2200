// Emberfall Isle — the bestiary. One job: everything the survivor has learned
// about the isle's creatures, shown on the H key and in the pause screen.
import { CREATURE_DEFS } from './config.js';

export const BESTIARY = [
  {
    kind: 'wolf',
    title: 'ASH WOLF — Pack Hunter',
    lines: [
      'Hunts in threes along the Obsidian Ridge.',
      'Its howl at dusk is a countdown, not a warning.',
      'Will not step into campfire light. Will wait at its edge.',
      'An Ember Charm thins the pack before it reaches you.',
    ],
    beat: 'Spear + dodge roll. Kill one and the pack hesitates.',
  },
  {
    kind: 'imp',
    title: 'EMBER IMP — Fire-Thrower',
    lines: [
      'Lobs burning coals from beyond spear range.',
      'Nests near the vents of Ember Shore.',
      'Drops the ember shards every good recipe needs.',
      'Flees when you close the distance — chase it down.',
    ],
    beat: 'Roll through the coals, close in, two spear hits.',
  },
  {
    kind: 'stalker',
    title: 'NIGHT STALKER — Apex Shadow',
    lines: [
      'Never seen before dusk. Never survives dawn.',
      'Fastest thing on the isle. One hit takes 14 health.',
      'Firelight is a wall it will not cross — it circles instead.',
      'Its eyes are the last thing you see in the dark.',
    ],
    beat: 'Fight only inside your firelight. Never in the open dark.',
  },
  {
    kind: 'moth',
    title: 'EMBER MOTH — Harmless Glow',
    lines: [
      'Drifts over the ember vents, wings full of light.',
      'Where moths gather, ember shards are near.',
      'The only gentle thing on Emberfall Isle.',
    ],
    beat: 'Leave it be. Follow it to the vents.',
  },
  {
    kind: 'storm',
    title: 'ASH STORM — The Isle Itself Attacks',
    lines: [
      'From Day 3, the sky turns to cinders without warning.',
      'Warmth drains twice as fast; the dark closes in.',
      'A shelter stops the drain entirely. A campfire halves it.',
      'The storm is why you build before Night 3, not during it.',
    ],
    beat: 'Get inside a shelter, or stand in your firelight and wait it out.',
  },
  {
    kind: 'vent',
    title: 'EMBER VENT — The Isle Breathes Fire',
    lines: [
      'Cracks in the black sand that hiss and glow orange.',
      'Moths gather over them; imps nest beside them.',
      'Harvest 2 ember shards per vent — the bottleneck of every recipe.',
      'Vents regrow after a minute, like everything else here.',
    ],
    beat: 'Follow the moths. Bring an axe: vents harvest faster with one.',
  },
];

export function bestiaryEntry(kind) {
  return BESTIARY.find((b) => b.kind === kind);
}

/** One-line dossier stats for a creature, for the bestiary panel. */
export function creatureStats(kind) {
  const d = CREATURE_DEFS[kind];
  return `HP ${d.hp} · Speed ${d.speed} · Hit ${d.damage} · ${d.role}`;
}
