import { arch, coils, DT, PLUNGER, posts, R, ramps, rampSplines, slings, targets, threats, vault, wheel } from './config.js';
import { commission, draft, mods, regulators } from './mods.js';
import { bank, distance, drain, flipper, nearestArc, shutterClosed, stepBall } from './physics.js';
import { award, finishLedger, format, readLedger } from './scoring.js';

const stats = () => ({ shifts: 0, ramps: 0, targets: 0, peak: 1, bonus: 0 });
const newBall = (face = 0, x = PLUNGER[0], y = PLUNGER[1], vx = 0, vy = 0) => ({ face, x, y, vx, vy, z: 0, lane: x === PLUNGER[0] });
const within = (x, y, circle, margin = 0) => Math.hypot(x - circle[0], y - circle[1]) < circle[2] + margin;

export function createGame(storage, seed = 0) {
  const state = {
    storage, seed, mode: 'ready', balls: [newBall()], number: 1, limit: 3, extra: false,
    score: 0, buckets: [0, 0, 0, 0, 0], ledger: readLedger(storage), deaths: [],
    pips: 2, charge: 0, tension: 0, multiplier: 1, wind: 0, snap: 0, breaches: 0,
    targets: 0, open: false, cogs: 0, mods: [], regulatorIndex: 1, regulator: regulators[1],
    threat: seed % 3, contract: commission(seed, 1), selected: false, multiball: false,
    lift: [0, 0], oldLift: [0, 0], clock: 0, elapsed: 0, heat: 0, nudges: 0,
    tilted: false, stats: stats(), history: [], effects: [], notice: null, tether: null,
    lastShift: null, fork: null, focus: 0, sound: () => {},
  };
  return state;
}
export function clearance(state, ball, face = 1 - ball.face) {
  const { x, y } = ball;
  if (within(x, y, [...vault, 23])) return { text: 'BREACH VAULT!', kind: 'green' };
  if (drain(state, face, x, y)) return { text: 'DRAIN!', kind: 'red' };
  if (arch.some(arc => {
    const [ax, ay] = nearestArc(x, y, arc);
    return Math.hypot(x - ax, y - ay) < R + 3;
  }) || [...bank(state, face), ...slings, ...[0, 1].map(side => flipper(face, side, state.lift[side]))]
    .some(([ax, ay, bx, by, r]) => distance(x, y, ax, ay, bx, by) < r + R)) {
    return { text: 'WALL SHEAR', kind: 'red', shear: true };
  }
  if (coils[face].some(c => within(x, y, c, R)) || (!face && targets.some(([tx, ty], i) =>
    !(state.targets & 1 << i) && within(x, y, [tx, ty, 13], R))) ||
    (face && (within(x, y, wheel, R) || within(x, y, posts[1], R)))) {
    return { text: 'IMPACT KICK!', kind: 'amber' };
  }
  return { text: 'CLEAR', kind: 'cyan' };
}
function message(s, title, detail = '', kind = 'gold') {
  s.notice = { title, detail, kind, time: 2.7 };
}
function progress(s, event) {
  for (const goal of s.contract) {
    if (event === goal.event && goal.count < goal.goal && ++goal.count === goal.goal) {
      award(s, 0, 5000);
      message(s, 'CONTRACT COMPLETE', goal.label);
    }
  }
}
function pip(s, count = 1) { s.pips = Math.min(3, s.pips + count); }
function multiplier(s) {
  const tier = s.tension >= 90 ? 10 : s.tension >= 75 ? 6 : s.tension >= 50 ? 4 : s.tension >= 25 ? 2 : 1;
  s.multiplier = Math.min(12, tier + s.wind);
  s.stats.peak = Math.max(s.stats.peak, s.multiplier);
}
function buildTension(s, amount) {
  s.tension = Math.min(s.regulator.snap, s.tension + amount * s.regulator.wind * (s.threat === 2 ? 1.18 : 1));
  multiplier(s);
  if (s.tension >= s.regulator.snap && !s.snap) {
    s.snap = 6;
    message(s, 'MAINSPRING SNAP', 'GLASS LOCKED · 6.0s', 'red');
    s.sound('snap');
  }
}
function label(s, ball, title, kind) {
  s.effects.push({ x: ball.x, y: ball.y, face: ball.face, title, kind, time: 1.65 });
}
function breach(s, ball, shifted) {
  const base = shifted ? 75000 + 25000 * s.breaches++ : 45000;
  const amount = award(s, 2, base, s.multiplier);
  if (shifted) {
    s.cogs++;
    s.pips = 3;
  }
  label(s, ball, '+' + format(amount), 'green');
  message(s, shifted ? 'THROUGH-GLASS BREACH' : 'MOONPHASE VAULT', '+' + format(amount), 'green');
  s.sound('vault');
}
export function shift(s) {
  if (s.mode !== 'play' || s.fork || s.snap) return false;
  const ball = s.balls[s.focus % s.balls.length];
  const cost = s.balls.length > 1 && s.mods.includes(0) ? 2 : 1;
  if (s.pips < cost || ball.lane) {
    message(s, s.pips < cost ? 'SHIFT PIPS EMPTY' : 'PLUNGER LANE', 'Build charge on the table', 'amber');
    return false;
  }
  const from = ball.face;
  const saved = drain(s, from, ball.x, ball.y);
  const tag = clearance(s, ball);
  s.pips -= cost;
  s.stats.shifts++;
  ball.face = 1 - from;
  ball.ramp = null;
  ball.z = 0;
  ball.apron = false;
  ball.settled = 0;
  s.lastShift = { from, to: ball.face, x: ball.x, y: ball.y, tag: tag.text };
  s.tether = { ...s.lastShift, time: .9 };
  if (saved && ball.y > 395 && !drain(s, ball.face, ball.x, ball.y)) {
    const amount = award(s, 3, 15000, s.multiplier);
    label(s, { ...ball, face: from }, 'CLUTCH SAVE +' + format(amount), 'cyan');
    message(s, 'CLUTCH SAVE', '+' + format(amount), 'cyan');
  }
  if (tag.kind === 'green') breach(s, ball, true);
  if (tag.kind === 'amber') {
    ball.vx *= 1.35;
    ball.vy *= 1.35;
    label(s, ball, '+' + format(award(s, 1, 2500)), 'amber');
  }
  if (tag.shear) {
    ball.vx *= -.55;
    ball.vy = -Math.max(210, Math.abs(ball.vy) * .55);
    message(s, 'WALL SHEAR', 'Momentum deflected', 'red');
  }
  if (tag.text === 'DRAIN!') ball.fatal = drain(s, ball.face, ball.x, ball.y);
  progress(s, 'shift');
  s.sound('shift');
  return true;
}
export function chooseFork(s, cash) {
  if (!s.fork) return false;
  const { ball } = s.fork;
  const amount = award(s, 0, cash ? s.tension * 500 : 18000, s.multiplier);
  if (cash) {
    s.cogs += 2;
    s.tension = 15;
    s.wind = 0;
  } else s.wind += s.mods.includes(4) ? 1 : 2;
  multiplier(s);
  ball.ramp.t = .77;
  ball.ramp.branch = cash ? -1 : 1;
  s.fork = null;
  message(s, cash ? 'CASH SPRING' : 'HOLD WIND', '+' + format(amount));
  s.sound('vault');
  return true;
}
export function plunge(s) {
  if (s.mode !== 'ready' && s.mode !== 'bench') return false;
  if (s.mode === 'bench') s.balls = [newBall()];
  s.mode = 'play';
  s.elapsed = 0;
  s.pips = s.regulatorIndex === 0 ? 3 : 2;
  s.balls[0].vy = -860;
  s.sound('pluck');
  return true;
}
export function install(s, index) {
  if (s.mode !== 'bench' || s.selected) return false;
  const id = draft(s)[index];
  if (id === undefined || s.cogs < mods[id].cost) return false;
  s.cogs -= mods[id].cost;
  s.mods.push(id);
  s.selected = id + 1;
  if (id === 2) s.open = true;
  return true;
}
export function regulate(s, index) {
  if ((s.mode === 'bench' || s.mode === 'ready') && regulators[index]) {
    s.regulator = regulators[index];
    s.regulatorIndex = index;
  }
}
export function nudge(s) {
  if (s.mode !== 'play' || s.tilted) return;
  s.heat++;
  s.nudges++;
  if (s.nudges >= 3) {
    s.tilted = true;
    message(s, 'ESCAPEMENT TILT', 'Flippers dead · bonus forfeited', 'red');
    return;
  }
  for (const ball of s.balls) {
    if (!ball.lane && !ball.z) {
      ball.vy -= 154;
      ball.vx += s.nudges === 1 ? 92 : -92;
    }
  }
  message(s, 'TILT WARNING ' + s.nudges + '/2', 'Escapement under strain', 'amber');
}
function hit(s, type, ball, value) {
  const { face } = ball;
  if (type === 'travel') {
    if (!ball.lane && ball.vy < -320) {
      for (const [i, path] of ramps[face].entries()) {
        const [x, y] = path[0];
        if (face === 0 && i === 1 && shutterClosed(s)) continue;
        if (value >= y && ball.y < y && Math.abs(ball.x - x) <= 23) {
          ball.ramp = { i, t: 0, branch: 0 };
          ball.z = 1;
          break;
        }
      }
    }
    return;
  }
  let points = 0;
  if (type === 'bumper') {
    progress(s, face ? 'coil' : 'dial');
    if (++s.charge === 3) { s.charge = 0; pip(s); }
    if (face) buildTension(s, s.mods.includes(5) ? 12 : 10);
    points = face ? 1800 : s.mods.includes(3) ? 1000 : 1200;
  }
  if (type === 'sling' && !face) points = s.mods.includes(5) ? 900 : 600;
  if (type === 'target') {
    s.targets |= 1 << value;
    s.stats.targets++;
    progress(s, 'target');
    points = 4000;
    if (s.targets === 15) {
      award(s, 0, 35000, s.multiplier);
      s.cogs++;
      s.open = true;
      message(s, 'FULL-HOUR SWEEP', 'Detent shutter lifted', 'green');
    }
  }
  if (type === 'tooth') {
    progress(s, 'tooth');
    points = s.mods.includes(3) ? 1000 : 750;
    buildTension(s, 7);
    s.wheel = (s.wheel ?? 0) + .6;
    if (s.tension > 75) ball.vx = ball.x < 149 ? -390 : 390;
  }
  if (points) label(s, ball, '+' + format(award(s, face, points)), 'gold');
  s.sound(type);
}
function ride(s, ball) {
  const r = ball.ramp, path = rampSplines[ball.face][r.i];
  if (s.fork?.ball === ball) return;
  r.t += DT * .93 * s.regulator.speed;
  if (!ball.face && !r.i && !r.branch && r.t >= .53) {
    s.fork = { ball };
    s.sound('vault');
    return;
  }
  const position = Math.min(path.length - 1.0001, r.t * (path.length - 1));
  const i = Math.floor(position), f = position - i;
  const [ax, ay] = path[i], [bx, by] = path[i + 1];
  ball.x = ax + (bx - ax) * f + r.branch * 35 * Math.sin(Math.PI * Math.max(0, r.t - .52) / .48);
  ball.y = ay + (by - ay) * f;
  if (r.t < 1) return;
  s.stats.ramps++;
  progress(s, 'ramp');
  pip(s);
  if (ball.face) {
    if (s.mods.includes(4)) pip(s);
    buildTension(s, 22);
    label(s, ball, '+' + format(award(s, 1, 15000)), 'gold');
  } else if (r.i) breach(s, ball, false);
  ball.ramp = null;
  ball.z = 0;
  ball.vx = r.branch === -1 ? -167 : 154;
  ball.vy = 130;
}
function lose(s, ball, cause) {
  s.deaths.push({ face: ball.face, x: ball.x, y: Math.min(454, ball.y), cause, number: s.number });
  s.balls.splice(s.balls.indexOf(ball), 1);
  if (s.fork?.ball === ball) s.fork = null;
  if (s.balls.length) return;
  const { shifts, ramps, targets, peak } = s.stats;
  s.stats.bonus = s.tilted ? 0 : award(s, 4, shifts * 1500 + ramps * 4000 + targets * 2000, peak);
  s.history.push({ ...s.stats, tilted: s.tilted, number: s.number });
  s.sound('drain');
  if (s.number >= s.limit) {
    s.mode = 'debrief';
    finishLedger(s);
    return;
  }
  s.previousContract = s.contract;
  s.number++;
  s.mode = 'bench';
  s.threat = (s.seed + s.number - 1) % threats.length;
  s.contract = commission(s.seed, s.number);
  s.stats = stats();
  s.targets = 0;
  s.open = s.mods.includes(2);
  s.selected = s.multiball = s.tilted = false;
  s.offeredMods = null;
  s.offeredMods = draft(s);
  s.snap = s.nudges = s.heat = s.charge = s.focus = 0;
  s.lift = [0, 0];
  s.tension = Math.min(s.tension, 72);
  multiplier(s);
}
export function tick(s, keys = [], count = 8) {
  if (s.mode !== 'play') return;
  const geometry = [bank(s, 0), bank(s, 1)];
  for (let i = 0; i < count && s.mode === 'play'; i++) {
    s.clock += DT;
    s.elapsed += DT;
    if (s.notice) s.notice.time -= DT;
    if (s.tether) s.tether.time -= DT;
    for (const effect of s.effects) effect.time -= DT;
    s.effects = s.effects.filter(effect => effect.time > 0);
    if (s.snap > 0) {
      s.snap -= DT;
      if (s.snap <= 0) { s.snap = 0; s.tension = 62; multiplier(s); }
    }
    s.oldLift = [...s.lift];
    for (let j = 0; j < 2; j++) {
      const goal = keys[j] && !s.tilted ? 1 : 0;
      s.lift[j] += Math.sign(goal - s.lift[j]) * Math.min(Math.abs(goal - s.lift[j]), DT * (goal ? 25 : 15));
    }
    if (s.mods.includes(0) && !s.multiball && s.tension > 60) {
      s.multiball = true;
      s.balls.push(newBall(1 - s.balls[0].face, 178, 296, 123, -510));
      message(s, 'TWIN-PHASE MULTIBALL', 'Tab selects the ball · shifts cost 2 pips', 'cyan');
    }
    for (const ball of [...s.balls]) {
      if (ball.z) ride(s, ball);
      else if (ball.apron) ball.y += 135 * DT;
      else if (!ball.fatal) stepBall(s, ball, (type, b, arg) => hit(s, type, b, arg), geometry[ball.face]);
      if (ball.fatal || ball.y > 448) lose(s, ball, ball.fatal || (s.tilted ? 'Escapement Tilt' : drain(s, ball.face, ball.x, ball.y) || 'Apron drain'));
    }
  }
}
