// 試合のお祭りの絵。7回の帽子投げ・場外弾の照明弾は、喜ぶ場面（cheer.js）と同じ枠に、球審の溜めは、打席の絵のかわりに出す
import { parkOf } from './ballparks.js';
import { addCheers, drawPerson } from './cheer.js';
import { penOf } from './duel_view.js';
import { fanColors, OWN_COLORS } from './fielding_view.js';
import { drawBigStands } from './field_stands.js';
import { drawUmpire } from './plate_gear.js';

const [W, H] = [210, 200];
const OWN_FANS = fanColors(OWN_COLORS);
const VISIBLE_TOP = 48; // この上は、枠で切れる（style.css の .ch-layer）
const INK = [38, 24, 18];
const FLYING_CAP = { cap: [244, 226, 168], capShade: [196, 168, 96] };
const [GOLD, GOLD_LIGHT, GOLD_DARK, WHITE] = [[226, 170, 52], [255, 226, 120], [150, 100, 26], [255, 252, 238]];
export const SEVENTH_MS = 4200;
export const FLARE_MS = 3300;
export const JUDGE_MS = 1900;
const SHOUT_MS = 1150; // 球審が叫ぶ時刻
const THROW_MS = [1450, 2650]; // 帽子を投げ上げる時刻
const BURST_MS = 1550; // 照明弾が開く時刻
export const FLARE_TITLE = '場外弾！ 照明弾、上ガル！';
export const SEVENTH_CUES = [['murmur', 0.4, 0], ...THROW_MS.flatMap((ms) => [['swing', 0.5, ms], ['bigcheer', 0.6, ms + 60]])];
export const FLARE_CUES = [['dash', 0.5, 0], ['swing', 0.7, 760], ['don', 0.8, BURST_MS], ['bigcheer', 0.8, BURST_MS + 120]];
export const judgeShowCues = (isGood) => [['heart', 0.9, 120], ['heart', 1, 560], ['strikeout', 0.9, SHOUT_MS], [isGood ? 'cheer' : 'groan', 0.7, SHOUT_MS + 260]];
export const judgeWord = (kind, name) => (kind === 'walk' ? ['だァーーめ！', `${name}、四球を選ぶ！`] : ['それまで！', `${name}、見逃し三振！`]);
export const JUDGE_WORD_MS = SHOUT_MS;

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const noise = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
const newImage = (w = W, h = H) => ({ w, h, data: new Uint8ClampedArray(w * h * 4) });
function tint(img, x, y, color, share) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h || share <= 0) return;
  const at = (y * img.w + x) * 4;
  for (let k = 0; k < 3; k++) img.data[at + k] += (color[k] - img.data[at + k]) * Math.min(1, share);
}
const fill = (img, colorAt) => { for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) img.data.set([...colorAt(x, y), 255], (y * img.w + x) * 4); };

