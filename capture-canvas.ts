import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { paint, sceneState } from './game/src/main.js';

const escapeXml = (s: unknown) => String(s).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[ch]!));
const number = (n: number) => Number(n.toFixed(3));

class SvgCanvas {
  output: string[] = [];
  defs: string[] = [];
  stack: Array<[string, number]> = [];
  transform = '';
  path = '';
  circle: [number, number, number] | null = null;
  fillStyle = '#000';
  strokeStyle = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  globalAlpha = 1;
  font = '12px Arial';
  textAlign = 'left';
  dash: number[] = [];

  save() { this.stack.push([this.transform, this.globalAlpha]); }
  restore() {
    [this.transform, this.globalAlpha] = this.stack.pop() ?? ['', 1];
  }
  translate(x: number, y: number) { this.transform += ' translate(' + number(x) + ' ' + number(y) + ')'; }
  scale(x: number, y: number) { this.transform += ' scale(' + number(x) + ' ' + number(y) + ')'; }
  beginPath() { this.path = ''; this.circle = null; }
  moveTo(x: number, y: number) { this.path += 'M' + number(x) + ' ' + number(y); }
  lineTo(x: number, y: number) { this.path += 'L' + number(x) + ' ' + number(y); }
  arc(x: number, y: number, r: number) { this.circle = [x, y, r]; }
  setLineDash(dash: number[]) { this.dash = dash; }

  color(value: string, target: string) {
    return value.length === 9 && value.startsWith('#')
      ? target + '="' + value.slice(0, 7) + '" ' + target + '-opacity="' + number(parseInt(value.slice(7), 16) / 255) + '"'
      : target + '="' + escapeXml(value) + '"';
  }
  createLinearGradient(x1: number, y1: number, x2: number, y2: number) {
    const id = 'g' + this.defs.length, idx = this.defs.length;
    const open = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">`;
    const stops: string[] = [];
    this.defs.push(open + '</linearGradient>');
    return {
      addColorStop: (offset: number, color: string) => {
        stops.push(`<stop offset="${offset}" ${this.color(color, 'stop-color')}/>`);
        this.defs[idx] = open + stops.join('') + '</linearGradient>';
      },
      toString: () => 'url(#' + id + ')',
    };
  }
  attributes(stroke: boolean) {
    const general = `transform="${this.transform.trim()}" opacity="${number(this.globalAlpha)}"`;
    if (!stroke) return general + ' ' + this.color(String(this.fillStyle), 'fill');
    const dash = this.dash.length ? ` stroke-dasharray="${this.dash.join(' ')}"` : '';
    return general + ` fill="none" ${this.color(String(this.strokeStyle), 'stroke')} stroke-width="${this.lineWidth}" stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}"` + dash;
  }
  shape(stroke: boolean) {
    const attr = this.attributes(stroke);
    if (this.circle) {
      const [x, y, r] = this.circle.map(number);
      this.output.push(`<circle cx="${x}" cy="${y}" r="${r}" ${attr}/>`);
    } else this.output.push(`<path d="${this.path}" ${attr}/>`);
  }
  stroke() { this.shape(true); }
  fill() { this.shape(false); }
  rectangle(x: number, y: number, w: number, h: number, stroke: boolean) {
    this.output.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${this.attributes(stroke)}/>`);
  }
  fillRect(x: number, y: number, w: number, h: number) { this.rectangle(x, y, w, h, false); }
  strokeRect(x: number, y: number, w: number, h: number) { this.rectangle(x, y, w, h, true); }
  fillText(value: string, x: number, y: number) {
    const [, weight = '400', size = '12', family = 'sans-serif'] = /^(?:(\d+) )?([\d.]+)px (.*)$/.exec(this.font) ?? [];
    const anchor = this.textAlign === 'center' ? 'middle' : this.textAlign === 'right' ? 'end' : 'start';
    this.output.push(`<text x="${x}" y="${y}" ${this.attributes(false)} text-anchor="${anchor}" font-family="${escapeXml(family)}" font-weight="${weight}" font-size="${size}">${escapeXml(value)}</text>`);
  }
  svg() {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="768" height="480" viewBox="0 0 768 480"><defs>' +
      this.defs.join('') + '</defs>' + this.output.join('') + '</svg>';
  }
}
export async function captureRaster(scene: number, path: string) {
  const canvas = new SvgCanvas();
  paint(canvas, sceneState(scene));
  const directory = await mkdtemp(join(tmpdir(), 'dial-works-svg-'));
  try {
    const source = join(directory, 'scene.svg');
    await writeFile(source, canvas.svg());
    const jpg = await new Promise<Buffer>((accept, reject) => {
      const raster = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-c:v', 'librsvg',
        '-i', source, '-frames:v', '1', '-threads', '1', '-c:v', 'mjpeg', '-q:v', '3', '-f', 'image2pipe', 'pipe:1'],
      { stdio: ['ignore', 'pipe', 'pipe'] });
      const chunks: Buffer[] = [];
      let details = '';
      raster.stdout.on('data', chunk => chunks.push(chunk));
      raster.stderr.on('data', chunk => { details += chunk; });
      raster.once('error', reject);
      raster.once('close', status => {
        if (status === 0 && chunks.length) accept(Buffer.concat(chunks));
        else reject(Error('SVG rasterization requires FFmpeg with librsvg: ' + details));
      });
    });
    await writeFile(path, jpg);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
