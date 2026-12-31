// 延長戦の明かり。日が暮れた球場を、かがり火と投光器で照らす。打席の絵（duel_view.js）と、打球を追う絵（fielding_view.js）にかける。見た目だけ
const AMBIENT = [0.62, 0.67, 0.84]; // 明かりの届かない所の、赤・緑・青の明るさ
const SKY = 0.62; // 絵のいちばん上（空・客席）は、さらにこの割合まで暗くする
const STEPS = 4; // 炎のゆらぎの段の数。段ごとの明るさの表は、一度だけ作って使い回す
const WARM = [0.5, 0.36, 0.1]; // かがり火の色
const WHITE = [0.4, 0.38, 0.28]; // 投光器の色
const FLAME = { dark: [196, 62, 24], mid: [246, 142, 40], light: [255, 232, 140] };
const IRON = [44, 40, 44];

const flicker = (ms, seed) => 1 + 0.07 * Math.sin(ms / 90 + seed * 2.1) + 0.05 * Math.sin(ms / 47 + seed * 5.3);

// 場面ごとの明かり。[横の割合, 縦]。pool は、投光器が照らす所の [横の割合, 縦, 横の広さ, 縦の広さ]
const SCENES = {
  duel: { fires: [[0.045, 92], [0.92, 112]], lamps: [], pools: [[0.56, 140, 150, 74], [0.2, 176, 110, 60]], fireSize: 1, reach: 74 },
  field: { fires: [[0.06, 132], [0.94, 132]], lamps: [[0.2, 62, 1], [0.8, 62, -1]], pools: [[0.5, 138, 120, 62], [0.3, 92, 70, 34], [0.7, 92, 70, 34]], fireSize: 0.7, reach: 46 },
};

function put(img, x, y, color) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  img.data.set(color, (y * img.w + x) * 4);
}

// 鉄のかごで薪を燃やす、かがり火。at は炎の根もと
function drawFire(img, cx, cy, size, ms, seed) {
  const legs = Math.round(16 * size);
  for (let i = 0; i <= legs; i++) for (const side of [-1, 0, 1]) put(img, Math.round(cx + (side * i * 0.34)), cy + i, IRON); // 三本の足
  const wide = Math.round(7 * size);
  for (let y = 0; y < Math.round(5 * size); y++) for (let x = -wide; x <= wide; x++) if (y === 0 || (x + 30) % 3 === 0 || y === Math.round(5 * size) - 1) put(img, cx + x, cy - y, IRON);
  const tall = 17 * size * flicker(ms, seed) ** 2;
  for (let y = 0; y < tall; y++) {
    const q = y / tall;
    const sway = Math.sin(ms / 110 + seed + q * 3) * 2.2 * q * size;
    const half = wide * (1 - q) ** 0.75 * (0.85 + 0.2 * Math.sin(q * 9 + ms / 70 + seed));
    for (let x = Math.ceil(-half); x <= half; x++) {
      const deep = Math.abs(x) / Math.max(half, 0.1) + q * 0.55;
      put(img, Math.round(cx + x + sway), Math.round(cy - 3 * size - y), deep < 0.5 ? FLAME.light : deep < 0.95 ? FLAME.mid : FLAME.dark);
    }
  }
  for (let i = 0; i < 5; i++) { // 火の粉
    const age = ((ms / 900 + i * 0.21 + seed * 0.4) % 1);
    put(img, Math.round(cx + Math.sin(i * 7 + age * 6) * 7 * size), Math.round(cy - (20 + age * 24) * size), age < 0.6 ? FLAME.light : FLAME.mid);
  }
}

// 外野の投光器。やぐらの上の、丸い灯
function drawLamp(img, cx, cy, side) {
  for (let y = 0; y < 20; y++) for (const x of [-3, 3]) put(img, cx + x, cy + y, IRON);
  for (let y = 2; y < 20; y += 5) for (let x = -3; x <= 3; x++) put(img, cx + x, cy + y, IRON);
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
    const far = Math.hypot(x, y);
    if (far <= 5) put(img, cx + x + side, cy - 4 + y, far > 4 ? IRON : far > 2.4 ? [255, 240, 178] : [255, 255, 240]);
  }
}

const tables = new Map();

// 1点ごとの明るさの表（赤・緑・青、256で等倍）。計算が重いので、場面・大きさ・ゆらぎの段ごとに覚えておく
function lightTable(scene, w, h, step) {
  const key = `${scene}:${w}:${h}:${step}`;
  if (tables.has(key)) return tables.get(key);
  if (tables.size >= STEPS * 4) tables.clear(); // 画面の大きさが変わったとき、古い表をためない
  const { fires, pools, fireSize, reach } = SCENES[scene];
  const size = reach * (0.92 + 0.16 * step / (STEPS - 1));
  const table = new Uint16Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const night = SKY + (1 - SKY) * Math.min(1, y / 90);
    for (let x = 0; x < w; x++) {
      let [warm, white] = [0, 0];
      for (const [share, fy] of fires) warm = Math.max(warm, 1 - Math.hypot(x - w * share, (y - fy + 10 * fireSize) * 1.2) / size);
      for (const [share, py, rx, ry] of pools) white = Math.max(white, 1 - Math.hypot((x - w * share) / rx, (y - py) / ry));
      const [a, b] = [warm ** 1.3, Math.min(1, white * 1.7)];
      for (let k = 0; k < 3; k++) table[(y * w + x) * 3 + k] = 256 * (AMBIENT[k] * night + WARM[k] * a + WHITE[k] * b);
    }
  }
  tables.set(key, table);
  return table;
}

// 打席の絵のかがり火。人の後ろにあるので、人より先に描く（duel_view.js）
export function drawDuelFires(img, width, ms) {
  SCENES.duel.fires.forEach(([share, y], i) => drawFire(img, Math.round(width * share), y, SCENES.duel.fireSize, ms, i));
}

// scene は 'duel' か 'field'。img に直接かける
export function lightNight(img, scene, ms) {
  const { fires, lamps, fireSize } = SCENES[scene];
  const { w, h, data } = img;
  const step = Math.round((0.5 + 0.5 * Math.sin(ms / 95) * Math.cos(ms / 230)) * (STEPS - 1));
  const table = lightTable(scene, w, h, step);
  for (let i = 0, at = 0; i < table.length; i += 3, at += 4) for (let k = 0; k < 3; k++) data[at + k] = (data[at + k] * table[i + k]) >> 8;
  lamps.forEach(([share, y, side]) => drawLamp(img, Math.round(w * share), y, side));
  if (scene === 'field') fires.forEach(([share, y], i) => drawFire(img, Math.round(w * share), y, fireSize, ms, i));
  return img;
}
