// 甲板の球場（海王団の船の上）の、床・船べり・まわりの海を描く。打席の画面（duel_view.js）と守備の映像（fielding_view.js）で使う。
// どれも put(x, y, 色) で1ドットずつ打つ。色は ballparks.js の deck
const INK = [30, 24, 34];
const seed = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

// 打席の画面の床。板は、本塁から外野へ向けて広がって見える
export function paintDeck(put, { w, h, plate, top }, { grass, seam, nail }) {
  for (let y = top; y < h; y++) {
    const wide = 9 * (1 + (y - top) * 0.035);
    for (let x = 0; x < w; x++) {
      const at = (x - plate) / wide;
      const board = Math.floor(at);
      const isSeam = Math.floor((x - 1 - plate) / wide) !== board || Math.floor((x - plate) / (wide - 0.315)) !== board;
      const along = (y - top) * (1.6 - (y - top) * 0.004) + seed(board) * 60; // 板の継ぎ目は、1枚ごとにずらす
      const isJoint = Math.floor(along / 46) !== Math.floor((along - (1.6 - (y - top) * 0.004)) / 46);
      const edge = (at - board) * wide;
      put(x, y, isSeam || isJoint ? seam : along % 46 > 2 && along % 46 < 4.6 && Math.abs(edge - wide / 2) < 1 ? nail : grass[Math.floor(seed(board * 3 + Math.floor(along / 46)) * grass.length)]);
    }
  }
}

// 打席の画面の船べり。手すりのすき間から、海が見える
export function paintRail(put, { w, top, bottom }, { fence, fenceDark, rail, trim, water }) {
  for (let x = 0; x < w; x++) for (let y = top - 3; y < bottom; y++) {
    const down = y - top;
    const isPost = x % 52 < 6;
    let color = water[(x * 3 + y * 5) % 17 < 2 ? 1 : 0];
    if (down < 2) color = down === -3 || down === 1 ? INK : rail;
    else if (y >= bottom - 7) color = y === bottom - 7 || y === bottom - 1 ? INK : y < bottom - 4 ? trim : fence;
    else if (x % 13 < 4) color = x % 13 === 0 || x % 13 === 3 ? INK : fence;
    if (isPost) color = x % 52 === 0 || x % 52 === 5 ? INK : x % 52 === 1 ? rail : fenceDark;
    put(x, y, color);
  }
}

// 船の揺れ。帆柱や船べりはそのままで、向こうの空と海だけを、ゆっくり上下させる
const ROCK = { high: 3, periodMs: 5200 };
export function bobSea(img, base, bottom, ms) {
  const shift = Math.round(ROCK.high * Math.sin((ms / ROCK.periodMs) * Math.PI * 2));
  if (!shift) return;
  const row = img.w * 4;
  for (let y = 0; y < bottom; y++) {
    const from = Math.min(bottom - 1, Math.max(0, y + shift));
    img.data.set(base.data.subarray(from * row, (from + 1) * row), y * row);
  }
}

// 上から見た、船のまわりの海
export function paintSea(put, w, h, { base, shade, light }) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wave = Math.sin(x / 7 + 2.2 * Math.sin(y / 9)) + Math.sin(y / 3.4 + x / 23);
    put(x, y, wave > 1.55 ? light : wave < -0.9 ? shade : base);
  }
}

// 上から見た床の色。板は縦に並べる
export function deckColor(x, y, center, { grass, seam }) {
  const at = x - center + 700;
  const board = Math.floor(at / 6);
  const along = y + Math.floor(seed(board) * 40);
  return at % 6 < 1 || along % 34 === 0 ? seam : grass[Math.floor(seed(board * 3 + Math.floor(along / 34)) * grass.length)];
}

// 中堅の奥に立つ帆柱。at は根元の画面の位置
const MAST = { wide: 3, high: 30, wood: [148, 106, 63], dark: [107, 72, 41], rope: [90, 72, 54] };
export function paintMast(put, [x, y]) {
  const fill = (left, top, right, bottom, color) => { for (let j = top; j < bottom; j++) for (let i = left; i < right; i++) put(i, j, color); };
  const { wide, high, wood, dark, rope } = MAST;
  fill(x - wide, y - high, x + wide + 1, y + 1, INK);
  fill(x - wide + 1, y - high + 1, x + wide, y, dark);
  fill(x - wide + 1, y - high + 1, x, y, wood);
  fill(x - wide - 1, y - high + 9, x + wide + 2, y - high + 11, rope); // 巻いた綱
  fill(x - wide - 2, y - 3, x + wide + 3, y + 1, INK);
  fill(x - wide - 1, y - 2, x + wide + 2, y, rope);
}

