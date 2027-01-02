// 枝ニ当ルの大写し。外野の上に張り出した枝を見上げる。打球が葉へ飛びこみ、葉が散って、サイチョウが飛び立ち、球が落ちる
// たまに、オランウータンが球を受けて、ながめてから、ぽいっと落とす。起きる割合は park_traits.js
import { penOf } from './duel_view.js';
import { drawLeaf } from './jungle_hunter_view.js';

const H = 200;
const HIT = 420; // 球が枝に届く時刻
const PLAIN = { fall: 620, end: 1500 };
const APE = { look: 760, tilt: 1180, toss: 1760, fall: 1900, end: 2700 };
const timesOf = (isApe) => (isApe ? APE : PLAIN);
export const boughMs = (isApe) => timesOf(isApe).end;
export const boughCues = (isApe) => [
  ['dash', 0.7, HIT - 40], ...(isApe ? [['mitt', 0.9, HIT], ['murmur', 0.5, APE.look], ['bunt', 0.5, APE.toss], ['murmur', 0.7, APE.fall + 200]] : [['bunt', 0.9, HIT], ['dash', 0.5, PLAIN.fall], ['murmur', 0.6, PLAIN.fall + 200]]),
];
const INK = [44, 24, 20];
const MIST = [[93, 146, 99], [134, 180, 120], [174, 208, 140], [206, 226, 160]];
const FAR = [[78, 126, 88], [104, 152, 104]]; // 奥の幹
const BARK = [[42, 42, 38], [67, 60, 48], [98, 84, 62], [134, 116, 79]];
const FUR = { base: [196, 92, 40], dark: [150, 62, 30], light: [226, 128, 62] };
const SKIN = { base: [150, 112, 96], dark: [112, 80, 70], light: [184, 146, 124] };
const [WHITE, BLACK, YELLOW, ORANGE] = [[255, 255, 250], [34, 34, 42], [250, 196, 60], [226, 120, 36]];
const BOUGH_Y = 84;

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const rollOf = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; // 番号ごとに、いつも同じ乱数

const oval = (pen, x, y, rx, ry, color, edge = INK) => {
  if (edge) pen.ellipse(Math.round(x), Math.round(y), Math.round(rx) + 1, Math.round(ry) + 1, edge);
  pen.ellipse(Math.round(x), Math.round(y), Math.round(rx), Math.round(ry), color);
};
// 太さのある線。points を順につなぐ。先に輪郭を全部描くので、つなぎ目に線が残らない
function limb(pen, points, width, color) {
  for (const [grow, tone] of [[1, INK], [0, color]]) for (let i = 1; i < points.length; i++) {
    const far = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    for (let k = 0; k <= far; k++) {
      const [x, y] = mix(points[i - 1], points[i], k / (far || 1));
      pen.ellipse(Math.round(x), Math.round(y), width + grow, width + grow, tone);
    }
  }
}

function drawBall(pen, x, y, size) {
  oval(pen, x, y, size, size, WHITE);
  if (size >= 4) for (const side of [-1, 1]) for (let i = -2; i <= 2; i++) pen.rect(Math.round(x) + side * (size - 2) - side * Math.round(i * i * 0.25), Math.round(y) + i, Math.round(x) + side * (size - 2) - side * Math.round(i * i * 0.25) + 1, Math.round(y) + i + 1, [206, 66, 46]);
}

// 見上げた密林。奥の明るい霧・幹・さしこむ光
function drawDeep(pen, W) {
  for (let y = 0; y < H; y++) { // 下ほど明るい霧。色の境目は、市松に混ぜる
    const [tone, blend] = [Math.floor(y / 72), (y % 72) / 72];
    pen.rect(0, y, W, y + 1, MIST[Math.min(2, tone)]);
    if (blend > 0.5 && tone < 2) for (let x = y % 2; x < W; x += blend > 0.8 ? 2 : 4) pen.rect(x, y, x + 1, y + 1, MIST[tone + 1]);
  }
  for (let i = 0; i < 9; i++) {
    const [x, wide] = [i * 30 - 6 + rollOf(i) * 14, 3 + rollOf(i + 9) * 9];
    pen.rect(x, 0, x + wide, H, FAR[0]);
    pen.rect(x, 0, x + Math.max(1, wide * 0.3), H, FAR[1]);
  }
  for (let i = 0; i < 4; i++) for (let y = 0; y < H; y++) { // 日の光
    const x = 20 + i * 58 + y * 0.4;
    for (let k = 0; k < 9 + y * 0.05; k += 2) pen.rect(x + k + (y % 2), y, x + k + (y % 2) + 1, y + 1, MIST[3]);
  }
}

