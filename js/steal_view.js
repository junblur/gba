// 奪塁の場面。走者が飛び出し（steal_start.js）、捕手が受けて二塁か三塁へ投げ、滑りこむ走者に野手が触れるまでを、大写しで見せる。記録は steal_play.js
import { parkOf } from './ballparks.js';
import { createCallPaper } from './call_paper.js';
import { batterHead, composePark, partName, penOf, VIEW_H } from './duel_view.js';
import { drawHomeGround, showBaseTag } from './base_ground.js';
import { composeHomePlay } from './home_play.js';
import { drawCatcherGear, drawCatcherMask, drawUmpire } from './plate_gear.js';
import { BASE_NAMES } from './steal_play.js';
import { stack } from './split_view.js';
import { composeStart, START_CUES, START_MS } from './steal_start.js';
import { teamStyle } from './team_colors.js';

const VIEW_W = 230;
const T = { catch: 420, swap: 600, cock: 800, release: 930, end: 1240 }; // 捕手の動き。受ける・持ち替える・手が耳の横に来る・投げる・次の場面へ
const SLIDE_SKIP_MS = 200; // 滑りこみの場面の、何も起きない始まりを省く
const CALL_MS = START_MS + T.end - SLIDE_SKIP_MS + 1750; // 塁審が判定する時刻（home_play.js の T.call）
export const STEAL_MS = CALL_MS + 1500;
const GROUND = 176;
const BALL = { ink: [58, 24, 18], face: [255, 255, 250], tail: [250, 240, 200] };

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

// 音の名前・大きさ・時刻
export const stealCues = ({ isSafe, isOwnBatting, isCaught = false }) => [
  ...START_CUES, ...[['mitt', 0.8, T.catch], ['swing', 0.7, T.release], ['dash', 0.6, T.end + 60], ['mitt', 1, T.end - SLIDE_SKIP_MS + 900], ['heart', 1, T.end - SLIDE_SKIP_MS + 1080]].map(([name, volume, ms]) => [name, volume, START_MS + ms]),
  [isSafe ? 'strikeout' : 'outcall', isSafe ? 0.5 : 0.8, CALL_MS], [isSafe === isOwnBatting ? 'cheer' : 'groan', 0.7, CALL_MS + 200],
].filter(([, , ms]) => !isCaught || ms < START_MS + T.end);

export function drawBall(pen, [x, y], size, tail = null) {
  if (tail) for (const k of [3, 2, 1]) pen.ellipse(x + tail[0] * k, y + tail[1] * k, Math.max(1, size - 2), Math.max(1, size - 2), BALL.tail);
  pen.ellipse(x, y, size + 1, size + 1, BALL.ink);
  pen.ellipse(x, y, size, size, BALL.face);
}

// 時刻ごとの姿を、なめらかにつなぐ
function poseAt(keys, ms) {
  const next = keys.findIndex(({ at }) => at > ms);
  if (next === -1) return keys[keys.length - 1];
  if (next === 0) return keys[0];
  const [a, b] = [keys[next - 1], keys[next]];
  const q = ease((ms - a.at) / (b.at - a.at));
  return { ...a, ...Object.fromEntries(['hand', 'glove', 'right', 'left', 'body'].map((key) => [key, mix(a[key], b[key], q)])) };
}

// 捕手の送球。頭の高さは最後まで変えず、動きの無駄をなくす。
// 半身で構え、胸の前で受けて、その場で持ち替える。右足を左足の前へ運び、左肩を塁へ向け、手は耳の横を通って、最短で投げる。
// hand は投げる手、glove はミット（首の付け根から）。right・left は捕手の右足と左足（真ん中の地面から）、body は体の前への動き。chest は体の向き
const THROW_KEYS = [
  { at: 0, chest: 'open', hand: [-12, 13], glove: [3, 12], right: [-17, -4], left: [13, 2], body: [0, 0] },
  { at: T.catch, chest: 'open', hand: [-8, 11], glove: [2, 9], right: [-16, -4], left: [13, 2], body: [0, 1] },
  { at: T.swap, chest: 'open', hand: [-6, 8], glove: [2, 7], right: [2, 3], left: [14, 1], body: [0, 2] }, // 胸の前で持ち替えながら、右足が前へ
  { at: T.cock, chest: 'side', hand: [-29, -13], glove: [14, 3], right: [-9, 1], left: [12, 8], body: [2, 3] }, // 左肩を塁へ。手は耳の横
  { at: T.release, chest: 'side', hand: [-25, -12], glove: [16, 6], right: [-10, 1], left: [11, 9], body: [1, 4] },
  { at: T.release + 60, chest: 'front', hand: [-17, 0], glove: [16, 9], right: [-10, 0], left: [10, 9], body: [0, 4] },
  { at: T.release + 200, chest: 'front', hand: [4, 14], glove: [15, 12], right: [-9, -2], left: [10, 9], body: [0, 4] },
];
export const ZOOM = { w: 160, h: 139 }; // 捕手を大きく見せるため、下の真ん中を切り取る
const STEPS = [[0, T.catch, T.swap], [1, T.swap, T.cock]]; // 運んでいる足（0 右足, 1 左足）と、その時間
const NECK = 21; // 腰を落としたままの、足元から首までの高さ

