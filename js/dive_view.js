// 好捕の大写し。外野手が走りこみ、頭から飛んで、グラブを伸ばす。球がグラブに届く時に押す（manual_view.js の startDive）。
// 右投げは左手（画面の右）のグラブを伸ばすので、いつも画面の右へ飛ぶ。左投げは、左右を返す
import { parkOf } from './ballparks.js';
import { batterHead, composePark, drawRing, partName, penOf } from './duel_view.js';
import { mirror } from './mirror.js';
import { teamStyle } from './team_colors.js';

const INK = [58, 24, 18];
const ZOOM = 2; // 2倍に拡大して見せる
const [VIEW, TOP] = [100, 77]; // 拡大する前の、見せる高さと、上の端
const GROUND = 166;
const LEAP = 0.56; // 走りこみから、飛ぶまでの割合
const REACH = 38; // 首から、伸ばしたグラブまで
export const DIVE_AFTER_MS = 850; // 届いたあと、結果を見せる時間

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const goalOf = (W) => [Math.round(W * 0.7), GROUND - 18]; // 球がグラブに届く所

function drawBall(pen, [x, y], size, tail = null) {
  if (tail) for (const k of [4, 3, 2, 1]) pen.ellipse(Math.round(x + tail[0] * k), Math.round(y + tail[1] * k), Math.max(1, size - 1 - (k >> 1)), Math.max(1, size - 1 - (k >> 1)), [250, 240, 200]);
  pen.ellipse(Math.round(x), Math.round(y), size + 1, size + 1, INK);
  pen.ellipse(Math.round(x), Math.round(y), size, size, [255, 255, 250]);
}

function drawRunner(pen, blit, look, rivalFace, x, ms) {
  const swing = Math.cos(ms / 62);
  const neck = GROUND - 26 - Math.round(Math.abs(swing) * 2);
  pen.shadow(Math.round(x), GROUND - 1, 30);
  blit(`foot_right_${look}`, x - 4 + 15 * swing, GROUND - Math.max(0, swing) * 5);
  blit(`hand_left_${look}`, x - 6 - 14 * swing, neck + 10);
  blit(partName('core_front', look), x, neck, -0.2, GROUND - 6);
  blit(`foot_right_${look}`, x + 4 - 15 * swing, GROUND - Math.max(0, -swing) * 5);
  blit(batterHead(look, 'kiai', false, rivalFace), x + 5, neck);
  blit(`near_glove_${look === 'rival' ? 'rival' : 'own'}`, x + 14 + 8 * swing, neck + 9);
}

// 体を寝かせて飛ぶ。high は地面からの高さ。グラブは goal へ伸びる
function drawFlyer(pen, blit, look, rivalFace, { x, high, glove, face }) {
  const y = GROUND - high;
  pen.shadow(Math.round(x - 8), GROUND - 1, 46);
  blit(`foot_left_${look}`, x - 40, y - 4 - high * 0.2);
  blit(`foot_right_${look}`, x - 33, y + 1);
  blit(partName('core_side', look), x - 17, y - 14, 0.7, y + 1);
  blit(`hand_left_${look}`, x + 4, y - 1);
  blit(batterHead(look, face, false, rivalFace), x + 4, y - 7);
  blit(`near_glove_${look === 'rival' ? 'rival' : 'own'}`, glove[0], glove[1] + 2);
}

function enlarge(img, width) {
  const [from, h] = [new Uint32Array(img.data.buffer), VIEW * ZOOM];
  const to = new Uint32Array(width * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < width; x++) to[y * width + x] = from[(TOP + (y >> 1)) * img.w + (x >> 1)];
  return { w: width, h, data: new Uint8ClampedArray(to.buffer) };
}

