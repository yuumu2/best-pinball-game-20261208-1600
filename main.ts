// Package the playable watch and its rendered contact sheet for the contest runner.
// Presentation pass 1 covers the twist plaque, score equations, pill labels, and luminous shift beam.
// Presentation pass 2 fits the Crown footer and adds the outlane pill.
// Presentation pass 3 raises the outlane pill clear of the clutch tag.
// Presentation pass 4 lifts the Chime Fork card clear of the outlane pill.
// Presentation pass 5 fixes the coil tag to its true value, pills the Roman numerals, and adds the debrief census.
// Presentation pass 6 moves the Dial vault label above the vault, clear of the VI numeral.
// Presentation pass 7 fixes the Chime Fork cash value to its true formula value.
// Presentation pass 8 restages frame 1 in OVERDRIVE (x10) and adds the debrief ledger gap line.
// Presentation pass 9 adds the lighting/materiality pass: glass sheen, specular jewels, comet trails, fracture rings, and score backlight.
// Presentation pass 10 restages frame 1 as the real glass save (ball plunging into the Dial centre drain, tether to the Works save post at the same (x, y), prose plaque removed) and floats the Bench and Post-Mortem panels over the dimmed live twin tables.
// Presentation pass 11 hides the tether beam behind the Crown spine, adds a title band over the Bench/Post-Mortem live backdrops, and adds the frame-1 chase line (TO BEAT BREGUET).
// Presentation pass 12 restages the Bench as the interval before the extra ball (ball 4 of 4, Split-Crown already installed, Chronometer held), so the four frames read as one run with no contradictions.
// Presentation pass 13 (final) lightens the Bench/Post-Mortem backdrops so the live tables read behind the panels, adds the census to the Crown spine on the play frames, enlarges and rims the ball with a stronger wake, restages frame 2 around the through-glass vault breach (second ball in the Bypass Pocket, fork preserved), and sets a moonphase disc inside the Dial vault.
// Presentation pass 14 reconciles the debrief ledger with frame 1: the Clutch Saves bucket rises to 165,000 so it can contain the staged 150,000 glass save, and Dial Contracts falls by the same 30,000 to 172,700, keeping the 987,400 total exact.
// Presentation pass 15 is the final overhaul: lit playfields (chevron shot guides, a jewel insert ring on the Dial, an escapement power ring on the Works), engraved floor labels instead of pills, the fork as a compact strip, and one coherent victorious 2,940,000 Grandmaster run staged across all four frames — breach climax, glass save, bench, post-mortem.
// Presentation pass 16 reorders the sheet so the Bench interval (frame 2) precedes the Ball 4 glass save (frame 3), moves the B4 drain-map marker onto the Oil Sump side of the Works, and adds a subtle glow to the first two Bench mod cards.
// Presentation pass 17 finishes the depth and kinetics: cast shadows and a lamp-pool vignette give the Dial depth, comet wakes and impact sparks animate the balls, the fork collapses into a slim bottom-edge bar, the Crown lower slot is unified across play frames (installed mods plus the Breguet chase on both), the frame-1 tags move clear of the VI target and the shift beam, and the screenshot files are renamed to match their scenes.
// Presentation pass 18 (last micro-fix) floats the Bell-Gate Fork bar up into the Dial's lower-center basin above the slingshots, so the flippers and the save ball sit fully clear below it and the through-glass beam passes under the bar without crossing its formula text.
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
console.log('DIAL & WORKS package complete · ' + dossier.byteLength + ' dossier bytes · ' + destination + ' · presentation passes 1-18');
