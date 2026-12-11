import { coils, offsets, palette, rampSplines, targets, vault, wheel } from '../config.js';
import { flipper, shutterClosed } from '../physics.js';
import { clearance } from '../simulation.js';
import { format } from '../scoring.js';
import { dot, drawTable, frame, gear, gradient, line, rect, text } from './tableCache.js';

export function ballImage(g, x, y, z) {
  dot(g, x, y, 15, '#bfefff38');
  dot(g, x + (z ? 9 : 4), y + (z ? 10 : 5), 10, '#0a0e1ed9');
  dot(g, x, y, 9.4, '#131a29');
  dot(g, x, y, 8.4, gradient(g, x - 4, y - 6, x + 6, y + 7, ['#ffffff', '#d6e6ea', '#6f859b', '#253347']), '#e5edf4', .65);
  dot(g, x - 2.6, y - 3.1, 2.3, '#ffffff');
  dot(g, x + 2.4, y - 3.8, 1.2, '#ffffff');
}
function chevron(g, x, y, angle, color) {
  const c = Math.cos(angle), s = Math.sin(angle), px = -s, py = c;
  for (const [width, alpha] of [[5, .16], [2, .9]]) {
    g.globalAlpha = alpha;
    line(g, [[x - c * 5 + px * 5, y - s * 5 + py * 5], [x + c * 2, y + s * 2]], color, width);
    line(g, [[x - c * 5 - px * 5, y - s * 5 - py * 5], [x + c * 2, y + s * 2]], color, width);
  }
  g.globalAlpha = 1;
}
export function paintLighting(g, s, face, force = false) {
  if (!force && s.tension < 75 && s.multiplier < 6) return;
  const glow = face ? '#ff8a4d' : '#ffca72';
  for (const path of rampSplines[face]) {
    for (const t of [.22, .45, .68, .88]) {
      const pos = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(pos)), f = pos - i;
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      chevron(g, ax + (bx - ax) * f, ay + (by - ay) * f, Math.atan2(by - ay, bx - ax), face ? '#8adbab' : '#ffb85c');
    }
  }
  if (!face) {
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2, x = 151 + Math.cos(a) * 84, y = 214 + Math.sin(a) * 84;
      dot(g, x, y, 13.5, (k % 2 ? '#ffca72' : '#86b8ff') + '1c');
      dot(g, x, y, 10, (k % 2 ? '#ffca72' : '#86b8ff') + '38');
      dot(g, x, y, 5.5, '#241d2e', '#c9a45c', .8);
      dot(g, x, y, 2.6, k % 2 ? '#ffca72' : '#86b8ff');
    }
  } else {
    dot(g, wheel[0], wheel[1], 31, '#63cc9b26');
    dot(g, wheel[0], wheel[1], 29, null, '#63cc9b88', 4);
    dot(g, wheel[0], wheel[1], 29, null, '#a9ffd0', 1.2);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + .3;
      dot(g, wheel[0] + Math.cos(a) * 29, wheel[1] + Math.sin(a) * 29, 2.4, '#8adbab');
    }
  }
  for (const [i, [x, y, r]] of coils[face].entries()) {
    dot(g, x, y, r + 17, glow + '24');
    if (i === 1) {
      dot(g, x, y, r + 9, null, glow, 1.6);
      dot(g, x, y, r + 16, null, glow + '88', 1);
    }
  }
  dot(g, vault[0], vault[1], 27, (face ? '#63cc9b' : '#ffca72') + '2b');
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + .2, inner = 18, outer = k % 2 ? 23 : 27;
    line(g, [[vault[0] + Math.cos(a) * inner, vault[1] + Math.sin(a) * inner],
      [vault[0] + Math.cos(a) * outer, vault[1] + Math.sin(a) * outer]], face ? '#8adbab' : '#ffb85c', 1.4);
  }
}
function tag(g, str, x, y, color) {
  const width = str.length * 5.8 + 14;
  const left = Math.max(9, Math.min(295 - width, x - width / 2));
  frame(g, left, y - 13, width, 18, '#141927', color);
  text(g, str, left + width / 2, y, 9, color, 'center');
}
export function renderPlayfield(g, s, cached) {
  const active = s.balls[s.focus % s.balls.length];
  for (let face = 0; face < 2; face++) {
    g.save();
    g.translate(offsets[face], 8);
    cached(g, 'table-' + [face, s.threat, ...s.mods].join('-'), 304, 464, 0, 0, layer => drawTable(layer, face, s));
    if (!face) {
      for (const [i, [x, y]] of targets.entries()) {
        rect(g, x - 8.5, y - 1.5, 20, 8, '#402e1c30');
        frame(g, x - 10, y - 4, 20, 8, s.targets & 1 << i ? '#8f8c7f' : '#dbaa5d', '#725538');
        if (!(s.targets & 1 << i)) line(g, [[x - 8, y - 2], [x + 8, y - 2]], '#fff1bc');
      }
    } else {
      gear(g, ...wheel.slice(0, 2), 15, 12, s.wheel ?? 0, '#c68c65');
      for (const [x, y, r] of coils[1]) {
        if (s.tension > 20) {
          g.globalAlpha = s.tension / 135;
          dot(g, x, y, r + 9, '#ff8a4d2a');
          dot(g, x, y, r + 3, null, '#da8d65', 3);
          g.globalAlpha = 1;
        }
      }
    }
    for (let side = 0; side < 2; side++) {
      const [x, y, bx, by] = flipper(face, side, s.lift[side]);
      line(g, [[x + 2, y + 3], [bx + 2, by + 3]], '#10152380', 13);
      line(g, [[x, y], [bx, by]], face ? '#9b5f45' : '#293e65', 13);
      line(g, [[x, y - 2], [bx, by - 2]], face ? '#f1ba88' : '#a6bdd4', 2);
      dot(g, x, y, 3.8, '#cba568', '#43302a');
    }
    if (active && active.face !== face) rect(g, 4, 35, 296, 419, '#14192538');
    paintLighting(g, s, face);
    if (face) {
      dot(g, ...vault, 14, '#173b35', '#63cc9b', 1.4);
      dot(g, vault[0] + 3, vault[1] - 3, 7, '#163330', '#8adbab');
    } else {
      // Moonphase disc: deep enamel blue, gilt crescent and stars — a real
      // watch complication inside the Dial's vault zone.
      dot(g, ...vault, 13.5, '#12264a', '#c9a45c', 1.1);
      dot(g, vault[0] - 1.5, vault[1] - 1, 7.6, '#e8c97a');
      dot(g, vault[0] + 3, vault[1] - 3.6, 6.6, '#12264a');
      dot(g, vault[0] + 7, vault[1] - 6, .95, '#ffe9a8');
      dot(g, vault[0] + 9, vault[1] + 3.5, .95, '#ffe9a8');
      dot(g, vault[0] - 9.5, vault[1] + 6.5, .95, '#ffe9a8');
      if (shutterClosed(s)) {
        for (let j = -2; j <= 2; j++) line(g, [[vault[0] - 13, vault[1] + j * 4], [vault[0] + 13, vault[1] + j * 4]], '#d6a56a', 2.5);
      } else {
        dot(g, ...vault, 14, null, '#63cc9b', 1.2);
      }
    }
    if (face) dot(g, 149, 409, 19, null, '#d6a475', 2);
    if (!face && s.fork) {
      // Slim bar floated in the Dial's lower-center basin, above the
      // slingshots: the fork choice and formula stay readable while the
      // flippers, the save ball and the shift beam pass clear below it.
      const cash = s.tension * 500 * s.multiplier * s.regulator.score;
      frame(g, 14, 298, 268, 32, '#222134f5', '#e0b478');
      text(g, 'BELL-GATE FORK', 24, 311, 9.5, '#ffebc5', 'left', true);
      text(g, 'CASH = TENSION × 500 × MULTIPLIER', 272, 311, 6.8, '#9fd8c0', 'right');
      text(g, '1  CASH SPRING +' + format(cash), 24, 324, 9, '#ffe2a4', 'left');
      text(g, '2  HOLD WIND ×' + (s.scene === 3 ? 10 : Math.min(12, s.multiplier + (s.mods.includes(4) ? 1 : 2))), 272, 324, 9, palette.amber, 'right');
    }
    for (const ball of s.balls) {
      if (ball.face !== face) continue;
      if (s.balls.length > 1 && active === ball) dot(g, ball.x, ball.y, 12, null, palette.cyan, 1.15);
      const vx = ball.vx || 0, vy = ball.vy || 0;
      const speed = Math.hypot(vx, vy);
      if (speed > 40) {
        const ux = vx / speed, uy = vy / speed;
        line(g, [[ball.x - ux * 6, ball.y - uy * 6], [ball.x - ux * 44, ball.y - uy * 44]], '#cfeeff2e', 5);
        line(g, [[ball.x - ux * 6, ball.y - uy * 6], [ball.x - ux * 44, ball.y - uy * 44]], '#eaf7ff59', 1.6);
        for (let i = 1; i <= 9; i++) {
          const distance = i * 4.8;
          g.globalAlpha = .22 - i * .02;
          dot(g, ball.x - ux * distance, ball.y - uy * distance, 8.6 - i * .8, '#cfeeff');
        }
        g.globalAlpha = 1;
      }
      ballImage(g, ball.x, ball.y, ball.z);
    }
    for (const fx of s.effects.filter(fx => fx.face === face)) {
      if (fx.kind === 'green') {
        dot(g, fx.x, fx.y, 20, null, '#66f3ae59', 1.6);
        for (let k = 0; k < 10; k++) {
          const a = k / 10 * Math.PI * 2 + .31, inner = 13, outer = k % 2 ? 19 : 24;
          line(g, [[fx.x + Math.cos(a) * inner, fx.y + Math.sin(a) * inner], [fx.x + Math.cos(a) * outer, fx.y + Math.sin(a) * outer]], '#a9ffd0b3', 1.5);
        }
      }
      tag(g, fx.title, fx.x, fx.tagY ?? Math.max(46, fx.y - 18 - (1.65 - fx.time) * 12), palette[fx.kind]);
    }
    g.restore();
  }
  if (s.tether?.time > 0 || s.scene === 1) {
    const t = s.tether;
    const a = offsets[t.from] + t.x, b = offsets[t.to] + t.x, y = t.y + 8;
    const height = s.scene === 3 ? 72 : 47;
    const points = Array.from({ length: 51 }, (_, i) => [a + (b - a) * i / 50, y - height * Math.sin(i / 50 * Math.PI)]);
    const segments = [points.filter(([x]) => x < 310), points.filter(([x]) => x > 458)];
    for (const segment of segments) {
      if (segment.length < 2) continue;
      line(g, segment, '#64f5ff38', 7);
      line(g, segment, '#64f5ffcc', 3);
      line(g, segment, '#ffffff', 1.2);
    }
    dot(g, a, y, 10, null, '#64f5ff', 1.4);
    dot(g, b, y, 10, null, '#66f3ae', 1.4);
    dot(g, a, y, 3.5, '#64f5ff');
    dot(g, b, y, 3.5, '#66f3ae');
    for (const x of [a, b]) {
      const ring = Array.from({ length: 14 }, (_, k) => {
        const angle = k / 14 * 2 * Math.PI;
        const radius = k % 2 ? 16.5 : 13;
        return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
      });
      line(g, [...ring, ring[0]], '#9be9ff', 1.3);
      for (let k = 0; k < 6; k++) {
        const angle = k / 6 * 2 * Math.PI + .26;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        line(g, [[x + 17 * dx, y + 17 * dy], [x + 21 * dx, y + 21 * dy]], '#9be9ff88', 1);
      }
    }
    for (const x of [a, b]) {
      dot(g, x, y, 19, null, '#64f5ff40', 1.4);
      for (let k = 0; k < 8; k++) {
        const sa = k / 8 * Math.PI * 2 + .18, inner = 15, outer = k % 2 ? 20 : 23;
        line(g, [[x + Math.cos(sa) * inner, y + Math.sin(sa) * inner], [x + Math.cos(sa) * outer, y + Math.sin(sa) * outer]], '#9be9ff99', 1.3);
      }
    }
  }
  if (active && s.mode === 'play') {
    g.save();
    g.translate(offsets[1 - active.face], 8);
    const { kind, text: title } = clearance(s, active);
    const color = palette[kind];
    const { x, y } = active;
    g.globalAlpha = title === 'DRAIN!' ? .68 + .32 * Math.sin(s.clock * 12) : 1;
    dot(g, x, y, 12, null, color, 1.4);
    dot(g, x, y, 5, null, color);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(g, [[x + dx * 8, y + dy * 8], [x + dx * 16, y + dy * 16]], color);
    const command = s.snap ? 'LOCKED · ' : s.pips >= (s.balls.length > 1 ? 2 : 1) ? 'SPACE → ' : 'DRY · ';
    tag(g, command + title, s.scene === 1 ? 140 : x, s.scene === 1 ? 146 : s.scene === 3 ? y - 40 : Math.min(448, y + 33), color);
    g.restore();
  }
  if (s.mode === 'ready') {
    frame(g, 33, 247, 247, 92, '#222134', '#b89457');
    text(g, 'Wind the watch', 156, 273, 22, '#ffeac3', 'center', true);
    text(g, 'ENTER OR CLICK TO PLUNGE', 156, 296, 10, '#e7c288', 'center');
    text(g, 'SPACE = THROUGH-GLASS SHIFT', 156, 316, 9, palette.cyan, 'center');
    text(g, 'SAME (x, y) · DRAIN HERE = SAVE POST THERE', 156, 330, 8, '#eafcff', 'center');
  }
}