function drawThrower(pen, blit, { look, rivalFace, x: middle }, ms) {
  const { chest, hand, glove, right, left, body } = poseAt(THROW_KEYS, ms);
  const x = middle + Math.round(body[0]);
  const isRival = look === 'rival';
  for (const [foot, from, to] of STEPS) [right, left][foot][1] -= Math.sin(between(ms, from, to) * Math.PI) * 4; // 低く、すばやく運ぶ
  const ground = GROUND + Math.round(body[1]);
  const neck = ground - NECK;
  const at = ([dx, dy], y = neck) => [Math.round(x + dx), Math.round(y + dy)];
  pen.shadow(x, ground, 34);
  const isThrown = ms >= T.release;
  const isBehind = ms > T.swap && !isThrown; // 耳の横へ引いた手は、頭のうしろ
  const drawHand = () => {
    if (ms >= T.catch + 60 && !isThrown) drawBall(pen, at([hand[0] - 2, hand[1] - 8]), 3);
    blit(`hand_left_${look}`, ...at(hand));
  };
  blit(`foot_left_${look}`, ...at(right, ground));
  blit(`foot_right_${look}`, ...at(left, ground));
  if (isBehind) drawHand();
  blit(partName(`core_${chest}`, look), x, neck);
  drawCatcherGear(pen, chest === 'side' ? x - 5 : chest === 'open' ? x - 2 : x, neck, ground, { shins: [right, left], isRival, isTurned: chest === 'side' });
  blit(batterHead(look, ms > T.swap ? 'kiai' : 'base', false, rivalFace), x, neck);
  drawCatcherMask(pen, x, neck, isRival);
  const [gx, gy] = at(glove);
  blit('mitt', gx, gy);
  if (!isBehind) drawHand();
  return { neck, hand: at(hand), glove: [gx, gy] };
}

// 投手のうしろから見るので、捕手の右手は画面の左、球は手前へ飛んでくる
export const THROW_END_MS = T.end;
export const THROW_HOLD_MS = T.cock + 60; // 投げる直前で止まる時刻（重盗で、3塁の走者が気になるとき）
export function composeCatcherThrow({ catcherLook, rivalFace, enemyTeam }, ms, W) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  const x = Math.round(W / 2);
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  pen.ellipse(x, 178, W / 2 + 11, 42, dirtEdge);
  pen.ellipse(x, 178, W / 2 + 7, 39, dirt);
  drawUmpire(pen, x, 1, null);
  drawHomeGround(pen, x, 190, W);
  let spot;
  pen.dyed(teamStyle(enemyTeam), (blit) => { spot = drawThrower(pen, blit, { look: catcherLook ?? 'rival', rivalFace, x }, ms); });
  if (ms < T.catch) { // 投球が届く
    const q = between(ms, 0, T.catch);
    drawBall(pen, mix([x - 78, 128], spot.glove, q), Math.round(6 - 2.5 * q), [-6, -2]);
  } else if (ms >= T.release) { // 手前の塁へ、低くまっすぐ
    const q = between(ms, T.release - 10, T.end - 20);
    if (q < 1) drawBall(pen, mix([x - 24, spot.neck - 14], [x - 34, 218], q ** 1.4), Math.round(3 + 7 * q), [3, -9]);
  }
  if (ms >= T.catch - 20 && ms < T.catch + 90) for (let i = 0; i < 8; i++) for (let r = 10; r < 16; r++) {
    const [cx, cy] = [spot.glove[0] + Math.cos(i * 0.785) * r, spot.glove[1] + Math.sin(i * 0.785) * r];
    pen.rect(cx, cy, cx + 1.5, cy + 1.5, [255, 236, 150]);
  }
  return cut(img, Math.round((W - ZOOM.w) / 2), img.h - ZOOM.h);
}

