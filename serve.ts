import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join, resolve, sep, extname } from 'node:path';

const root = join(import.meta.dirname, 'game');
const screenshotDir = join(import.meta.dirname, 'screenshots');
const url = 'http://localhost:8080';
const mime: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const shots = [
  { name: '1-vault-breach.jpg', query: '?scene=1', caption: 'Vault-Breach Multiball Climax' },
  { name: '2-watchmakers-bench.jpg', query: '?scene=2', caption: 'The Watchmaker’s Bench' },
  { name: '3-glass-save.jpg', query: '?scene=3', caption: 'Through-Glass Save & the Chime Fork' },
  { name: '4-post-mortem.jpg', query: '?scene=4', caption: 'Horological Post-Mortem' },
];
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', url).pathname);
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) throw Error('Missing file');
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).on('error', () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end('Missing file');
  }
});

async function startBrowser() {
  const playwright = await import('/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright-core/index.mjs')
    .catch(() => import('playwright'));
  return playwright.chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
}

async function openPage(browser: any) {
  const page = await browser.newPage({ viewport: { width: 768, height: 480 }, deviceScaleFactor: 1 });
  if (!server.listening) {
    await page.route(url + '/**', async (route: any) => {
      const pathname = new URL(route.request().url()).pathname;
      const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(root + sep) || !(await stat(file).catch(() => null))?.isFile()) {
        await route.fulfill({ status: 404 });
        return;
      }
      await route.fulfill({ path: file, contentType: mime[extname(file)] });
    });
  }
  return page;
}

