// 肩慣ラシの場面。控え投手が、外野のすみのブルペンへ走っていき、捕手を相手に投げこむ。準備を命じたときに1回だけ見せる。試合の計算には影響しない
import { parkOf } from './ballparks.js';
import { drawPerson } from './cheer.js';
import { batterHead, composePark, partName, penOf } from './duel_view.js';
import { mirror } from './mirror.js';
import { drawBall } from './steal_view.js';
import { teamStyle } from './team_colors.js';

const W = 230;
const GROUND = 178;
const NECK = 27;
const CHALK = [250, 250, 244];
const DUST = [226, 204, 164];
const RUN_MS = 1500;
const PITCH_MS = 1000; // 1球の長さ
const P = { lift: 220, top: 430, stride: 590, release: 660, catch: 800 }; // 1球のなかの時刻
const PITCHES = 3;
const LAST_MS = 650;
export const BULLPEN_MS = RUN_MS + PITCH_MS * PITCHES + LAST_MS;
const pitchAt = (i) => RUN_MS + PITCH_MS * i;
export const BULLPEN_CUES = [['dash', 0.7, 40], ['dash', 0.7, 620], ...Array.from({ length: PITCHES }, (_, i) => [['swing', 0.5, pitchAt(i) + P.release - 40], ['mitt', 0.8 + i * 0.1, pitchAt(i) + P.catch]]).flat()];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

function ground(enemyTeam) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  return { img, pen, dirt, dirtEdge };
}

// 左へ走る姿。画面は投手を追い、うしろの草と線が流れる
function composeRun({ look, enemyTeam }, ms) {
  const { img, pen, dirt, dirtEdge } = ground(enemyTeam);
  pen.rect(0, 160, W, 161, dirtEdge);
  pen.rect(0, 161, W, img.h, dirt); // 柵にそった、土の道
  const gone = ms * 0.19;
  for (let i = 0; i < 9; i++) { // 流れていく小石と草
    const x = ((i * 53 + gone) % (W + 40)) - 20;
    pen.rect(x, 166 + ((i * 7) % 22), x + 5, 167 + ((i * 7) % 22), dirtEdge);
    pen.rect(x * 0.9 + 9, 118 + ((i * 11) % 34), x * 0.9 + 12, 121 + ((i * 11) % 34), dirtEdge);
  }
  const x = W / 2 + 62 - 74 * ease(between(ms, 0, RUN_MS));
  const phase = (ms / 118) * Math.PI;
  const swing = Math.cos(phase);
  const hop = Math.abs(Math.sin(phase)) * 3;
  const neck = GROUND - NECK - hop;
  for (let i = 0; i < 6; i++) pen.rect(x + 26 + ((i * 37) % 15), 120 + i * 9, x + 52 + ((i * 37) % 15), 121 + i * 9, [255, 255, 250]);
  for (let i = 0; i < 5; i++) { // 蹴った土
    const age = ((ms + i * 92) % 460) / 460;
    pen.ellipse(Math.round(x + 16 + age * 30), Math.round(GROUND - 2 - age * 12), Math.max(1, Math.round(4 * (1 - age))), Math.max(1, Math.round(3 * (1 - age))), DUST);
  }
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.shadow(Math.round(x), GROUND - 1, 30);
    blit(`near_glove_${look === 'rival' ? 'rival' : 'own'}`, x + 2 + 17 * swing, neck + 9); // グラブは、奥の手（左投げなら右手、右投げなら左右を逆にして左手）
    blit(`foot_left_${look}`, x + 1 - 16 * swing, GROUND - Math.max(0, -Math.sin(phase)) * 7);
    blit(`foot_left_${look}`, x + 1 + 16 * swing, GROUND - Math.max(0, Math.sin(phase)) * 7);
    blit(partName('core_side', look), x, neck, 0.2, GROUND - 6);
    blit(batterHead(look, 'kiai', true), x - 5, neck);
    blit(`hand_left_${look}`, x - 3 - 15 * swing, neck + 10);
  });
  return img;
}

// 右投げの投手が、画面の右の捕手へ投げる。グラブは左手（画面の右）
function poseAt(ms) {
  const lift = ease(between(ms, P.lift, P.top)) * (1 - ease(between(ms, P.top, P.stride)));
  const step = ease(between(ms, P.top, P.stride));
  const back = ease(between(ms, P.top - 40, P.stride));
  const thrown = ease(between(ms, P.stride + 10, P.release + 70));
  const rest = ease(between(ms, P.catch + 20, PITCH_MS));
  const pose = {
    hand: mix(mix([-3, 10], [-33, -9], back), [22, 2], thrown), glove: mix(mix([4, 9], [22, -2], back), [9, 12], thrown),
    front: [9 + 16 * step, -17 * lift + 1], rear: [-9 - 3 * step, 0], hipX: 7 * step * (0.4 + 0.6 * thrown), sink: 4 * step, tilt: 0.16 * thrown - 0.1 * back * (1 - thrown),
  };
  return { ...pose, hand: mix(pose.hand, [-3, 10], rest), glove: mix(pose.glove, [4, 9], rest), front: mix(pose.front, [9, 0], rest), rear: mix(pose.rear, [-9, 0], rest), hipX: pose.hipX * (1 - rest), sink: pose.sink * (1 - rest), tilt: pose.tilt * (1 - rest), isThrowing: ms > P.top && ms < P.catch + 60, isHeld: ms < P.release };
}

