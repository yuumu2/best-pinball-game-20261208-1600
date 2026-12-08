import { BUMPERS, FLIPPERS, POCKET, POST, RAMPS, RADIUS, STEP, fmt } from './config.js';
import { drainKind, physics, railDistance } from './physics.js';
import { MODS, REGULATORS, census, draft } from './mods.js';
import { award, ledger, total } from './scoring.js';

const ballAt = (face, x, y, vx = 0, vy = 0) => ({ face, x, y, vx, vy, z: 0 });
export class Game {
  constructor(seed = 8) {
    this.seed = seed;
    this.buckets = [0, 0, 0, 0, 0];
    this.lines = this.buckets.map(() => []);
    this.mods = new Set();
    this.regIndex = 1;
    this.cogs = 0;
    this.wind = 0;
    this.boost = 0;
    this.extra = false;
    this.ball = 1;
    this.limit = 3;
    this.breaches = 0;
    this.saves = 0;
    this.shifts = 0;
    this.attempts = 0;
    this.deaths = [];
    this.time = 0;
    this.toasts = [];
    this.angles = FLIPPERS.map(f => f[2]);
    this.startBall();
  }
  get reg() { return REGULATORS[this.regIndex]; }
  get multiplier() {
    const tier = this.wind >= 90 ? 10 : this.wind >= 75 ? 6 : this.wind >= 50 ? 4 : this.wind >= 25 ? 2 : 1;
    return Math.min(12, tier + this.boost);
  }
  get vaultOpen() { return this.mods.has(2) || (this.targets.every(Boolean) && this.detent <= 0); }
  get focus() { return this.balls[0]; }
  get forecast() { return census(this.ball + 1, this.seed); }
  get cards() { return this.offer; }
  get fork() { return this.balls.find(b => b.fork); }
  get shiftCost() { return this.balls.length > 1 && this.mods.has(0) ? 2 : 1; }
  startBall() {
    this.mode = 'play';
    this.balls = [{ ...ballAt(0, 274, 423), ready: true }];
    this.pips = Math.min(3, 2 + this.reg.pip);
    this.bumpers = 0;
    this.targets = [false, false, false, false];
    this.census = census(this.ball, this.seed);
    this.detent = this.census.threats.includes('DETENT SHUTTER 8s') ? 8 : 0;
    this.oilThreat = this.census.threats.includes('OIL-SUMP OUTLANE');
    this.lock = 0;
    this.heat = 0;
    this.tilt = false;
    this.multiballUsed = false;
    this.pick = null;
    this.offer = draft(this.ball, this.mods);
    this.toasts = [];
    this.stats = { shifts: 0, ramps: 0, targets: 0, peak: this.multiplier };
  }
  toast(text, colour = 'gold', life = 1.6) {
    this.toasts.push({ text, colour, until: this.time + life });
  }
  plunge() {
    if (this.mode === 'bench') { this.ball++; this.startBall(); }
    if (!this.focus?.ready) return false;
    Object.assign(this.focus, { ready: false, launch: true, vy: -960 });
    this.tone?.('plunge');
    return true;
  }
  install(index) {
    if (this.mode !== 'bench' || this.pick !== null || !this.cards.includes(index) || this.cogs < MODS[index].cost) return false;
    this.cogs -= MODS[index].cost;
    this.mods.add(index);
    this.pick = index;
    return true;
  }
  regulate(index) {
    if (this.mode === 'bench' && REGULATORS[index]) this.regIndex = index;
  }
  contract(event) {
    for (const contract of this.census.contracts) {
      if (contract.event !== event || contract.count >= contract.goal) continue;
      if (++contract.count === contract.goal) {
        award(this, 0, 6000, contract.label);
        this.toast('CONTRACT COMPLETE · +6,000');
      }
    }
  }
  windUp(amount) {
    this.wind = Math.min(this.reg.snap, this.wind + amount * this.reg.wind);
    this.stats.peak = Math.max(this.stats.peak, this.multiplier);
    if (this.mods.has(0) && this.wind > 60 && !this.multiballUsed) {
      this.multiballUsed = true;
      this.balls.push(ballAt(1 - this.focus.face, 158, 214, -115, -280));
      this.toast('TWIN-PHASE MULTIBALL', 'shift', 3);
    }
    if (this.wind >= this.reg.snap && this.lock <= 0) {
      this.lock = 6;
      this.toast('MAINSPRING SNAP · GLASS LOCKED', 'danger', 6);
      this.tone?.('snap');
    }
  }
  clearance(b) {
    const face = 1 - b.face;
    if (drainKind(this, face, b.x, b.y)) return 'DRAIN!';
    if (!face && Math.hypot(b.x - POCKET[0], b.y - POCKET[1]) < POCKET[2] + 6 && !this.vaultOpen) return 'BREACH VAULT!';
    if (railDistance(b.x, b.y) < RADIUS + 2 || b.y < 71 || b.x < 18 || b.x > 288) return 'WALL SHEAR';
    if ([...BUMPERS[face], ...(face ? [POST] : [])].some(([x, y, r]) => Math.hypot(b.x - x, b.y - y) < r + RADIUS)) return 'IMPACT KICK!';
    return 'CLEAR';
  }
  shift() {
    if (this.mode !== 'play' || !this.focus || this.focus.ready || this.focus.launch) return false;
    const b = this.balls.find(ball => !ball.fork && !ball.ramp && !ball.launch) ?? this.focus;
    this.attempts++;
    if (this.lock > 0 || this.pips < this.shiftCost || b.fork) {
      this.toast(this.lock > 0 ? 'GLASS LOCKED' : b.fork ? 'CHOOSE AT THE CHIME FORK' : 'NO SHIFT PIPS', 'warning');
      return false;
    }
    const tag = this.clearance(b);
    this.pips -= this.shiftCost;
    this.shifts++;
    this.stats.shifts++;
    this.contract('shift');
    const escaped = drainKind(this, b.face, b.x, b.y);
    b.face = 1 - b.face;
    b.ramp = null;
    b.z = 0;
    this.phase = { x: b.x, y: b.y, face: b.face, until: this.time + .45 };
    this.tone?.('shift');
    if (tag === 'BREACH VAULT!') {
      const repeat = this.breaches++;
      const reward = award(this, 2, (75000 + 25000 * repeat) * this.multiplier, 'Glass breach');
      this.cogs++;
      this.pips = 3;
      this.contract('breach');
      this.toast('BREACH VAULT! +' + fmt(reward), 'breach', 3);
      b.vy = -380;
      b.vx = 120;
      b.grace = this.time + .6;
    }
    if (tag === 'WALL SHEAR') {
      b.vx *= -.65;
      b.vy *= .65;
      this.toast(tag, 'danger');
    }
    if (tag === 'IMPACT KICK!') {
      b.vx *= 1.35;
      b.vy *= -1.35;
      if (Math.abs(b.vy) < 120) b.vy = -120;
      award(this, 1, 2500, 'Interference kick');
      this.toast('IMPACT KICK! +2,500', 'warning');
    }
    if (escaped && tag !== 'DRAIN!' && tag !== 'WALL SHEAR') {
      this.saves++;
      this.toast('CLUTCH SAVE +' + fmt(award(this, 3, 15000 * this.multiplier, 'Clutch save')), 'shift', 2.5);
    }
    if (tag === 'DRAIN!') {
      this.toast(tag, 'danger');
      b.vy = Math.max(330, b.vy);
    }
    return true;
  }
  nudge() {
    if (this.mode !== 'play' || this.tilt || !this.focus || this.focus.ready) return;
    this.heat++;
    if (this.heat === 3) { this.tilt = true; this.toast('ESCAPEMENT TILT', 'danger', 3); return; }
    for (const b of this.balls) { b.vy -= 115; b.vx += b.x < 152 ? 75 : -75; }
    this.toast('TILT WARNING ' + this.heat + ' / 2', 'warning');
  }
  hit(kind, b, index) {
    if (this.tilt) return;
    this.spark = { x: b.x, y: b.y, face: b.face, until: this.time + .18 };
    this.tone?.(kind);
    if (kind === 'bumper') {
      award(this, b.face, b.face ? 1800 - (this.mods.has(4) ? 300 : 0) : 1200 - (this.mods.has(3) ? 200 : 0), b.face ? 'Coil' : 'Jewel bumper');
      if (++this.bumpers === 3) { this.pips = Math.min(3, this.pips + 1); this.bumpers = 0; }
      this.contract(kind);
      if (b.face) this.windUp(7 + (this.mods.has(3) ? 2 : 0));
    }
    if (kind === 'sling' && !b.face) award(this, 0, this.mods.has(5) ? 400 : 600, 'Slingshot');
    if (kind === 'target') {
      this.targets[index] = true;
      this.stats.targets++;
      award(this, 0, this.mods.has(4) ? 5000 : 4000, 'Roman target');
      this.contract(kind);
      if (this.targets.every(Boolean)) {
        this.cogs++;
        award(this, 0, 35000, 'Full-Hour Sweep');
        this.toast('FULL-HOUR SWEEP · +35,000');
      }
    }
    if (kind === 'spinner') {
      this.spin = this.time;
      for (let tooth = 0; tooth < 4; tooth++) award(this, 1, 750, 'Escapement tooth');
      this.windUp(8);
      if (this.wind > 75) b.vx = b.x < 152 ? -360 : 360;
    }
  }
  tryRamp(b) {
    if (b.grace > this.time || this.tilt || b.vy > -45) return false;
    const ramp = RAMPS.find(r => r.face === b.face && Math.hypot(b.x - r.mouth[0], b.y - r.mouth[1]) < 17);
    if (!ramp || (ramp === RAMPS[1] && !this.vaultOpen)) return false;
    b.ramp = ramp;
    b.progress = 0;
    b.z = 1;
    this.tone?.('ramp');
    return true;
  }
  ride(b, dt) {
    const ramp = b.ramp;
    const route = ramp.points;
    const end = route.length - 1;
    b.progress = Math.min(end, b.progress + dt * end / 1.2);
    const k = Math.min(end - 1, Math.floor(b.progress));
    const p = b.progress - k;
    const spline = axis => {
      const a = route[Math.max(0,k-1)][axis], b = route[k][axis];
      const c = route[k+1][axis], d = route[Math.min(end,k+2)][axis];
      return b + .5*p*(c-a + p*(2*a-5*b+4*c-d + p*(3*(b-c)+d-a)));
    };
    b.x = spline(0);
    b.y = spline(1);
    if (b.progress < end) return;
    this.stats.ramps++;
    this.pips = Math.min(3, this.pips + 1);
    b.ramp = null;
    b.grace = this.time + 1;
    b.z = 0;
    b.vx = -115;
    b.vy = 240;
    if (ramp === RAMPS[0]) { b.fork = true; b.z = 1; this.contract('chime'); }
    if (ramp === RAMPS[1]) award(this, 2, 45000 * this.multiplier, 'Open vault');
    if (ramp === RAMPS[2]) {
      award(this, 1, 15000, 'Mainspring Spiral');
      this.contract('spiral');
      this.windUp(this.mods.has(5) ? 29 : 22);
      this.toast('MAINSPRING SPIRAL · +15,000');
    }
  }
  choose(cash) {
    const b = this.fork;
    if (!b) return false;
    b.fork = false;
    b.z = 0;
    b.vx = cash ? 120 : -170;
    if (cash) {
      const points = award(this, 0, Math.floor(this.wind) * 500 * this.multiplier, 'Cash Spring');
      this.cogs += 2;
      this.wind = 15;
      this.boost = 0;
      this.toast('CASH SPRING +' + fmt(points) + ' · RESET ×1', 'breach');
    } else {
      const points = award(this, 0, 18000 * this.multiplier, 'Hold Wind');
      this.boost = Math.min(11, this.boost + 2);
      this.stats.peak = Math.max(this.stats.peak, this.multiplier);
      this.toast('HOLD WIND +' + fmt(points) + ' · ×' + this.multiplier, 'warning');
    }
    return true;
  }
  drain(b) {
    this.balls = this.balls.filter(ball => ball !== b);
    const cause = this.tilt ? 'Escapement tilt' : drainKind(this, b.face, b.x, b.y) || 'Missed return';
    if (this.balls.length) return;
    const { shifts, ramps, targets, peak } = this.stats;
    const formula = '(' + shifts + '×1,500 + ' + ramps + '×4,000 + ' + targets + '×2,000) × ' + peak;
    const bonus = this.tilt ? 0 : award(this, 4, (shifts * 1500 + ramps * 4000 + targets * 2000) * peak, formula);
    this.deaths.push({ face: b.face, x: b.x, y: b.y, cause, bonus, formula, ball: this.ball });
    this.mode = this.ball >= this.limit ? 'debrief' : 'bench';
    if (this.mode === 'debrief') this.ranks = ledger(total(this), true);
    this.tone?.('drain');
  }
  tick(keys = [false, false]) {
    this.time += STEP;
    this.toasts = this.toasts.filter(t => t.until > this.time);
    if (this.mode !== 'play') return;
    if (this.lock > 0) {
      this.lock -= STEP;
      if (this.lock <= 0) this.wind = 55;
    }
    if (!this.focus?.ready) this.detent = Math.max(0, this.detent - STEP);
    physics(this, keys);
  }
}
