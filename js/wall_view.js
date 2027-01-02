// 塀際の美技の大写し。外野手が柵まで背走し、グラブと逆の手を柵にかけて跳び、柵の向こうの球へ腕を伸ばす。決まりは wall_catch.js
import { parkOf } from './ballparks.js';
import { batterHead, movingPen, partName, penOf, pitcherPart } from './duel_view.js';
import { boughCues, boughMs, composeBough } from './bough_view.js';
import { fenceColor } from './fence_art.js';
import { drawBigStands } from './field_stands.js';
import { enemyColors, fanColors, OWN_COLORS } from './fielding_view.js';
import { composeLurk, LURK_MS, lurkCues } from './jungle_hunter_view.js';
import { mirror } from './mirror.js';
import { traitsOf } from './park_traits.js';
import { NEAR, shrunk } from './standing_catcher.js';
import { teamStyle } from './team_colors.js';

const H = 200;
const T = { reach: 620, hand: 760, leap: 900, top: 1160, freeze: 1560, land: 1840, turn: 1960, show: 2200 }; // 柵に着く・手をかける・踏み切る・いちばん高い・動き出す・着地・振り向く・球を見せる
export const wallMs = ({ result, isLurk, isBough, isApe }) => (isBough ? boughMs(isApe) : isLurk ? LURK_MS : result === 'catch' ? 3100 : 2350);
const FENCE = { top: 96, bottom: 166 };
const GROUND = 180;
const WAIST = 29;
const LEAP = 36;
const INK = [58, 24, 18];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

export const wallCues = ({ result, isLurk, isBough, isApe }, isOwnBatting) => (isBough ? boughCues(isApe) : isLurk ? lurkCues(isOwnBatting) : [
  ['dash', 0.7, 60], ['dash', 0.6, 380], ['bunt', 0.35, T.hand], ['swing', 0.6, T.leap], ['heart', 1, T.top],
  ...(result === 'catch' ? [['mitt', 1, T.freeze - 40], ['dash', 0.4, T.land], [isOwnBatting ? 'groan' : 'bigcheer', 0.8, T.show - 60]] : [['dash', 0.4, T.land]]),
]);

function drawFence(pen, W, { fence, fenceTop, fencePatch, trim }, wall) {
  if (wall !== 'plank') { // 土嚢や雪の壁
    const high = FENCE.bottom - FENCE.top;
    for (let x = 0; x < W; x++) for (let down = 0; down <= high; down++) pen.rect(x, FENCE.top + down, x + 1, FENCE.top + down + 1, fenceColor(wall, x, down, high, { fence, fenceTop, trim }, 4));
    return;
  }
  const dark = fence.map((one) => Math.round(one * 0.78));
  pen.rect(0, FENCE.top, W, FENCE.bottom, fence);
  for (let x = -6, i = 0; x < W; x += 26, i++) {
    if (fencePatch && i % 5 === 1) pen.rect(x, FENCE.top, x + 26, FENCE.bottom, fencePatch);
    pen.rect(x, FENCE.top, x + 2, FENCE.bottom, INK);
    pen.rect(x + 22, FENCE.top + 8, x + 26, FENCE.bottom, dark);
    for (const y of [FENCE.top + 14, FENCE.bottom - 12]) pen.rect(x + 6, y, x + 8, y + 2, INK);
  }
  pen.rect(0, FENCE.top - 1, W, FENCE.top, INK);
  pen.rect(0, FENCE.top, W, FENCE.top + 6, fenceTop);
  pen.rect(0, FENCE.top + 6, W, FENCE.top + 7, INK);
  pen.rect(0, FENCE.bottom - 1, W, FENCE.bottom, INK);
}