function composePractice({ look, isLeft, enemyTeam }, ms) {
  const { img, pen, dirt, dirtEdge } = ground(enemyTeam);
  const [px, cx] = [68, 186];
  pen.ellipse(px + 4, 181, 52, 13, dirtEdge); // 土の山と、投手板
  pen.ellipse(px + 4, 180, 50, 12, dirt);
  pen.rect(px - 16, 178, px - 2, 180, CHALK);
  pen.ellipse(cx, 181, 36, 10, dirtEdge);
  pen.ellipse(cx, 180, 34, 9, dirt);
  pen.rect(cx - 34, 180, cx - 24, 182, CHALK); // 本塁の板
  const index = Math.min(PITCHES - 1, Math.floor(ms / PITCH_MS));
  const at = ms - index * PITCH_MS;
  const pose = poseAt(at);
  const caught = between(at, P.catch, P.catch + 200);
  const isCaught = at >= P.catch && caught < 1;
  // 捕手は右投げで、ミットはいつも左手（見る側からは右）。左投手の場面は左右を逆にするので、ここでは反対側に着けておく
  const mitt = [cx + (isLeft ? -21 : 15) + (isCaught ? 4 * Math.sin(caught * Math.PI) : 0), isLeft ? 158 : 157];
  const neck = GROUND - NECK + pose.sink;
  const x = px + pose.hipX;
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    drawPerson({ ...pen, blit }, { look: 'own', x: cx, ground: GROUND, bend: 9, gear: true, footX: [-4, 4], face: isCaught ? 'kiai' : 'base', hands: isLeft ? { left: [-19, 6], right: [14, 13] } : { left: [-15, 15], right: [13, 8] } });
    blit('mitt', mitt[0], mitt[1]);
    pen.shadow(Math.round(x), GROUND - 1, 34);
    blit(`foot_left_${look}`, px + pose.rear[0], GROUND + pose.rear[1]);
    blit(`foot_right_${look}`, px + pose.front[0], GROUND + pose.front[1]);
    const hand = [x + pose.hand[0], neck + pose.hand[1]];
    const isBack = pose.hand[1] < -4;
    if (isBack) blit(`hand_left_${look}`, ...hand);
    blit(partName('core_front', look), x, neck, pose.tilt, GROUND - 6);
    blit(batterHead(look, pose.isThrowing ? 'kiai' : 'base', false), x + pose.tilt * 22, neck);
    if (pose.isHeld && at > P.top) drawBall(pen, [hand[0] - 1, hand[1] - 5], 3);
    if (!isBack) blit(`hand_left_${look}`, ...hand);
    blit(`near_glove_${look === 'rival' ? 'rival' : 'own'}`, x + pose.glove[0], neck + pose.glove[1]);
  });
  const fly = between(at, P.release, P.catch);
  if (fly > 0 && fly < 1) drawBall(pen, mix([x + 26, neck + 1], [mitt[0] - 2, mitt[1] - 2], fly), 3, [-9, 2]);
  if (isCaught) for (let i = 0; i < 8; i++) { // ミットに入った瞬間の光
    const [dx, dy] = [Math.cos(i * 0.785), Math.sin(i * 0.785)];
    for (let r = 8 + caught * 8; r < 15 + caught * 8; r++) pen.rect(mitt[0] - 2 + dx * r, mitt[1] - 2 + dy * r, mitt[0] - 0.5 + dx * r, mitt[1] - 0.5 + dy * r, [255, 236, 150]);
  }
  return img;
}

// scene は { look, isLeft, enemyTeam }。左投げは、左右を逆にする
export function composeBullpen(scene, ms) {
  if (ms < RUN_MS) return scene.isLeft ? composeRun(scene, ms) : mirror(composeRun(scene, ms));
  const image = composePractice(scene, Math.min(ms - RUN_MS, PITCH_MS * PITCHES - 1));
  return scene.isLeft ? mirror(image) : image;
}

const LINES = [[0, '、ブルペンへ走る！'], [RUN_MS, '、投球練習を始めた'], [pitchAt(PITCHES - 1) + P.catch, '、肩を作っている']];
// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showBullpen(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer lb-layer bp-layer is-good';
  layer.innerHTML = '<canvas></canvas><p class="bp-title"><em>肩慣ラシ</em><span></span></p>';
  const words = layer.querySelector('span');
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  const startMs = performance.now();
  let frameId = null;
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const finish = () => {
    close();
    onEnd();
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (ms >= BULLPEN_MS) return void finish();
    const line = `${scene.name}${LINES.findLast(([from]) => ms >= from)[1]}`;
    if (words.textContent !== line) words.textContent = line; // 名前は、選手が自由に付けられる
    const image = composeBullpen(scene, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  layer.scrollIntoView?.({ block: 'nearest' });
  tick();
  return { close, finish };
}
