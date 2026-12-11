import { coils, offsets, posts, rampSplines, rails, threats, palette } from '../config.js';
import { draft, mods, regulators } from '../mods.js';
import { archLines, dot, drawTable, frame, gradient, line, rect, screw, text, walnut } from './tableCache.js';
import { ballImage, paintLighting } from './playfieldRenderer.js';

export function board(g, cached) {
  cached(g, 'board', 768, 480, 0, 0, layer => {
    walnut(layer, 0, 0, 768, 480);
    frame(layer, 8, 8, 752, 464, '#211b22', '#c49354');
    frame(layer, 13, 13, 742, 454, gradient(layer, 0, 13, 752, 468, ['#31262c', '#231f28', '#191b25']), '#886345');
    for (const x of [19, 749]) for (const y of [19, 461]) screw(layer, x, y, 3.5);
  });
}
export function liveBackdrop(g, s, cached) {
  rect(g, 312, 8, 144, 464, '#241a20');
  for (let face = 0; face < 2; face++) {
    g.save();
    g.translate(offsets[face], 8);
    cached(g, 'table-' + [face, s.threat, ...s.mods].join('-'), 304, 464, 0, 0, layer => drawTable(layer, face, s));
    for (const ball of s.backdropBalls ?? []) {
      if (ball.face === face) ballImage(g, ball.x, ball.y, ball.z);
    }
    paintLighting(g, s, face, true);
    g.restore();
  }
  rect(g, 0, 0, 768, 480, '#100c1640');
  rect(g, 0, 0, 768, 102, '#100c16');
  line(g, [[0, 102], [768, 102]], '#c4935466', 1);
  line(g, [[8, 8], [760, 8], [760, 472], [8, 472], [8, 8]], '#c49354', 2);
}
export function schematic(g, face, x, y, scale, deaths = []) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  const fill = face ? '#333b47' : '#e9dbc0';
  const ink = face ? '#bc9674' : '#725e54';
  frame(g, 0, 0, 304, 464, fill, '#c29c70');
  for (const [ax, ay, bx, by] of rails[face]) line(g, [[ax, ay], [bx, by]], ink, 4);
  for (const path of archLines) line(g, path, ink, 4);
  for (const path of rampSplines[face]) line(g, path, ink, 4);
  for (const [a, b, r] of coils[face]) dot(g, a, b, r, face ? '#784b44' : '#c49560', ink, 3);
  if (posts[face]) dot(g, ...posts[face], '#844658', ink);
  line(g, [[99, 397], [140, 413]], ink, 9);
  line(g, [[199, 397], [158, 413]], ink, 9);
  for (const death of deaths.filter(d => d.face === face)) {
    const dx = Math.max(24, Math.min(280, death.x)), dy = Math.min(429, death.y);
    dot(g, dx, dy, 23, '#65283b', palette.red, 4);
    text(g, String(death.number), dx, dy + 9, 27, '#fff2de', 'center');
  }
  g.restore();
}
export function renderBench(g, s, cached) {
  if (s.liveBackdrop) liveBackdrop(g, s, cached); else board(g, cached);
  text(g, 'INTERVAL SERVICE  /  BALL ' + s.number + ' OF ' + s.limit, 32, 39, 9, '#d6ad79');
  text(g, 'The Watchmaker’s Bench', 31, 76, 33, '#fae5c4', 'left', true);
  text(g, s.cogs + ' BRASS COGS', 735, 62, 13, '#ffd591', 'right');
  frame(g, 30, 94, 289, 244, '#2e252db8', '#99714f');
  text(g, 'Table Census & Threat Forecast', 43, 118, 15, '#f5deb7', 'left', true);
  schematic(g, 0, 44, 132, .267);
  schematic(g, 1, 132, 132, .267);
  text(g, 'THE DIAL', 84, 269, 8, '#dbc09b', 'center');
  text(g, 'THE WORKS', 172, 269, 8, '#dbc09b', 'center');
  for (const [i, threat] of threats.entries()) {
    if (i === s.threat) rect(g, 43, 279 + i * 16, 262, 14, '#523827');
    text(g, (i === s.threat ? '▸  ' : '    ') + threat, 51, 290 + i * 16, 8.5, i === s.threat ? palette.amber : '#c6ab91');
  }
  text(g, 'WIDE DRAINS · SHUTTER SHUT 8s · SNAP LOCKS THE GLASS', 51, 334, 7, '#a98f76');
  for (const [i, goal] of (s.previousContract ?? s.contract).entries()) {
    text(g, goal.label, 225, 148 + i * 37, 7.8, '#d6bba3');
    text(g, goal.count + ' / ' + goal.goal, 225, 164 + i * 37, 12, '#f5ddb1', 'left', true);
  }
  text(g, 'Coupled Mod Draft', 335, 112, 16, '#f5deb7', 'left', true);
  for (const [index, id] of draft(s).entries()) {
    const m = mods[id], y = 126 + index * 71;
    const installed = s.selected === id + 1;
    if (index < 2) frame(g, 332, y - 3, 408, 70, '#c8996430', '#e8b26a8c');
    frame(g, 335, y, 402, 64, installed ? '#2c3932b8' : '#332936b8', installed ? '#b7bb84' : '#84684e');
    frame(g, 347, y + 12, 26, 27, '#261f29', '#8b6b50');
    text(g, String(index + 1), 360, y + 31, 17, '#e4bc88', 'center', true);
    text(g, m.name, 386, y + 20, 16, '#ffedcf', 'left', true);
    text(g, installed ? 'INSTALLED' : m.cost + ' COGS', 720, y + 20, 9, installed || m.cost <= s.cogs ? '#e9bd80' : '#aa9281', 'right');
    text(g, '+  ' + m.gain, 387, y + 39, 9.3, palette.green);
    text(g, '−  ' + m.loss, 387, y + 53, 9.3, palette.red);
  }
  frame(g, 30, 350, 707, 103, '#29232cb8', '#99714f');
  text(g, 'Regulator Lever', 45, 373, 16, '#f5deb7', 'left', true);
  line(g, [[92, 403], [678, 403]], '#7e604c', 2);
  for (const [i, r] of regulators.entries()) {
    const x = 135 + i * 249;
    dot(g, x, 403, i === s.regulatorIndex ? 8 : 5, i === s.regulatorIndex ? '#e9ba76' : '#5d4943', '#d5a873');
    text(g, r.name.toUpperCase(), x, 393, 9, '#f2ca91', 'center');
    text(g, r.math, x - (i === 2 ? 7 : 0), 424, 8.15, '#e0ccba', 'center');
  }
  text(g, '1–3 DRAFT  ·  ← → SET BEAT', 45, 443, 8, '#c5aa96');
  text(g, '2 FACES · 6 BUMPERS · 4 TARGETS · 3 RAMPS · 6 MODS · 480Hz PHYSICS', 384, 443, 8, '#d6ad79', 'center');
  text(g, 'ENTER  /  PLUNGE', 721, 443, 9, '#ffd694', 'right');
}