function drawTwigs(pen, W, sag) {
  for (let x = -4; x < W + 4; x++) {
    const y = BOUGH_Y + 10 - x * 0.05 + Math.sin(x / 26) * 3 + sag * Math.sin(clamp01(x / W) * Math.PI);
    const wide = 9 - (x / W) * 3;
    pen.rect(x, y - 1, x + 1, y + wide + 1, INK);
    pen.rect(x, y, x + 1, y + wide, BARK[1]);
    pen.rect(x, y, x + 1, y + 2 + (Math.floor(x / 7) % 2), BARK[3]);
    if (Math.floor(x + y) % 9 < 2) pen.rect(x, y + 4, x + 1, y + 5, BARK[0]);
  }
}

// 枝の葉。shake は、球が当たったゆれ
function drawFoliage(pen, W, { from, to, seed, shake, ms, gap = null }) {
  let n = seed;
  for (let y = from; y <= to; y += 9) for (let x = -10; x < W + 10; x += 9) {
    n += 1;
    const [a, b, c] = [rollOf(n), rollOf(n + 0.37), rollOf(n + 0.71)];
    if (gap && Math.hypot((x - gap[0]) / gap[2], (y - gap[1]) / gap[3]) < 0.85 + a * 0.3) continue;
    const near = Math.max(0, 1 - Math.abs(x - W / 2) / 90);
    drawLeaf(pen, x + a * 8 + Math.sin(ms / 27 + b * 9) * 5 * shake * near, y + b * 8 + Math.sin(ms / 31 + a * 9) * 4 * shake * near, 11 + c * 7, a * 6.28, Math.floor(b * 2.9));
  }
}

// 散って、ひらひら落ちる葉
function drawFalling(pen, x, y, age) {
  if (age <= 0) return;
  for (let i = 0; i < 54; i++) {
    const [turn, speed] = [rollOf(i) * 6.28, 24 + 84 * rollOf(i + 0.5)];
    const out = speed * (1 - Math.exp(-age * 4));
    drawLeaf(pen, x + Math.cos(turn) * out + Math.sin(age * 7 + i) * 6, y + Math.sin(turn) * out * 0.7 + (22 + 20 * rollOf(i + 0.2)) * age * age * 1.6, 8 + (i % 3) * 2, i + age * 6, 1 + (i % 3));
  }
}

// 驚いて飛び立つサイチョウ。q は、飛び立ってからの割合
function drawHornbill(pen, x, y, q, ms) {
  const [px, py] = [x + 96 * q * q, y - 92 * q];
  const flap = q > 0 ? Math.sin(ms / 42) : 0;
  limb(pen, [[px - 8, py + 8], [px - 20, py + 14]], 2, WHITE); // 尾
  oval(pen, px, py + 4, 11, 7, BLACK);
  pen.ellipse(Math.round(px + 1), Math.round(py + 8), 7, 2, WHITE);
  if (q > 0) { // 羽ばたく羽
    limb(pen, [[px - 2, py], [px - 10, py - 8 - 12 * flap], [px - 18, py - 10 - 20 * flap]], 3, BLACK);
    pen.ellipse(Math.round(px - 18), Math.round(py - 10 - 20 * flap), 2, 2, WHITE);
  }
  oval(pen, px + 11, py - 4, 6, 5, BLACK);
  limb(pen, [[px + 16, py - 4], [px + 24, py - 2], [px + 28, py + 2]], 2, YELLOW);
  limb(pen, [[px + 12, py - 10], [px + 20, py - 9]], 2, ORANGE);
  pen.rect(px + 12, py - 6, px + 15, py - 3, WHITE);
  pen.rect(px + 13, py - 5, px + 14, py - 4, INK);
  if (q > 0 && q < 0.6) for (const side of [0, 1, 2]) pen.rect(px - 6 + side * 9, py - 24 - side % 2 * 4, px - 5 + side * 9, py - 18 - side % 2 * 4, WHITE); // びっくり
}

