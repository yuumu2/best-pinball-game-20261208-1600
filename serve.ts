// A tiny static server for game/ (Node 22, standard library only), so an entry can be played
// locally without a build step: `node serve.ts` serves game/ on http://localhost:8080.
// It sends the MIME types a browser game needs, refuses any path outside game/, and otherwise
// does nothing clever: this is a development convenience, not a web server for the internet.
import { createReadStream, statSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const args = process.argv.slice(2);
const capture = args.includes('--capture');
const verify = args.includes('--verify');
const raster = args.includes('--raster');
const names = ['glass-save', 'chime-fork', 'watchmakers-bench', 'post-mortem'];
const titles = ['Through-Glass Save and Vault Breach', 'Twin-Phase Multiball & the Chime Fork',
  "The Watchmaker's Bench", 'Horological Post-Mortem'];
const shots = names.map((name, i) => ({ name: `${i+1}-${name}.jpg`, query: `?scene=${i+1}`, title: titles[i] }));
const destination = fileURLToPath(new URL('./screenshots/', import.meta.url));
class BrowserStartupError extends Error {}
const portIndex = args.indexOf('--port');
const requested = portIndex === -1 ? 8080 : Number(args[portIndex + 1]);
const port = Number.isInteger(requested) && requested > 0 && requested < 65536 ? requested : 8080;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end('bad request');
    return;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(root, normalize(pathname)));
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  let size: number;
  try {
    const stats = statSync(file);
    if (!stats.isFile()) throw new Error('not a file');
    size = stats.size;
  } catch {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': size,
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
});
const base = 'http://cabinet.local';
if (capture || verify) {
  if (raster) await runRaster();
  else {
    try { await runBrowser(); }
    catch (error) {
      if (!(error instanceof BrowserStartupError)) throw error;
      console.warn('Chromium could not start. Using the local SVG raster capture.');
      await runRaster();
    }
  }
  if (capture) writeFileSync(new URL('./shots.json', import.meta.url), JSON.stringify(shots,null,2)+'\n');
}
else server.listen(port, '127.0.0.1', () => console.log(`game/ is on http://localhost:${port}`));

async function runBrowser() {
  const local = '/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright-core/index.mjs';
  const module = process.env.PLAYWRIGHT_MODULE || (exists(local) ? local : 'playwright');
  const executablePath = process.env.CHROMIUM_PATH || undefined;
  let browser;
  try {
    const { chromium } = await import(module);
    browser = await chromium.launch({ executablePath, headless: true });
  } catch (cause) {
    throw new BrowserStartupError('Chromium startup failed', { cause });
  }
  try {
    const page = await browser.newPage({ viewport: { width: 768, height: 480 }, deviceScaleFactor: 1 });
    await page.route('**/*', async (route: any) => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      const path = resolve(join(root, url.pathname === '/' ? 'index.html' : url.pathname));
      if (!path.startsWith(root + sep) || !exists(path)) return route.fulfill({ status: 404 });
      return route.fulfill({ contentType: MIME[extname(path)] || 'application/octet-stream', body: readFileSync(path) });
    });
    const errors: string[] = [];
    page.on('pageerror', (e: Error) => errors.push(e.message));
    if (capture) mkdirSync(destination, { recursive: true });
    for (const shot of shots) {
      await page.goto(base + '/' + shot.query + (verify ? '&verify=1' : ''));
      await page.locator('html[data-ready=true]').waitFor();
      assert.deepEqual(errors, []);
      if (verify) {
        const staged = await page.evaluate(() => {
          const s = (window as any).inspection.game;
          return { scene: s.staged, mode: s.mode, balls: s.balls.length, fork: !!s.fork };
        });
        assert.equal(staged.scene, Number(shot.name[0]));
        assert.equal(staged.mode, ['play','play','bench','debrief'][staged.scene-1]);
        if (staged.scene === 2) assert.ok(staged.fork && staged.balls === 2);
      }
      if (capture) {
        const bytes = await page.screenshot({ path: join(destination, shot.name), type:'jpeg', quality: 93, scale: 'css' });
        assert.ok(bytes.length <= 262144, shot.name + ' exceeds the screenshot budget');
        console.log(`${shot.name}  768×480  ${bytes.length} bytes`);
      }
    }
    if (verify) {
      await page.goto(base + '/?verify=1');
      await page.locator('html[data-ready=true]').waitFor();
      await page.keyboard.press('Enter');
      const shifted = await page.evaluate(() => {
        const h = (window as any).inspection;
        h.step(23);
        const s = h.game;
        const b = s.focus;
        return { x:b.x, y:b.y, face:b.face, launch:!!b.launch };
      });
      assert.equal(shifted.face,0);
      assert.equal(shifted.launch,false);
      await page.keyboard.press('Space');
      const result = await page.evaluate((before: any) => {
        const h = (window as any).inspection;
        const s = h.game;
        const same = s.focus.face === 1 && s.focus.x === before.x && s.focus.y === before.y;
        h.step(2,[true,true]);
        const moved = s.focus.x !== before.x || s.focus.y !== before.y;
        for (let i=0;i<7200 && s.mode==='play';i++) h.step(1);
        return { same, moved, mode:s.mode, deaths:s.deaths.length };
      }, shifted);
      assert.deepEqual(result, { same:true, moved:true, mode:'bench', deaths:1 });
      for (let ball = 2; ball <= 3; ball++) {
        await page.keyboard.press('Enter');
        const state = await page.evaluate(() => {
          const h = (window as any).inspection;
          const s = h.game;
          for (let i=0;i<7200 && s.mode==='play';i++) h.step(1);
          return { mode:s.mode, deaths:s.deaths.length };
        });
        assert.deepEqual(state,{ mode:ball === 3 ? 'debrief' : 'bench', deaths:ball });
      }
      assert.deepEqual(errors, []);
      console.log('Playability passed: four staged scenes, both faces, same-coordinate shift, three physical drains, Bench twice, and final debrief.');
    }
  } finally { await browser.close(); }
}