// 右投げの人を描く。左投げは、人と球だけ左右が逆になるよう、呼ぶ側で全体を裏返す
function drawCatcherBack(pen, near, blit, { look, rivalLook }, ms, x, { result }) {
  const run = between(ms, 0, T.reach);
  const up = ms < T.top ? Math.sin(between(ms, T.leap, T.top) * Math.PI / 2) : ms < T.freeze ? 1 : 1 - ease(between(ms, T.freeze, T.land));
  const crouch = ease(between(ms, T.hand, T.leap - 40)) * (1 - between(ms, T.leap - 40, T.leap + 40)) * 9 + 8 * Math.sin(between(ms, T.land, T.turn + 80) * Math.PI);
  const ground = GROUND + 16 * (1 - run) - LEAP * up;
  const swing = run < 1 ? Math.sin(ms / 58) : 0;
  const neck = Math.round(ground - WAIST + crouch - Math.abs(swing) * 2);
  const part = (name) => (name.startsWith('near_head') ? pitcherPart('head_back', look, rivalLook) : partName(name, look));
  const hang = ease(between(ms, T.leap, T.top)); // 腕を伸ばしきる
  const over = result === 'catch' ? 0 : ease(between(ms, T.freeze, T.land));
  const glove = mix(mix([-18, 13 - swing * 6], [-19, -8], between(ms, T.hand, T.leap)), [-19, -57], hang * (1 - 0.6 * over));
  // 素手は、柵の上にかけたまま。跳ぶと、体を押し上げる支えになる
  const onFence = between(ms, T.reach - 40, T.hand);
  const free = between(ms, T.freeze, T.land);
  const hand = mix(mix([18, 13 + swing * 6], [25, FENCE.top + 3 - neck], onFence), [19, 10], free);
  pen.shadow(x, Math.round(GROUND + 16 * (1 - run)) - 1, Math.round(30 - 8 * up));
  for (const side of [-1, 1]) shrunk(near, part('near_foot_right'), x + side * (8 + 4 * up), Math.round(ground - 1 - Math.max(0, swing * side) * 8 + (side < 0 ? 0 : -9 * up)), NEAR); // 左足で踏み切る
  shrunk(near, part('near_core_back_square'), x, neck, NEAR);
  shrunk(near, part('near_head_back'), x, neck + Math.round(3 * hang) - 1, NEAR);
  shrunk(near, `near_glove_${look === 'rival' ? 'rival' : 'own'}`, Math.round(x + glove[0]), Math.round(neck + glove[1]), 1);
  blit(`hand_right_${look}`, x + hand[0], neck + hand[1]);
  return { glove: [x + glove[0], neck + glove[1]] };
}

// 振り向いて、グラブを素手で押さえ、胸に抱えこむ。それから、球を高く見せる
function drawProud(pen, blit, { look, rivalFace }, ms, x) {
  const hug = 1 - ease(between(ms, T.show, T.show + 200));
  const neck = GROUND - WAIST + Math.round(5 * (1 - between(ms, T.turn, T.turn + 160)));
  pen.shadow(x, GROUND - 1, 30);
  blit(`foot_left_${look}`, x - 9, GROUND - 1);
  blit(`foot_right_${look}`, x + 9, GROUND - 1);
  blit(partName('core_front', look), x, neck);
  blit(batterHead(look, 'kiai', false, rivalFace), x, neck);
  const glove = mix([25, -36], [5, 10], hug);
  if (hug < 0.5) {
    pen.ellipse(Math.round(x + glove[0]), Math.round(neck + glove[1] - 9), 4, 4, INK);
    pen.ellipse(Math.round(x + glove[0]), Math.round(neck + glove[1] - 9), 3, 3, [255, 255, 250]);
  }
  blit(`near_glove_${look === 'rival' ? 'rival' : 'own'}`, x + glove[0], neck + glove[1]);
  blit(`hand_left_${look}`, x + mix([-18, 12], [-5, 11], hug)[0], neck + 11);
}

