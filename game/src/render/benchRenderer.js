import { FACE } from '../config.js';
import { MODS, REGULATORS } from '../mods.js';
import { box, disc, gradient, label, line, screw } from './tableCache.js';

export const GOLD = '#d6ac75', INK = '#f4e4cb', MUTED = '#bca58c';
export function folio(c, title, kicker, caption) {
  box(c,8,8,752,464,gradient(c,0,0,768,480,['#3a2923','#211b1e','#282024']),'#b08256',12);
  box(c,15,15,738,450,null,'#715439',9);
  for (const x of [24,744]) for (const y of [24,456]) screw(c,x,y,3);
  label(c,kicker,36,40,9,GOLD);
  label(c,title,35,79,36,INK,'left','Georgia');
  label(c,caption,733,45,10,GOLD,'right');
  line(c,[[35,92],[733,92]],'#8b6448');
  line(c,[[35,95],[733,95]],'#523f35');
}
export function panel(c,x,y,w,h,title) {
  box(c,x,y,w,h,'#1d191c','#654b3a',5);
  label(c,title,x+13,y+19,9,GOLD);
}
export function miniature(c,x,y,face,pins=[]) {
  box(c,x,y,56,73,face ? '#292d35' : '#dac5a1','#b38658',12);
  box(c,x+5,y+5,46,60,null,face ? '#a18260' : '#a88455',9);
  for (const [px,py] of [[16,24],[39,23],[27,38]]) disc(c,x+px,y+py,4,face ? '#a76851' : '#b37f3e');
  line(c,[[x+12,y+55],[x+23,y+62]],face ? '#dfaf7c' : '#354966',2);
  line(c,[[x+44,y+55],[x+33,y+62]],face ? '#dfaf7c' : '#354966',2);
  for (const pin of pins.filter(p=>p.face===face)) {
    const px=x+Math.max(7,Math.min(49,pin.x/304*56)), py=y+Math.min(66,pin.y/464*64);
    disc(c,px,py,5,'#a33b49','#ffc095');
    label(c,pin.ball,px,py+2.5,7,'#fff','center');
  }
}
export function bench(c,s) {
  const forecast = s.forecast;
  folio(c,"The Watchmaker's Bench",'D I A L  &  W O R K S   /   B E T W E E N   B A L L S','BALL '+(s.ball+1)+' / '+s.limit+'   ·   '+s.cogs+' BRASS COGS');
  panel(c,35,109,196,139,'TABLE CENSUS');
  FACE.forEach((face,i) => {
    const x=55+i*91;
    miniature(c,x,139,i);
    label(c,face,x+28,230,9,INK,'center');
  });
  panel(c,240,109,231,139,'CONTRACT PROGRESS');
  s.census.contracts.forEach((objective,i) => {
    const y=150+i*29;
    label(c,objective.label,254,y,11,INK);
    label(c,objective.count+'/'+objective.goal,454,y,10,GOLD,'right','monospace');
    box(c,254,y+6,201,3,'#3c2e2c',null,1);
    if (objective.count) box(c,254,y+6,201*objective.count/objective.goal,3,'#bf986f',null,1);
  });
  panel(c,480,109,253,139,'NEXT BALL · THREAT FORECAST');
  const notes = { 'OIL-SUMP OUTLANE': 'Wider Works outlanes', 'DETENT SHUTTER 8s': 'Dial shutter holds for 8 seconds', 'OVERWIND SNAP': 'Watch the Mainspring threshold' };
  forecast.threats.forEach((threat,i) => {
    label(c,threat,495,151+i*45,11,'#ffc36f');
    label(c,notes[threat],495,167+i*45,10,MUTED);
  });
  label(c,'COUPLED MODS  /  CHOOSE ONE',36,270,9,GOLD);
  s.cards.forEach((index,i) => {
    const m=MODS[index], x=35+i*235;
    box(c,x,281,228,77,'#2d2324',s.pick===index ? '#75c49c' : '#96704e',5);
    label(c,(s.pick===index ? '✓' : i+1)+'  '+m.name,x+11,302,15,INK,'left','Georgia');
    label(c,m.cost+' C',x+216,300,9,s.cogs < m.cost && s.pick!==index ? MUTED : GOLD,'right');
    label(c,'+  '+m.gain,x+11,322,9,'#79d6aa');
    label(c,'−  '+m.loss,x+11,341,9,'#f59698');
  });
  label(c,'REGULATOR LEVER',35,378,9,GOLD);
  REGULATORS.forEach((r,i) => {
    const x=35+i*235;
    box(c,x,387,228,45,i===s.regIndex ? '#513629' : '#211c20',i===s.regIndex ? '#d5aa75' : '#6f5140',4);
    label(c,r.name.toUpperCase(),x+10,404,10,INK);
    label(c,r.detail,x+10,420,8.15,MUTED);
    disc(c,x+214,400,3,i===s.regIndex ? '#efc891' : '#6c554a');
  });
  line(c,[[45,436],[723,436]],'#664732',1);
  for (let i=0;i<3;i++) disc(c,149+i*235,436,i===s.regIndex ? 3.5 : 2,i===s.regIndex ? GOLD : '#795d46');
  label(c,'1–3   INSTALL MOD     /     ← →   SET REGULATOR',36,452,9,MUTED);
  label(c,'ENTER   /   PLUNGE NEXT BALL  ›',732,453,11,INK,'right');
}
