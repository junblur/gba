// 四人の丼勝負の舞台の絵（274×262ドット）。時間は bowl_stage.js から受け取り、ここは描くだけ
export const [W, H] = [274, 262];
export const FOOT = { x: 137, y: 234 }; // 真の姿の足元
export const isStill = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false; // 動きを減らす設定
export const rand = (a, b) => a + Math.random() * (b - a);
export const wob = (a, b, n = 1) => (isStill ? (a + b) / 2 + (b - a) * 0.35 * Math.sin(n * 2.4) : rand(a, b)); // 動きを減らす設定では、形を変えない
const sheetOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const loadImage = (src) => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => fail(new Error(`絵を読み込めませんでした: ${src}`)); i.src = src; });
export function paintOver(image, color) { // 形はそのままで、1色に塗る
  const c = sheetOf(image.width, image.height); const g = c.getContext('2d');
  g.drawImage(image, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c;
}

export function cutOut(image, width) { // 横に並んだ絵の、左端の1コマ
  const c = sheetOf(width, image.height); c.getContext('2d').drawImage(image, 0, 0); return c;
}

// ---- 線と点（ぼかさず、ドットで置く）
export function dotLine(g, x0, y0, x1, y1, w, color) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); g.fillStyle = color;
  for (let k = 0; k <= n; k += 1) g.fillRect(Math.round(x0 + (x1 - x0) * k / n - w / 2), Math.round(y0 + (y1 - y0) * k / n - w / 2), w, w);
}
export function bolt(g, x0, y0, x1, y1, w, jag) {
  const pts = Array.from({ length: 9 }, (_, k) => [x0 + (x1 - x0) * k / 8 + (k % 8 ? wob(-jag, jag, k) : 0), y0 + (y1 - y0) * k / 8 + (k % 8 ? wob(-jag, jag, k + 3) * 0.6 : 0)]);
  [[w + 3, '#8c0e1a'], [w, '#ff463c'], [Math.max(1, w - 2), '#ffe2d6']].forEach(([size, color]) => pts.slice(1).forEach(([x, y], k) => dotLine(g, ...pts[k], x, y, size, color)));
}
export const makeSparks = (x, y, n, power, colors) => Array.from({ length: n }, () => { const a = rand(0, Math.PI * 2); const v = rand(0.25, 1) * power; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.25, s: Math.ceil(rand(0, 3)), c: colors[Math.floor(rand(0, colors.length))] }; });
export const drawSparks = (g, sparks, k) => sparks.forEach((p) => { if (k > 0.55 + (p.s * 0.15)) return; g.fillStyle = p.c; g.fillRect(Math.round(p.x + p.vx * k), Math.round(p.y + p.vy * k + 60 * k * k), p.s, p.s); });
// 集中線。細く、不ぞろいにする（太い帯を等間隔に並べると、実在の旗に見えるため）
export const makeStreaks = (n, inner) => Array.from({ length: n }, () => ({ a: rand(0, Math.PI * 2), r: inner * rand(1, 1.7), e: rand(0.005, 0.02), c: ['#ffd66e', '#ce8c38', '#fff4c8'][Math.floor(rand(0, 3))] }));
export const drawStreaks = (g, x, y, streaks, far = 1) => streaks.forEach(({ a, r, e, c }) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + Math.cos(a) * r * far, y + Math.sin(a) * r * far); g.lineTo(x + Math.cos(a - e) * 270, y + Math.sin(a - e) * 270); g.lineTo(x + Math.cos(a + e) * 270, y + Math.sin(a + e) * 270); g.fill(); });
export function burst(g, x, y, r) {
  [['#ff7a3c', 1], ['#ffdc78', 0.72], ['#ffffff', 0.4]].forEach(([c, s]) => { for (let k = 0; k < 11; k += 1) { const a = k * 2.399; const q = r * s * (0.6 + 0.4 * ((k * 7) % 5) / 4); dotLine(g, x, y, x + Math.cos(a) * q, y + Math.sin(a) * q, 2, c); } });
}

