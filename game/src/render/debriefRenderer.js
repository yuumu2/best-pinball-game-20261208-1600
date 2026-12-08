import { fmt } from '../config.js';
import { BUCKETS, medal, total } from '../scoring.js';
import { folio, miniature, panel, GOLD, INK, MUTED } from './benchRenderer.js';
import { box, label, line } from './tableCache.js';

export function debrief(c,s) {
  const score = total(s);
  folio(c,'Horological Post-Mortem','D I A L  &  W O R K S   /   S E R V I C E   R E P O R T','MEDAL  /  '+medal(score).toUpperCase());
  panel(c,35,109,329,326,'FINAL SCORE');
  label(c,fmt(score),49,163,40,INK,'left','Georgia');
  line(c,[[49,174],[350,174]],'#76563f');
  BUCKETS.forEach((bucket,i) => {
    const y=195+i*43;
    label(c,bucket,49,y,13,INK,'left','Georgia');
    label(c,fmt(s.buckets[i]),350,y,12,GOLD,'right','monospace');
    const entries=s.lines[i];
    const grouped = new Map();
    for (const entry of entries) {
      const key=entry.note+' '+entry.amount;
      if (grouped.has(key)) grouped.get(key).push(entry);
      else grouped.set(key,[entry]);
    }
    const groups=[...grouped.values()];
    let arithmetic = groups.map(group => group.length>1 ? group.length+'×'+fmt(group[0].amount) : fmt(group[0].amount)).join(' + ');
    if (arithmetic.length>57) {
      const first=groups.slice(0,3).map(group=>fmt(group.length*group[0].amount));
      const rest=groups.slice(3).flat().reduce((sum,entry)=>sum+entry.amount,0);
      arithmetic=[...first,fmt(rest)+' (other hits)'].join(' + ');
    }
    if (i===4) arithmetic=s.deaths.map(d=>fmt(d.bonus)).join(' + ');
    label(c,arithmetic || '0',49,y+15,9,MUTED);
  });
  line(c,[[49,407],[350,407]],'#76563f');
  label(c,'SUM OF FIVE BUCKETS',49,424,8,GOLD);
  label(c,fmt(score),350,424,10,GOLD,'right','monospace');
  panel(c,374,109,359,171,'CAUSE OF DEATH  /  TABLE MAP');
  miniature(c,388,141,0,s.deaths);
  miniature(c,454,141,1,s.deaths);
  label(c,'DIAL',416,228,8,MUTED,'center');
  label(c,'WORKS',482,228,8,MUTED,'center');
  s.deaths.slice(0,4).forEach((death,i) => {
    const y=145+i*25;
    label(c,death.ball+'  /  '+death.cause,525,y,10,INK);
    label(c,death.bonus ? death.formula : '0 bonus',525,y+11,7.5,MUTED);
  });
  label(c,s.shifts+' shifts / '+s.attempts+' attempts   ·   '+s.saves+' clutch saves   ·   '+s.breaches+' breaches',388,261,9,'#87e5e8');
  panel(c,374,290,359,145,'LOCAL LEDGER  /  TOP FIVE');
  for (let i=0;i<5;i++) {
    const rank=s.ranks?.[i], y=329+i*20;
    if (rank?.current) box(c,387,y-13,332,17,'#59402d','#a2794e',2);
    label(c,String(i+1).padStart(2,'0'),395,y,9,GOLD,'left','monospace');
    label(c,rank?.name || '—',423,y,10,rank?.current ? INK : MUTED);
    label(c,rank ? fmt(rank.score) : '—',708,y,10,INK,'right','monospace');
  }
  label(c,'ENTER   /   PLAY AGAIN  ›',730,453,11,INK,'right');
}
