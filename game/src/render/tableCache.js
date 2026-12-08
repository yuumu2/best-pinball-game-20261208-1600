import { BUMPERS, FACE, POCKET, POST, RAILS, RAMPS, SLINGS, SPINNER } from '../config.js';

export const METAL = ['#36231b', '#a57248', '#f8d89a', '#bc8654', '#563323'];
export function label(c, value, x, y, size = 10, colour = '#eddbc0', align = 'left', font = 'sans-serif') {
  c.font = size + 'px ' + font;
  c.textAlign = align;
  c.fillStyle = colour;
  c.fillText(value, x, y);
}
export function box(c, x, y, w, h, fill, stroke, r = 4) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}
export function disc(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
export function gradient(c, x, y, a, b, colours) {
  const g = c.createLinearGradient(x, y, a, b);
  colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
  return g;
}
export function line(c, points, colour, width = 1) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}
export function screw(c, x, y, r = 4) {
  disc(c, x, y + 1, r + 1, '#211913');
  disc(c, x, y, r, gradient(c, x-r, y-r, x+r, y+r, METAL));
  line(c, [[x-r*.56,y+r*.44],[x+r*.56,y-r*.44]], '#4d331f', 1.1);
}
function guilloche(c, x, y, radius, colour, lobes) {
  for (let ring = 0; ring < 23; ring++) {
    const points = [];
    for (let i = 0; i <= 480; i++) {
      const a = i * Math.PI / 240;
      const r = radius - ring * 3.45 + (8 + ring * .28) * Math.cos(a * lobes + ring * .19);
      points.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    line(c, points, colour, ring % 4 === 0 ? .65 : .36);
  }
}
export function walnut(c, x, y, w, h) {
  c.save();
  box(c, x, y, w, h, gradient(c, x, y, x+w, y, ['#211511','#483025','#33221b','#533628','#211511']), '#8b6242', 8);
  c.clip();
  for (let i = 0; i < w * 2; i++) {
    const points = [];
    for (let j = 0; j <= h; j += 6) {
      const bend = Math.sin(j * .016 + i * .06) * 4 + Math.sin(j * .045 + i * .02) * 1.6;
      points.push([x + i / 2 + bend, y + j]);
    }
    line(c, points, i % 3 ? '#633d291f' : '#0e090849', .55);
  }
  c.restore();
}
function wire(c, points, dark) {
  line(c, points.map(([x,y]) => [x+3,y+7]), '#100d1640', 17);
  line(c, points, dark ? '#854e35' : '#776144', 15);
  line(c, points, dark ? '#e2a574' : '#fff3ce', 12);
  line(c, points, dark ? '#29242b' : '#a0a9a3', 8);
  line(c, points.map(([x,y]) => [x-2,y]), dark ? '#a66548' : '#edf3dc', 2);
}
function bezel(c, dark) {
  const trim = gradient(c, 0, 0, 304, 470, METAL);
  box(c, 0, 0, 304, 464, '#171416', trim, 15);
  box(c, 4, 4, 296, 456, trim, '#160f0c', 13);
  for (let i=8; i<296; i+=2) line(c, [[i,7],[i+1,457]], '#f7e1aa21', .5);
  box(c, 8, 8, 288, 448, dark
    ? gradient(c, 10, 30, 281, 443, ['#202631','#414853','#171c24','#20242d'])
    : gradient(c, 10, 30, 281, 443, ['#f4ecd8','#fff9e9','#e6d6b5','#f0deb9']), '#2c221b', 10);
  box(c, 12, 12, 280, 440, null, dark ? '#78624f' : '#ac8958', 8);
  for (const y of [16, 447]) for (const x of [16, 288]) screw(c,x,y,4);
}
function movement(c, dark) {
  const ink = dark ? '#ad9571' : '#41556b';
  guilloche(c, 152, 230, 133, dark ? '#9c88774d' : '#a381474c', dark ? 9 : 12);
  disc(c, 152, 226, 124, null, dark ? '#a4835a51' : '#a48c5a77');
  disc(c, 152, 226, 119, null, dark ? '#b9936254' : '#a48c5a50');
  for (let i = 0; i < 60; i++) {
    const a = i * Math.PI / 30, k = i % 5 ? 116 : 112;
    line(c, [[152 + Math.sin(a)*k,226 + Math.cos(a)*k],[152 + Math.sin(a)*120,226 + Math.cos(a)*120]], ink, i%5 ? .5 : 1.1);
  }
  if (dark) {
    for (const [x,y,r] of [[102,222,41],[202,221,54],[144,303,51],[92,104,26]]) {
      disc(c,x,y,r,'#21253081','#bca07e66');
      disc(c,x,y,r-8,null,'#ad844d55');
      for (let i=0;i<30;i++) {
        const a = i * Math.PI / 15;
        line(c, [[x+Math.cos(a)*(r-5),y+Math.sin(a)*(r-5)],[x+Math.cos(a)*r,y+Math.sin(a)*r]], '#ac8b634f', 2);
      }
      disc(c,x,y,7,'#75304b','#c4a272');
      screw(c,x,y,2.5);
    }
  }
  label(c, dark ? 'S W I S S   L E V E R' : 'P O R C E L A I N   C A L I B R E',152,54,8,ink,'center');
  label(c, FACE[Number(dark)], 152, 40, 30, dark ? '#eee1cc' : '#203653','center','Georgia');
  for (const x of [39, 265]) {
    line(c,[[x-13,36],[x-5,36],[x,31],[x+5,36],[x+13,36]],ink,.75);
    line(c,[[x-9,40],[x+9,40]],ink,.55);
  }
}
function hardware(c, face) {
  const dark = face === 1;
  for (const rail of RAILS) {
    const [a,b,x,y] = rail;
    line(c, [[a+2,b+3],[x+2,y+3]],'#17100f50',6);
    line(c, [[a,b],[x,y]],dark ? '#8e7357' : '#a78a53',4);
    line(c, [[a,b-1],[x,y-1]],dark ? '#d0b397' : '#fff1bd',1);
  }
  for (const ramp of RAMPS.filter(r => r.face === face)) wire(c,ramp.points,dark);
  for (const [x,y,r] of BUMPERS[face]) {
    disc(c,x+2,y+5,r+3,'#110b125c');
    disc(c,x,y,r+1,gradient(c,x-r,y-r,x+r,y+r,dark ? ['#673321','#f1ae78','#9c573d','#492629'] : METAL),'#432e22',1.5);
    for (let a=0;a<18;a++) {
      const t = a * Math.PI / 9;
      line(c,[[x+Math.cos(t)*(r-5),y+Math.sin(t)*(r-5)],[x+Math.cos(t)*r,y+Math.sin(t)*r]],dark ? '#45282a' : '#936339',1);
    }
    disc(c,x,y,r-7,dark ? '#492827' : '#604725','#ffe5ad',.8);
    disc(c,x,y,r-11,gradient(c,x-r/2,y-r/2,x+r/2,y+r/2,dark ? ['#ffc091','#a75943','#512229'] : ['#fff1c1','#d6a44d','#755026']));
    disc(c,x,y,3,dark ? '#aa4661' : '#263a55','#e9bb7f');
  }
  for (const [x,y] of SLINGS) {
    line(c,[[x-18,y-12],[x-8,y+20],[x+15,y+15],[x-18,y-12]],dark ? '#b98a67' : '#96743b',2);
    screw(c,x,y,7);
  }
  if (dark) {
    for (const [x,y,r] of [POST, POCKET, SPINNER]) {
      disc(c,x,y,r+3,'#161c20','#a48763');
      disc(c,x,y,r-1,gradient(c,x-r,y-r,x+r,y+r,METAL),'#302c29');
    }
    label(c,'OIL SUMP',29,390,7,'#f28f89','center');
    label(c,'OIL SUMP',260,397,7,'#f28f89','center');
  }
}
export function bakeTables() {
  const faces = [0, 1].map(face => {
    const canvas = document.createElement('canvas');
    canvas.width = 608;
    canvas.height = 928;
    const c = canvas.getContext('2d');
    c.scale(2,2);
    bezel(c,Boolean(face));
    movement(c,Boolean(face));
    hardware(c,face);
    return canvas;
  });
  const crown = document.createElement('canvas');
  crown.width = 288;
  crown.height = 928;
  const c = crown.getContext('2d');
  c.scale(2,2);
  walnut(c,3,0,138,464);
  box(c,8,5,128,454,null,'#b0845688',8);
  guilloche(c,72,90,62,'#d39e6444',7);
  disc(c,72,89,52,null,'#c998635c');
  disc(c,72,89,55,null,'#c9986338');
  return { faces, crown };
}