// 海へ落ちた球の水しぶき。since は、落ちてからの時間
const FOAM = [[236, 250, 252], [170, 224, 234]];
export function paintSplash(put, [x, y], since) {
  if (since < 0 || since > 1100) return;
  const q = since / 1100;
  for (const [ring, late] of [[19, 0], [12, 0.18]]) { // 広がる輪
    const grow = Math.max(0, q - late);
    if (grow > 0 && q < 0.9) for (let a = 0; a < 48; a++) if ((a + ring) % 8 < 8 - q * 7) put(Math.round(x + Math.cos((a * Math.PI) / 24) * (3 + ring * grow)), Math.round(y + Math.sin((a * Math.PI) / 24) * (1.5 + ring * 0.5 * grow)), FOAM[1]);
  }
  for (let i = 0; i < 11; i++) { // はね上がるしずく
    const [dx, up] = [(i - 5) * 3.4, 30 + seed(i) * 22];
    const rise = up * 4 * q * (1 - q * 1.35);
    if (rise > -2 && q < 0.75) for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]]) put(Math.round(x + dx * q * 1.6) + ox, Math.round(y - rise) + oy, FOAM[i % 2]);
  }
}

// 船が傾いて見えるよう、絵を横の位置に合わせて上下にずらす。lean は端でのずれ（正なら画面の右が下がる）
export function leanShip(img, lean) {
  if (Math.abs(lean) < 0.5) return;
  const from = new Uint32Array(img.data.slice().buffer);
  const to = new Uint32Array(img.data.buffer, img.data.byteOffset, img.w * img.h);
  for (let x = 0; x < img.w; x++) {
    const shift = Math.round((lean * (x - img.w / 2)) / (img.w / 2));
    for (let y = 0; y < img.h; y++) to[y * img.w + x] = from[Math.min(img.h - 1, Math.max(0, y - shift)) * img.w + x];
  }
}

// 上から見た画面で、曲がった球の通った跡と、曲がった所の印。from → at → to は画面の位置、since は曲がってからの時間
const TRAIL = { straight: [255, 252, 238], bent: [255, 214, 64] };
export function paintBend(put, { from, at, to }, since) {
  const dot = (x, y, color) => {
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) put(Math.round(x) + i, Math.round(y) + j, i >= 0 && i < 2 && j >= 0 && j < 2 ? color : INK);
  };
  const line = (a, b, color) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 5; k < long - 3; k += 6) dot(a[0] + ((b[0] - a[0]) * k) / long, a[1] + ((b[1] - a[1]) * k) / long, color);
  };
  if (since < 0) return line(from, to, TRAIL.straight);
  line(from, at, TRAIL.straight);
  line(at, to, TRAIL.bent);
  const q = since / 620;
  if (q < 1) for (let k = 0; k < 8; k++) { // 曲がった所から、四方へ広がる印
    const [cos, sin] = [Math.cos((k * Math.PI) / 4 + 0.4), Math.sin((k * Math.PI) / 4 + 0.4)];
    for (let r = 6 + 6 * q; r < 6 + 6 * q + 7 * (1 - q); r += 0.7) for (const i of [0, 1]) put(Math.round(at[0] + cos * r) + i, Math.round(at[1] + sin * r), TRAIL.bent);
  }
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) < 4) put(Math.round(at[0]) + i, Math.round(at[1]) + j, Math.abs(i) + Math.abs(j) === 3 ? INK : TRAIL.bent); // 角の印は、残しておく
}

// 甲板を転がる樽。turn は回った角度
export function paintBarrel(pen, x, y, turn) {
  const [wood, dark, hoop] = [[156, 104, 58], [112, 72, 40], [58, 56, 66]];
  pen.ellipse(x, y, 13, 13, INK);
  pen.ellipse(x, y, 12, 12, hoop);
  pen.ellipse(x, y, 10, 10, wood);
  for (const k of [-6, -2, 2, 6]) for (let r = -9; r <= 9; r++) if (k * k + r * r < 96) pen.rect(Math.round(x + k * Math.cos(turn) - r * Math.sin(turn)), Math.round(y + k * Math.sin(turn) + r * Math.cos(turn)), Math.round(x + k * Math.cos(turn) - r * Math.sin(turn)) + 1, Math.round(y + k * Math.sin(turn) + r * Math.cos(turn)) + 1, dark);
}
