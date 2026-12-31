// 会心の本塁打の場面。打った瞬間に時が止まり、光る球が空へ飛び、相手の投手がひざをつく。球は空のかなたで光って消え、筆文字が出る。
// 出るのは、味方が打った本塁打のうち、hit_play.js が isPerfect を付けたときだけ。試合の計算には影響しない
import { drawPerson, REST } from './cheer.js';
import { composeDuel, composePark, layoutFor, penOf } from './duel_view.js';
import { parkOf } from './ballparks.js';
import { SKILL_WORDS } from './skill_words.js';
import { teamStyle } from './team_colors.js';
import { clearDark } from './turning_point.js';

const H = 200;
const T = { stop: 750, fly: 1250, kneel: 2650, sky: 4050, end: 5350 }; // それぞれの場面が終わる時刻
export const GRAND_MS = T.end;
const KNEEL = { look: 260, drop: 620, low: 860 }; // 打球を見上げる・ひざがくずれる・手をつく
const STAR_MS = T.sky - 260; // 球が光って消える
const WORD_MS = T.sky - 40;
const GROUND = 176;
const RISE = 250; // 空へ見上げていく高さ
const [GOLD, WHITE, NIGHT] = [[255, 214, 90], [255, 255, 240], [12, 10, 20]];

export const grandCues = [
  ['don', 1, 0], ['heart', 0.9, 330], ['dash', 0.9, T.stop], ['swing', 0.6, T.stop + 40], ['donlow', 0.7, T.fly + KNEEL.drop + 120], ['groan', 0.4, T.fly + KNEEL.low],
  ['dash', 0.6, T.kneel + 60], ['strikeout', 0.6, STAR_MS], ['don', 1, WORD_MS + 170], ['bigcheer', 0.9, WORD_MS + 330],
];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

// 画面の点に、色を混ぜる
function tint(img, x, y, color, share) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h || share <= 0) return;
  const at = (y * img.w + x) * 4;
  for (let k = 0; k < 3; k++) img.data[at + k] += (color[k] - img.data[at + k]) * Math.min(1, share);
}
function each(img, paint) {
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) paint(x, y);
}
function glow(img, [cx, cy], radius, color, share) {
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
    const far = Math.hypot(x - cx, y - cy) / radius;
    if (far < 1) tint(img, x, y, color, share * (1 - far * far));
  }
}
// 十字に伸びる、星の光
function star(img, [cx, cy], reach, share) {
  for (let i = -reach; i <= reach; i++) {
    const wide = Math.round(3 * (1 - Math.abs(i) / reach));
    for (let j = -wide; j <= wide; j++) {
      tint(img, Math.round(cx + i), Math.round(cy + j), WHITE, share);
      tint(img, Math.round(cx + j), Math.round(cy + i), WHITE, share);
    }
  }
}

const contactAt = (W) => [layoutFor(W).plate + 2, 130]; // バットに球が当たる所

// 打った瞬間のまま、時が止まる。まわりは暗くなり、球から光の筋が走る
function composeStop({ duel, enemyTeam }, ms, W) {
  const img = composeDuel(duel.hit, W, enemyTeam);
  const at = contactAt(W);
  const dark = ease(between(ms, 60, 240));
  const turn = Math.floor(ms / 60) * 1.7;
  each(img, (x, y) => {
    const far = Math.hypot(x - at[0], y - at[1]);
    const isLine = far > 26 && Math.sin(Math.atan2(y - at[1], x - at[0]) * 38 + turn) > 0.8;
    if (isLine) tint(img, x, y, GOLD, 0.6 * dark);
    else tint(img, x, y, NIGHT, Math.min(0.72, far / 105) * dark);
  });
  glow(img, at, 20 + 14 * dark + 3 * Math.sin(ms / 45), GOLD, 0.95);
  glow(img, at, 11, WHITE, 1);
  star(img, at, Math.round(24 + 22 * dark), 0.9);
  if (ms < 110) each(img, (x, y) => tint(img, x, y, WHITE, 0.95 - ms / 130));
  return img;
}

// 時が動き出し、光る球が飛んでいく
function composeFly({ duel, enemyTeam }, ms, W) {
  const q = between(ms, 0, T.fly - T.stop);
  const img = composeDuel(duel.after(ms), W, enemyTeam);
  const [from, to] = [contactAt(W), [W * (0.5 + duel.aim * 0.42), -24]];
  for (let k = 12; k >= 0; k--) {
    const back = Math.max(0, q * 1.15 - k * 0.035);
    glow(img, mix(from, to, back), 15 - k, k > 3 ? GOLD : WHITE, 0.75 - k * 0.05);
  }
  return img;
}

