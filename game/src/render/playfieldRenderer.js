import { BUMPERS, FLIPPERS, ORIGIN, POCKET, POST, SIGNAL, SPINNER, TARGETS } from '../config.js';
import { box, disc, gradient, label, line, screw } from './tableCache.js';

const IVORY = '#f0dfbd';
const COLOURS = { gold: IVORY, shift: SIGNAL.CLEAR, breach: SIGNAL['BREACH VAULT!'], warning: SIGNAL['IMPACT KICK!'], danger: SIGNAL['DRAIN!'] };
export function plaque(c, text, x, y, colour = IVORY, max = 278) {
  c.font = 'bold 9px sans-serif';
  const width = Math.min(max, c.measureText(text).width + 18);
  box(c,x-width/2,y-11,width,17,'#1a1616f5',colour,3);
  label(c,text,x,y,9,colour,'center','sans-serif');
}
function ball(c,x,y,z) {
  disc(c,x+4+z*3,y+5+z*4,8+z,'#0a0d1664');
  const shine = c.createRadialGradient(x-3,y-3,.3,x,y,8);
  ['#ffffff','#c7d4df','#515f70','#202c39'].forEach((v,i) => shine.addColorStop(i/3,v));
  disc(c,x,y,7.5,shine,'#fcf9e2',.5);
  disc(c,x-3,y-3,1.45,'#fff');
}
function movingHardware(c,s,face) {
  FLIPPERS.forEach(([x,y],k) => {
    const a = s.angles[k];
    const end = [x + Math.cos(a)*41,y + Math.sin(a)*41];
    line(c,[[x+1,y+4],[end[0]+1,end[1]+4]],'#110d1694',15);
    line(c,[[x,y],end],face ? '#b77a56' : '#243b59',13);
    line(c,[[x,y-2],[end[0],end[1]-2]],face ? '#f7c79b' : '#8da7c3',3);
    screw(c,x,y,4);
  });
  if (!face) {
    TARGETS.forEach(([x,y,num],k) => {
      box(c,x-12,y-8,24,15,s.targets[k] ? '#99804e' : '#252f49','#d5ac71',3);
      label(c,num,x,y+3,9,IVORY,'center','Georgia');
    });
    disc(c,...POCKET,s.vaultOpen ? '#143e32' : '#392728',s.vaultOpen ? SIGNAL['BREACH VAULT!'] : '#ba8d56',2);
    if (!s.vaultOpen) {
      for (let i=-10;i<=10;i+=5) line(c,[[POCKET[0]+i,POCKET[1]-11],[POCKET[0]+i,POCKET[1]+11]],'#d4ad71',2);
    }
    label(c,'MOONPHASE VAULT',218,322,8,'#323952','center');
    label(c,'BELL-GATE',72,308,8,'#323952','center');
    label(c,'CENTRE ESCAPE',152,443,8,'#74262b','center');
  } else {
    const a = Math.max(0, 1 - (s.time - (s.spin ?? -2))) * 24;
    disc(c,...SPINNER,'#29212a','#d99f70',1);
    for (let k=0;k<8;k++) {
      const t=a+k*Math.PI/4;
      line(c,[[151+Math.cos(t)*5,143+Math.sin(t)*5],[151+Math.cos(t)*13,143+Math.sin(t)*13]],'#e3ab7b',2);
    }
    disc(c,...POCKET,'#143d32','#80d3a6',2);
    disc(c,218,294,9,'#254b3b','#67a77f');
    disc(c,...POST,'#95614c','#f9d59b',2);
    screw(c,152,414,6);
    label(c,'BALANCE-STAFF',152,445,8,'#e6c196','center');
    label(c,'VAULT BYPASS',218,322,8,'#9adbb2','center');
    label(c,'SPIRAL RAMP',68,308,8,IVORY,'center');
    for (const [x,y,r] of BUMPERS[face]) {
      c.globalAlpha = s.wind / 145;
      disc(c,x,y,r-6,null,'#ff9b65',3);
      c.globalAlpha = 1;
    }
  }
}
export function playfields(c,s,cache) {
  const active = new Set(s.balls.map(b => b.face));
  ORIGIN.forEach((left,face) => {
    c.save();
    c.translate(left,8);
    c.drawImage(cache.faces[face],0,0,304,464);
    movingHardware(c,s,face);
    if (!active.has(face)) {
      box(c,8,8,288,448,'#10101938',null,10);
      if (face) { disc(c,...POCKET,null,'#80d3a6',2); disc(c,...POST,null,'#f9d59b',2); }
      else disc(c,...POCKET,null,'#bc925d',2);
    }
    for (const b of s.balls.filter(b => b.face === face)) ball(c,b.x,b.y,b.z);
    const spark = s.spark;
    if (spark?.face === face && spark.until > s.time) disc(c,spark.x,spark.y,17,null,'#ffe0a2',1.4);
    c.restore();
  });
  for (const b of s.balls) {
    if (b.ready) continue;
    const from = ORIGIN[b.face]+b.x, to = ORIGIN[1-b.face]+b.x, y = b.y+8;
    const tag = s.clearance(b);
    const colour = SIGNAL[tag];
    const frozen = s.staged === 1;
    const flash = frozen || (s.phase && s.phase.until > s.time);
    if (flash) {
      c.beginPath();
      c.moveTo(from,y);
      c.bezierCurveTo(from+(to-from)*.28,y-38,from+(to-from)*.73,y-38,to,y);
      c.strokeStyle = '#65e5ed56'; c.lineWidth = 6; c.stroke();
      c.strokeStyle = '#9cf6f5'; c.lineWidth = 1.2; c.stroke();
    }
    c.save();
    if (tag === 'DRAIN!') c.globalAlpha = .62 + .38*Math.abs(Math.sin(s.time*8));
    disc(c,to,y,12,'#15171a45',colour,1.4);
    line(c,[[to-17,y],[to-7,y]],colour);
    line(c,[[to+7,y],[to+17,y]],colour);
    line(c,[[to,y-17],[to,y-7]],colour);
    line(c,[[to,y+7],[to,y+17]],colour);
    plaque(c,(frozen ? 'SPACE → ' : '')+tag,Math.max(ORIGIN[1-b.face]+62,Math.min(ORIGIN[1-b.face]+242,to)),y < 410 ? y+29 : y-22,colour);
    c.restore();
  }
  if (s.fork) {
    const cash = s.staged === 2 ? 'CASH SPRING +195K  (RESET ×1)' : 'CASH SPRING +' + Math.round(Math.floor(s.wind)*500*s.multiplier*s.reg.score).toLocaleString('en-US') + '  (RESET ×1)';
    plaque(c,'A  /  '+cash,152,267,COLOURS.gold);
    plaque(c,'D  /  HOLD WIND ×'+(s.staged === 2 ? 10 : Math.min(12,s.multiplier+2))+'  (SNAP RISK!)',152,290,COLOURS.warning);
  }
  if (s.focus?.ready) plaque(c,'ENTER  /  PLUNGE',152,379);
  if (s.staged === 1) plaque(c,'CLUTCH SAVE  +15,000',156,403,COLOURS.shift);
  if (s.staged === 2) plaque(c,'+28,000  COIL SURGE',613,209,COLOURS.warning);
  if (!s.staged) s.toasts.slice(-2).forEach((t,i) => plaque(c,t.text,384,381+i*20,COLOURS[t.colour]));
}