// ---- ダメージの数字。倍率で、大きさ・色・ふちが変わる
const DIGITS = ['01110 11011 11011 11011 11011 11011 01110', '00110 01110 11110 00110 00110 00110 11111', '01110 11011 00011 00110 01100 11000 11111', '11110 00011 00011 01110 00011 00011 11110', '00110 01110 11010 11010 11111 00010 00010', '11111 11000 11110 00011 00011 11011 01110', '01110 11000 11000 11110 11011 11011 01110', '11111 00011 00011 00110 00110 01100 01100', '01110 11011 11011 01110 11011 11011 01110', '01110 11011 11011 01111 00011 00011 01110'].map((rows) => rows.split(' '));
Object.assign(DIGITS, { '-': '00000 00000 00000 11111 00000 00000 00000'.split(' '), '×': '00000 11011 01110 00100 01110 11011 00000'.split(' '), '+': '00000 00100 00100 11111 00100 00100 00000'.split(' '), '=': '00000 00000 11111 00000 11111 00000 00000'.split(' ') });
const LOOKS = {
  weak: { p: 3, hi: '#dcecff', mid: '#a9c8ea', lo: '#7ba0cc', edge: '#14223c' }, 1: { p: 3, hi: '#ffffff', mid: '#e6dde4', lo: '#c4b8c4', edge: '#28181e' },
  2: { p: 4, hi: '#fff08c', mid: '#f8c858', lo: '#f0a032', edge: '#461810' }, 3: { p: 5, hi: '#ffd47a', mid: '#f88a3c', lo: '#e65428', edge: '#420a0e' },
  5: { p: 7, hi: '#fffac8', mid: '#ff9a6a', lo: '#ff3c28', edge: '#5c040a', rim: '#ffd65a' }, hurt: { p: 4, hi: '#ffc4b4', mid: '#ff6a58', lo: '#e02c2c', edge: '#2a0408' }, two: { p: 6, hi: '#ff9c86', mid: '#f03434', lo: '#a80c1c', edge: '#120004', rim: '#5a0610' },
};
Object.assign(LOOKS, { x0: { ...LOOKS.weak, p: 5 }, x1: { ...LOOKS[1], p: 4 }, x2: { ...LOOKS[2], p: 6 }, x3: { ...LOOKS[3], p: 7 }, x4: { ...LOOKS[3], p: 7 }, x5: { ...LOOKS[5], p: 8 }, x6: { ...LOOKS[5], p: 8 }, x7: { ...LOOKS[5], p: 10, hi: '#ffffff', mid: '#ffe27a', lo: '#ff8a1e', edge: '#6a0410' }, x8: { ...LOOKS[5], p: 9 }, x9: { ...LOOKS[5], p: 11, hi: '#ffffff', mid: '#ffd23c', lo: '#ff2a1e', edge: '#3c0008' }, 7: { ...LOOKS[5], p: 9, hi: '#ffffff', mid: '#ffe27a', lo: '#ff6a1e' } }); // 倍率だけは、ひと回り大きく
[0, 1, 2, 3, 5, 7].forEach((n) => { LOOKS[`t${n}`] = { ...LOOKS[`x${n}`], p: 2, rim: undefined }; }); // 早見表の小さな倍率
export function drawNumber(g, text, cx, cy, look, k = 1) { // k は 0→1。1桁ずつ落ちて、2回跳ねる
  const { p, hi, mid, lo, edge, rim } = LOOKS[look]; const w = text.length * 6 * p - p; const x0 = Math.max(4, Math.min(W - 4 - w, Math.round(cx - w / 2)));
  const cells = [...text].flatMap((ch, n) => {
    const t = isStill ? 1 : Math.max(0, Math.min(1, k * 3.4 - n * 0.35)); if (t <= 0) return [];
    const hop = t < 0.4 ? -(1 - t / 0.4) * p * 7 : -Math.abs(Math.sin((t - 0.4) / 0.6 * Math.PI * 2)) * p * 1.6 * (1 - t);
    return DIGITS[ch].flatMap((row, v) => [...row].flatMap((on, u) => (on === '1' ? [[x0 + (n * 6 + u) * p, Math.round(cy - 3.5 * p + v * p + hop), v]] : [])));
  });
  const ring = (o, c) => { g.fillStyle = c; cells.forEach(([x, y]) => g.fillRect(x - o, y - o, p + o * 2, p + o * 2)); };
  if (rim) ring(p > 5 ? 5 : 4, rim); ring(p > 4 ? 3 : 2, edge);
  cells.forEach(([x, y, v]) => { g.fillStyle = v < 3 ? hi : v === 3 ? mid : lo; g.fillRect(x, y, p, p); });
}

