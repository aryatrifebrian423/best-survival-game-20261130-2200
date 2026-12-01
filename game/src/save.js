// Emberfall Isle — best-run record. One job: remember the survivor's best run
// on this machine (nights, kills, crafts) and show it on the title screen.
// Guarded: storage may be unavailable (private mode, hosted page) — then it is
// simply skipped, never an error.
const KEY = 'emberfall-isle-best-v1';

export function loadBest() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return null;
    return {
      nights: data.nights | 0,
      kills: data.kills | 0,
      crafted: data.crafted | 0,
      won: !!data.won,
    };
  } catch {
    return null;
  }
}

export function saveBest(stats, won) {
  try {
    const prev = loadBest() || { nights: 0, kills: 0, crafted: 0, won: false };
    const next = {
      nights: Math.max(prev.nights, stats.nightsSurvived),
      kills: Math.max(prev.kills, stats.kills),
      crafted: Math.max(prev.crafted, stats.crafted),
      won: prev.won || won,
    };
    window.localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}
