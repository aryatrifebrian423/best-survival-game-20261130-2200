// Emberfall Isle — objectives. One job: the milestone chain that teaches the
// loop (gather -> craft -> build -> survive), with a small reward per step.
export function createObjectives() {
  return [
    {
      id: 'gather10', text: 'Gather 10 wood from Ashwood Pines',
      done: false, reward: { berry: 2 },
      check: (s) => (s.gathered.wood || 0) >= 10,
    },
    {
      id: 'craftfire', text: 'Craft a Campfire (key 1)',
      done: false, reward: { ember: 1 },
      check: (s) => s.crafted.includes('campfire'),
    },
    {
      id: 'craftspear', text: 'Craft a Wooden Spear (key 2)',
      done: false, reward: { stone: 2 },
      check: (s) => s.player.hasSpear,
    },
    {
      id: 'killwolf', text: 'Slay an Ash Wolf',
      done: false, reward: { berry: 3 },
      check: (s) => (s.kills.wolf || 0) >= 1,
    },
    {
      id: 'shelter', text: 'Raise a Shelter before Night 3 (key 5)',
      done: false, reward: { ember: 2 },
      check: (s) => s.crafted.includes('shelter'),
    },
    {
      id: 'survive3', text: 'Survive 3 nights',
      done: false, reward: { wood: 5, stone: 3 },
      check: (s) => s.stats.nightsSurvived >= 3,
    },
    {
      id: 'killstalker', text: 'Slay a Night Stalker',
      done: false, reward: { ember: 3 },
      check: (s) => (s.kills.stalker || 0) >= 1,
    },
    {
      id: 'master', text: 'Survive all 7 nights — master the isle',
      done: false, reward: {},
      check: (s) => s.stats.nightsSurvived >= 7,
    },
  ];
}

/** Check every objective; grant rewards and log completions. */
export function updateObjectives(state) {
  for (const obj of state.objectives) {
    if (obj.done) continue;
    if (!obj.check(state)) continue;
    obj.done = true;
    for (const [res, n] of Object.entries(obj.reward)) {
      state.player.inv[res] = (state.player.inv[res] || 0) + n;
    }
    const rewardText = Object.entries(obj.reward)
      .map(([res, n]) => `+${n} ${res}`)
      .join(', ');
    state.log.push(`DONE: ${obj.text}${rewardText ? ` — reward ${rewardText}.` : ''}`);
    state.banner = { text: 'OBJECTIVE COMPLETE', sub: obj.text, t: 2.5 };
    if (state.sfx) state.sfx.craft();
  }
}

/** The next unfinished objective, for the HUD's objective line. */
export function currentObjective(state) {
  return state.objectives.find((o) => !o.done) || state.objectives[state.objectives.length - 1];
}
