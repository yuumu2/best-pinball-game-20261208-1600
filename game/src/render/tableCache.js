import { arch, coils, numerals, posts, rampSplines, slings, targets, vault, wheel } from '../config.js';
import { bank } from '../physics.js';

export function text(g, str, x, y, size = 12, color = '#ead9b3', align = 'left', serif = false) {
  g.fillStyle = color;
  g.textAlign = align;
  g.font = (serif ? '500 ' : '700 ') + size + 'px ' + (serif ? 'Georgia, serif' : 'Arial, sans-serif');
  g.fillText(str, x, y);
}
export function rect(g, x, y, w, h, fill) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
}
export function line(g, points, color, width = 1) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (const p of points.slice(1)) g.lineTo(...p);
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = width;
  g.stroke();
}
export function dot(g, x, y, r, fill, edge, width = 1) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(); }
}
export function gradient(g, x, y, a, b, colors) {
  const grad = g.createLinearGradient(x, y, a, b);
  colors.forEach((color, i) => grad.addColorStop(i / Math.max(1, colors.length - 1), color));
  return grad;
}
export function screw(g, x, y, r = 3) {
  dot(g, x, y, r, '#b79456', '#4a3325');
  line(g, [[x - r / 2, y + r / 2], [x + r / 2, y - r / 2]], '#4d3728');
}
export function frame(g, x, y, w, h, fill, edge = '#957347') {
  rect(g, x, y, w, h, edge);
  rect(g, x + 1, y + 1, w - 2, h - 2, fill);
}
export function labelPill(g, str, x, y, dark) {
  const w = str.length * 4.6 + 14;
  frame(g, x - w / 2, y - 6.5, w, 13, dark ? '#141927' : '#f7ecd2', '#8a6a44');
  text(g, str, x, y + 3, 8, dark ? '#ecd4a8' : '#33465d', 'center');
}
export function engrave(g, str, x, y, dark) {
  text(g, str, x, y, 8, dark ? '#e8cba059' : '#4a3b2c4d', 'center');
}
export function walnut(g, x, y, w, h) {
  rect(g, x, y, w, h, gradient(g, x, y, x + w, y, ['#271714', '#503024', '#271814', '#3e241d']));
  for (let i = 0; i < w / 1.8; i++) {
    const pts = Array.from({ length: 29 }, (_, j) => [
      Math.max(x, Math.min(x + w, x + i * 1.8 + Math.sin(j * .32 + i * .09) * 2 + Math.sin(j * .73 + i) * .7)),
      y + j * h / 28,
    ]);
    line(g, pts, i % 3 ? '#9c68412c' : '#140f0e76', i % 4 ? .55 : 1.2);
  }
}
function rose(g, x, y, size, color, teeth, rings) {
  for (let ring = 0; ring < rings; ring++) {
    const points = [];
    for (let i = 0; i <= 240; i++) {
      const a = i / 240 * Math.PI * 2;
      const r = size + ring * 2.5 + 11 * Math.cos(teeth * a + ring * .19) + 3 * Math.cos(teeth * 2 * a);
      points.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    line(g, points, color, .55);
  }
}
export function gear(g, x, y, radius, count, rotation, color) {
  const pts = [];
  for (let i = 0; i <= count * 4; i++) {
    const a = i / (count * 4) * Math.PI * 2 + rotation;
    const r = radius - (i % 4 === 0 || i % 4 === 3 ? 3 : 0);
    pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
  }
  line(g, pts, color, 2.3);
  dot(g, x, y, radius - 6, null, color, .7);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + rotation;
    line(g, [[x, y], [x + Math.cos(a) * (radius - 6), y + Math.sin(a) * (radius - 6)]], color, 2);
  }
  dot(g, x, y, 4, '#9d4455', color);
}
export const archLines = arch.map(([x, y, r, start, end]) => Array.from({ length: 22 }, (_, i) => {
  const a = start + (end - start) * i / 21;
  return [x + r * Math.cos(a), y + r * Math.sin(a)];
}));
function mechanism(g, x, y, r, dark) {
  dot(g, x, y, r + 10, dark ? '#ff9a5c14' : '#ffd9771c');
  dot(g, x, y, r + 5, dark ? '#ff9a5c1e' : '#ffd97726');
  dot(g, x + 2, y + 4, r + 3, '#0e18236e');
  const metal = dark ? ['#652e22', '#f0aa64', '#824634', '#2c2023'] : ['#7e5326', '#fff0b7', '#b48445', '#5b3a25'];
  dot(g, x, y, r + 1, gradient(g, x - r, y - r, x + r, y + r, metal), dark ? '#df9a64' : '#7e5a33');
  for (let i = 2; i < r - 6; i += 2) dot(g, x, y, r - i, null, i % 4 ? '#422a227d' : '#fbe2aa7a', .65);
  dot(g, x, y, r * .47, dark ? '#592332' : '#233956', '#f5ca8c', 1.3);
  dot(g, x, y, r * .31, gradient(g, x - 5, y - 6, x + 7, y + 8, dark ? ['#fab3ae', '#ab4050', '#381524'] : ['#afe0ed', '#375f8b', '#1e2a45']));
  dot(g, x - 2, y - 3, 2, '#fff4d0');
  const highlight = Array.from({ length: 9 }, (_, i) => {
    const angle = -2.4 + .9 * i / 8;
    return [x + r * .62 * Math.cos(angle), y + r * .62 * Math.sin(angle)];
  });
  line(g, highlight, '#ffffffcc', 1.6);
}
export function drawTable(g, face, state) {
  const dark = !!face;
  const base = dark ? ['#38444e', '#222934', '#141921'] : ['#fffae9', '#f4ecd8', '#d3bb96'];
  const ink = dark ? '#cdad88' : '#33465d';
  frame(g, 0, 0, 304, 464, '#1a1618', '#805b3b');
  frame(g, 4, 4, 296, 456, gradient(g, 20, 30, 290, 460, base), '#c49b65');
  // Fine parallel cuts follow the direction of the bezel polish.
  for (let i = 0; i < 220; i++) {
    const x = 10 + i * 1.29;
    line(g, [[x, 32], [x + .6, 34]], i % 3 ? '#e9be765e' : '#48332242', .5);
    line(g, [[x, 455], [x + .6, 457]], i % 3 ? '#e9be765e' : '#48332242', .5);
  }
  g.strokeStyle = dark ? '#8f7661' : '#7b684a';
  g.lineWidth = .7;
  g.strokeRect(8, 8, 288, 448);
  rose(g, 151, 214, 64, dark ? '#bfa59624' : '#6f664e34', dark ? 11 : 17, 17);
  rose(g, 151, 214, 103, dark ? '#d6c6ad20' : '#b3864d50', 12, 7);
  const sheen = g.createLinearGradient(30, 0, 200, 464);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(.5, dark ? 'rgba(210,240,255,0.05)' : 'rgba(210,240,255,0.10)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sheen;
  g.beginPath();
  g.moveTo(60, 4);
  g.lineTo(150, 4);
  g.lineTo(60, 460);
  g.lineTo(-30, 460);
  g.closePath?.();
  g.fill();

  const streak = g.createLinearGradient(170, 0, 300, 464);
  streak.addColorStop(0, 'rgba(255,255,255,0)');
  streak.addColorStop(.5, dark ? 'rgba(210,240,255,0.04)' : 'rgba(210,240,255,0.07)');
  streak.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = streak;
  g.beginPath();
  g.moveTo(215, 4);
  g.lineTo(245, 4);
  g.lineTo(150, 460);
  g.lineTo(120, 460);
  g.closePath?.();
  g.fill();

  g.strokeStyle = 'rgba(10,8,14,0.10)';
  g.lineWidth = 2;
  for (const inset of [9, 11, 13]) {
    g.strokeRect(inset, inset, 304 - 2 * inset, 464 - 2 * inset);
  }
  if (dark) {
    gear(g, 73, 184, 47, 23, .17, '#9a684c8c');
    gear(g, 205, 142, 40, 19, .44, '#9a684c83');
    gear(g, 178, 283, 47, 25, .27, '#b68a5d80');
  }
  for (let i = 0; i < 60; i++) {
    const a = i * Math.PI / 30;
    const r = i % 5 ? 127 : 122;
    line(g, [[152 + Math.cos(a) * r, 219 + Math.sin(a) * r * 1.28],
      [152 + Math.cos(a) * 130, 219 + Math.sin(a) * 166.4]], ink + '80', i % 5 ? .65 : 1.5);
  }
  for (const [x, y] of [[12, 12], [292, 12], [12, 451], [292, 451]]) screw(g, x, y);
  text(g, dark ? 'THE WORKS' : 'THE DIAL', 152, 26, 21, ink, 'center', true);
  for (const [ax, ay, bx, by, r] of bank(state, face)) {
    line(g, [[ax + 2, ay + 3], [bx + 2, by + 3]], '#16162274', r * 2 + 3);
    line(g, [[ax, ay], [bx, by]], dark ? '#937253' : '#8e6c44', r * 2);
    line(g, [[ax - 1, ay - 1], [bx - 1, by - 1]], dark ? '#d9a377' : '#fff0b4', 1.25);
  }
  for (const path of archLines) {
    if (!dark) line(g, path.map(([x, y]) => [x + 3.5, y + 5]), '#3c2a1440', 11);
    line(g, path.map(([x, y]) => [x + 2, y + 3]), '#16162274', 9);
    line(g, path, dark ? '#937253' : '#8e6c44', 6);
    line(g, path.map(([x, y]) => [x - 1, y - 1]), dark ? '#d9a377' : '#fff0b4', 1.25);
  }
  for (const path of rampSplines[face]) {
    line(g, path.map(([x, y]) => [x + 5, y + 6]), '#100e184e', 18);
    line(g, path, dark ? '#643b32' : '#536a80', 15);
    line(g, path, dark ? '#da9b67' : '#dce7e4', 11);
    line(g, path, dark ? '#816057' : '#93adb7', 7);
    line(g, path, dark ? '#f7c38e' : '#f8fff0', 1);
  }
  for (const [x, y, r] of coils[face]) dot(g, x, y, r + 6, dark ? '#ff9a5c33' : '#ffd97740');
  for (const [x, y, r] of coils[face]) mechanism(g, x, y, r, dark);
  for (const [i, [x, y, bx, by]] of slings.entries()) {
    if (!dark) line(g, [[x + 2.5, y + 3.5], [bx + 2.5, by + 3.5], [x + (i ? -4 : 4) + 2.5, by - 7 + 3.5], [x + 2.5, y + 3.5]], '#3a2a1838', 5);
    line(g, [[x, y], [bx, by], [x + (i ? -4 : 4), by - 7], [x, y]], dark ? '#c58b65' : '#6b7d93', 3);
    screw(g, x, y, 2.4);
  }
  if (posts[face]) mechanism(g, ...posts[face], true);
  if (dark) {
    dot(g, ...wheel, '#352d32', '#d39569', 2);
    engrave(g, 'ESCAPEMENT', wheel[0], wheel[1] + 29, dark);
  } else {
    for (const [i, [x, y]] of targets.entries()) {
      dot(g, x, y - 15, 15, '#ffd9772e');
      rect(g, x - 10, y - 20, 24, 16, '#402e1c33');
      frame(g, x - 12, y - 23, 24, 16, '#f7ecd2', '#8a6a44');
      text(g, numerals[i], x, y - 10, 11, ink, 'center', true);
    }
  }
  dot(g, ...vault, 21, dark ? '#222d2f' : '#544736', '#b88a5c', 2);
  dot(g, ...vault, 15, null, '#e2b879');
  engrave(g, dark ? 'BYPASS POCKET' : 'MOONPHASE VAULT', vault[0], dark ? vault[1] + 34 : vault[1] - 30, dark);
  engrave(g, dark ? 'MAINSPRING SPIRAL' : 'CHIME WIREFORM', 113, 317, dark);
  engrave(g, dark ? 'OIL SUMP' : 'OUTLANE', 62, 370, dark);
  text(g, dark ? 'BALANCE-STAFF SAVE POST' : 'CENTRE ESCAPE DRAIN', 150, 441, 8, dark ? '#ecd4a8' : '#62495a', 'center');
  text(g, 'PLUNGER', 272, 447, 7, ink, 'center');
  if (!dark) {
    const pool = g.createRadialGradient(152, 205, 30, 152, 205, 300);
    pool.addColorStop(0, 'rgba(255,222,158,0.13)');
    pool.addColorStop(.55, 'rgba(255,222,158,0.03)');
    pool.addColorStop(1, 'rgba(56,36,18,0.20)');
    g.fillStyle = pool;
    g.fillRect(4, 4, 296, 456);
  }
}
export function makeCache(factory) {
  const layers = new Map();
  return function cached(g, id, w, h, x, y, paint) {
    if (!factory) {
      g.save();
      g.translate(x, y);
      paint(g);
      g.restore();
      return;
    }
    if (!layers.has(id)) {
      const canvas = factory(w * 2, h * 2);
      const context = canvas.getContext('2d');
      context.scale(2, 2);
      paint(context);
      if (layers.size >= 24) layers.delete(layers.keys().next().value);
      layers.set(id, canvas);
    }
    g.drawImage(layers.get(id), x, y, w, h);
  };
}
