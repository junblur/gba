// 併殺の大写し。二塁に入る人が、踏む・走者をかわす・一塁へ投げるまでと、一塁手が体を伸ばして受け、打者の足と競うところを見せる。
// 結果は試合の計算で決まっている。併殺崩レ（isBroken）では、打者の足が先に着く
import { parkOf } from './ballparks.js';
import { batterHead, composePark, partName, penOf } from './duel_view.js';
import { drawPerson, REST } from './cheer.js';
import { drawFirstLine, drawHomeGround } from './base_ground.js';
import { drawBag } from './home_play.js';
import { drawUmpire } from './plate_gear.js';
import { teamStyle } from './team_colors.js';

const INK = [58, 24, 18];
const DUST = [226, 204, 164];
// 二塁: 球が届く・塁を踏む・かわす・離す・次の場面へ
const P = { catch: 380, step: 440, clear: 720, release: 800, end: 1180 };
// 一塁: 球が届く・動き出す
const F = { arrive: 560, still: 1060 };
export const HOME_PIVOT_MS = P.end - 80; // 本塁併殺の大写しは、捕手が一塁へ投げるまで。一塁は、上から見た映像で見せる
export const doubleMs = (isBroken, isHome = false) => (isHome ? HOME_PIVOT_MS : P.end + F.still + (isBroken ? 850 : 1000));
const GROUND = 178;
const WAIST = 29;

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

export const doubleCues = (isBroken, isOwnBatting, isHome = false) => (isHome ? [['mitt', 0.9, P.catch], ['outcall', 0.7, P.step + 60], ['swing', 0.7, P.release], ['dash', 0.6, P.release + 80], [isOwnBatting ? 'groan' : 'cheer', 0.75, P.end + 700]] : [
  ['mitt', 0.9, P.catch], ['outcall', 0.6, P.step + 60], ['swing', 0.7, P.release], ['dash', 0.6, P.release + 80], ['dash', 0.6, P.end + 60], ['mitt', 1, P.end + F.arrive], ['heart', 1, P.end + F.arrive + 60],
  [isBroken ? 'strikeout' : 'outcall', isBroken ? 0.5 : 0.8, P.end + F.still], [isBroken === isOwnBatting ? 'cheer' : 'groan', 0.75, P.end + F.still + 140],
]);

const gloveOf = (look) => `near_glove_${look === 'rival' ? 'rival' : 'own'}`;
function drawBall(pen, [x, y], size, [tx, ty] = [0, 0]) {
  if (tx || ty) for (const k of [3, 2, 1]) pen.ellipse(Math.round(x + tx * k), Math.round(y + ty * k), Math.max(1, size - 2), Math.max(1, size - 2), [250, 240, 200]);
  pen.ellipse(Math.round(x), Math.round(y), size + 1, size + 1, INK);
  pen.ellipse(Math.round(x), Math.round(y), size, size, [255, 255, 250]);
}

function drawGround(W, enemyTeam) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  pen.rect(0, 146, W, 147, dirtEdge);
  pen.rect(0, 147, W, img.h, dirt);
  return { img, pen };
}

// 球の来る向き。捕った人の守る位置で決まる（本塁の側から二塁を見る）
const FROM = { 遊: [-70, 168], 三: [-90, 196], 二: [96, 176], 一: [118, 190], 投: [4, 214], 捕: [4, 214] };

