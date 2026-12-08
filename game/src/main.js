import { STEP } from './config.js';
import { Game } from './simulation.js';
import { ledger, total } from './scoring.js';
import { bindInput } from './input.js';
import { sound } from './audio.js';
import { bakeTables } from './render/tableCache.js';
import { playfields } from './render/playfieldRenderer.js';
import { spine } from './render/spineRenderer.js';
import { bench } from './render/benchRenderer.js';
import { debrief } from './render/debriefRenderer.js';

const params = new URLSearchParams(location.search);
const scene = Number(params.get('scene'));
const seed = Number(params.get('seed')) || 8;
let run = 0;
const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d', { alpha: false });
const cache = bakeTables();
const audio = sound();
let game;
function reset(staged = 0) {
  game = new Game(seed + (staged ? 0 : run));
  game.tone = audio.tone;
  game.staged = staged;
  const ball = (face,x,y,more={}) => ({face,x,y,z:0,vx:0,vy:0,...more});
  if (staged === 1) {
    game.balls = [ball(1,218,294)];
    game.wind = 78;
    game.pips = 2;
    game.cogs = 2;
    game.ball = 2;
    game.buckets = [121400,46500,300000,15000,0];
    game.census.threats = ['OIL-SUMP OUTLANE','DETENT SHUTTER 8s'];
  }
  if (staged === 2) {
    game.balls = [ball(0,200,246,{ fork:true,z:1 }),ball(1,206,133,{ vy:-560 })];
    game.spark = { x:207,y:162,face:1,until:1 };
    game.wind = 91;
    game.mods.add(0);
    game.buckets = [145000,220000,0,0,0];
    game.pips = 3;
  }
  if (staged === 3) {
    game.mode = 'bench';
    game.cogs = 5;
    game.census.contracts[0].count = game.census.contracts[0].goal;
    game.census.contracts[1].count = 1;
  }
  if (staged === 4) {
    game.mode = 'debrief';
    game.buckets = [195400,224000,600000,90000,156000];
    const arithmetic = [[35000,108000,52400],[150000,74000],[450000,150000],[90000],[36000,54000,66000]];
    game.lines = arithmetic.map(items => items.map((amount,i) => ({ amount, note:String(i) })));
    game.deaths = [
      { ball:1,face:0,x:150,y:455,cause:'Centre escape',bonus:36000,formula:'(2×1,500 + 1×4,000 + 1×2,000) × 4' },
      { ball:2,face:1,x:49,y:455,cause:'Oil-sump outlane',bonus:54000,formula:'(2×1,500 + 1×4,000 + 1×2,000) × 6' },
      { ball:3,face:1,x:246,y:430,cause:'Missed return',bonus:66000,formula:'(2×1,500 + 1×4,000 + 2×2,000) × 6' },
    ];
    game.shifts = 6;
    game.attempts = 8;
    game.saves = 1;
    game.breaches = 2;
    game.ranks = ledger(total(game),false,true);
  }
}
reset(scene >= 1 && scene <= 4 ? scene : 0);
function command(kind,x,y) {
  if (kind==='enter') {
    if (game.mode==='debrief') { run++; reset(); }
    else { game.staged=0; game.plunge(); }
    return true;
  }
  if (game.mode==='bench') {
    if (kind==='left' || kind==='right') game.regulate((game.regIndex+(kind==='left' ? 2 : 1))%3);
    if (kind.startsWith('mod')) game.install(game.cards[Number(kind.at(-1))]);
    if (kind==='point') {
      if (x>=35 && x<=733 && y>=281 && y<=358) game.install(game.cards[Math.floor((x-35)/235)]);
      if (x>=35 && x<=733 && y>=387 && y<=432) game.regulate(Math.floor((x-35)/235));
      if (x>510 && y>435) command('enter');
    }
    return true;
  }
  if (game.mode==='debrief') {
    if (kind==='point' && y>435) command('enter');
    return true;
  }
  if (game.fork && (kind==='left' || kind==='right')) {
    game.staged=0;
    return game.choose(kind==='left');
  }
  if (kind==='point') {
    if (game.focus?.ready && x<312) return command('enter');
    if (game.fork && x<312 && y>250 && y<300) { game.staged=0; return game.choose(y<275); }
    if (x>312 && x<456 && y>228 && y<277) return command('shift');
  }
  if (kind==='shift') { game.staged=0; return game.shift(); }
  if (kind==='nudge') game.nudge();
  return false;
}
const keys = bindInput(canvas,command,audio.unlock);
function paint() {
  c.fillStyle='#110e13';
  c.fillRect(0,0,768,480);
  if (game.mode==='bench') bench(c,game);
  else if (game.mode==='debrief') debrief(c,game);
  else {
    spine(c,game,cache);
    playfields(c,game,cache);
  }
}
let last=performance.now(), buffer=0;
function frame(now) {
  buffer += Math.min(.1,(now-last)/1000);
  last=now;
  while (buffer>=STEP) {
    if (!game.staged && !params.has('verify')) game.tick(keys());
    buffer-=STEP;
  }
  paint();
  requestAnimationFrame(frame);
}
paint();
document.documentElement.dataset.ready = 'true';
if (params.has('verify')) window.inspection = {
  get game() { return game; },
  reset,
  step: (count, down) => { for (let i=0;i<count;i++) game.tick(down); },
};
requestAnimationFrame(frame);