// ---- 外れの文字。1文字は9×9ドット
const KANA = {
  ス: '011111110 000000110 000000110 000001100 000011000 000111100 001100110 011000011 110000001', カ: '000110000 000110000 111111111 000110011 000110011 001100011 001100011 011000110 110001100',
  シ: '011000000 001100000 000000011 110000011 011000110 000001100 000011000 001110000 111000000', ョ: '000000000 000000000 001111110 000000110 000000110 001111110 000000110 000000110 001111110',
  ン: '000000000 110000000 011100011 000100011 000000110 000001100 000011000 001110000 111000000', ベ: '000000101 000000101 001100000 011110000 110011000 100001100 000000110 000000011 000000000',
};
export function drawWord(g, word, cx, cy, p, [body, edge]) {
  const x0 = Math.round(cx - (word.length * 10 - 1) * p / 2); const y0 = Math.round(cy - 4.5 * p);
  const cells = [...word].flatMap((ch, n) => KANA[ch].split(' ').flatMap((row, v) => [...row].flatMap((on, u) => (on === '1' ? [[x0 + (n * 10 + u) * p, y0 + v * p]] : []))));
  [[2, edge], [0, body]].forEach(([o, c]) => { g.fillStyle = c; cells.forEach(([x, y]) => g.fillRect(x - o, y - o, p + o * 2, p + o * 2)); });
}

// ---- サイコロ（2倍）。敵のサイコロは黒く、二の目が出ると目とふちが赤く光る（tone: 空＝味方・'black'・'red'）
export function drawDie(g, art, face, x, y, tone = '') {
  [x, y] = [Math.round(x), Math.round(y)]; const [edge, body, spot] = tone === 'red' ? ['#ff3a30', '#2a040a', '#ff5a48'] : ['#8a5c68', '#1a0e16', '#f0dcc8'];
  if (!tone) { g.drawImage(art.dice, (face - 1) * 16, 0, 16, 16, Math.round(x - 16), Math.round(y - 16), 32, 32); return; }
  g.fillStyle = edge; g.fillRect(x - 16, y - 16, 32, 32); g.fillStyle = body; g.fillRect(x - 14, y - 14, 28, 28); g.fillStyle = spot;
  const spots = { 1: [[0, 0]], 2: [[-7, -7], [7, 7]], 3: [[-7, -7], [0, 0], [7, 7]], 4: [[-7, -7], [7, -7], [-7, 7], [7, 7]], 5: [[-7, -7], [7, -7], [0, 0], [-7, 7], [7, 7]], 6: [[-7, -8], [7, -8], [-7, 0], [7, 0], [-7, 8], [7, 8]] };
  spots[face].forEach(([dx, dy]) => g.fillRect(x + dx - 3, y + dy - 3, 6, 6));
}