// 二塁。塁は画面の真ん中、一塁は右。遊撃手は左から走り抜けながら右足で塁をこすり、二塁手は左足で踏んで、うしろへ引いてかわす
function composePivot({ from, at, cast, lefties = [], enemyTeam }, ms, W) {
  const { img, pen } = drawGround(W, enemyTeam);
  const mid = Math.round(W / 2);
  const isShort = at === '遊'; // 二塁手と、ほかの人は、同じ踏み方
  const isLeft = lefties.includes(at);
  const look = cast[at].look ?? 'rival';
  const { rivalFace } = cast[at];
  drawUmpire(pen, mid - 62, 0, ms > P.step ? { call: 'out', sinceMs: Math.min(300, ms - P.step) } : null, true);
  const enter = ease(between(ms, 0, P.step));
  const clear = ease(between(ms, P.step, P.clear));
  const thrown = ease(between(ms, P.release, P.release + 130));
  const cock = ease(between(ms, P.catch + 40, P.clear + 20)); // 捕ると同時に右手を添え、耳の横へ
  const [start, touch, end] = isShort ? [[-52, -6], [-4, -4], [24, 13]] : [[34, -10], [7, -8], [1, -29]]; // 塁から見た、体の動き
  const [dx, dy] = mix(mix(start, touch, enter), end, clear);
  const x = mid + dx;
  const ground = GROUND + dy;
  const step = ms < P.step ? Math.sin(ms / 55) : 0;
  const hop = !isShort ? Math.sin(clear * Math.PI) * 5 : 0;
  const neck = Math.round(ground - WAIST + 5 - hop + Math.abs(step));
  // 走者。塁の手前から、まっすぐ低くすべりこみ、塁の上で止まる
  const slide = ease(between(ms, P.catch, P.release - 20));
  const runX = mid + 34 + 92 * (1 - between(ms, 0, P.release - 40)) ** 1.05;
  const isRunnerFront = ground < 186;
  const drawRunner = () => drawPerson(pen, {
    look: cast.runner.look ?? 'rival', rivalFace: cast.runner.rivalFace, x: Math.round(runX), ground: 188, stepMs: slide > 0 ? null : ms, bend: Math.round(14 * slide), headY: Math.round(2 * slide), face: ms > P.step + 160 ? 'shock' : 'kiai',
    footX: [-24 * slide, -20 * slide], hands: { left: mix(REST.left, [-14, -12], slide), right: mix(REST.right, [22, -12], slide) },
  });
  drawBag(pen, mid, 176);
  const throwSide = isLeft ? 1 : -1; // 右投げは、画面の左の手で投げる
  const rest = isLeft ? REST.right : REST.left;
  const bare = mix(mix(mix(rest, [throwSide * 3, 9], enter), [throwSide * 31, -10], cock), [isLeft ? 24 : 19, 5], thrown);
  const glove = mix(mix([-throwSide * 15, 12], [-throwSide * 5, 8], between(ms, 120, P.catch)), [-throwSide * 19, 5], cock);
  const lunge = ease(between(ms, P.clear - 60, P.release)); // 左足を一塁へ踏み出す
  const drawPivot = (blit) => {
    pen.shadow(Math.round(x), Math.round(ground) - 1, 30);
    // 塁に触れる足。遊撃手は右足（画面の左）、二塁手は左足（画面の右）
    const tag = between(ms, P.catch - 60, P.step) * (1 - between(ms, P.step + 60, P.step + 160));
    const left = [-9 - 6 * lunge + (isShort ? 4 * tag : 0), -Math.max(0, step) * 6 + (isShort ? 2 * tag : 0)];
    const right = [9 + 14 * lunge - (isShort ? 0 : 7 * tag), -Math.max(0, -step) * 6 + (isShort ? 0 : 6 * tag) + 2 * lunge];
    blit(`foot_left_${look}`, x + left[0], ground + left[1] - 1 - hop);
    blit(`foot_right_${look}`, x + right[0], ground + right[1] - 1 - hop);
    const isCocked = cock > 0.4 && thrown === 0;
    const drawBare = () => {
      if (ms > P.catch + 60 && thrown === 0) drawBall(pen, [x + bare[0] + throwSide * 2, neck + bare[1] - 6], 3);
      blit(`hand_${isLeft ? 'right' : 'left'}_${look}`, x + bare[0], neck + bare[1]);
    };
    if (isCocked) drawBare();
    blit(partName(cock > 0.5 ? 'core_front' : 'core_side', look), x, neck);
    blit(batterHead(look, cock > 0.5 ? 'kiai' : 'base', false, rivalFace), x + Math.round(3 * thrown), neck);
    blit(gloveOf(look), x + glove[0], neck + glove[1]);
    if (!isCocked) drawBare();
  };
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    if (isRunnerFront) drawPivot(blit);
    drawRunner();
    if (!isRunnerFront) drawPivot(blit);
  });
  if (slide > 0) for (let i = 0; i < 7; i++) {
    const age = (ms - P.catch - 60 - i * 36) / 600;
    if (age > 0 && age < 1) pen.ellipse(Math.round(runX + 8 + i * 6 + age * 18), Math.round(187 - age * (10 + (i % 3) * 6)), Math.max(1, Math.round((4 + (i % 3)) * (1 - age))), Math.max(1, Math.round(3 * (1 - age))), DUST);
  }
  if (ms < P.catch && from !== at) {
    const [fx, fy] = FROM[from] ?? FROM.投;
    const q = between(ms, 40, P.catch);
    const goal = [x + glove[0], neck + glove[1]];
    if (q > 0) drawBall(pen, mix([mid + fx, fy], goal, q), Math.round(5 - 2 * q), [Math.sign(fx) * 5, 4]);
  }
  if (ms > P.release) {
    const q = between(ms, P.release + 10, P.end - 60);
    if (q < 1) drawBall(pen, mix([x + 24, neck - 2], [W + 14, neck + 10], q), 4, [-8, -1]);
  }
  return img;
}