function exists(path: string) {
  try { return statSync(path).isFile(); } catch { return false; }
}

async function runRaster() {
  const { svgCabinet, jpeg } = await import('./capture-canvas.ts');
  async function load(query: string) {
    const surface = svgCabinet();
    const events=new Map<string, Function>();
    const stub: any = { addEventListener:(name:string,fn:Function)=>events.set(name,fn) };
    const document = {
      createElement: surface.canvas,
      querySelector: () => surface.screen,
      documentElement: { dataset: {} },
    };
    Object.assign(globalThis,{ document, window:stub, location:{ search:query },
      requestAnimationFrame:()=>{} });
    await import('./game/src/main.js'+query);
    return { surface, harness:stub.inspection,
      key:(code:string)=>events.get('keydown')?.({ code, repeat:false, preventDefault(){} }) };
  }
  if (capture) mkdirSync(destination, { recursive: true });
  for (const [index,shot] of shots.entries()) {
    const { surface,harness } = await load(shot.query+'&verify=1');
    assert.equal(harness.game.staged,index+1);
    assert.equal(harness.game.mode,['play','play','bench','debrief'][index]);
    if (index===0) assert.equal(harness.game.clearance(harness.game.focus),'BREACH VAULT!');
    if (index===1) assert.ok(harness.game.fork && harness.game.balls.length===2);
    if (capture) {
      const bytes=jpeg(surface.svg());
      assert.ok(bytes.length<=262144,shot.name+' exceeds the screenshot budget');
      writeFileSync(join(destination,shot.name),bytes);
      console.log(`${shot.name}  768×480  ${bytes.length} bytes (SVG raster capture)`);
    }
  }
  if (!verify) return;
  const { harness:h,key } = await load('?verify=1');
  const s=h.game;
  key('Enter');
  h.step(23);
  const b=s.focus;
  assert.equal(b.face,0);
  assert.ok(!b.launch);
  const { x,y }=b;
  key('Space');
  assert.deepEqual([b.face,b.x,b.y],[1,x,y]);
  h.step(2,[true,true]);
  assert.ok(b.x!==x || b.y!==y);
  for (let ball=1;ball<=3;ball++) {
    for (let i=0;i<7200 && s.mode==='play';i++) h.step(1);
    assert.equal(s.deaths.length,ball);
    assert.equal(s.mode,ball===3 ? 'debrief' : 'bench');
    if (ball<3) key('Enter');
  }
  console.log('Playability passed in Node: four staged scenes, both faces, same-coordinate shift, three physical drains, Bench twice, and final debrief.');
}
