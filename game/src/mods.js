export const MODS = [
  { name: 'Split-Crown Mirror', cost: 3, gain: 'WORKS · Twin-Phase Multiball at 60%', loss: 'DIAL · Twin-phase shifts cost 2 pips' },
  { name: 'Ruby Guard Pin', cost: 2, gain: 'WORKS · Outlanes narrow by 7 px', loss: 'DIAL · Right sling loses kickback' },
  { name: 'Jeweled Vault Latch', cost: 4, gain: 'VAULT · Shutter stays open', loss: 'DIAL · Centre drain widens by 7 px' },
  { name: 'Bimetal Balance', cost: 2, gain: 'WORKS · Coils wind 2% more', loss: 'DIAL · Bumpers score 200 less' },
  { name: 'Blacking Plate', cost: 2, gain: 'DIAL · Roman targets score 1,000 more', loss: 'WORKS · Coils score 300 less' },
  { name: 'Jewel Oiler', cost: 3, gain: 'WORKS · Spiral adds 7% more wind', loss: 'DIAL · Slings score 200 less' },
];
export const REGULATORS = [
  { name: 'Slow Beat', detail: '−12% gravity  /  +1 pip  /  ×0.85 score', gravity: .88, pip: 1, speed: 1, score: .85, wind: 1, snap: 100 },
  { name: 'Chronometer', detail: 'Baseline gravity, speed & score', gravity: 1, pip: 0, speed: 1, score: 1, wind: 1, snap: 100 },
  { name: 'High-Beat', detail: '+14% speed  /  ×1.5 wind  /  ×1.4 score  /  Snap at 90%', gravity: 1, pip: 0, speed: 1.14, score: 1.4, wind: 1.5, snap: 90 },
];
const OBJECTIVES = [
  { label: 'Strike 3 bumpers', event: 'bumper', goal: 3 },
  { label: 'Shift through glass twice', event: 'shift', goal: 2 },
  { label: 'Ring the Chime Fork', event: 'chime', goal: 1 },
  { label: 'Hit 2 Roman targets', event: 'target', goal: 2 },
  { label: 'Ride the Spiral', event: 'spiral', goal: 1 },
  { label: 'Breach the Vault', event: 'breach', goal: 1 },
];
export const THREATS = ['OIL-SUMP OUTLANE', 'DETENT SHUTTER 8s', 'OVERWIND SNAP'];
export function census(ball, seed) {
  const offset = (seed + ball * 2) % OBJECTIVES.length;
  return {
    threats: [THREATS[(seed + ball) % 3], THREATS[(seed + ball + 1) % 3]],
    contracts: [0, 1, 3].map(n => ({ ...OBJECTIVES[(offset + n) % OBJECTIVES.length], count: 0 })),
  };
}
export function draft(ball, installed) {
  return [0, 1, 2, 3, 4, 5].map(n => (n + (ball - 1) * 3) % MODS.length)
    .filter(n => !installed.has(n)).slice(0, 3);
}