export function cut(img, left, top) {
  const data = new Uint8ClampedArray(ZOOM.w * ZOOM.h * 4);
  for (let y = 0; y < ZOOM.h; y++) data.set(img.data.subarray(((top + y) * img.w + left) * 4, ((top + y) * img.w + left + ZOOM.w) * 4), y * ZOOM.w * 4);
  return { ...ZOOM, data };
}

// scene は { isSafe, runnerLook, catcherLook, coverLook, catcherFace, coverFace, runnerFace, isOwnBatting, enemyTeam }。look が null なら敵
export function composeSteal(scene, sinceMs, W = VIEW_W) {
  const { isSafe, isOwnBatting, enemyTeam } = scene;
  const ms = sinceMs - START_MS;
  const startOf = (look, rivalFace) => composeStart({ look: look ?? 'rival', rivalFace, enemyTeam, isHidden: scene.isHidden }, sinceMs, W);
  if (ms < 0 && scene.partner) return stack(startOf(scene.runnerLook, scene.runnerFace), startOf(scene.partnerLook, scene.partnerFace)); // 一・二塁の重盗。2人が同時に走り出す
  if (ms < 0) return cut(startOf(scene.runnerLook, scene.runnerFace), Math.round((W - ZOOM.w) / 2), VIEW_H - ZOOM.h);
  if (ms < T.end) return composeCatcherThrow({ catcherLook: scene.catcherLook, rivalFace: scene.catcherFace, enemyTeam }, ms, W);
  return composeHomePlay({
    runnerLook: scene.runnerLook, catcherLook: scene.coverLook, rivalFace: isOwnBatting ? scene.coverFace : scene.runnerFace, isSafe, enemyTeam, isBag: true, isCoverLeft: scene.isCoverLeft, isHidden: scene.isHidden,
  }, ms - T.end + SLIDE_SKIP_MS, W);
}

export const stealWords = ({ isSafe, isOwnBatting, runner, catcher, from, partner }) => ({
  paper: isSafe ? { title: partner ? '重盗' : '奪塁', gloss: partner ? '二人同時の盗塁' : '盗塁成功', detail: runner } : { title: partner ? '重盗阻止' : '奪塁阻止', gloss: '盗塁失敗', detail: catcher },
  line: partner && isSafe ? `${runner}と${partner}${isOwnBatting ? '、' : 'に、'}三塁と二塁を奪${isOwnBatting ? 'った' : 'われた'}！` : `${runner}${isOwnBatting ? '、' : isSafe ? 'に、' : 'を、'}${BASE_NAMES[from + 1]}${isSafe ? 'を奪' : 'で刺'}${isOwnBatting === isSafe ? (isSafe ? 'った' : 'した') : isSafe ? 'われた' : 'された'}！`,
});

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showSteal(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const { paper, line } = stealWords(scene);
  const layer = doc.createElement('div');
  layer.className = `ch-layer lb-layer st-layer is-${scene.isSafe === scene.isOwnBatting ? 'good' : 'bad'}`;
  layer.innerHTML = '<canvas></canvas><span class="fx-layer fx-change"></span><b></b>';
  const papers = layer.querySelector('.fx-layer');
  papers.append(createCallPaper(doc, paper));
  papers.style.setProperty('--fx-wait', `${CALL_MS + 80}ms`);
  layer.style.setProperty('--mw-wait', `${CALL_MS + 220}ms`);
  layer.querySelector('b').textContent = line; // 名前は、選手が自由に付けられる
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
    if (ms >= (scene.isCaught ? START_MS + T.end : STEAL_MS)) return void finish(); // 挟まれたときは、続きを rundown_view.js が見せる
    const image = composeSteal(scene, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    showBaseTag(layer, ms >= CALL_MS ? '' : ms < START_MS ? BASES[scene.from] : ms < START_MS + T.end ? '本塁' : BASES[scene.from + 1]);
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
