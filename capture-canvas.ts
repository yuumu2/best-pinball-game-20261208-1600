// A local renderer for hosts that cannot start Chromium. The game still paints the scene.
import { spawnSync } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const xml = (value: unknown) => String(value).replace(/[&<>"']/g, ch =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;' })[ch]!);

export function svgCabinet() {
  const defs: string[] = [];
  const put = (id: string, data: string) => {
    defs.push(data.replace('@id', id));
    return id;
  };
  const define = (data: string) => put('cabinet-' + defs.length, data);
  function canvas() {
    const commands: string[] = [];
    const stack: any[] = [];
    let state = { fillStyle:'#000', strokeStyle:'#000', globalAlpha:1, lineWidth:1,
      lineJoin:'round', lineCap:'round', textAlign:'left', font:'10px sans-serif', groups:0 };
    let path = '', shape = '';
    const context = {
      get fillStyle() { return state.fillStyle; },
      set fillStyle(v) { state.fillStyle = v; },
      get strokeStyle() { return state.strokeStyle; },
      set strokeStyle(v) { state.strokeStyle = v; },
      set globalAlpha(v) { state.globalAlpha = v; },
      set lineWidth(v) { state.lineWidth = v; },
      set lineJoin(v) { state.lineJoin = v; },
      set lineCap(v) { state.lineCap = v; },
      set font(v) { state.font = v; },
      set textAlign(v) { state.textAlign = v; },
      beginPath() { path=''; shape=''; },
      moveTo(x:number,y:number) { path+=`M${x},${y} `; },
      lineTo(x:number,y:number) { path+=`L${x},${y} `; },
      bezierCurveTo(a:number,b:number,c:number,d:number,e:number,f:number) { path+=`C${a},${b} ${c},${d} ${e},${f} `; },
      // The cabinet only uses complete circular arcs on its 2D paint surface.
      arc(x:number,y:number,r:number) { shape=`circle cx="${x}" cy="${y}" r="${r}"`; },
      roundRect(x:number,y:number,w:number,h:number,r:number) { shape=`rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"`; },
      fillRect(x:number,y:number,w:number,h:number) {
        commands.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${state.fillStyle}"/>`);
      },
      fill() { commands.push(`<${shape || `path d="${path}"`} fill="${state.fillStyle}" opacity="${state.globalAlpha}"/>`); },
      stroke() {
        commands.push(`<${shape || `path d="${path}"`} fill="none" stroke="${state.strokeStyle}" stroke-width="${state.lineWidth}" stroke-linecap="${state.lineCap}" stroke-linejoin="${state.lineJoin}" opacity="${state.globalAlpha}"/>`);
      },
      clip() {
        const id=define(`<clipPath id="@id"><${shape || `path d="${path}"`}/></clipPath>`);
        commands.push(`<g clip-path="url(#${id})">`);
        state.groups++;
      },
      save() { stack.push({ ...state }); },
      restore() {
        const old=stack.pop();
        commands.push('</g>'.repeat(state.groups-old.groups));
        state=old;
      },
      translate(x:number,y:number) { commands.push(`<g transform="translate(${x} ${y})">`); state.groups++; },
      scale(x:number,y:number) { commands.push(`<g transform="scale(${x} ${y})">`); state.groups++; },
      createLinearGradient(x1:number,y1:number,x2:number,y2:number) {
        return gradient('linearGradient',`x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`);
      },
      createRadialGradient(fx:number,fy:number,_inner:number,cx:number,cy:number,r:number) {
        return gradient('radialGradient',`fx="${fx}" fy="${fy}" cx="${cx}" cy="${cy}" r="${r}"`);
      },
      measureText(value:string) { return { width: value.length * Number(state.font.match(/([\d.]+)px/)?.[1] || 10) * .59 }; },
      fillText(value:unknown,x:number,y:number) {
        const font = state.font.match(/([\d.]+)px (.+)/);
        const anchor = state.textAlign==='right' ? 'end' : state.textAlign==='center' ? 'middle' : 'start';
        const family = font?.[2]==='Georgia' ? 'Georgia, serif' : font?.[2] || 'sans-serif';
        commands.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${family}" font-size="${font?.[1] || 10}" fill="${state.fillStyle}">${xml(value)}</text>`);
      },
      drawImage(source:any,x:number,y:number,w:number,h:number) {
        const id=define(`<g id="@id">${source.body()}</g>`);
        commands.push(`<use href="#${id}" xlink:href="#${id}" transform="translate(${x} ${y}) scale(${w/source.width} ${h/source.height})"/>`);
      },
    };
    return { width:768, height:480, getContext:()=>context,
      addEventListener() {}, body:()=>commands.join('')+'</g>'.repeat(state.groups) };
  }
  function gradient(name:string, attributes:string) {
    const stops: string[] = [];
    return {
      addColorStop(offset:number, colour:string) { stops.push(`<stop offset="${offset}" stop-color="${colour}"/>`); },
      toString() { return `url(#${define(`<${name} id="@id" gradientUnits="userSpaceOnUse" ${attributes}>${stops.join('')}</${name}>`)})`; },
    };
  }
  const screen=canvas();
  return { screen, canvas, svg:()=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="768" height="480"><defs>${defs.join('')}</defs>${screen.body()}</svg>` };
}

export function jpeg(svg: string) {
  const job=mkdtempSync(join(tmpdir(),'dial-render-'));
  try {
    const source=join(job,'frame.svg');
    writeFileSync(source,svg);
    const run=spawnSync('ffmpeg',['-v','error','-threads','1','-c:v','librsvg',
      '-i',source,'-frames:v','1','-an','-c:v','mjpeg','-threads','1','-q:v','3','-f','image2pipe','pipe:1'],
      { maxBuffer:4*1024*1024 });
    assert.equal(run.status,0,run.stderr.toString() || run.error?.message);
    return run.stdout;
  } finally {
    rmSync(job,{ recursive:true, force:true });
  }
}
