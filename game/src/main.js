import { makeSound } from './audio.js';
import { TICK } from './config.js';
import { bindInput } from './input.js';
import { commission, regulators } from './mods.js';
import { chooseFork, createGame, install, nudge, plunge, regulate, shift, tick } from './simulation.js';
import { renderBench } from './render/benchRenderer.js';
import { renderDebrief } from './render/debriefRenderer.js';
import { renderPlayfield } from './render/playfieldRenderer.js';
import { renderSpine } from './render/spineRenderer.js';
import { makeCache, rect } from './render/tableCache.js';

const onTable = (face, x, y, vx = 0, vy = 0) => ({ face, x, y, vx, vy, z: 0, lane: false });
// Check staged award values against the simulation's award formulas.
export function sceneState(id) {
  const s = createGame();
  s.scene = id;
  if (id === 1) {
    Object.assign(s, { mode: 'play', score: 1850000, tension: 96, multiplier: 10, pips: 2, cogs: 2, limit: 4, number: 3, mods: [0], multiball: true, open: true });
    const pocket = onTable(1, 195, 115);
    const rampBall = { ...onTable(0, 215, 95, -60, 130), z: 1, ramp: { i: 1, t: .85, branch: 0 } };
    s.balls = [pocket, rampBall, onTable(1, 96, 300, -150, -290)];
    s.focus = 0;
    s.tether = { from: 0, to: 1, x: 195, y: 115, time: 1 };
    s.effects = [{ face: 1, x: 195, y: 115, title: 'VAULT BREACH! 100,000 ×10 = 1,000,000', kind: 'green', time: 1.4, tagY: 54 }];
  } else if (id === 3) {
    Object.assign(s, { mode: 'play', score: 2420000, tension: 91, multiplier: 10, pips: 3, cogs: 3, limit: 4, number: 4, mods: [0, 3], multiball: true });
    const saveBall = onTable(0, 149, 400, 0, 520);
    const forkBall = { ...onTable(0, 125, 66), z: 1, ramp: { i: 0, t: .53, branch: 0 } };
    s.balls = [saveBall, forkBall];
    s.focus = 0;
    s.fork = { ball: forkBall };
    s.tether = { from: 0, to: 1, x: 149, y: 400, time: 1 };
    s.effects = [{ face: 1, x: 149, y: 355, title: 'GLASS SAVE! 15,000 ×10 = 150,000', kind: 'cyan', time: 1.4 }];
  } else if (id === 2) {
    Object.assign(s, { mode: 'bench', number: 4, limit: 4, threat: 0, cogs: 5, mods: [0], regulatorIndex: 1, regulator: regulators[1] });
    s.liveBackdrop = true;
    s.backdropBalls = [onTable(1, 34, 52, -120, 180)];
    s.contract = commission(0, 4);
    s.previousContract = commission(0, 3);
    s.previousContract.forEach((row, i) => { row.count = Math.max(0, row.goal - i); });
  } else if (id === 4) {
    Object.assign(s, {
      mode: 'debrief', number: 4, limit: 4, score: 2940000, buckets: [512000, 93000, 1450000, 360000, 525000],
      deaths: [
        { face: 0, x: 132, y: 441, number: 1, cause: 'Centre drain' },
        { face: 1, x: 29, y: 431, number: 2, cause: 'Oil-Sump outlane' },
        { face: 0, x: 166, y: 440, number: 3, cause: 'Centre drain' },
        { face: 1, x: 60, y: 418, number: 4, cause: 'Oil-Sump outlane' },
      ],
      history: [
        { number: 1, shifts: 4, ramps: 2, targets: 3, peak: 4, bonus: 80000 },
        { number: 2, shifts: 3, ramps: 1, targets: 2, peak: 4, bonus: 50000 },
        { number: 3, shifts: 5, ramps: 2, targets: 3, peak: 10, bonus: 215000 },
        { number: 4, shifts: 4, ramps: 2, targets: 2, peak: 10, bonus: 180000 },
      ],
      ledger: [...s.ledger, { name: 'Your service', score: 2940000, current: true }, { name: 'Graham', score: 420000 }].sort((a, b) => b.score - a.score),
    });
    s.liveBackdrop = true;
    s.backdropBalls = [onTable(1, 34, 52, 160, 140)];
  }
  return s;
}
export function paint(g, s, cached = makeCache()) {
  rect(g, 0, 0, 768, 480, '#1c171c');
  if (s.mode === 'bench') renderBench(g, s, cached);
  else if (s.mode === 'debrief') renderDebrief(g, s, cached);
  else {
    renderSpine(g, s, cached);
    renderPlayfield(g, s, cached);
  }
}
if (typeof document !== 'undefined') {
  const canvas = document.querySelector('#watch');
  const g = canvas.getContext('2d');
  const cached = makeCache((w, h) => new OffscreenCanvas(w, h));
  const query = new URLSearchParams(location.search);
  const id = Number(query.get('scene'));
  const frozen = [1, 2, 3, 4].includes(id);
  const verify = query.has('verify');
  const sound = makeSound();
  let storage;
  try { storage = localStorage; } catch {}
  const fresh = () => {
    const game = createGame(verify ? undefined : storage, verify ? 0 : Math.floor(Math.random() * 120));
    if (!verify) game.sound = sound;
    return game;
  };
  let s = frozen ? sceneState(id) : fresh();
  function act(code) {
    if (frozen) return false;
    if (s.mode === 'debrief' && (code === 'Enter' || code === 'KeyR')) { s = fresh(); return true; }
    if (code === 'Enter') return plunge(s);
    if (code === 'Space') return s.mode === 'ready' ? plunge(s) : shift(s);
    if (code === 'KeyW' || code.startsWith('Shift')) return nudge(s);
    if (s.mode === 'bench') {
      if (code === 'ArrowLeft' || code === 'ArrowRight') regulate(s, Math.max(0, Math.min(2, s.regulatorIndex + (code === 'ArrowLeft' ? -1 : 1))));
      if (code.startsWith('Digit')) install(s, Number(code.slice(-1)) - 1);
      return true;
    }
    if (s.fork && (code === 'Digit1' || code === 'Digit2')) return chooseFork(s, code === 'Digit1');
    if (code === 'Tab' && s.balls.length > 1) { s.focus = (s.focus + 1) % s.balls.length; return true; }
    return false;
  }
  const keys = bindInput(canvas, act, (x, y) => {
    if (s.mode === 'debrief') return act('Enter');
    if (s.mode === 'ready') return act('Enter');
    if (s.mode === 'bench' && y > 385 && y < 432) { regulate(s, Math.min(2, Math.floor(x / 256))); return true; }
    if (s.mode === 'bench' && x > 335 && y >= 126 && y < 332) return act('Digit' + (1 + Math.floor((y - 126) / 71)));
    if (s.mode === 'bench' && y >= 432) return act('Enter');
    if (s.fork && x >= 22 && x < 290 && y >= 394 && y < 408) return act(x < 156 ? 'Digit1' : 'Digit2');
    return false;
  });
  if (verify) window.watch = { state: () => s, step: (frames = 1, held = keys()) => {
    for (let i = 0; i < frames; i++) tick(s, held);
    paint(g, s, cached);
  } };
  let last = 0, carry = 0;
  function frame(now) {
    if (last) carry += Math.min(.1, (now - last) / 1000);
    last = now;
    while (carry >= TICK) { tick(s, keys()); carry -= TICK; }
    paint(g, s, cached);
    requestAnimationFrame(frame);
  }
  paint(g, s, cached);
  document.documentElement.dataset.ready = 'yes';
  if (!frozen && !verify) requestAnimationFrame(frame);
}
