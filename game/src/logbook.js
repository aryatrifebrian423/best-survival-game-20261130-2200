// Emberfall Isle — the survivor's log. One job: the running feed of what just
// happened, the day's journal line, and the rotating tip in the corner.
import { LOG_LINES, TIPS } from './config.js';

export const LOG_MAX = 6;

/** Push a line to the feed (newest last, capped). */
export function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > LOG_MAX) state.log.splice(0, state.log.length - LOG_MAX);
}

/** The journal line for the current day, shown under the objective. */
export function journalLine(day) {
  return LOG_LINES[Math.min(day - 1, LOG_LINES.length - 1)];
}

/** Tip of the moment, rotating every 12 seconds of play. */
export function currentTip(state) {
  const idx = Math.floor(state.time / 12) % TIPS.length;
  return TIPS[idx];
}