// 本塁。投手の側から見る。三塁の走者は右から、一塁は左。捕手は球を受けて本塁を踏み、前へ出て、走者をかわしながら一塁へ投げる
function composeHomePivot({ from, cast, enemyTeam }, ms, W) {
  const { img, pen } = drawGround(W, enemyTeam);
  const mid = Math.round(W / 2);
  const who = cast.捕;
  drawUmpire(pen, mid + 44, 1, ms > P.step ? { call: 'out', sinceMs: Math.min(300, ms - P.step) } : null);
  drawHomeGround(pen, mid, 178, W);
  const clear = ease(between(ms, P.step, P.clear));
  const cock = ease(between(ms, P.catch + 40, P.clear + 20));
  const thrown = ease(between(ms, P.release, P.release + 130));
  const [dx, dy] = mix(mix([-14, -4], [-2, -3], ease(between(ms, 0, P.step))), [-42, 9], clear);
  const [x, ground] = [Math.round(mid + dx), Math.round(GROUND + dy)];
  const slide = ease(between(ms, P.catch, P.release - 20));
  const runX = mid + 42 + 100 * (1 - between(ms, 0, P.release - 40)) ** 1.05;
  const bend = Math.round(4 + 3 * (1 - cock));
  const bare = mix(mix([-10, 12], [-29, -12], cock), [-36, 4], thrown); // 捕手の右手（画面の左）で投げる
  const glove = mix(mix([14, 6], [8, 8], between(ms, 120, P.catch)), [21, 6], cock);
  const neck = ground - WAIST + bend;
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.blit = blit;
    drawPerson(pen, {
      look: cast.runner.look ?? 'rival', rivalFace: cast.runner.rivalFace, x: Math.round(runX), ground: 184, stepMs: slide > 0 ? null : ms, bend: Math.round(14 * slide), headY: Math.round(2 * slide), face: ms > P.step + 160 ? 'shock' : 'kiai',
      footX: [-24 * slide, -20 * slide], hands: { left: mix(REST.left, [-14, -12], slide), right: mix(REST.right, [22, -12], slide) },
    });
    drawPerson(pen, { look: who.look ?? 'rival', rivalFace: who.rivalFace, x, ground, gear: true, bend, face: cock > 0.5 ? 'kiai' : 'base', footX: [-13 * ease(between(ms, P.clear - 60, P.release)), 0], hands: { left: bare, right: glove } });
    if (ms > P.catch + 60 && thrown === 0) {
      drawBall(pen, [x + bare[0] - 2, neck + bare[1] - 6], 3);
      blit(`hand_left_${who.look ?? 'rival'}`, x + bare[0], neck + bare[1]);
    }
    blit('mitt', x + glove[0] + 2, neck + glove[1]);
  });
  if (ms < P.catch) {
    const q = between(ms, 40, P.catch);
    const [fx] = FROM[from] ?? FROM.投;
    if (q > 0) drawBall(pen, mix([mid + fx * 0.8, 214], [x + glove[0], neck + glove[1]], q), Math.round(6 - 3 * q), [Math.sign(fx) * -4, 7]);
  }
  if (ms > P.release) {
    const q = between(ms, P.release + 10, P.end - 100);
    if (q < 1) drawBall(pen, mix([x - 36, neck - 2], [-14, neck + 14], q), 4, [8, -2]);
  }
  return img;
}