// 枝にすわるオランウータン。片手で上の枝につかまり、もう片方（画面の左）の手で球を受ける。hand は受ける手、tilt は首のかしげ
function drawApe(pen, x, y, { hand, tilt, eyes, hasBall, isOpen }) {
  limb(pen, [[x + 20, y - 4], [x + 40, y - 34], [x + 34, y - 80]], 7, FUR.dark); // つかまる腕
  oval(pen, x + 34, y - 82, 7, 6, SKIN.base);
  for (const side of [-1, 1]) { // 足
    limb(pen, [[x + side * 14, y + 24], [x + side * 27, y + 30], [x + side * 20, y + 41]], 7, FUR.dark);
    oval(pen, x + side * 20, y + 44, 9, 5, SKIN.base);
  }
  oval(pen, x, y + 12, 28, 27, FUR.base);
  pen.ellipse(x, y + 18, 17, 17, FUR.light);
  for (let i = 0; i < 26; i++) { // 長い毛
    const [a, b] = [rollOf(i), rollOf(i + 0.4)];
    const [hx, hy] = [x - 24 + a * 48, y - 4 + b * 32];
    if (Math.hypot((hx - x) / 27, (hy - y - 12) / 26) < 0.9) pen.rect(hx, hy, hx + 1, hy + 5, i % 2 ? FUR.dark : FUR.base);
  }
  const [cx, cy] = [Math.round(x + tilt * 5), Math.round(y - 27 + Math.abs(tilt) * 2)];
  const lean = (dx, dy) => [cx + dx - dy * tilt * 0.22, cy + dy + dx * tilt * 0.22]; // 首をかしげた位置
  const spot = (dx, dy, rx, ry, color, edge = null) => { const [px, py] = lean(dx, dy); oval(pen, px, py, rx, ry, color, edge); };
  spot(0, -3, 24, 22, FUR.base, INK);
  spot(-3, -12, 15, 8, FUR.light);
  for (const side of [-1, 1]) spot(side * 17, 3, 9, 14, SKIN.dark, INK); // 顔の横の、大きなひだ
  for (const side of [-1, 1]) spot(side * 17, 2, 6, 10, SKIN.base);
  spot(0, 2, 15, 15, SKIN.base);
  spot(0, 11, 13, 9, SKIN.light, SKIN.dark);
  for (const side of [-1, 1]) {
    spot(side * 7, -2, 5, 5, SKIN.dark);
    spot(side * 7, -2, 4, 4, WHITE);
    spot(side * 7 + eyes[0] * 2, -2 + eyes[1] * 2, 2, 2, INK);
    spot(side * 2, 6, 1, 1, INK);
  }
  if (isOpen) spot(0, 14, 5, 4, [120, 40, 36], INK);
  else for (let i = -6; i <= 6; i++) { const [px, py] = lean(i, 14 - Math.round(i * i * 0.05)); pen.rect(px, py, px + 1, py + 1, INK); }
  limb(pen, [[x - 20, y - 4], [(x - 24 + hand[0]) / 2 - 10, (y + hand[1]) / 2 + 8], hand], 7, FUR.base); // 受ける腕
  oval(pen, hand[0], hand[1], 8, 7, SKIN.base);
  if (hasBall) drawBall(pen, hand[0], hand[1] - 8, 5);
  for (const dx of [-5, 0, 5]) oval(pen, hand[0] + dx, hand[1] - (hasBall ? 5 : 7), 1, 3, SKIN.light, SKIN.dark); // 指
}

