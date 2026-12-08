export const mods = [
  { name: 'Split-Crown Mirror', cost: 3, gain: 'Works · Twin-Phase above 60%', loss: 'Dial · shifts cost 2 in multiball' },
  { name: 'Ruby Guard Pin', cost: 2, gain: 'Works · outlanes narrow by 7px', loss: 'Dial · right sling loses its kick' },
  { name: 'Jeweled Vault Latch', cost: 4, gain: 'Dial · shutter stays open', loss: 'Exit to Dial · centre drain +7px' },
  { name: 'Sapphire Pallet', cost: 2, gain: 'Works · teeth score +250', loss: 'Dial · bumpers score −200' },
  { name: 'Overcoil Arbor', cost: 3, gain: 'Works · spiral adds another pip', loss: 'Dial · Hold Wind gains 1× less' },
  { name: 'Porcelain Banking Pin', cost: 2, gain: 'Dial · slings score +300', loss: 'Works · coils build +2% tension' },
];
export const regulators = [
  { name: 'Slow Beat', math: '−12% gravity · +1 starting pip · ×0.85 score', gravity: .88, speed: 1, score: .85, wind: 1, snap: 100 },
  { name: 'Chronometer', math: 'Baseline gravity, speed and score', gravity: 1, speed: 1, score: 1, wind: 1, snap: 100 },
  { name: 'High-Beat', math: '+14% speed · 1.5× tension · ×1.4 score · snap at 90%', gravity: 1, speed: 1.14, score: 1.4, wind: 1.5, snap: 90 },
];
const objectives = [
  ['Dial bumper hits', 'dial', 3], ['Roman targets', 'target', 2],
  ['Works coil hits', 'coil', 3], ['Ramps completed', 'ramp', 1],
  ['Through-Glass shifts', 'shift', 2], ['Escapement teeth', 'tooth', 3],
];
export function commission(seed, number) {
  const first = (seed + number * 11) % objectives.length;
  return [0, 2, 5].map(offset => {
    const [label, event, goal] = objectives[(first + offset) % objectives.length];
    return { label, event, goal, count: 0 };
  });
}
export function draft(state) {
  if (state.offeredMods) return state.offeredMods;
  const available = mods.map((_, i) => i).filter(i => !state.mods.includes(i));
  const start = (state.number - 2 + available.length) % available.length;
  return available.concat(available).slice(start, start + 3);
}