// scene は { look, rivalFace, isLeft（左投げ）, enemyTeam, q（0 で始まり、1 で球が届く）, ms, ring, result（届いたあとの 'catch'・'stop'・'miss'）, sinceMs（届いてから） }
export function composeDive({ look, rivalFace, isLeft = false, enemyTeam, q, ms, ring = null, result = null, sinceMs = 0 }, width = 230) {
  const W = Math.ceil(width / ZOOM);
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  // 速さの線。走る向きと逆に流れる
  if (!result) for (let i = 0; i < 7; i++) {
    const x = (W + 30) - (((ms * 0.26 + i * 67) % (W + 60)));
    pen.rect(Math.round(x), 98 + ((i * 41) % 74), Math.round(x + 14 + (i % 3) * 7), 99 + ((i * 41) % 74), [255, 255, 246]);
  }
  const goal = goalOf(W);
  const who = look ?? 'rival';
  const after = clamp01(sinceMs / DIVE_AFTER_MS);
  const leap = clamp01((q - LEAP) / (1 - LEAP));
  const slide = result ? 10 * (1 - (1 - clamp01(sinceMs / 420)) ** 2) : 0;
  const isUp = result === 'catch' && after > 0.42; // 捕った球を、寝たまま高く見せる
  const x = goal[0] - REACH + slide - (1 - ease(leap)) * 44;
  const high = result ? 8 * (1 - clamp01(sinceMs / 160)) : 8 + 9 * Math.sin(leap * Math.PI);
  const glove = isUp ? mix([goal[0] + slide, goal[1] + 8], [x + 33, GROUND - 50], ease(clamp01((after - 0.42) / 0.25))) : [goal[0] + slide - (1 - ease(leap)) * 44, goal[1] + (result ? 8 * clamp01(sinceMs / 160) : 0)];
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    if (leap <= 0) drawRunner(pen, blit, who, rivalFace, -14 + (goal[0] - REACH - 44) * (q / LEAP), ms);
    else drawFlyer(pen, blit, who, rivalFace, { x, high, glove, face: result === 'miss' ? 'shock' : 'kiai' });
  });
  // 球。まっすぐ、同じ速さで落ちてくるので、間合いを計れる
  const from = [W * 1.02, TOP - 6];
  if (!result) drawBall(pen, mix(from, goal, Math.min(1, q)), Math.round(2 + 2 * q), [4, -7]);
  else if (result === 'catch') drawBall(pen, [glove[0] + 1, glove[1] - 6], 4);
  else {
    const [far, up] = result === 'stop' ? [19, 24] : [W, 11]; // 止めれば前にこぼれ、届かなければ、先へ抜けていく
    const go = result === 'stop' ? 1 - (1 - after) ** 2 : after;
    drawBall(pen, [goal[0] + (result === 'miss' ? 12 : 5) + far * go, GROUND - 4 - Math.abs(Math.sin(go * Math.PI * 2)) * up * (1 - after * 0.7)], 4);
  }
  // 滑りこんだ土けむり
  if (result) for (let i = 0; i < 9; i++) {
    const age = (sinceMs - i * 30) / 620;
    if (age > 0 && age < 1) pen.ellipse(Math.round(x - 14 - i * 5 - age * 20), Math.round(GROUND - 1 - age * (8 + (i % 3) * 6)), Math.max(1, Math.round((5 + (i % 3)) * (1 - age))), Math.max(1, Math.round(4 * (1 - age))), [226, 214, 170]);
  }
  if (result === 'catch' && sinceMs < 170) for (let i = 0; i < 12; i++) for (let r = 11; r < 24; r++) pen.rect(Math.round(goal[0] + Math.cos(i * 0.524) * r), Math.round(goal[1] + Math.sin(i * 0.524) * r), Math.round(goal[0] + Math.cos(i * 0.524) * r) + 2, Math.round(goal[1] + Math.sin(i * 0.524) * r) + 2, [255, 236, 150]);
  const large = enlarge(img, width);
  if (ring) drawRing(large, goal[0] * ZOOM, (goal[1] - TOP) * ZOOM, ring); // 輪は細いまま、拡大したあとに描く
  return isLeft ? mirror(large) : large;
}