export function composeBough({ isApe = false }, ms, W = 230) {
  const img = { w: W, h: H, data: new Uint8ClampedArray(W * H * 4).fill(255) };
  const pen = { ...penOf(img) };
  const x = Math.round(W / 2);
  const shake = ms < HIT ? 0 : Math.exp(-(ms - HIT) / (isApe ? 160 : 300));
  const fly = between(ms, HIT + 60, HIT + 1000);
  const times = timesOf(isApe);
  drawDeep(pen, W);
  drawFoliage(pen, W, { from: -8, to: 42, seed: 40, shake: shake * 0.5, ms, gap: isApe ? [x, 50, 62, 44] : null });
  drawFoliage(pen, W, { from: 176, to: 196, seed: 300, shake: 0, ms, gap: [x, 176, 84, 34] }); // 手前の下のしげみ
  drawTwigs(pen, W, 7 * shake * Math.cos((ms - HIT) / 60) + (isApe ? 3 : 0));
  const catchAt = [x - 42, 58];
  let eyes = [-0.4, 1];
  if (isApe) {
    const seen = ease(between(ms, APE.look - 120, APE.look + 100));
    const toss = ease(between(ms, APE.toss, APE.toss + 130));
    const tilt = ease(between(ms, APE.tilt, APE.tilt + 180)) * (1 - toss);
    const hand = mix(mix(mix([x - 30, 84], catchAt, ease(between(ms, HIT - 260, HIT - 60))), [x - 34, 60], seen), [x - 52, 82], toss);
    eyes = ms < HIT ? [-0.8, 1] : ms < APE.toss ? [-1, 0.5] : ms < APE.fall + 250 ? [-0.8, 1] : [0, 0];
    if (ms >= HIT && ms < HIT + 90) hand[1] += 4;
    drawApe(pen, x + 6, 62, { hand, tilt: -tilt, eyes, hasBall: ms >= HIT && ms < APE.toss + 90, isOpen: ms >= HIT && ms < APE.look || ms > APE.fall + 250 });
    if (tilt > 0.6) { // 首をかしげて「？」
      for (const [grow, color] of [[1, INK], [0, WHITE]]) for (const [dx, dy] of [[0, 2], [1, 1], [2, 0], [3, 0], [4, 1], [5, 2], [5, 3], [4, 4], [3, 5], [3, 6], [3, 9]]) pen.rect(x - 34 + dx * 2 - grow, 8 + dy * 2 - grow, x - 32 + dx * 2 + grow, 10 + dy * 2 + grow, color);
    }
  }
  drawHornbill(pen, W - 44, BOUGH_Y - 16, fly, ms);
  drawFoliage(pen, W, { from: isApe ? 112 : 60, to: isApe ? 116 : 112, seed: 700, shake, ms, gap: isApe ? null : [W - 40, 70, 34, 26] });
  drawFalling(pen, isApe ? catchAt[0] : x, isApe ? 100 : 84, (ms - HIT) / 1000);
  if (ms < HIT) { // 下から上がってくる打球
    const q = between(ms, 0, HIT);
    const to = isApe ? [catchAt[0], catchAt[1] - 8] : [x, 86];
    for (const k of [0.16, 0.1, 0.05]) { const at = mix([x - 24, H + 20], to, Math.max(0, q - k)); pen.ellipse(Math.round(at[0]), Math.round(at[1]), 4, 4, MIST[3]); }
    const at = mix([x - 24, H + 20], to, q);
    drawBall(pen, at[0], at[1], Math.round(8 - 3 * q));
  } else if (ms >= times.fall - (isApe ? 50 : 0)) { // 落ちてくる球
    const t = (ms - times.fall + (isApe ? 50 : 0)) / 1000;
    drawBall(pen, (isApe ? x - 54 : x) - 10 * t, (isApe ? 86 : 100) + 30 * t + 330 * t * t, Math.min(9, Math.round(5 + 8 * t)));
  }
  return img;
}
