import { palette, threats } from '../config.js';
import { mods } from '../mods.js';
import { format } from '../scoring.js';
import { dot, frame, gear, gradient, line, rect, screw, text, walnut } from './tableCache.js';

export function renderSpine(g, s, cached) {
  cached(g, 'crown', 144, 464, 312, 8, layer => {
    walnut(layer, 0, 0, 144, 464);
    for (const x of [0, 3, 140, 143]) line(layer, [[x, 1], [x, 462]], x % 3 ? '#7c5435' : '#c09b63');
    for (const y of [9, 455]) for (const x of [10, 134]) screw(layer, x, y);
  });
  text(g, 'DIAL & WORKS', 384, 32, 16, '#ffebc3', 'center', true);
  text(g, 'T H E   C R O W N', 384, 48, 8, '#dba968', 'center');
  frame(g, 324, 60, 120, 38, '#191a24', '#b18b50');
  rect(g, 328, 64, 112, 30, gradient(g, 0, 64, 0, 94, ['#24212b', '#12131c', '#332825']));
  dot(g, 384, 76, 44, '#ffca7a14');
  dot(g, 384, 76, 30, '#ffca7a1c');
  const digits = format(s.score);
  const spacing = Math.min(14, 108 / digits.length);
  for (const [i, digit] of [...digits].entries()) {
    const x = 384 + (i - (digits.length - 1) / 2) * spacing;
    if (digit !== ',') frame(g, x - spacing / 2 + 1, 66, spacing - 2, 26, '#1f1d23', '#3d3131');
    text(g, digit, x, 86, Math.min(21, spacing * 1.6), '#fff0c9', 'center', true);
  }
  if (s.tension >= 90) {
    dot(g, 384, 148, 47, '#ffca7a12');
    dot(g, 384, 148, 38, '#ffca7a1a');
  }
  dot(g, 384, 148, 40, '#271d21', '#b68b58', 1.5);
  gear(g, 384, 148, 35, 28, .13, '#a67a4d');
  dot(g, 384, 148, 26, '#201b25', '#8d6848');
  text(g, '×' + s.multiplier, 384, 157, 27, '#ffddb1', 'center', true);
  text(g, s.tension >= 90 ? 'OVERDRIVE' : 'MULTIPLIER', 384, 197, 8, '#e9c78e', 'center');
  for (let i = 0; i < 3; i++) {
    dot(g, 360 + i * 24, 220, 8, '#211a25', '#bc925a');
    dot(g, 360 + i * 24, 220, 4.4, i < s.pips ? palette.cyan : '#493a3e');
  }
  text(g, 'SHIFT PIPS', 384, 241, 8, '#dec394', 'center');
  frame(g, 324, 253, 120, 64, '#261e22', '#a88151');
  text(g, 'MAINSPRING TENSION', 384, 268, 8, '#eed4a6', 'center');
  for (let i = 0; i < 22; i++) {
    const x = 334 + i * 4.7;
    line(g, [[x + 2, 278], [x, 290]], i / 22 * 100 < s.tension ? s.tension >= 75 ? palette.amber : '#d89e6d' : '#584346', 2.2);
  }
  text(g, Math.round(s.tension) + '%', 384, 307, 14, s.tension >= 75 ? palette.amber : '#e3c096', 'center', true);
  frame(g, 324, 321, 120, 62, '#312326', '#a88151');
  text(g, s.snap ? 'MAINSPRING SNAP' : s.scene === 3 ? 'MAINSPRING SNAP AT 100%' : 'THREAT FORECAST', 384, 333, 7.8, palette.amber, 'center');
  text(g, s.snap ? 'GLASS LOCKED ' + s.snap.toFixed(1) + 's' : s.scene === 3 ? '→ GLASS LOCKED' : threats[s.threat], 384, 347, 8.3, s.snap ? palette.red : '#ffcf95', 'center');
  const detent = s.threat === 1 && s.elapsed < 8 && !s.mods.includes(2);
  text(g, s.scene === 1 ? 'DETENT SHUTTER 8s' : detent ? 'RELEASE IN ' + Math.ceil(8 - s.elapsed) + 's' :
    s.regulator.name.toUpperCase(), 384, 361, 8, '#e2ad83', 'center');
  const caption = s.scene === 3 ? 'AT 100% · NO SHIFTING 6s' : s.snap ? 'GLASS LOCKED · WAIT IT OUT' :
    ['WIDE DRAIN · NO KICKBACK', 'VAULT SHUT · FIRST 8s', 'SNAP AT 100% · GLASS LOCKED 6s'][s.threat];
  text(g, caption, 384, 374, 6.8, '#c8a37e', 'center');
  text(g, 'BALL ' + s.number + ' / ' + s.limit + '  ·  ' + s.cogs + ' COG' + (s.cogs === 1 ? '' : 'S'), 384, 398, 9, '#efd4a5', 'center');
  let slot = 408;
  for (const id of s.mods.slice(0, 3)) { text(g, mods[id].name, 384, slot, 7.5, '#eab77c', 'center'); slot += 9; }
  text(g, 'TO BEAT BREGUET · 2,900,000', 384, slot + 1, 8.5, palette.amber, 'center');
  text(g, format(Math.max(0, 2900000 - s.score)) + ' TO GO', 384, slot + 10, 7.5, '#c8a37e', 'center');
  if (s.notice?.time > 0 && !s.scene) {
    const color = palette[s.notice.kind] ?? palette.gold;
    frame(g, 317, 405, 134, 36, '#241c25', color);
    text(g, s.notice.title, 384, 419, 8.2, color, 'center');
    text(g, s.notice.detail ?? '', 384, 433, 7.3, '#ffdeb1', 'center');
  }
  line(g, [[332, slot + 17], [436, slot + 17]], '#a8815166', 1);
  text(g, '2 FACES · 6 BUMPERS · 4 TARGETS', 384, slot + 25, 8, '#eccd95', 'center');
  text(g, '3 RAMPS · 6 MODS · 480Hz PHYSICS', 384, slot + 34, 8, '#eccd95', 'center');
  text(g, 'SPACE: THROUGH-GLASS SHIFT', 384, slot + 43, 7.5, palette.cyan, 'center');
}