async function verify(page: any) {
  await page.goto(url + '/?verify');
  await page.waitForSelector('html[data-ready=yes]');
  const press = (key: string) => page.keyboard.press(key);
  const evaluate = <T>(action: () => T): Promise<T> => page.evaluate(action);
  await press('Enter');
  const dial = await evaluate(() => {
    const w = (window as any).watch;
    for (let i = 0; i < 240 && !w.state().buckets[0] && w.state().mode === 'play'; i++) w.step();
    return { mode: w.state().mode, points: w.state().buckets[0], face: w.state().balls[0]?.face };
  });
  assert.equal(dial.mode, 'play');
  assert.equal(dial.face, 0);
  assert.ok(dial.points > 0, 'A full plunge should score on the Dial');
  const before = await evaluate(() => {
    const b = (window as any).watch.state().balls[0];
    Object.assign(b, { x: 89, y: 95, vx: 0, vy: 420, z: 0, ramp: null });
    return [b.x, b.y];
  });
  await press('Space');
  const works = await evaluate(() => {
    const w = (window as any).watch;
    const b = w.state().balls[0];
    const landing = [b.x, b.y];
    const shift = w.state().lastShift;
    w.step(10);
    return { landing, shift, face: b.face, tension: w.state().tension, score: w.state().buckets[1] };
  });
  assert.deepEqual(works.landing, before);
  assert.equal(works.shift.to, 1);
  assert.equal(works.face, 1);
  assert.ok(works.tension > 0 && works.score >= 1800, 'A Works coil should score and build tension');
  for (let ball = 1; ball <= 3; ball++) {
    if (ball > 1) await press('Enter');
    const result = await evaluate(() => {
      const w = (window as any).watch;
      for (let i = 0; i < 3000 && w.state().mode === 'play'; i++) w.step();
      const s = w.state();
      return { mode: s.mode, deaths: s.deaths.length, pushes: s.history.length };
    });
    assert.equal(result.deaths, ball, 'Ball should drain with flippers idle');
    assert.equal(result.pushes, ball);
    assert.equal(result.mode, ball === 3 ? 'debrief' : 'bench');
  }
  console.log('PASS · Dial and Works scored · shift preserved coordinates · three drains · Bench twice · debrief reached');
}
async function headlessSimulationPage() {
  const { createGame, plunge, shift, tick } = await import('./game/src/simulation.js');
  const state = createGame(undefined, 0);
  const host = globalThis as any;
  const window = { watch: { state: () => state, step: (count = 1) => {
    for (let i = 0; i < count; i++) tick(state);
  } } };
  return {
    goto: async () => {},
    waitForSelector: async () => {},
    keyboard: { press: async (key: string) => key === 'Enter' ? plunge(state) : shift(state) },
    evaluate: async (action: () => unknown) => {
      const previous = host.window;
      try {
        host.window = window;
        return action();
      } finally {
        if (previous === undefined) delete host.window;
        else host.window = previous;
      }
    },
  };
}
async function verifyRules() {
  const { chooseFork, clearance, createGame, plunge, shift, tick } = await import('./game/src/simulation.js');
  const { sceneState } = await import('./game/src/main.js');
  const s = createGame(undefined, 0);
  plunge(s);
  const ball = s.balls[0];
  Object.assign(ball, { x: 149, y: 397, vx: 17, vy: 400, lane: false });
  assert.equal(clearance(s, ball).text, 'IMPACT KICK!');
  assert.equal(shift(s), true);
  assert.equal(s.buckets[3], 15000);
  assert.equal(s.buckets[1], 2500);
  assert.equal(clearance(s, ball).text, 'DRAIN!');
  Object.assign(ball, { x: 195, y: 115 });
  assert.equal(shift(s), true);
  assert.equal(s.buckets[2], 75000);
  assert.equal(s.pips, 3);
  Object.assign(ball, { face: 1, x: 89, y: 100, vx: 0, vy: 420 });
  s.tension = 94;
  tick(s);
  assert.ok(s.snap > 5.9 && s.snap <= 6);
  assert.equal(shift(s), false);
  ball.z = 1;
  ball.ramp = { i: 0, t: .53, branch: 0 };
  s.fork = { ball };
  tick(s, [], 2881);
  assert.equal(s.snap, 0);

  const cash = sceneState(3), hold = sceneState(3);
  assert.equal(chooseFork(cash, true), true);
  assert.equal(cash.tension, 15);
  assert.equal(cash.multiplier, 1);
  assert.equal(cash.cogs, 5);
  assert.equal(chooseFork(hold, false), true);
  assert.equal(hold.tension, 91);
  assert.equal(hold.multiplier, 12);
  const debrief = sceneState(4);
  assert.equal(debrief.score, debrief.buckets.reduce((sum, value) => sum + value, 0));
  assert.equal(debrief.buckets[4], debrief.history.reduce((sum, row) => sum + row.bonus, 0));
  assert.equal(debrief.ledger[0].score, 2940000);
  assert.equal(debrief.ledger[0].current, true);
  console.log('PASS · clutch save · interference kick · vault breach · six-second glass lock · both Chime Fork choices · debrief arithmetic');
}
async function run() {
  const capture = process.argv.includes('--capture');
  const raster = process.argv.includes('--raster');
  const playability = process.argv.includes('--verify');
  if (!raster || playability) {
    await new Promise<void>((accept, reject) => {
      server.once('error', reject);
      server.listen(8080, 'localhost', accept);
    }).catch(error => {
      if ((!capture && !playability) || !['EPERM', 'EACCES', 'EADDRINUSE'].includes(error.code)) throw error;
      console.log('Static files will be served through browser request routing.');
    });
    if (server.listening) console.log('DIAL & WORKS · ' + url);
  }
  if (!capture && !raster && !playability) return;
  let browser: any;
  try {
    if (!raster || playability) {
      browser = await startBrowser().catch(error => {
        if (capture && !raster) throw error;
        console.log('Chromium unavailable. Running the same playability assertions on the game simulation.');
        return null;
      });
    }
    if (playability) {
      await verify(browser ? await openPage(browser) : await headlessSimulationPage());
      await verifyRules();
    }
    if (capture || raster) {
      await mkdir(screenshotDir, { recursive: true });
      const page = raster ? null : await openPage(browser);
      const backend = raster ? await import('./capture-canvas.ts') : null;
      for (const [i, shot] of shots.entries()) {
        const path = join(screenshotDir, shot.name);
        if (backend) await backend.captureRaster(i + 1, path);
        else {
          await page.goto(url + '/' + shot.query);
          await page.waitForSelector('html[data-ready=yes]');
          await page.screenshot({ path, type: 'jpeg', quality: 92 });
        }
        const { size } = await stat(path);
        assert.ok(size <= 256 * 1024, shot.name + ' exceeds screenshot budget');
        console.log(shot.name + ' · ' + size + ' bytes');
      }
      await writeFile(join(import.meta.dirname, 'shots.json'), JSON.stringify(shots, null, 2) + '\n');
    }
  } finally {
    await browser?.close();
    if (server.listening) server.close();
  }
}
await run();
