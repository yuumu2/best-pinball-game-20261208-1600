export const BUCKETS = ['Dial Contracts', 'Works Surge', 'Vault Breaches', 'Clutch Saves', 'End-of-Ball Bonus'];
const HOUSE = [
  { name: 'Maison du Temps', score: 1150000 },
  { name: 'The Escapist', score: 580000 },
  { name: 'Bench No. 08', score: 220000 },
];
export function total(s) { return s.buckets.reduce((sum, entry) => sum + entry, 0); }
export function medal(score) {
  if (score >= 2000000) return 'Grand Complication';
  if (score >= 900000) return 'Master';
  return score >= 350000 ? 'Journeyman' : 'Apprentice';
}
export function award(s, bucket, base, note) {
  const amount = Math.round(base * s.reg.score);
  s.buckets[bucket] += amount;
  s.lines[bucket].push({ amount, note });
  if (!s.extra && total(s) >= 500000) {
    s.extra = true;
    s.limit++;
    s.toast('EXTRA BALL · 500,000', 'gold', 3);
  }
  return amount;
}
export function ledger(score, persist = false, houseOnly = false) {
  let saved = [];
  if (!houseOnly) {
    try { saved = JSON.parse(localStorage.getItem('dial-works-ledger') || '[]'); } catch {}
  }
  if (!Array.isArray(saved)) saved = [];
  saved = saved.filter(mark => mark && Number.isFinite(mark.score) && typeof mark.name === 'string');
  const run = { name: 'YOUR RUN', score, current: true };
  const ranks = [...HOUSE, ...saved, run].sort((a, b) => b.score - a.score).slice(0, 5);
  if (persist) {
    try {
      localStorage.setItem('dial-works-ledger', JSON.stringify([...saved, { name: 'Workshop run', score }]
        .sort((a, b) => b.score - a.score).slice(0, 5)));
    } catch {}
  }
  return ranks;
}