// ---- 7回の帽子投げ ----
// 回りながら飛ぶ帽子。turn は 0〜3 の向き
const CAPS = [['.ccc.', 'ccccc', 'rrrrr'], ['.cr', 'ccr', 'ccr', 'ccr', '.cr'], ['rrrrr', 'ccccc', '.ccc.'], ['rc.', 'rcc', 'rcc', 'rcc', 'rc.']];
function drawCap(pen, x, y, turn, { cap, capShade }) {
  const rows = CAPS[turn];
  const size = 3;
  const [left, top] = [Math.round(x - (rows[0].length * size) / 2), Math.round(y - (rows.length * size) / 2)];
  const each = (paint) => rows.forEach((row, j) => [...row].forEach((code, i) => { if (code !== '.') paint(left + i * size, top + j * size, code === 'c' ? cap : capShade); }));
  each((px, py) => pen.rect(px - 1, py - 1, px + size + 1, py + size + 1, INK));
  each((px, py, color) => pen.rect(px, py, px + size, py + size, color));
}
// 口もとから、ななめ上へのびるラッパ
function drawBugle(pen, x, y, lift) {
  const [dx, dy] = [0.9, -0.44 * lift];
  const at = (r) => [x + dx * r, y + dy * r];
  for (const [grow, color] of [[1, INK], [0, GOLD]]) {
    for (let r = 0; r < 40; r++) { const [px, py] = at(r); pen.ellipse(Math.round(px), Math.round(py), 2 + grow, 2 + grow, color); }
    for (let r = 10; r < 30; r++) { const [px, py] = at(r); pen.ellipse(Math.round(px), Math.round(py + 8), 1 + grow, 1 + grow, color); } // 巻いた管
    for (const r of [10, 29]) for (let k = 0; k < 8; k++) { const [px, py] = at(r); pen.ellipse(Math.round(px), Math.round(py + k), 1 + grow, 1 + grow, color); }
    for (let r = 38; r < 50; r++) { const [px, py] = at(r); const wide = 2 + (r - 38) * 0.75; pen.ellipse(Math.round(px), Math.round(py), 2 + grow, Math.round(wide) + grow, color); } // 朝顔
  }
  for (let r = 2; r < 38; r += 1) { const [px, py] = at(r); pen.rect(Math.round(px), Math.round(py) - 1, Math.round(px) + 1, Math.round(py), GOLD_LIGHT); }
  const [bx, by] = at(49);
  pen.ellipse(Math.round(bx), Math.round(by), 2, 8, GOLD_DARK);
}
function drawNote(pen, x, y) {
  for (const [grow, color] of [[1, INK], [0, GOLD_LIGHT]]) {
    pen.ellipse(x, y, 4 + grow, 3 + grow, color);
    pen.rect(x + 3 - grow, y - 14 - grow, x + 5 + grow, y + grow, color);
    pen.rect(x + 3 - grow, y - 14 - grow, x + 10 + grow, y - 10 + grow, color);
  }
}
export function composeSeventh({ main, enemyTeam }, ms) {
  const img = newImage();
  const pen = { ...penOf(img) };
  const put = (x, y, color) => { if (x >= 0 && y >= 0 && x < W && y < H) img.data.set([...color, 255], (y * W + x) * 4); };
  const flying = THROW_MS.find((from) => ms >= from && ms < from + 1050);
  drawBigStands(put, W, H, parkOf(enemyTeam).duel.fence, () => OWN_FANS, { beat: Math.floor(ms / 260) % 4, cheer: ms > THROW_MS[0] - 200 ? 0.85 : 0.3, isBare: flying !== undefined });
  for (let i = 0; i < img.data.length; i += 1) if (i % 4 < 3) img.data[i] *= 0.7; // 客席は暗くして、帽子とラッパを目立たせる
  if (flying !== undefined) for (let i = 0; i < 46; i++) { // いっせいに舞い上がる帽子
    const q = between(ms - flying - noise(i + 3) * 120, 0, 900);
    const [fromX, fromY] = [noise(i) * W, VISIBLE_TOP + 20 + noise(i + 7) * 130];
    const high = 46 + noise(i + 11) * 62;
    drawCap(pen, fromX + (noise(i + 5) - 0.5) * 50 * q, fromY - high * 4 * q * (1 - q), (Math.floor(ms / 75) + i) % 4, FLYING_CAP);
  }
  pen.rect(70, 186, 140, H, INK); // 弾薬箱の台
  pen.rect(71, 187, 139, H, [122, 110, 66]);
  pen.rect(71, 187, 139, 189, [160, 146, 92]);
  const lift = ease(between(ms, 150, 450));
  const isBlowing = ms > 450 && ms < SEVENTH_MS - 500;
  const puff = isBlowing ? Math.round(Math.sin(ms / 70)) : 0;
  const hand = mix([17, 15], [26, -7 - 5 * lift], lift);
  pen.dyed(null, (blit) => drawPerson({ ...pen, blit }, { look: main, x: 92, ground: 190, face: isBlowing ? 'kiai' : 'base', headY: -Math.abs(puff), hands: { left: [-18, 8], right: [-60, 300] } }));
  drawBugle(pen, 96, 152 - Math.abs(puff), lift);
  pen.dyed(null, (blit) => blit(`hand_right_${main}`, Math.round(92 + hand[0]), Math.round(161 + hand[1])));
  if (isBlowing) for (let i = 0; i < 3; i++) { // 音符
    const age = ((ms - 450) / 1300 + i / 3) % 1;
    drawNote(pen, Math.round(146 + 50 * age), Math.round(130 - 66 * age + Math.sin(age * 9) * 5));
  }
  return img;
}