// ---- 敵。横1列ずつずらしてゆらめかせ、左右に赤い残像を付ける。isPlain（通常の審判）は、体を動かさず、赤い輪郭だけをゆらす
export function createBoss(body, { isPlain = false, foot = FOOT.y } = {}) {
  const { width: w, height: h } = body; const white = paintOver(body, '#fff'); const red = paintOver(body, '#d61e28'); const buffer = sheetOf(w + 24, h); const b = buffer.getContext('2d');
  const wave = (img, t, amp) => { for (let y = 0; y < h; y += 2) { const k = (1 - y / h) ** 0.7; b.drawImage(img, 0, y, w, 2, 12 + Math.round(amp * k * Math.sin(t / 570 + y / 17) + amp * 0.35 * k * Math.sin(t / 285 + y / 6)), y, w, 2); } };
  return (g, t, { scale = 1, dx = 0, dy = 0, flash = 0, calm = false, rage = 0, fade = 1, isClean = false }) => {
    const pulse = calm || isStill ? 1 : 0.5 + 0.5 * Math.sin(t / 570); const amp = calm || isStill ? 0 : 2.2 + rage * 1.1;
    const jolt = rage > 1 && !calm && !isStill && t % 1900 < 90 ? 5 : 0;
    const put = (off, alpha) => { g.globalAlpha = alpha * fade; g.drawImage(buffer, Math.round(FOOT.x + dx + off + jolt - (w + 24) * scale / 2), Math.round(foot + dy - h * scale), Math.round((w + 24) * scale), Math.round(h * scale)); g.globalAlpha = 1; };
    if (!isClean) { const ghost = isPlain ? 2.6 : 1; b.clearRect(0, 0, w + 24, h); wave(red, t - 300, amp * 1.5); put(-4 - rage, (0.14 + 0.2 * pulse) * (1 + rage * 0.3) * ghost); put(4 + rage, (0.1 + 0.14 * pulse) * (1 + rage * 0.3) * ghost); }
    b.clearRect(0, 0, w + 24, h); wave(body, t, isPlain ? 0 : amp); b.globalCompositeOperation = 'source-atop'; b.fillStyle = `rgba(14,2,8,${(calm ? 0.3 : 0.2 - 0.2 * pulse).toFixed(2)})`; b.fillRect(0, 0, w + 24, h); b.globalCompositeOperation = 'source-over'; put(0, 1);
    if (flash > 0) { b.clearRect(0, 0, w + 24, h); wave(white, t, isPlain ? 0 : amp); put(0, flash); }
  };
}
// 体から走る赤い稲妻。1本は0.24秒だけ。構えている間は、両手に集まる
const ARCS = [[92, 118, 58, 148], [180, 104, 218, 78], [112, 176, 82, 208], [172, 168, 204, 198], [118, 60, 94, 28], [162, 140, 200, 126], [100, 150, 64, 120]];
export function createArcs() {
  let live = []; let next = 0;
  return (g, t, { calm, rage }) => {
    if (calm) { if (Math.floor(t / 70) % 2 || isStill) [[92, 104], [186, 142], [90, 142]].forEach(([x, y]) => bolt(g, x + wob(-16, 16), y - wob(10, 26), x, y, 1, 4)); return; }
    if (t > next) { const [x0, y0, x1, y1] = ARCS[Math.floor(rand(0, ARCS.length))]; live = [...live, { end: t + 240, seed: [x0, y0, x1 + rand(-8, 8), y1 + rand(-8, 8)] }]; next = t + rand(420, 900) / (1 + rage); }
    live = live.filter(({ end }) => end > t); live.forEach(({ seed }) => bolt(g, ...seed, 1, 5));
  };
}
// 味方。足は動かさず、腰から上を1ドット沈める
export function drawMate(g, img, x, foot, t, { rate = 2400, hold = false, dy = 0, tint = null }) {
  const { width: w, height: h } = img; const hip = Math.round(h * 0.8); const down = !hold && !isStill && (t % rate) / rate > 0.5 ? 1 : 0; const [px, py] = [Math.round(x - w / 2), Math.round(foot - h + dy)];
  g.fillStyle = 'rgba(20,4,10,.75)'; g.fillRect(px + 2, foot - 3, w - 4, 4); g.fillRect(px + 5, foot - 4, w - 10, 6);
  g.drawImage(img, 0, hip, w, h - hip, px, py + hip, w, h - hip); g.drawImage(img, 0, 0, w, hip - down, px, py + down, w, hip - down);
  if (tint) { g.globalAlpha = tint.a; g.drawImage(tint.img, px, py); g.globalAlpha = 1; }
}
export function drawShield(g, x, y, k, crack) {
  const s = Math.min(1, k * 4); const shape = (o, c) => { g.fillStyle = c; g.beginPath(); [[0, -36], [29, -25], [26, 10], [0, 33], [-26, 10], [-29, -25]].forEach(([u, v], n) => g[n ? 'lineTo' : 'moveTo'](Math.round(x + u * s * o), Math.round(y + v * s * o))); g.fill(); };
  g.globalAlpha = 0.9 * (1 - Math.max(0, k - 0.75) * 4); shape(1, '#0e2846'); shape(0.94, '#78c8f5'); shape(0.82, '#28608f'); g.globalAlpha *= 0.55; shape(0.5, '#a8e0ff'); g.globalAlpha = 1;
  if (crack) { dotLine(g, x - 16, y - 20, x - 2, y - 2, 2, '#eaf8ff'); dotLine(g, x - 2, y - 2, x + 15, y + 12, 2, '#eaf8ff'); }
}
