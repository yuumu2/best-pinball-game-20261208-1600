import { fmt } from '../config.js';
import { MODS } from '../mods.js';
import { total } from '../scoring.js';
import { box, disc, gradient, label, line, screw } from './tableCache.js';

export function spine(c,s,cache) {
  const x = 384;
  c.drawImage(cache.crown,312,8,144,464);
  screw(c,326,21,3);
  screw(c,442,21,3);
  label(c,'A T E L I E R   N °  0 8',x,35,8,'#ceb295','center');
  label(c,'DIAL',x,65,30,'#f2dec0','center','Georgia');
  label(c,'& WORKS',x,89,24,'#f2dec0','center','Georgia');
  line(c,[[330,101],[373,101],[384,97],[395,101],[438,101]],'#c69560');
  label(c,'S C O R E',x,118,8,'#cfb18a','center');
  box(c,324,124,120,33,'#131619','#a98053',4);
  label(c,fmt(total(s)),x,147,23,'#fff0d1','center','monospace');
  disc(c,x,199,31,'#201c1e','#9b7150',2);
  disc(c,x,199,26,null,'#c49e7250');
  for (let i=0;i<12;i++) {
    const t = i*Math.PI/6;
    line(c,[[x+Math.cos(t)*23,199+Math.sin(t)*23],[x+Math.cos(t)*27,199+Math.sin(t)*27]],'#b9946b');
  }
  label(c,'×'+s.multiplier,x,206,25,'#fae0b2','center','Georgia');
  if (s.wind>=90) label(c,'OVERDRIVE',x,235,7,'#ffc375','center');
  label(c,'SHIFT PIPS',x,247,9,'#d8c2a8','center');
  for (let i=0;i<3;i++) {
    const px=x+(i-1)*22;
    box(c,px-5,254,10,11,i<s.pips ? '#77e7eb' : '#211a1c','#89cace',2);
  }
  label(c,'MAINSPRING',331,287,8,'#e6ceb1');
  label(c,Math.floor(s.wind)+'%',437,287,10,s.wind>75 ? '#ffc375' : '#efdebf','right','monospace');
  box(c,330,295,108,12,'#211819','#a87b55',3);
  if (s.wind) box(c,332,297,104*s.wind/100,8,gradient(c,332,297,438,306,['#a76e53','#df9c68','#ffc16a']),null,2);
  for (let i=1;i<20;i++) line(c,[[332+i*5.2,298],[332+i*5.2,304]],'#311f205e');
  const danger = s.lock>0;
  box(c,323,317,122,47,'#1f1819',danger ? '#ff7377' : '#a27950',4);
  label(c,danger ? 'MAINSPRING SNAP' : 'ACTIVE THREATS',x,329,8,danger ? '#ff7377' : '#c8a27b','center');
  if (danger) label(c,'GLASS LOCKED  '+s.lock.toFixed(1)+'s',x,351,9,'#ff7377','center');
  else if (s.staged === 2) {
    label(c,'MAINSPRING SNAP AT 100%',x,342,7.5,'#ffc36f','center');
    label(c,'→ GLASS LOCKED',x,355,8,'#ffc36f','center');
  } else s.census.threats.forEach((v,i) => {
    const threat = !s.staged && v.startsWith('DETENT') ? 'DETENT SHUTTER '+Math.ceil(s.detent)+'s' : v;
    label(c,threat,x,342+i*12,8,'#ffc489','center');
  });
  label(c,'BALL '+s.ball+' / '+s.limit+'   •   '+s.cogs+' COGS',x,387,10,'#f1d7b2','center');
  const mods = [...s.mods].map(i => MODS[i].name);
  label(c,mods[0] || s.reg.name.toUpperCase(),x,405,8,'#c5a481','center');
  if (mods.length>1) label(c,mods.slice(1).map(v=>v.split(' ')[0]).join(' · '),x,416,8,'#c5a481','center');
  line(c,[[327,421],[441,421]],'#946947');
  label(c,'A / D   •   FLIPPERS',x,436,8,'#d5baa1','center');
  label(c,'SPACE SHIFT   /   W NUDGE',x,451,8,'#d5baa1','center');
}