// scene は { result, at, look, rivalFace, rivalLook, isLeft（左投げ）, isHome, enemyTeam }。look が null なら敵
export function composeWall(scene, ms, W = 230) {
  if (scene.isBough) return composeBough(scene, ms, W); // 枝ニ当ル
  if (scene.isLurk) return composeLurk(scene, ms, W); // 神出鬼没
  const { result, at, isLeft = false, isHome = false, enemyTeam } = scene;
  const park = parkOf(enemyTeam);
  const { field } = park;
  const img = { w: W, h: H, data: new Uint8ClampedArray(W * H * 4) };
  const pen = { ...penOf(img) };
  const put = (px, py, [r, g, b]) => { if (px >= 0 && py >= 0 && px < W && py < H) img.data.set([r, g, b, 255], (py * W + px) * 4); };
  const [enemy, own] = [fanColors(enemyColors(enemyTeam)), fanColors(OWN_COLORS)];
  const [left, right] = isHome ? [enemy, own] : [own, enemy]; // 先攻が左、後攻が右
  const colorsAt = (px) => (['左', '三'].includes(at) ? left : ['右', '一'].includes(at) ? right : (px < W / 2) !== isLeft ? left : right);
  const isHot = ms > T.leap;
  drawBigStands(put, W, FENCE.top, field.fence, colorsAt, { beat: Math.floor(ms / (isHot ? 150 : 300)) % 3, cheer: isHot ? 0.6 : 0.2 });
  drawFence(pen, W, field, traitsOf(enemyTeam).wall);
  pen.rect(0, FENCE.bottom, W, FENCE.bottom + 9, field.dirt); // 柵の手前の土。外野手は、足の裏で柵の近さを知る
  for (let y = FENCE.bottom + 9; y < H; y++) pen.rect(0, y, W, y + 1, field.grass[Math.floor((y - FENCE.bottom) / 9) % 2]);
  const x = Math.round(W / 2);
  const who = { look: scene.look ?? 'rival', rivalFace: scene.rivalFace, rivalLook: scene.rivalLook };
  const near = movingPen({ ...img, rival: teamStyle(enemyTeam) });
  const isTurned = result === 'catch' && ms >= T.turn;
  let glove = null;
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    if (isTurned) drawProud(pen, blit, who, ms, x);
    else ({ glove } = drawCatcherBack(pen, near, blit, who, ms, x, scene));
  });
  // 球。頭の上を越えて落ちてくる。届かないときは、グラブのすぐ先を抜けて、観客席へ入る
  const isCaught = result === 'catch';
  const spot = [x - 19, GROUND - LEAP - WAIST - 59];
  const goal = isCaught ? spot : [spot[0] - 3, spot[1] - 15];
  const slow = ms < T.top ? between(ms, 200, T.top) * 0.82 : 0.82 + 0.18 * between(ms, T.top, T.freeze - 40); // いちばん高い所で、時間がゆっくりになる
  const flown = between(ms, T.freeze - 40, T.freeze + 260);
  if (ms > 200 && (slow < 1 || (!isCaught && flown < 1))) {
    const [bx, by] = slow < 1 ? mix([x + 46, -14], goal, slow) : mix(goal, [goal[0] - 16, goal[1] - 6], flown);
    const size = Math.round(7 - 4 * slow);
    for (const k of [3, 2, 1]) if (slow < 0.82) pen.ellipse(Math.round(bx + k * 4), Math.round(by - k * 7), Math.max(1, size - 2), Math.max(1, size - 2), [250, 240, 200]);
    pen.ellipse(Math.round(bx), Math.round(by), size + 1, size + 1, INK);
    pen.ellipse(Math.round(bx), Math.round(by), size, size, [255, 255, 250]);
  }
  // 時間が止まったように、まわりを暗くする
  if (ms >= T.top && ms < T.freeze) for (let y = 0; y < H; y++) for (let px = 0, i = y * W * 4; px < W; px++, i += 4) {
    const share = Math.min(0.62, Math.max(0, Math.hypot(px - spot[0], y - spot[1] - 14) / 110 - 0.22));
    for (let k = 0; k < 3; k++) img.data[i + k] += (10 - img.data[i + k]) * share;
  }
  if (isCaught && ms >= T.freeze - 40 && ms < T.freeze + 160 && glove) for (let i = 0; i < 10; i++) for (let r = 12; r < 22; r++) {
    const [cx, cy] = [glove[0] + Math.cos(i * 0.628) * r, glove[1] + Math.sin(i * 0.628) * r];
    pen.rect(cx, cy, cx + 1.6, cy + 1.6, [255, 236, 150]);
  }
  return isLeft ? mirror(img) : img;
}