// 一塁。投手の側から見る。球は左（二塁）から、打者は右（本塁）から来る。一塁手は、足を塁に付けたまま、球のほうへ体を伸ばす
function composeFirst({ first, cast, lefties = [], isBroken, enemyTeam }, ms, W) {
  const { img, pen } = drawGround(W, enemyTeam);
  const mid = Math.round(W / 2);
  const bag = mid + 16;
  const who = cast[first] ?? cast.一;
  const look = who.look ?? 'rival';
  const isLeft = lefties.includes(first);
  const called = ms >= F.still;
  drawUmpire(pen, bag + 44, 0, called ? { call: isBroken ? 'safe' : 'out', sinceMs: Math.min(300, ms - F.still) } : null, true);
  drawFirstLine(pen, bag, 174, 147);
  drawBag(pen, bag, 174);
  const joy = called ? ease(between(ms, F.still + 120, F.still + 320)) : 0;
  const stretch = ease(between(ms, 120, F.arrive - 40)) * (1 - 0.75 * joy);
  // 打者。球が届いた時の、足から塁までの間。刺すときは半歩足りず、崩れたときは、もう踏んでいる
  const gap = isBroken ? -5 : 15;
  const clock = ms < F.arrive ? ms : ms < F.still ? F.arrive : F.arrive + (ms - F.still); // 球が届いた所で、時間を止めて見せる
  const batX = bag + 20 + gap + (F.arrive - clock) * 0.19;
  const swing = Math.cos((clock - F.arrive) / 52);
  const x = bag - 6 - 6 * stretch;
  const ground = GROUND - 5;
  const neck = Math.round(ground - WAIST + 11 * stretch);
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.shadow(Math.round(x - 10 * stretch), ground - 1, 40);
    const reach = mix(isLeft ? [-14, 12] : [-12, 12], [-37, 3], stretch);
    const glove = isBroken ? reach : mix(reach, [-31, -26], joy);
    const drawGlove = () => blit(gloveOf(look), x + glove[0], neck + glove[1]);
    blit(`foot_left_${look}`, x - 9 - 26 * stretch, ground + 2 * stretch); // 球のほうへ踏み出す足
    blit(`foot_right_${look}`, x + 9 - 1 * stretch, ground + 1); // 塁に付けたままの足
    if (isLeft) drawGlove(); // 左投げは、奥の手にはめる
    blit(partName('core_side', look), x - 4 * stretch, neck, 0.35 * stretch, ground - 6);
    blit(batterHead(look, ms > F.arrive - 160 ? (called && isBroken ? 'shock' : 'kiai') : 'base', !(called && isBroken), who.rivalFace), x - 13 * stretch, neck);
    if (!isLeft) drawGlove();
    blit(`hand_right_${look}`, x + 15 - 4 * stretch, neck + 12);
    // 駆けこむ打者。塁の手前の角を踏んで、駆け抜ける
    const { look: runLook, rivalFace } = { look: cast.batter.look ?? 'rival', rivalFace: cast.batter.rivalFace };
    const [rg, rn] = [190, 190 - WAIST + 3 - Math.round(Math.abs(swing) * 1)];
    pen.shadow(Math.round(batX), rg - 1, 28);
    blit(`foot_left_${runLook}`, batX + 4 + 13 * swing, rg - Math.max(0, swing) * 6);
    blit(`hand_right_${runLook}`, batX + 14 * swing, rn + 9);
    blit(partName('core_side', runLook), batX, rn, 0.16, rg - 6);
    blit(`foot_left_${runLook}`, batX - 4 - 15 * swing, rg - Math.max(0, -swing) * 6 - 1);
    blit(batterHead(runLook, called ? (isBroken ? 'smirk' : 'shock') : 'kiai', !called, rivalFace), batX - 5, rn);
    blit(`hand_left_${runLook}`, batX - 5 - 13 * swing, rn + 8);
  });
  const goal = [x - 37, neck + 3];
  const q = between(ms, 40, F.arrive);
  if (q > 0 && (q < 1 || (isBroken && ms < F.still))) drawBall(pen, mix([-14, neck - 10], isBroken ? [goal[0] - 13, goal[1] - 1] : goal, q), 4, [-8, -1]);
  const still = ms >= F.arrive && ms < F.still;
  if (still || (called && ms < F.still + 90)) {
    const [cx, cy] = [bag - 2, 166];
    for (let y = 0; y < img.h; y++) for (let px = 0, i = y * W * 4; px < W; px++, i += 4) {
      const share = called ? 0.7 : Math.min(0.6, Math.max(0, Math.hypot(px - cx, (y - cy) * 1.2) / 120 - 0.25));
      for (let k = 0; k < 3; k++) img.data[i + k] += ((called ? 255 : 10) - img.data[i + k]) * share;
    }
    // 先に着いたほうが光る。刺すときはグラブ、崩れたときは打者の足
    const [sx, sy] = isBroken ? [batX - 19, 188] : goal;
    if (still) for (let i = 0; i < 8; i++) for (let r = 8; r < 16; r++) pen.rect(sx + Math.cos(i * 0.785) * r, sy + Math.sin(i * 0.785) * r, sx + 1.5 + Math.cos(i * 0.785) * r, sy + 1.5 + Math.sin(i * 0.785) * r, [255, 236, 150]);
  }
  return img;
}

// scene は { from, at, first（守る位置）, cast（位置ごとと runner・batter の { look, rivalFace }）, lefties, isBroken, enemyTeam }
// いま見せている塁の名前
export const doubleBase = ({ isHome }, ms) => (isHome ? '本塁' : ms < P.end ? '二塁' : '一塁');
export const composeDouble = (scene, ms, W = 230) => (scene.isHome ? composeHomePivot(scene, ms, W) : ms < P.end ? composePivot(scene, ms, W) : composeFirst(scene, ms - P.end, W));
