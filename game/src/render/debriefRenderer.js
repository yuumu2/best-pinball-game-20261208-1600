import { buckets, format, medal } from '../scoring.js';
import { palette } from '../config.js';
import { board, liveBackdrop, schematic } from './benchRenderer.js';
import { frame, line, rect, text } from './tableCache.js';

export function renderDebrief(g, s, cached) {
  if (s.liveBackdrop) liveBackdrop(g, s, cached); else board(g, cached);
  text(g, 'SERVICE RECORD  /  ' + medal(s.score).toUpperCase(), 32, 39, 9, '#d6ad79');
  text(g, 'Horological Post-Mortem', 31, 77, 33, '#fae5c4', 'left', true);
  text(g, format(s.score), 735, 75, 37, '#ffe1a4', 'right', true);
  const ink = '#f6ddba';
  frame(g, 31, 98, 277, 192, '#302631bd', '#95734f');
  text(g, 'Score Arithmetic', 45, 122, 16, ink, 'left', true);
  const maxBucket = Math.max(...s.buckets);
  for (const [i, bucket] of buckets.entries()) {
    const y = 148 + i * 22;
    if (i % 2 === 0) rect(g, 42, y - 13, 254, 18, '#392d37');
    if (maxBucket > 0) rect(g, 48, y + 5, 200 * s.buckets[i] / maxBucket, 3, '#c89964aa');
    text(g, bucket, 48, y, 10, '#e6c9b0');
    text(g, '+ ' + format(s.buckets[i]), 290, y, 11, ink, 'right', true);
  }
  line(g, [[44, 253], [294, 253]], '#99744f');
  text(g, 'FINAL SCORE', 49, 275, 9, '#d5ab78');
  text(g, '= ' + format(s.score), 290, 275, 14, '#ffdda3', 'right', true);
  frame(g, 31, 303, 277, 150, '#302631bd', '#95734f');
  text(g, 'Shift Telemetry & Ball Bonus', 45, 327, 15, ink, 'left', true);
  text(g, 'SHIFTS × 1,500  +  RAMPS × 4,000  +  TARGETS × 2,000', 45, 346, 7.4, '#d7b893');
  for (const [i, h] of s.history.entries()) {
    text(g, 'B' + h.number + '   (' + h.shifts + 'S + ' + h.ramps + 'R + ' + h.targets +
      'T) ×' + h.peak + '  =  ' + (h.tilted ? 'FORFEITED' : format(h.bonus)), 46, 367 + i * 18, 9, ink);
  }
  frame(g, 320, 98, 230, 355, '#29242ebd', '#95734f');
  text(g, 'Drain Map', 334, 122, 16, ink, 'left', true);
  schematic(g, 0, 335, 136, .30, s.deaths);
  schematic(g, 1, 437, 136, .30, s.deaths);
  text(g, 'THE DIAL', 380, 291, 8, '#d7b893', 'center');
  text(g, 'THE WORKS', 483, 291, 8, '#d7b893', 'center');
  for (const [i, d] of s.deaths.slice(0, 8).entries()) {
    text(g, 'B' + d.number, 335, 315 + i * 18, 8, palette.red);
    text(g, (d.face ? 'Works' : 'Dial') + ' · ' + d.cause, 358, 315 + i * 18, 9, ink);
  }
  frame(g, 562, 98, 175, 355, '#29242ebd', '#95734f');
  text(g, 'Top-5 Ledger', 576, 122, 16, ink, 'left', true);
  for (let i = 0; i < 5; i++) {
    const row = s.ledger[i], y = 150 + i * 42;
    frame(g, 574, y - 14, 151, 35, row?.current ? '#534032' : '#332a35', row?.current ? '#d6ac70' : '#503b3d');
    text(g, String(i + 1).padStart(2, '0'), 582, y + 3, 12, '#d6ad79', 'left', true);
    text(g, row?.name ?? '—', 604, y, 9, ink);
    if (row) text(g, format(row.score), 717, y + 13, 11, '#f6d7a0', 'right', true);
  }
  const me = s.ledger.findIndex(row => row?.current);
  const rival = me === 0 ? s.ledger[1] : s.ledger[me - 1];
  if (rival) {
    text(g, me === 0 ? format(s.score - rival.score) + ' CLEAR OF ' + rival.name.toUpperCase() :
      format(rival.score - s.score) + ' SHORT OF ' + rival.name.toUpperCase(), 649, 362, 9, '#e8b26a', 'center', true);
    text(g, (me === 0 ? 'HOUSE MARK · ' : 'NEXT LEDGER MARK · ') + format(rival.score), 649, 378, 7.5, '#c8a37e', 'center');
  }
  frame(g, 575, 390, 149, 43, '#5a4134', '#c89964');
  text(g, 'Replay', 649, 410, 15, '#ffe3af', 'center', true);
  text(g, 'ENTER OR CLICK', 649, 424, 7.5, '#ecd0a2', 'center');
  text(g, '2 FACES · 6 BUMPERS · 4 TARGETS · 3 RAMPS · 6 MODS · 480Hz PHYSICS', 384, 464, 8, '#d6ad79', 'center');
}
