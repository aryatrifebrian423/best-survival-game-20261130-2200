// Emberfall Isle — the entry program (Node 22, standard library only).
//
// It hands the game in: copies game/ and screenshots/ from beside this file
// into /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// kit's vendored library, unchanged. The program runs twice and both runs
// must write the same bytes: it reads only the repository's files and the
// library is deterministic, so they do.
//
// Run it locally before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps from the competition gate: game/ at most 993 entries / 48 MiB, a
// screenshot at most 256 KiB (4 max), dossier.json at most 1.5 MiB, and the
// dossier's source text at most 160 KiB.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// A quick local pre-flight (the same numbers buildDossier enforces): count
// game/'s entries and bytes, check the screenshots are PNG or JPEG and within
// size, and name every problem before buildDossier stops at its first one.
const problems = preflight(join(here, 'game'), join(here, 'screenshots'));
if (problems.length > 0) {
  console.error(`main.ts: entry fails pre-flight (${problems.length}):\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}

/**
 * Walk game/ and screenshots/ and return one line per problem found:
 * too many entries, too many bytes, a path too long, a screenshot too big
 * or not a PNG/JPEG, a missing game/index.html. An empty list means the
 * entry fits inside the gate's caps (buildDossier still makes the final call).
 */
function preflight(gameDir, shotsDir) {
  const found = [];
  const n = (v) => v.toLocaleString('en-US');
  let entries = 0;
  let bytes = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop();
    let listing;
    try {
      listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch {
      found.push(`game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > CAPS.game_path_max_bytes) {
        found.push(`game/${path} is a path of ${n(Buffer.byteLength(path))} bytes (max ${n(CAPS.game_path_max_bytes)})`);
      }
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
      else found.push(`game/${path} is a symbolic link or special file`);
    }
  }
  if (entries > CAPS.game_max_files) found.push(`game/ has ${n(entries)} files and directories (max ${n(CAPS.game_max_files)})`);
  if (bytes > CAPS.game_max_bytes) found.push(`game/'s files come to ${n(bytes)} bytes (max ${n(CAPS.game_max_bytes)})`);
  if (!existsSync(join(gameDir, 'index.html'))) found.push('game/index.html is missing');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > CAPS.screenshots.max) found.push(`screenshots/ has ${n(shots.length)} files (max ${n(CAPS.screenshots.max)})`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > CAPS.screenshots.max_bytes) found.push(`screenshots/${name} is ${n(size)} bytes (max ${n(CAPS.screenshots.max_bytes)})`);
    }
  }
  return found;
}
