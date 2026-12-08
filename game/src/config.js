export const WIDTH = 304;
export const HEIGHT = 464;
export const R = 7.5;
export const DT = 1 / 480;
export const TICK = DT * 8;
export const PLUNGER = [279, 412];
export const offsets = [8, 456];
export const names = ['THE DIAL', 'THE WORKS'];
export const vault = [195, 115];
export const posts = [null, [149, 409, 18]];
export const targets = [[49, 168], [108, 70], [185, 69], [238, 160]];
export const numerals = ['IX', 'XII', 'III', 'VI'];
export const coils = [
  [[91, 123, 23], [149, 173, 25], [217, 204, 22]],
  [[89, 132, 25], [152, 184, 24], [228, 220, 24]],
];
export const slings = [[78, 332, 104, 362, 5], [226, 332, 200, 362, 5]];
export const arch = [[62, 84, 49, Math.PI, Math.PI * 1.5], [242, 84, 49, Math.PI * 1.5, Math.PI * 2]];
export const rails = [[], []];
for (const face of [0, 1]) {
  const side = face ? 61 : 40;
  const mouth = face ? 21 : 51;
  rails[face].push(
    [13, 435, 13, 84, 3], [62, 35, 242, 35, 3],
    [291, 84, 291, 435, 3], [268, 142, 268, 424, 3],
    [side, 426, side, 352, 3], [side, 352, 47, 316, 3],
    [254 - side, 426, 254 - side, 352, 3], [254 - side, 352, 228, 316, 3],
    [side, 407, 149 - mouth, 425, 3], [254 - side, 407, 149 + mouth, 425, 3],
  );
}
export const ramps = [
  [
    [[103, 294], [68, 252], [49, 211], [58, 151], [79, 92], [128, 58], [172, 83], [174, 130], [122, 210]],
    [[210, 291], [239, 246], [249, 186], [228, 136], vault],
  ],
  [[[99, 287], [61, 252], [54, 192], [65, 106], [114, 72], [183, 62], [229, 101], [228, 149], [171, 237]]],
];
const slices = 12;
function sampleRamp(path) {
  const points = [];
  for (let i = 0; i < path.length - 1; i++) {
    const start = path[i], end = path[i + 1];
    const previous = path[i - 1] ?? start, next = path[i + 2] ?? end;
    for (let j = 0; j < slices; j++) {
      const t = j / slices, t2 = t * t, t3 = t2 * t;
      points.push(start.map((value, axis) => {
        const a = previous[axis], b = value, c = end[axis], d = next[axis];
        return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      }));
    }
  }
  return [...points, path.at(-1)];
}
export const rampSplines = ramps.map(face => face.map(sampleRamp));
export const wheel = [124, 246, 16];
export const threats = ['OIL-SUMP OUTLANE', 'DETENT SHUTTER 8s', 'OVERWIND SNAP'];
export const palette = { cyan: '#64f5ff', green: '#66f3ae', amber: '#ffca72', red: '#ff6177', gold: '#e8bf76' };