// 相手の投手。打球を見上げ、ひざからくずれて、手をつく
function composeKneel({ pitcherFace, isPitcherLeft, enemyTeam }, ms, W) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  const mid = Math.round(W / 2);
  pen.ellipse(mid, 184, 92, 27, dirtEdge);
  pen.ellipse(mid, 183, 90, 26, dirt);
  pen.rect(mid - 16, 186, mid + 16, 190, [250, 250, 244]);
  const drop = ease(between(ms, KNEEL.drop, KNEEL.drop + 170));
  const low = ease(between(ms, KNEEL.low, KNEEL.low + 200));
  const shake = ms > KNEEL.low + 200 ? Math.round(Math.sin(ms / 40) * 0.8) : 0;
  const [near, bare] = isPitcherLeft ? ['left', 'right'] : ['right', 'left']; // グラブは、投げない方の手
  const side = near === 'right' ? 1 : -1;
  const hands = { [near]: mix(REST[near], [20 * side, 17], low), [bare]: mix(REST[bare], [-20 * side, 17], low) };
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    const [bend, headY] = [Math.round(14 * drop), Math.round(7 * low - 2 * between(ms, 0, KNEEL.look) * (1 - drop))];
    drawPerson(pen, { look: 'rival', rivalFace: pitcherFace, x: mid + shake, ground: GROUND, bend, headY, face: low > 0.5 ? 'cry' : 'shock', footX: [-7 * drop, 7 * drop], hands });
    blit('near_glove_rival', mid + shake + hands[near][0], GROUND - 29 + bend + hands[near][1]);
  });
  // がっくりした所で、まわりが暗く青ざめる
  const gloom = 0.55 * ease(between(ms, KNEEL.drop, KNEEL.low + 150));
  each(img, (x, y) => tint(img, x, y, [22, 28, 66], gloom * Math.min(1, 0.25 + Math.hypot(x - mid, y - 150) / 110)));
  if (gloom > 0.2) for (let i = 0; i < 9; i++) for (let y = 0; y < 30 + ((i * 37) % 34); y++) tint(img, mid - 72 + i * 18, y, [24, 26, 60], 0.75);
  // 打球の光が、頭の上を通りすぎる
  const q = between(ms, 0, 330);
  if (q < 1) for (let k = 0; k < 8; k++) glow(img, [mid + 20 + (W / 2) * (q - 0.2) - k * 7, 64 - 74 * q + k * 5], 11 - k, k > 2 ? GOLD : WHITE, 0.8 - k * 0.08);
  return img;
}

const CLOUDS = [[0.2, -40, 26], [0.74, -78, 32], [0.4, -132, 24], [0.86, -176, 28], [0.14, -196, 34]]; // 横の割合・高さ・大きさ
// 球を追って、空を見上げていく。かなたで光って消える
function composeSky({ duel, enemyTeam }, ms, W) {
  const park = composePark(W, enemyTeam);
  const img = { w: W, h: H, data: new Uint8ClampedArray(W * H * 4).fill(255) };
  const up = Math.round(RISE * ease(between(ms, 0, T.sky - T.kneel - 300)));
  const top = [...park.data.subarray(0, 3)];
  const deep = [36, 84, 160];
  for (let y = 0; y < H; y++) {
    const from = y - up;
    if (from >= 0) img.data.set(park.data.subarray(from * W * 4, (from + 1) * W * 4), y * W * 4);
    else {
      const color = mix(top, deep, Math.min(1, -from / RISE));
      for (let x = 0; x < W; x++) img.data.set(color, (y * W + x) * 4);
    }
  }
  const pen = penOf(img);
  for (const [share, high, size] of CLOUDS) for (const [dx, dy, r] of [[-0.6, 3, 0.5], [0, 0, 0.7], [0.65, 3, 0.45]]) {
    if (high + up > -30) pen.ellipse(Math.round(W * share + dx * size), Math.round(high + up + dy), Math.round(size * r), Math.round(size * r * 0.42), [240, 246, 252]);
  }
  const starAt = [Math.round(W * (0.5 + duel.aim * 0.2)), 62];
  const since = ms - (STAR_MS - T.kneel);
  if (since < 0) {
    const q = between(ms, 0, STAR_MS - T.kneel);
    const at = (part) => mix([W * (0.5 - duel.aim * 0.12), 176], starAt, ease(part));
    for (let k = 14; k >= 0; k--) glow(img, at(Math.max(0, q - k * 0.028)), Math.max(1.5, (13 - k * 0.7) * (1 - 0.75 * q)), k > 3 ? GOLD : WHITE, 0.85 - k * 0.05);
  } else {
    const flash = since < 160 ? since / 160 : Math.max(0, 1 - (since - 160) / 520);
    star(img, starAt, Math.round(10 + 48 * flash), flash);
    glow(img, starAt, 6 + 26 * flash, WHITE, flash);
    const dark = 0.45 * ease(between(since, 180, 420)); // 筆文字が見えるよう、少し暗くする
    each(img, (x, y) => tint(img, x, y, NIGHT, dark));
  }
  return img;
}

// scene は { duel: { hit（打った瞬間の姿勢）, after（そのあとの姿勢を返す関数）, aim（打球の向き） }, pitcherFace, isPitcherLeft, enemyTeam }
export function composeGrand(scene, ms, W = 230) {
  if (ms < T.stop) return composeStop(scene, ms, W);
  if (ms < T.fly) return composeFly(scene, ms - T.stop, W);
  if (ms < T.kneel) return composeKneel(scene, ms - T.fly, W);
  return composeSky(scene, ms - T.kneel, W);
}

// 筆文字と、打った人の名前を重ねる
export function showGrandWord(root, name) {
  const scene = root.querySelector('.rm-scene');
  if (!scene) return;
  clearDark(root.querySelector('.rm-field-stage'));
  const { src, width, height, text } = SKILL_WORDS.perfect;
  const layer = scene.ownerDocument.createElement('div');
  layer.className = 'sk-throw gr-layer';
  layer.innerHTML = `<img class="sk-word" src="${src}" width="${width * 2}" height="${height * 2}" alt="${text}"><b></b>`;
  layer.querySelector('b').textContent = `${name}、会心の本塁打！`; // 名前は、選手が自由に付けられる
  layer.style.setProperty('--sk-slam', `${WORD_MS}ms`);
  scene.append(layer);
}
export const closeGrandWord = (root) => root.querySelector('.gr-layer')?.remove();
