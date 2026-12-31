// 雪の球場の、内野に積もった雪。上から見た絵（fielding_view.js）と、打席の絵（duel_view.js）で使う
import { barePatch } from './ballparks.js';

// 内野にうっすら積もった雪。塁と塁を結ぶ道・白線・塁・本塁・マウンドのまわりは、雪かきしてある。
// clear は、そこからどれだけ離れると積もるか
const PATHS = [[[56, 87], [82, 61]], [[82, 61], [56, 37]], [[56, 37], [30, 61]], [[30, 61], [56, 87]], [[56, 87], [98, 45]], [[56, 87], [14, 45]]];
const CLEARED = [[[56, 87], 12], [[56, 63], 7], [[82, 61], 5.5], [[30, 61], 5.5], [[56, 37], 5.5]];
const PATH_CLEAR = 3.6;
// まんべんなく散った雪。ます目ごとに1つずつ、少しずらして置く。0より大きければ雪。cell はます目の大きさ、tall はつぶれ具合
const rollOf = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
function scattered(x, y, cell, tall = 1) {
  const [column, row] = [Math.floor(x / cell), Math.floor(y / (cell * tall))];
  let best = -1;
  for (let i = column - 1; i <= column + 1; i++) for (let j = row - 1; j <= row + 1; j++) {
    const [cx, cy] = [(i + 0.5 + (rollOf(i, j) - 0.5) * 0.55) * cell, (j + 0.5 + (rollOf(j, i + 9) - 0.5) * 0.55) * cell * tall];
    const size = cell * (0.34 + 0.16 * rollOf(i + 5, j + 3));
    const around = 1 + 0.16 * Math.sin(Math.atan2(y - cy, x - cx) * 3 + i * 2 + j);
    best = Math.max(best, around - Math.hypot(x - cx, (y - cy) / tall) / size);
  }
  return best;
}
function fromPath([x, y], [[ax, ay], [bx, by]]) {
  const q = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(x - ax - (bx - ax) * q, y - ay - (by - ay) * q);
}
// 雪の厚み。0以下なら、土や草が見える
function snowDepth(at) {
  const free = Math.min(...PATHS.map((path) => fromPath(at, path) - PATH_CLEAR), ...CLEARED.map(([spot, wide]) => Math.hypot(at[0] - spot[0], at[1] - spot[1]) - wide));
  return Math.min(scattered(at[0], at[1], 5.2, 0.8), free * 0.5);
}
// spotOf は、画面の点を、グラウンドの座標に直す関数。size は、土のふちの線もかくす大きさ
// とけた水が流れて凍った、氷の面。ゴロがすべる。形は1つずつ違い、雪のすき間に広がる。
// lobes は、つながった水たまりの [横のずれ, 縦のずれ, 横の大きさ, 縦の大きさ]。ふちは、ぎざぎざにする
const ICE = { edge: [116, 160, 192], face: [158, 201, 227], glint: [232, 248, 255] };
function drawIce(put, cx, cy, lobes, size = 1) {
  const depthAt = (x, y) => Math.max(...lobes.map(([dx, dy, rx, ry], i) => {
    const [px, py] = [(x - cx) / size - dx, (y - cy) / size - dy];
    const turn = Math.atan2(py / ry, px / rx);
    const ragged = 0.2 * Math.sin(turn * 3 + cx + i) + 0.14 * Math.sin(turn * 5 + cy * 2 + i * 3) + 0.1 * Math.sin(turn * 9 + cx * 3);
    return 1 + ragged - Math.hypot(px / rx, py / ry);
  }));
  const wide = Math.max(...lobes.map(([dx, , rx]) => Math.abs(dx) + rx)) * size * 1.5;
  const tall = Math.max(...lobes.map(([, dy, , ry]) => Math.abs(dy) + ry)) * size * 1.5;
  for (let y = Math.floor(cy - tall); y <= cy + tall; y++) for (let x = Math.floor(cx - wide); x <= cx + wide; x++) {
    const depth = depthAt(x, y);
    if (depth <= 0) continue;
    const slant = (((x - cx + (y - cy) * 1.7) % (13 * size)) + 13 * size) % (13 * size);
    put(x, y, depth < 0.16 / size ? ICE.edge : depth > 0.3 && slant < 1.3 * size ? ICE.glint : ICE.face);
  }
}
// 氷の形。流れた筋・枝分かれ・くびれ・細い筋
const SHAPES = [
  [[-6, 1, 6, 2.4], [2, -1, 7, 3], [9, -3, 4, 1.6]],
  [[0, 0, 5, 3.4], [-5, 3, 5, 1.7], [5, 3, 3, 1.5]],
  [[-7, -1, 4, 2.2], [0, 0.5, 5, 1.2], [7, 1, 5, 2.8]],
  [[-4, 2, 6, 1.5], [4, 0, 7, 1.7]],
  [[0, -2, 3.4, 2.4], [2, 2, 6, 2.2], [-6, 3.5, 3, 1.2]],
];
// 上から見た内野の氷。[グラウンドの座標, 形]。上の3つは、滑リ球（batted_spots.js の slick）が通る
export const ICES = [[36, 46, 0], [76.5, 45, 2], [56, 47, 3], [46, 72, 1], [67, 71, 4], [26, 73, 4], [87, 74, 0], [22, 62, 3], [91, 61, 1]];
export const drawInfieldIce = (put, toScreen) => ICES.forEach(([x, y, shape]) => drawIce(put, ...toScreen([x, y]).map(Math.round), SHAPES[shape], 1.15));
const NEAR_ICE = [[0.6, 186, 2], [0.94, 147, 1], [0.08, 146, 0], [0.86, 193, 3]]; // 打席の絵の氷（横の割合・縦・形）
export const drawNearIce = (put, width) => NEAR_ICE.forEach(([share, y, shape]) => drawIce(put, Math.round(width * share), y, SHAPES[shape], 2.6));

