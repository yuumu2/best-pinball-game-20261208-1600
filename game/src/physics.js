import { arch, coils, DT, posts, R, rails, slings, targets, vault, wheel } from './config.js';

export function closest(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return [ax + t * dx, ay + t * dy];
}
export function distance(x, y, ax, ay, bx, by) {
  const [cx, cy] = closest(x, y, ax, ay, bx, by);
  return Math.hypot(x - cx, y - cy);
}
export function bank(state, face) {
  return rails[face].map((rail, i) => {
    const adjust = face === 1 && state.mods.includes(1) ? -7 : face === 1 && state.threat === 0 ? 5 : 0;
    if (i >= 4 && adjust) {
      const [ax, ay, bx, by, r] = rail;
      return [ax + (ax < 149 ? adjust : -adjust), ay, i < 8 ? bx + (bx < 149 ? adjust : -adjust) : bx, by, r];
    }
    if (face === 0 && state.mods.includes(2) && i >= 8) {
      return [rail[0], rail[1], rail[2] + (i === 8 ? -7 : 7), rail[3], rail[4]];
    }
    return rail;
  });
}
export function nearestArc(x, y, [cx, cy, radius, start, end]) {
  let angle = Math.atan2(y - cy, x - cx);
  if (angle < 0) angle += Math.PI * 2;
  if (angle < start - Math.PI) angle += Math.PI * 2;
  const theta = Math.max(start, Math.min(end, angle));
  return [cx + radius * Math.cos(theta), cy + radius * Math.sin(theta)];
}
export function drain(state, face, x, y) {
  const sump = face ? 61 + (state.mods.includes(1) ? -7 : state.threat === 0 ? 5 : 0) : 40;
  if (y > 398 && (x < sump || (x > 254 - sump && x < 265))) return face ? 'Oil-Sump outlane' : 'Dial outlane';
  const mouth = face ? 21 : state.mods.includes(2) ? 58 : 51;
  if (y > 395 && Math.abs(x - 149) < mouth && (!face || y > 432)) return 'Centre drain';
  return '';
}
export function flipper(face, side, lift) {
  const ax = side ? 199 : 99, ay = 397;
  const angle = .33 - lift * 1.03;
  const length = face ? 44 : 46;
  return [ax, ay, ax + (side ? -1 : 1) * length * Math.cos(angle), ay + length * Math.sin(angle), 6];
}
export function shutterClosed(state) {
  return !state.mods.includes(2) && (!state.open || (state.threat === 1 && state.elapsed < 8));
}
function rebound(ball, ax, ay, bx, by, radius, restitution, kick = 0, ux = 0, uy = 0) {
  const [x, y] = closest(ball.x, ball.y, ax, ay, bx, by);
  const dx = ball.x - x, dy = ball.y - y;
  const dist = Math.hypot(dx, dy);
  const gap = radius + R;
  if (dist >= gap) return false;
  const nx = dist ? dx / dist : 0, ny = dist ? dy / dist : -1;
  ball.x = x + nx * (gap + .05);
  ball.y = y + ny * (gap + .05);
  const normal = (ball.vx - ux) * nx + (ball.vy - uy) * ny;
  if (normal >= 0) return false;
  const impulse = Math.max(-normal * (1 + restitution), kick - normal);
  ball.vx += nx * impulse;
  ball.vy += ny * impulse;
  return true;
}
const circle = (ball, [x, y, r], bounce, kick) => rebound(ball, x, y, x, y, r, bounce, kick);

export function stepBall(state, ball, event, geometry = bank(state, ball.face)) {
  const { face } = ball;
  const previousX = ball.x, previousY = ball.y;
  ball.vy += 620 * state.regulator.gravity * DT;
  const speed = Math.hypot(ball.vx, ball.vy);
  const scale = Math.min(1, 1180 / (speed || 1));
  ball.vx *= scale;
  ball.vy *= scale;
  ball.x += ball.vx * DT * state.regulator.speed;
  ball.y += ball.vy * DT * state.regulator.speed;
  // A one-way lane guide feeds the arch and keeps free balls out of the plunger track.
  if (ball.lane && ball.y < 123) {
    ball.lane = false;
    ball.x = 256;
    ball.vx = -305;
  }
  if (!ball.lane && ball.x > 263 && ball.y > 146 && previousX < 268) ball.x = 260.4;
  for (const rail of geometry) rebound(ball, ...rail, .76);
  for (const arc of arch) {
    const [x, y] = nearestArc(ball.x, ball.y, arc);
    rebound(ball, x, y, x, y, 3, .76);
  }
  if (posts[face]) circle(ball, posts[face], .96, 440);
  for (const [i, bumper] of coils[face].entries()) {
    if (circle(ball, bumper, .94, 425)) {
      // The jewel cups have staggered contact springs. This also breaks vertical return loops.
      ball.vx += i % 2 ? -47 : 47;
      event('bumper', ball, i);
    }
  }
  for (const [i, sling] of slings.entries()) {
    const kick = !face && i === 1 && state.mods.includes(1) ? 0 : 465;
    if (rebound(ball, ...sling, .83, kick) && kick) event('sling', ball, i);
  }
  if (!face) {
    for (const [i, [x, y]] of targets.entries()) {
      if (!(state.targets & 1 << i) && rebound(ball, x - 10, y, x + 10, y, 4, .7)) event('target', ball, i);
    }
    if (shutterClosed(state)) rebound(ball, vault[0] - 14, vault[1] + 5, vault[0] + 14, vault[1] + 5, 4, .76);
  } else if (circle(ball, wheel, .78, 315)) event('tooth', ball);
  for (let side = 0; side < 2; side++) {
    const lift = state.lift[side], old = state.oldLift[side];
    const from = flipper(face, side, old), to = flipper(face, side, lift);
    const ux = (to[2] - from[2]) / DT, uy = (to[3] - from[3]) / DT;
    const middle = flipper(face, side, (old + lift) / 2);
    for (const capsule of [from, middle, to]) {
      if (rebound(ball, ...capsule, .68, 0, ux * .72, uy * .72)) break;
    }
  }
  // A ball wedged under a resting bat passes into the apron channel on its next roll.
  const slowAtHeel = ball.y > 393 && ball.y < 428 && Math.hypot(ball.vx, ball.vy) < 16
    && (ball.x < 101 || ball.x > 197);
  ball.settled = slowAtHeel ? (ball.settled ?? 0) + DT : 0;
  if (ball.settled > .2) ball.apron = true;
  event('travel', ball, previousY);
}
