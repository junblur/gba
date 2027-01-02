// 神出鬼没の大写し。中堅の柵のツタに、2つの目だけが光る。打球が来ると、葉を散らして飛び出し、グラブで捕る。決まりは jungle_hunter.js
// 奪塁と返球の大写しで使う、姿を葉にまぎらせる veil と、矢のような返球の尾 drawArrow も、ここに置く
import { parkOf } from './ballparks.js';
import { drawPerson, REST } from './cheer.js';
import { composePark, penOf } from './duel_view.js';
import { teamStyle } from './team_colors.js';

const T = { eyes: 260, blink: 640, rustle: 820, leap: 1060, catch: 1380, still: 1760, land: 2060, show: 2200, end: 3000 };
export const LURK_MS = T.end;
export const lurkCues = (isOwnBatting) => [
  ['heart', 0.9, T.eyes], ['heart', 1, T.blink], ['dash', 0.5, T.rustle], ['swing', 0.9, T.leap], ['mitt', 1, T.catch], ['don', 0.7, T.catch + 60], ['dash', 0.4, T.land], [isOwnBatting ? 'groan' : 'bigcheer', 0.8, T.show],
];
const GROUND = 182;
const LEAVES = [[18, 51, 42], [30, 80, 52], [56, 118, 60], [104, 166, 76]];
const INK = [44, 24, 20];
const [GLOW, WHITE, SPARK] = [[255, 226, 120], [255, 255, 250], [255, 236, 150]];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const rollOf = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; // 番号ごとに、いつも同じ乱数

// 1枚の葉。turn の向きにとがり、上の半分が明るい
export function drawLeaf(pen, x, y, size, turn, tone) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  for (let i = 0; i <= size; i++) {
    const half = Math.sin((i / size) * Math.PI) * size * 0.3;
    for (let j = -half; j <= half; j++) pen.rect(x + i * cos - j * sin, y + i * sin + j * cos, x + i * cos - j * sin + 1, y + i * sin + j * cos + 1, j < 0 ? LEAVES[Math.min(3, tone + 1)] : LEAVES[tone]);
  }
}

// 葉のしげみ。part は、左右へかき分けた割合
function drawThicket(pen, W, { top, bottom, ms, part = 0, seed = 0, step = 9 }) {
  const shake = between(ms, T.rustle, T.leap) * (1 - between(ms, T.catch, T.still));
  let n = seed;
  for (let y = top; y <= bottom; y += step) for (let x = -8; x < W + 10; x += step) {
    n += 1;
    const [a, b, c] = [rollOf(n), rollOf(n + 0.37), rollOf(n + 0.71)];
    const away = (x - W / 2) / (W / 2);
    const push = part * 34 * (1 - Math.abs(away)) ** 1.5 * (away < 0 ? -1 : 1);
    const sway = Math.sin(ms / 420 + a * 6) * 1.2 + Math.sin(ms / 34 + b * 9) * 3 * shake;
    drawLeaf(pen, x + a * 8 + push + sway, y + b * 8, 11 + c * 7, a * 6.28, Math.floor(b * 2.9));
  }
}

// 散る葉
function drawBurst(pen, x, y, age) {
  if (age <= 0 || age >= 1) return;
  for (let i = 0; i < 34; i++) {
    const [turn, far] = [-Math.PI * (0.02 + 0.96 * rollOf(i)), (26 + 92 * rollOf(i + 0.5)) * age ** 0.55];
    drawLeaf(pen, x + Math.cos(turn) * far, y + Math.sin(turn) * far + 70 * age * age, 7 * (1 - age * 0.5), i + age * 9, 1 + (i % 3));
  }
}

function drawStar(pen, x, y, size, color) {
  for (let i = -size; i <= size; i++) {
    pen.rect(x + i, y, x + i + 1, y + 1, color);
    pen.rect(x, y + i, x + 1, y + i + 1, color);
  }
}