export function drawInfieldSnow(put, { center: [cx, cy], size: [rx, ry], height, spotOf }, [thick, thin]) {
  for (let y = Math.ceil(cy - ry); y <= Math.min(height - 1, cy + ry); y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
    const depth = snowDepth(spotOf(x, y));
    if (depth > 0) put(x, y, depth < 0.14 ? thin : thick);
  }
}

// 外野の吹きだまり。内野より厚く積もって見えるよう、明るい雪の丘と影を重ねる。[横の割合, 縦, 大きさ]
const DRIFTS = [[0.2, 104, 25, 4], [0.4, 74, 24, 3], [0.6, 80, 22, 3], [0.82, 108, 26, 4], [0.08, 158, 18, 4], [0.93, 164, 17, 4], [0.33, 96, 12, 2], [0.7, 98, 14, 2]];
export function drawDrifts(put, width, { light, shade }) {
  for (const [share, cy, rx, ry] of DRIFTS) for (let x = Math.round(width * share - rx); x <= width * share + rx; x++) {
    const q = (x - width * share) / rx;
    const high = Math.round(ry * Math.sqrt(Math.max(0, 1 - q * q)) * (0.85 + 0.25 * Math.sin(x / 4 + cy)));
    for (let y = cy - high; y <= cy + Math.ceil(high / 2); y++) put(x, y, y === cy + Math.ceil(high / 2) ? shade : light);
  }
}

// 土の上にも、うっすら積もった雪。本塁と打席のまわり・白線・マウンドは、雪かきしてある（fielding_view.js の、上から見た絵とそろえる）
export function drawDirtSnow(put, img, at, { grassY, dirtY }, [thick, thin]) {
  const right = 24 / ((img.viewW ?? img.w) + 24 - at.plate);
  for (let y = grassY; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const edge = ((x - at.plate) / 262) ** 2 + ((y - dirtY) / 97) ** 2;
    if (edge >= 1) continue;
    const box = Math.hypot(Math.max(0, Math.abs(x - at.plate) - 78) / 2.2, Math.max(0, 138 - y, y - 166)); // 打席と本塁
    if (box < 3) continue; // 打席の中の雪は、本塁と見まちがえるので残さない
    const lineY = x < at.plate ? 160 + ((at.plate - 16 - x) * 39) / (at.plate + 24) : 160 + right * (x - at.plate - 16);
    const mound = (Math.hypot((x - at.pitcher - 4) / 74, (y - 201) / 17) - 1) * 26;
    const free = Math.min(box, Math.abs(y - lineY) - 6, mound - 2);
    const depth = Math.min(scattered(x, y, 25, 0.42), free * 0.2);
    if (depth > 0) put(x, y, depth < 0.1 ? thin : thick);
  }
}

// 雪から枯れ草がのぞく所（横の割合・縦・大きさ）
const BARE_SPOTS = [[0.05, 104, 13, 1], [0.33, 97, 9, 1], [0.93, 108, 14, 1]];
const BANK = { edge: 7, lit: 5 }; // 土のふちに寄せた雪の、横の広さ

export function drawFieldSnow({ put, oval }, width, at, dirtY, bare, { light, shade }) {
  for (const [x, y, rx, ry] of BARE_SPOTS) barePatch((px, py) => put(px, py, bare), width * x, y, rx, ry);
  oval(at.plate, dirtY, 262 + BANK.edge + 3, 97 + 5, shade);
  oval(at.plate, dirtY, 262 + BANK.lit + 3, 97 + 4, light);
}
