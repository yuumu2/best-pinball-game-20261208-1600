// Package the playable watch and its rendered contact sheet for the contest runner.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildDossier, DOSSIER_MAX_BYTES, GAME_PATH_MAX_BYTES } from './vendor/makefun-game.ts';

const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
mkdirSync(destination, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  cpSync(join(import.meta.dirname, folder), join(destination, folder), { recursive: true });
}
const dossier = buildDossier(destination, {
  text_max_bytes: Math.min(DOSSIER_MAX_BYTES, 1.5 * 1024 * 1024),
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
});
writeFileSync(join(destination, 'dossier.json'), dossier);
console.log('DIAL & WORKS package complete · ' + dossier.byteLength + ' dossier bytes · ' + destination);