// scene は { rivalFace, enemyTeam }。捕るのは、いつも敵のラウ。右投げなので、グラブは左手（正面から見て、画面の右）
export function composeLurk({ rivalFace, enemyTeam }, ms, W = 230) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { field } = parkOf(enemyTeam);
  pen.rect(0, 0, W, 168, LEAVES[0]); // 中堅の柵に、ぐっと近づく
  for (let y = 166; y < img.h; y++) pen.rect(0, y, W, y + 1, y < 174 ? field.dirt : field.grass[Math.floor(y / 9) % 2]);
  const x = Math.round(W / 2);
  const out = ease(between(ms, T.leap, T.leap + 200));
  const isOut = ms >= T.leap;
  const drop = ease(between(ms, T.still, T.land));
  const up = ease(between(ms, T.leap, T.catch)) * (1 - drop);
  drawThicket(pen, W, { top: -6, bottom: 162, ms, part: out * (1 - 0.7 * drop) });
  const ground = GROUND - 2 - 34 * up;
  const joy = ease(between(ms, T.show, T.show + 180));
  const glove = mix(mix([20, 6], [27, -40], ease(between(ms, T.leap, T.catch - 40))), [25, -34], drop);
  const neck = Math.round(ground - 29);
  const spot = [x + glove[0], neck + glove[1]];
  if (!isOut) { // 目だけが光る。一度またたく
    const open = between(ms, T.eyes, T.eyes + 140) * (Math.abs(ms - T.blink) < 60 ? 0 : 1);
    if (open > 0) for (const side of [-1, 1]) {
      pen.ellipse(x + side * 13, 104, 12, 8, [10, 26, 22]);
      pen.ellipse(x + side * 13, 104, 7, Math.max(1, Math.round(4 * open)), WHITE);
      pen.ellipse(x + side * 13, 104, 3, Math.max(1, Math.round(4 * open)), [34, 24, 24]);
      if (ms > T.blink + 90 && side > 0) drawStar(pen, x + 18, 99, Math.round(8 * (1 - between(ms, T.blink + 90, T.leap))), GLOW);
    }
  } else {
    pen.dyed(teamStyle(enemyTeam), (blit) => {
      pen.blit = blit;
      drawPerson(pen, {
        look: 'rival', rivalFace, x, ground: GROUND - 2, hop: 34 * up, bend: Math.round(6 * Math.sin(between(ms, T.land, T.show) * Math.PI)), face: joy > 0.4 ? 'smirk' : 'kiai', footX: [-7 * up, 9 * up],
        hands: { left: mix([-26, -4], REST.left, drop), right: glove },
      });
      blit('near_glove_rival', spot[0], spot[1]);
    });
    if (ms > T.catch && ms < T.show + 200 || joy > 0) { // グラブの先に見える球
      pen.ellipse(Math.round(spot[0]), Math.round(spot[1] - 9), 4, 4, INK);
      pen.ellipse(Math.round(spot[0]), Math.round(spot[1] - 9), 3, 3, WHITE);
    }
  }
  drawThicket(pen, W, { top: isOut ? 168 : 126, bottom: isOut ? 176 : 164, ms, part: out, seed: 900, step: 11 }); // 手前の葉。足元をかくす
  drawBurst(pen, x, 150, (ms - T.leap) / 1300);
  if (ms > T.rustle - 200 && ms < T.catch) { // 手前から飛んでくる打球
    const q = between(ms, T.rustle - 200, T.catch);
    const at = mix([x - 92, img.h + 8], [x + 27, GROUND - 2 - 34 - 29 - 49], q);
    const size = Math.round(8 - 4.5 * q);
    for (const k of [3, 2, 1]) pen.ellipse(Math.round(at[0] - k * 6), Math.round(at[1] + k * 6), Math.max(1, size - 2), Math.max(1, size - 2), [250, 240, 200]);
    pen.ellipse(Math.round(at[0]), Math.round(at[1]), size + 1, size + 1, INK);
    pen.ellipse(Math.round(at[0]), Math.round(at[1]), size, size, WHITE);
  }
  if (ms >= T.catch && ms < T.still) for (let y = 0; y < img.h; y++) for (let px = 0, i = y * W * 4; px < W; px++, i += 4) { // 時間が止まったように、まわりを暗くする
    const share = Math.min(0.6, Math.max(0, Math.hypot(px - spot[0], y - spot[1]) / 120 - 0.25));
    for (let k = 0; k < 3; k++) img.data[i + k] += (10 - img.data[i + k]) * share;
  }
  if (ms >= T.catch && ms < T.catch + 200) for (let i = 0; i < 10; i++) for (let r = 15; r < 27; r++) pen.rect(spot[0] + Math.cos(i * 0.628) * r, spot[1] + Math.sin(i * 0.628) * r, spot[0] + Math.cos(i * 0.628) * r + 1.6, spot[1] + Math.sin(i * 0.628) * r + 1.6, SPARK);
  return img;
}

// 密林迷彩。before（人を描く前の絵）と重ねて、姿を葉の色にまぎらせる。share は、見えにくさ（0〜1）
export function veil(img, before, share, ms) {
  if (share <= 0) return;
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i] === before[i] && img.data[i + 1] === before[i + 1] && img.data[i + 2] === before[i + 2]) continue;
    const [x, y] = [(i / 4) % img.w, Math.floor(i / 4 / img.w)];
    const cell = rollOf(Math.floor(x / 5) * 7.1 + Math.floor((y + Math.floor(x / 5) % 2 * 2) / 4) * 3.3);
    const flow = 0.5 + 0.5 * Math.sin(ms / 90 + cell * 6.28);
    const keep = 1 - share * (0.72 + 0.2 * flow);
    const leaf = LEAVES[Math.floor(cell * 3.99)];
    for (let k = 0; k < 3; k++) img.data[i + k] = img.data[i + k] * keep + (before[i + k] * 0.55 + leaf[k] * 0.45) * (1 - keep);
  }
}

// 精密射撃。矢のようにまっすぐな尾を引く。from から at まで
export function drawArrow(pen, from, at) {
  const far = Math.hypot(at[0] - from[0], at[1] - from[1]);
  for (let i = 0; i < far; i++) {
    const [x, y] = mix(from, at, i / far);
    const wide = 0.4 + 2.2 * (i / far);
    pen.rect(x, y - wide, x + 1, y + wide, i / far > 0.72 ? WHITE : GLOW);
  }
  const [dx, dy] = [(at[0] - from[0]) / far, (at[1] - from[1]) / far];
  for (let k = 0; k < 9; k++) for (const side of [-1, 1]) pen.rect(at[0] - dx * k * 1.2 - side * dy * k * 0.8, at[1] - dy * k * 1.2 + side * dx * k * 0.8, at[0] - dx * k * 1.2 - side * dy * k * 0.8 + 2, at[1] - dy * k * 1.2 + side * dx * k * 0.8 + 2, WHITE);
}
