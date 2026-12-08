export const WIDTH = 768, HEIGHT = 480;
export const STEP = 1 / 60, SUBSTEPS = 8, RADIUS = 7.5;
export const GRAVITY = 620, TERMINAL_SPEED = 1180;
export const ORIGIN = [8, 456];
export const FACE = ['THE DIAL', 'THE WORKS'];
export const SIGNAL = {
  CLEAR: '#66e8ed', 'BREACH VAULT!': '#64edaf', 'IMPACT KICK!': '#ffc36f',
  'WALL SHEAR': '#ff7377', 'DRAIN!': '#ff515e',
};
export const BUMPERS = [
  [[88, 168, 23], [204, 160, 23], [151, 238, 22]],
  [[86, 170, 25], [207, 162, 23], [152, 244, 24]],
];
export const TARGETS = [[47, 126, 'IX'], [112, 105, 'XII'], [191, 105, 'III'], [244, 119, 'VI']];
export const POCKET = [218, 294, 17];
export const POST = [152, 414, 14];
export const SLINGS = [[82, 335], [226, 335]];
export const SPINNER = [151, 143, 16];
export const RAILS = [
  [22, 133, 43, 92], [43, 92, 83, 70], [83, 70, 225, 70], [225, 70, 282, 115],
  [22, 133, 22, 363], [282, 115, 282, 456], [266, 156, 266, 382],
  [45, 343, 72, 388], [256, 343, 234, 388],
];
export const RAMPS = [
  { face: 0, name: 'CHIME WIREFORM', mouth: [67, 280], points: [[67,280],[47,230],[49,160],[75,105],[125,88],[164,114],[170,165],[178,224],[203,254]] },
  { face: 0, name: 'MOONPHASE VAULT', mouth: [218, 294], points: [[218,294],[236,260],[248,214],[249,168],[233,127],[208,117],[192,151],[206,208],[237,251],[251,319]] },
  { face: 1, name: 'MAINSPRING SPIRAL', mouth: [66, 285], points: [[66,285],[49,240],[49,168],[77,111],[145,87],[222,104],[246,149],[223,201],[173,209],[138,173],[165,150],[198,182],[208,248],[231,312]] },
];
export const FLIPPERS = [[101, 399, 0.38, -0.78], [205, 399, Math.PI - 0.38, Math.PI + 0.78]];
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const fmt = n => Math.round(n).toLocaleString('en-US');
