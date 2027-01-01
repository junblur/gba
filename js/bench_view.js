// 味方のベンチの万歳三唱。7回からの同点打・勝ち越し打のあとに見せる（いつ出すかは heat.js）。喜ぶ場面（cheer.js）と同じ枠に出す
import { addCheers, drawPerson, REST } from './cheer.js';
import { penOf } from './duel_view.js';

const [W, H] = [210, 200];
const INK = [38, 24, 18];
const WOOD = [[122, 84, 52], [104, 70, 43], [88, 58, 36]];
const ROOF = [[150, 108, 66], [176, 132, 84], [92, 62, 38]];
const [CANVAS, SOIL, SOIL_DARK] = [[168, 152, 104], [176, 138, 92], [150, 114, 74]];
const START_MS = 260;
const BEAT_MS = 820; // 万歳1回の長さ
const TIMES = 3;
export const BENCH_MS = START_MS + BEAT_MS * TIMES + 420;
export const BENCH_TITLE = '万歳！ 万歳！ 万歳！';
export const BENCH_CUES = [...Array.from({ length: TIMES }, (_, i) => ['cheer', 0.7, START_MS + BEAT_MS * i + 220]), ['bigcheer', 0.7, START_MS + BEAT_MS * 2 + 240]];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

// 枠の上は切れて、縦の VISIBLE_TOP から下だけが見える（style.css の .ch-layer）
const VISIBLE_TOP = 48;
// 立つ所。[横, 足の高さ]。うしろの列は、長いすの上に立つ。前の人の手が顔にかからないよう、縦にそろえる
const BACK = [[27, 149], [79, 149], [131, 149], [183, 149]];
const FRONT = [[27, 195], [79, 195], [131, 195], [183, 195]];

export function paintDugout(pen) {
  for (let x = 0; x < W; x += 15) { // うしろの板壁
    pen.rect(x, 20, x + 15, 172, WOOD[(x / 15) % 2]);
    pen.rect(x, 20, x + 1, 172, WOOD[2]);
  }
  pen.rect(0, 146, W, 154, INK); // 長いす
  pen.rect(0, 147, W, 152, ROOF[1]);
  pen.rect(0, 152, W, 154, ROOF[2]);
  for (const x of [18, 104, 190]) pen.rect(x, 154, x + 5, 176, ROOF[2]);
  pen.rect(0, 172, W, H, SOIL); // 土間
  for (let i = 0; i < 34; i++) pen.rect((i * 53) % W, 174 + ((i * 29) % 25), ((i * 53) % W) + 3, 175 + ((i * 29) % 25), SOIL_DARK);
}
export function paintRoof(pen) {
  const eaves = VISIBLE_TOP + 9;
  pen.rect(0, 0, W, eaves + 2, INK);
  for (let x = 0; x < W; x += 9) { // 丸太の屋根
    pen.rect(x, 0, x + 8, eaves, ROOF[(x / 9) % 2]);
    pen.rect(x, 0, x + 2, eaves, ROOF[2]);
  }
  pen.rect(0, eaves, W, eaves + 2, CANVAS);
  for (const x of [0, W - 7]) { // 柱
    pen.rect(x, VISIBLE_TOP, x + 7, H, INK);
    pen.rect(x + 1, VISIBLE_TOP, x + 6, H, ROOF[0]);
    pen.rect(x + 1, VISIBLE_TOP, x + 3, H, ROOF[1]);
  }
}

// mates は、ベンチにいる味方の絵の名前。全員が声をそろえ、かがんでから両手を上げて跳ぶ
export function composeBench({ mates }, ms) {
  const img = { w: W, h: H, data: new Uint8ClampedArray(W * H * 4).fill(255) };
  const pen = { ...penOf(img) };
  paintDugout(pen);
  paintRoof(pen);
  const beat = (ms - START_MS) / BEAT_MS;
  const at = beat >= TIMES ? 1 : beat < 0 ? 0 : beat % 1;
  const isShouting = beat >= 0 && beat < TIMES;
  const spots = [...BACK, ...FRONT];
  // 前の列の真ん中から、うまるように立つ
  const order = [5, 6, 1, 2, 4, 7, 0, 3].slice(0, Math.min(mates.length, spots.length)).sort((a, b) => a - b);
  pen.dyed(null, (blit) => {
    order.forEach((spot, i) => {
      const [x, ground] = spots[spot];
      const late = ((i * 7) % 5) * 0.012; // 少しずつ、ずれる
      const q = clamp01(at - late);
      const sink = isShouting ? ease(clamp01(q / 0.2)) * (1 - ease(clamp01((q - 0.2) / 0.1))) : 0;
      const up = isShouting ? ease(clamp01((q - 0.2) / 0.14)) * (1 - ease(clamp01((q - 0.78) / 0.2))) : 0;
      const hop = isShouting ? Math.round(Math.sin(Math.PI * clamp01((q - 0.22) / 0.5)) * 13) : 0;
      const hands = { left: mix(mix(REST.left, [-15, 20], sink), [-23, -57], up), right: mix(mix(REST.right, [15, 20], sink), [23, -57], up) };
      drawPerson({ ...pen, blit }, { look: mates[i], x, ground, face: up > 0.5 ? (i % 3 === 1 ? 'smirk' : 'kiai') : 'smirk', hop, bend: Math.round(5 * sink), headY: Math.round(3 * sink - 3 * up), hands });
    });
  });
  return img;
}

addCheers({ bench: { compose: composeBench, ms: BENCH_MS } });
