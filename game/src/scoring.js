export const buckets = ['Dial Contracts', 'Works Surge', 'Vault Breaches', 'Clutch Saves', 'End-of-Ball Bonus'];
export const format = value => Math.round(value).toLocaleString('en-US');
const house = [
  { name: 'Breguet', score: 2900000 }, { name: 'Harrison', score: 1480000 },
  { name: 'Mudge', score: 860000 },
];
export function medal(score) {
  if (score >= 2000000) return 'Grand Complication';
  if (score >= 900000) return 'Master';
  if (score >= 350000) return 'Journeyman';
  return 'Apprentice';
}
export function award(state, bucket, base, multiplier = 1) {
  const points = Math.round(base * multiplier * state.regulator.score);
  state.buckets[bucket] += points;
  state.score += points;
  if (!state.extra && state.score >= 500000) {
    state.extra = true;
    state.limit++;
    state.notice = { title: 'EXTRA BALL', time: 3 };
  }
  return points;
}
export function readLedger(storage) {
  try {
    const rows = JSON.parse(storage?.getItem('dial-works-ledger') ?? 'null');
    if (Array.isArray(rows)) return rows.filter(row => row && Number.isFinite(row.score) && typeof row.name === 'string')
      .sort((a, b) => b.score - a.score).slice(0, 5);
  } catch {}
  return house;
}
export function finishLedger(state) {
  const run = { name: 'Your service', score: state.score, current: true };
  state.ledger = [...readLedger(state.storage), run].sort((a, b) => b.score - a.score).slice(0, 5);
  try {
    state.storage?.setItem('dial-works-ledger', JSON.stringify(state.ledger.map(({ name, score }) => ({ name, score }))));
  } catch {}
}
