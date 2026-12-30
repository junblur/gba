// マウンドへ向かう姿。1回の先発、投手を代えたとき、最終回に見せる。味方の投手が、白い線を踏まないようにまたぎ、マウンドで足場をならす。試合の計算には影響しない
import { parkOf } from './ballparks.js';
import { drawPerson, GROUND, REST } from './cheer.js';
import { composePark, penOf } from './duel_view.js';
import { dressLayer, RELIEF_EXTRA_MS, RELIEF_SLAM_MS } from './skill_show.js';

export const WALK_IN_MS = 5200;
export const walkInMs = (skill) => WALK_IN_MS + (skill ? RELIEF_EXTRA_MS : 0);
const VIEW_W = 210;
const WORLD_W = 440; // 横へ長い絵を描き、投手を追って映す
const LINE_X = 292; // 白い線を、足元の高さで横切る所
const MOUND_X = 112;
const TIMES = { stop: 1150, leap: 1550, land: 1900, arrive: 3500, dig: [3650, 3950], cap: 4300, set: 4700 };
const CHALK = [250, 250, 244];
const INK = [58, 24, 18];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const lineAt = (y) => LINE_X + (GROUND - y) * 0.8;

function drawGround(pen, { duel, snow }, height) {
  for (let y = 90; y < height; y++) pen.rect(0, y, WORLD_W, y + 1, duel.grass[Math.floor((y - 90) / 9) % 2]);
  pen.ellipse(MOUND_X, 180, 112, 34, duel.dirtEdge);
  pen.ellipse(MOUND_X, 180, 108, 31, duel.dirt);
  pen.ellipse(MOUND_X, 174, 84, 20, duel.mound);
  pen.rect(MOUND_X - 20, 171, MOUND_X + 20, 177, INK);
  pen.rect(MOUND_X - 19, 172, MOUND_X + 19, 176, CHALK);
  for (let y = 90; y < height; y++) {
    if (snow) pen.rect(lineAt(y) - 2, y, lineAt(y) + 6, y + 1, duel.dirt); // 雪の上では、線の下の土を出して見やすくする
    pen.rect(lineAt(y), y, lineAt(y) + 3 + (y > 150), y + 1, CHALK);
  }
}

// 足元の場所。線の手前で止まり、またいで、マウンドまで歩く
function footX(ms) {
  if (ms < TIMES.stop) return 392 - (392 - 326) * (ms / TIMES.stop);
  if (ms < TIMES.leap) return 326;
  if (ms < TIMES.land) return 326 - 66 * ease(between(ms, TIMES.leap, TIMES.land));
  return 260 - (260 - MOUND_X) * (1 - (1 - between(ms, TIMES.land, TIMES.arrive)) ** 1.25);
}

export const WALK_IN_CUES = [['swing', 0.35, TIMES.leap], ['mitt', 0.25, TIMES.land], ['swing', 0.2, TIMES.dig[0]], ['swing', 0.2, TIMES.dig[1]], ['don', 0.6, TIMES.set]]; // 音の名前・大きさ・時刻
const WORDS = { start: '、先発登板', relief: '、救援登板', last: '、最終回に挑む' };
const LAST_INNING = 9;

// 見せる場面なら、その種類。守りの打席に入るたびに1回だけ呼び、誰が投げているかを試合に残す
export function takeWalkIn(match, pitcherId) {
  if (match.half !== 'bottom' || !pitcherId) return null;
  const { inningNum, outs, runners } = match;
  const isTop = outs === 0 && (runners ?? 'なし') === 'なし'; // 回の頭
  const { by = null, hasLast = false } = match.mound ?? {};
  const isLast = inningNum >= LAST_INNING && isTop && !hasLast;
  match.mound = { by: pitcherId, hasLast: hasLast || inningNum >= LAST_INNING };
  if (by && by !== pitcherId) return 'relief';
  if (!by && inningNum === 1 && isTop) return 'start';
  return isLast ? 'last' : null;
}

export function composeWalkIn({ look, enemyTeam }, ms) {
  const img = composePark(WORLD_W, enemyTeam);
  const pen = { ...penOf(img) };
  drawGround(pen, parkOf(enemyTeam), img.h);
  const x = footX(ms);
  const isWalking = ms < TIMES.stop || (ms >= TIMES.land && ms < TIMES.arrive);
  const leap = ms >= TIMES.leap && ms < TIMES.land ? Math.sin(Math.PI * between(ms, TIMES.leap, TIMES.land)) : 0;
  const isLooking = ms >= TIMES.stop && ms < TIMES.leap; // 線を見おろす
  const dig = TIMES.dig.findLast((at) => ms >= at);
  const kick = dig && ms < dig + 260 ? Math.sin(Math.PI * between(ms, dig, dig + 260)) : 0;
  const cap = ease(between(ms, TIMES.cap - 180, TIMES.cap)) * (1 - ease(between(ms, TIMES.set - 120, TIMES.set)));
  pen.dyed(null, (blit) => {
    pen.blit = blit;
    drawPerson(pen, {
      look, x: Math.round(x), stepMs: isWalking ? ms * 0.55 : null, hop: Math.round(leap * 15), headY: isLooking ? 4 : Math.round(3 * kick + 2 * cap), footX: [Math.round(-8 * leap - 9 * kick), Math.round(6 * leap)],
      face: ms >= TIMES.set ? 'smirk' : 'base',
      hands: { left: mix(REST.left, [-22, 4], leap), right: mix(mix(REST.right, [22, 4], leap), [16, -26], cap) },
    });
    if (kick > 0) for (const i of [0, 1, 2]) pen.ellipse(Math.round(x - 20 - i * 6 - (ms - dig) / 22), Math.round(GROUND - 2 - i * 2 - (ms - dig) / 50), 3, 2, [232, 214, 176]);
  });
  const left = Math.min(WORLD_W - VIEW_W, Math.max(0, Math.round(x - VIEW_W / 2)));
  const data = new Uint8ClampedArray(VIEW_W * img.h * 4);
  for (let y = 0; y < img.h; y++) data.set(img.data.subarray((y * img.w + left) * 4, (y * img.w + left + VIEW_W) * 4), y * VIEW_W * 4);
  return { w: VIEW_W, h: img.h, data };
}

// 試合の絵の上に重ねて見せる。sinceMs は始まってからの時間（描き直しても、続きから見せる）。終わるか、押したら onEnd
// skill は、いっしょに見せる能力（skill_show.js）
export function showWalkIn(stage, { kind, name, look, enemyTeam, skill = null }, sinceMs, onEnd) {
  const layer = stage.ownerDocument.createElement('div');
  layer.className = 'ch-layer mw-layer';
  layer.innerHTML = '<canvas></canvas><b></b>';
  layer.querySelector('b').textContent = `${name}${WORDS[kind]}`; // 名前は、選手が自由に付けられる
  layer.style.setProperty('--mw-wait', `${TIMES.arrive - sinceMs}ms`);
  if (skill) dressLayer(layer, skill, RELIEF_SLAM_MS, sinceMs);
  const lengthMs = walkInMs(skill);
  const canvas = layer.querySelector('canvas');
  const context = canvas.getContext('2d');
  const startMs = performance.now() - sinceMs;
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
    const ms = Math.max(0, performance.now() - startMs);
    if (ms >= lengthMs) return void finish();
    const image = composeWalkIn({ look, enemyTeam }, ms);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });
  stage.append(layer);
  tick();
  return { close, finish };
}
