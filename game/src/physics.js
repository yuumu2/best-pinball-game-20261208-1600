import { STEP, SUBSTEPS, GRAVITY, TERMINAL_SPEED, RADIUS, RAILS, FLIPPERS, BUMPERS, SLINGS, SPINNER, TARGETS, POCKET, POST, clamp } from './config.js';

export function nearest(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return [ax + dx * t, ay + dy * t];
}
export function railDistance(x, y) {
  return Math.min(...RAILS.map(rail => {
    const [px, py] = nearest(x, y, ...rail);
    return Math.hypot(x - px, y - py);
  }));
}
export function drainKind(s, face, x, y) {
  if (y < 395) return '';
  if (face === 0 && Math.abs(x - 152) < 33 + (s.mods.has(2) ? 3.5 : 0)) return 'Centre escape';
  const lip = face === 1 ? 53 + (s.oilThreat ? 3 : 0) - (s.mods.has(1) ? 7 : 0) : 38;
  if (x < lip || (x > 304 - lip && x < 266)) return face ? 'Oil-sump outlane' : 'Dial outlane';
  return '';
}
function collide(b, x, y, radius, restitution, boost = 0, surfaceX = 0, surfaceY = 0) {
  const dx = b.x - x, dy = b.y - y;
  const distance = Math.hypot(dx, dy);
  if (distance >= radius + RADIUS) return false;
  const nx = distance ? dx / distance : 0, ny = distance ? dy / distance : -1;
  b.x = x + nx * (radius + RADIUS + .04);
  b.y = y + ny * (radius + RADIUS + .04);
  const inward = (b.vx - surfaceX) * nx + (b.vy - surfaceY) * ny;
  if (inward >= 0) return false;
  const impulse = Math.max(boost, -inward * (1 + restitution));
  b.vx += nx * impulse;
  b.vy += ny * impulse;
  return true;
}
function capsule(b, rail, r, restitution) {
  return collide(b, ...nearest(b.x, b.y, ...rail), r, restitution);
}
function flipper(b, index, old, angle, active, dt) {
  const [x, y] = FLIPPERS[index];
  const omega = (angle - old) / dt;
  // Sample the swept capsule closely enough that the tip moves under one ball radius.
  const slices = Math.max(1, Math.ceil(Math.abs(angle - old) * 40 / 4));
  for (let i = 1; i <= slices; i++) {
    const a = old + (angle - old) * i / slices;
    const endX = x + 41 * Math.cos(a), endY = y + 41 * Math.sin(a);
    const [cx, cy] = nearest(b.x, b.y, x, y, endX, endY);
    if (collide(b, cx, cy, 6, .58, active ? 130 : 0, -omega * (cy - y), omega * (cx - x)) && active) {
      b.vy = Math.min(b.vy, -420 - Math.abs(cx - x) * 9);
      b.vx += index ? -95 : 95;
    }
  }
}
export function physics(s, keys) {
  const dt = STEP / SUBSTEPS;
  for (let i = 0; i < SUBSTEPS; i++) {
    const previous = s.angles.slice();
    FLIPPERS.forEach(([, , rest, raised], k) => {
      const target = keys[k] && !s.tilt ? raised : rest;
      s.angles[k] += clamp(target - s.angles[k], -24 * dt, 24 * dt);
    });
    for (const b of [...s.balls]) {
      if (b.ready || b.fork) continue;
      if (b.ramp) { s.ride(b, dt); continue; }
      b.vy += GRAVITY * s.reg.gravity * dt;
      const v = Math.hypot(b.vx, b.vy);
      if (v > TERMINAL_SPEED) { b.vx *= TERMINAL_SPEED / v; b.vy *= TERMINAL_SPEED / v; }
      b.x += b.vx * dt * s.reg.speed;
      b.y += b.vy * dt * s.reg.speed;
      if (b.launch && b.y < 141) {
        b.launch = false;
        b.x = 254;
        b.vx = -230;
        b.vy *= .73;
      }
      if (!b.launch) {
        if (b.y > 459) { s.drain(b); continue; }
        b.x = clamp(b.x, 12, 291);
        if (b.x === 12 || b.x === 291) b.vx *= -.76;
        RAILS.forEach(rail => capsule(b, rail, 2.4, .72));
        const rimDistance = Math.hypot(b.x - 153, b.y - 215);
        if (b.y < 130 && rimDistance > 147 - RADIUS) {
          const scale = 147 / rimDistance;
          collide(b, 153 + (b.x - 153) * scale, 215 + (b.y - 215) * scale, 1, .72);
        }
        if (s.tryRamp(b)) continue;
        BUMPERS[b.face].forEach(([x, y, r], k) => {
          if (collide(b, x, y, r, .94, 415)) s.hit('bumper', b, k);
        });
        SLINGS.forEach(([x, y], k) => {
          if (collide(b, x, y, 9, .9, k === 1 && s.mods.has(1) && !b.face ? 0 : 370)) s.hit('sling', b, k);
        });
        if (b.face) {
          if (collide(b, ...POST, .8, 464)) s.hit('post', b);
          if (collide(b, ...SPINNER, .84, 365)) s.hit('spinner', b);
        } else {
          TARGETS.forEach(([x, y], k) => {
            if (s.targets[k] || !capsule(b, [x - 9, y, x + 9, y], 4, .83)) return;
            s.hit('target', b, k);
          });
          if (!s.vaultOpen && collide(b, ...POCKET, .84)) s.hit('shutter', b);
        }
        FLIPPERS.forEach((_, k) => flipper(b, k, previous[k], s.angles[k], keys[k] && !s.tilt, dt));
      }
    }
  }
}