// ---- 場外弾の照明弾 ----
const SKY = [[26, 30, 66], [62, 52, 96], [150, 86, 104], [236, 146, 96]]; // 上から下へ、夕暮れの空
export function composeFlare(_, ms) {
  const img = newImage();
  const pen = { ...penOf(img) };
  const light = ms < BURST_MS ? 0 : 0.86 + 0.14 * Math.sin(ms / 46); // 照明弾のまたたき
  const fallMs = Math.max(0, ms - BURST_MS);
  const lamp = [122 + Math.sin(fallMs / 420) * 7, 78 + fallMs * 0.013];
  fill(img, (x, y) => {
    const q = clamp01((y - VISIBLE_TOP) / (168 - VISIBLE_TOP)) * 2.999;
    const step = Math.floor(q);
    const color = (q - step) * 4 > ((x + y) % 2) * 1.6 + 1.2 ? SKY[step + 1] : SKY[step]; // 網点でなめらかに
    const near = clamp01(1 - Math.hypot(x - lamp[0], y - lamp[1]) / 150) * light;
    return color.map((value, k) => value + ([255, 244, 214][k] - value) * near * 0.62);
  });
  for (let i = 0; i < 26; i++) tint(img, Math.round(noise(i) * W), Math.round(VISIBLE_TOP + noise(i + 4) * 60), WHITE, (0.7 - light * 0.5) * (0.5 + 0.5 * Math.sin(ms / 200 + i)));
  for (let x = 0; x < W; x++) { // 球場の外の、ヤシと森の影
    const top = 166 - Math.abs(Math.sin(x / 11)) * 7 - Math.abs(Math.sin(x / 4.3)) * 3;
    for (let y = Math.round(top); y < H; y++) img.data.set([...(light > 0 && y < top + 2 ? [96, 92, 78] : [18, 26, 30]), 255], (y * W + x) * 4);
  }
  for (const [x, high] of [[22, 44], [176, 54], [196, 36]]) { // ヤシ
    for (let k = 0; k < high; k++) pen.rect(Math.round(x + Math.sin(k / 22) * 4), 168 - k, Math.round(x + Math.sin(k / 22) * 4) + 3, 169 - k, [18, 26, 30]);
    const [hx, hy] = [x + Math.sin(high / 22) * 4 + 1, 168 - high];
    for (const [dx, drop] of [[-1, 0.5], [-0.8, 0.1], [1, 0.5], [0.8, 0.1], [0.2, -0.3]]) for (let r = 0; r < 17; r++) pen.ellipse(Math.round(hx + dx * r), Math.round(hy + drop * r + (r * r) / 30 - 2), 2, 1, [18, 26, 30]);
  }
  if (ms < 720) { // 柵も客席も越えて、森のむこうへ消える球
    const q = between(ms, 0, 640);
    const at = (t) => [-12 + 176 * t, 150 - 300 * t * (1 - t) + 14 * t];
    for (let k = 9; k >= 0; k--) { const [x, y] = at(Math.max(0, q - k * 0.022)); pen.ellipse(Math.round(x), Math.round(y), Math.max(1, 3 - Math.floor(k / 3)), Math.max(1, 3 - Math.floor(k / 3)), k ? [255, 226, 150] : WHITE); }
    if (q >= 1) for (const [dx, dy] of [[-8, 0], [8, 0], [0, -9], [0, 7]]) for (let r = 0; r < 1; r += 0.1) pen.rect(Math.round(164 + dx * r), Math.round(163 + dy * r), Math.round(164 + dx * r) + 2, Math.round(163 + dy * r) + 2, WHITE);
  }
  const climb = between(ms, 760, BURST_MS);
  const trail = (t) => [158 - 36 * t, 164 - 86 * (1 - (1 - t) ** 1.7)];
  if (climb > 0) for (let k = 0; k <= 40 * climb; k++) { // 煙の尾
    const [x, y] = trail(k / 40);
    const old = between(ms, 760 + k * 19, 760 + k * 19 + 1500);
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 4 + 8 * old) tint(img, Math.round(x + i + Math.sin(k) * 2 * old), Math.round(y + j), [206, 200, 204], 0.34 * (1 - old));
  }
  if (climb > 0 && climb < 1) { const [x, y] = trail(climb); pen.ellipse(Math.round(x), Math.round(y), 3, 3, [255, 150, 70]); pen.ellipse(Math.round(x), Math.round(y), 2, 2, WHITE); }
  if (ms >= BURST_MS) {
    const open = ease(between(fallMs, 120, 420));
    const [x, y] = lamp.map(Math.round);
    for (let i = -14; i <= 14; i++) for (let j = 0; j < 8; j++) if ((i / 14) ** 2 + ((7 - j) / 8) ** 2 < open) pen.rect(x + i, y - 30 + j, x + i + 1, y - 29 + j, Math.floor((i + 14) / 6) % 2 ? [236, 232, 222] : [206, 66, 54]); // 落下傘
    if (open > 0.9) for (const side of [-1, 0, 1]) for (let k = 0; k < 20; k++) pen.rect(Math.round(x + side * 12 * (1 - k / 20)), y - 22 + k, Math.round(x + side * 12 * (1 - k / 20)) + 1, y - 21 + k, [214, 208, 200]);
    const burst = between(fallMs, 0, 500);
    for (let i = 0; i < 22; i++) { // 開いたときに散る火花
      const [angle, far] = [(i * Math.PI) / 11, 70 * ease(burst) * (0.6 + noise(i) * 0.5)];
      if (burst < 1) pen.ellipse(Math.round(x + Math.cos(angle) * far), Math.round(y + Math.sin(angle) * far * 0.8 + 14 * burst * burst), burst < 0.5 ? 2 : 1, burst < 0.5 ? 2 : 1, i % 2 ? [255, 190, 90] : WHITE);
    }
    for (let j = -22; j <= 22; j++) for (let i = -22; i <= 22; i++) tint(img, x + i, y + j, [255, 250, 226], 1.2 * light * (1 - Math.hypot(i, j) / 22));
    for (let i = 0; i < 7; i++) { const age = (fallMs / 600 + i / 7) % 1; pen.rect(Math.round(x + (noise(i) - 0.5) * 12 * age), Math.round(y + 6 + 44 * age), Math.round(x + (noise(i) - 0.5) * 12 * age) + 2, Math.round(y + 8 + 44 * age), age < 0.5 ? [255, 236, 160] : [255, 160, 80]); } // したたる火
  }
  return img;
}
addCheers({ seventh: { compose: composeSeventh, ms: SEVENTH_MS }, flare: { compose: composeFlare, ms: FLARE_MS } });

// ---- 球審の溜め。大写しの球審が、力をためて、ふるえてから叫ぶ ----
const SHEET = 210;
export function composeJudge({ kind }, ms, width = W) {
  const img = newImage(width, H);
  const since = ms - SHOUT_MS;
  const held = ease(between(ms, 0, SHOUT_MS - 120));
  const color = since < 0 ? [[26, 24, 40], [54, 48, 74]] : kind === 'walk' ? [[28, 66, 110], [70, 130, 190]] : [[140, 30, 22], [226, 90, 40]];
  const [cx, cy] = [width / 2, 116];
  const turn = Math.floor(ms / 70) * 0.9;
  fill(img, (x, y) => { // 集中線。叫ぶと、色が変わって太くなる
    const angle = Math.atan2(y - cy, x - cx);
    const isLine = Math.sin(angle * 31 + turn) + Math.sin(angle * 17 - turn) > (since < 0 ? 1.25 - 0.3 * held : 0.35);
    return isLine && Math.hypot(x - cx, y - cy) > (since < 0 ? 92 - 24 * held : 50) ? color[1] : color[0];
  });
  const sheet = newImage(SHEET, H);
  drawUmpire(penOf(sheet), SHEET / 2, 0, since < 0 ? null : { call: kind === 'walk' ? 'safe' : 'out', sinceMs: 90 + Math.min(since, 480) });
  const top = (() => { for (let y = 0; y < H; y++) for (let x = 0; x < SHEET; x++) if (sheet.data[(y * SHEET + x) * 4 + 3]) return y; return 0; })();
  const zoom = since < 0 ? 1.55 + 0.35 * held : 2.15 - 0.2 * ease(between(since, 0, 260));
  const shake = since < 0 ? Math.sin(ms / 19) * 2.4 * held : Math.sin(ms / 16) * 3 * (1 - between(since, 0, 320));
  const sink = since < 0 ? 9 * held : -7 * (1 - between(since, 60, 420));
  for (let y = 0; y < H; y++) for (let x = 0; x < width; x++) {
    const [sx, sy] = [Math.round(SHEET / 2 + (x - cx - shake) / zoom), Math.round(top + (y - 62 - sink) / zoom)];
    if (sx < 0 || sy < 0 || sx >= SHEET || sy >= H) continue;
    const from = (sy * SHEET + sx) * 4;
    if (sheet.data[from + 3]) img.data.set(sheet.data.subarray(from, from + 4), (y * width + x) * 4);
  }
  const pen = { ...penOf(img) };
  if (since < 0) {
    for (let i = 0; i < 3; i++) if (ms > 200 + i * 260) { // 「……」
      pen.ellipse(Math.round(cx - 16 + i * 16), 44, 5, 5, INK);
      pen.ellipse(Math.round(cx - 16 + i * 16), 44, 4, 4, WHITE);
    }
    for (let i = 0; i < 5; i++) { // にじむ汗
      const age = (ms / 700 + i / 5) % 1;
      if (held > 0.25) pen.ellipse(Math.round(cx + (i % 2 ? 1 : -1) * (44 + i * 3 + 8 * age)), Math.round(80 + 54 * age), 2, 3, [150, 214, 246]);
    }
  } else if (since < 110) for (let y = 0; y < H; y++) for (let x = 0; x < width; x++) tint(img, x, y, WHITE, 0.85 * (1 - since / 110));
  return img;
}
