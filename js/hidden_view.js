// 隠し球の場面。返球するふりで球をグラブに隠し、知らん顔で待つ。走者が塁を離れたところへ触れる。見破られたり、投手が投手板を踏んだりもする。決まりは hidden_ball.js
import { parkOf } from './ballparks.js';
import { createCallPaper } from './call_paper.js';
import { batterHead, composePark, partName, penOf } from './duel_view.js';
import { drawBag } from './home_play.js';
import { drawUmpire } from './plate_gear.js';
import { teamStyle } from './team_colors.js';

const VIEW_W = 230;
const GROUND = 178;
const WAIST = 29;
const INK = [58, 24, 18];
// ふり始め・腕を振りきる・グラブにしまう・知らん顔・走者が離れる・触れる・判定
const T = { wind: 350, swing: 700, hide: 1000, idle: 1350, off: 2000, touch: 2650, call: 3200 };
const SEEN_MS = 2250; // 見破る時刻
const BALK = { cut: 1700, step: 2150, call: 2350 };
export const hiddenMs = ({ kind }) => ({ out: T.call, seen: SEEN_MS, balk: BALK.call }[kind] + 1700);
const callMs = ({ kind }) => hiddenMs({ kind }) - 1700;
const BASES = ['一塁', '二塁', '三塁'];

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const gloveOf = (look) => `near_glove_${look === 'rival' ? 'rival' : 'own'}`;

export const hiddenCues = ({ kind }) => [
  ['swing', 0.4, T.swing - 60], ['heart', 0.6, T.idle], ['heart', 0.8, T.off],
  ...({ out: [['dash', 0.6, T.touch - 240], ['mitt', 1, T.touch], ['outcall', 0.8, T.call], ['bigcheer', 0.7, T.call + 160]], seen: [['strikeout', 0.4, SEEN_MS], ['groan', 0.7, SEEN_MS + 120]], balk: [['donlow', 0.7, BALK.step], ['groan', 0.7, BALK.call + 100]] }[kind]),
];

function drawBall(pen, x, y, size = 4) {
  pen.ellipse(Math.round(x), Math.round(y), size + 1, size + 1, INK);
  pen.ellipse(Math.round(x), Math.round(y), size, size, [255, 255, 250]);
}

function drawField(W, enemyTeam) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  return { img, pen, dirt, dirtEdge };
}

// 塁を、投手の側から見る。走者は、画面の左の次の塁へ離れる
function composeBase({ kind, runnerLook, coverLook, runnerFace, coverFace, isCoverLeft = false, enemyTeam }, ms, W) {
  const { img, pen, dirt, dirtEdge } = drawField(W, enemyTeam);
  pen.rect(0, 152, W, 153, dirtEdge);
  pen.rect(0, 153, W, img.h, dirt);
  const mid = Math.round(W / 2);
  const bag = mid + 8;
  const isOut = kind === 'out';
  const isSeen = kind === 'seen' && ms >= SEEN_MS;
  const called = isOut && ms >= T.call;
  drawUmpire(pen, mid - 66, 0, called ? { call: 'out', sinceMs: Math.min(300, ms - T.call) } : null, true);
  drawBag(pen, bag, 174);
  const [runLook, look] = [runnerLook ?? 'rival', coverLook ?? 'rival'];
  // 走者。土を払ってから、何も知らずに塁を離れる。見破ると、離れかけた足を塁に戻す
  const brush = ms > T.hide && ms < T.off ? Math.sin((ms - T.hide) / 70) : 0;
  const off = isOut ? ease(between(ms, T.off, T.touch - 60)) : 0.25 * ease(between(ms, T.off - 100, SEEN_MS - 80)) * (1 - between(ms, SEEN_MS - 40, SEEN_MS + 90));
  const runX = bag - 12 - 42 * off;
  const stride = off > 0 && off < 1 && isOut ? Math.sin(ms / 95) : 0;
  const runNeck = GROUND + 4 - WAIST + (brush ? 5 : 0) + Math.round(3 * off);
  // 野手。知らん顔で、少しずつ近づく
  const near = ease(between(ms, T.idle, T.off));
  const lunge = isOut ? ease(between(ms, T.touch - 260, T.touch)) : 0;
  const coverX = bag + 58 - 24 * near - 32 * lunge;
  const neck = GROUND - 10 - WAIST + Math.round(6 * lunge);
  const bareSide = isCoverLeft ? 1 : -1; // グラブをはめない手の、画面での側
  const wind = ease(between(ms, 100, T.wind));
  const swing = ease(between(ms, T.wind + 80, T.swing));
  const hide = ease(between(ms, T.swing + 60, T.hide));
  let bare = mix(mix(mix([bareSide * 15, 12], [bareSide * 34, -13], wind), [bareSide * 4, 14], swing), [-bareSide * 8, 9], hide);
  let glove = mix([-bareSide * 17, 13], [-bareSide * 13, 11], hide);
  const calm = between(ms, T.hide + 40, T.idle);
  bare = mix(bare, [bareSide * 17, 13], calm);
  glove = mix(glove, [runX - coverX + 16, 16], lunge);
  const joy = called ? ease(between(ms, T.call + 120, T.call + 320)) : 0;
  bare = mix(bare, [bareSide * 25, -32], joy);
  const face = called ? 'kiai' : isSeen ? 'shock' : ms > T.hide && ms < T.off ? 'smirk' : lunge > 0 ? 'kiai' : 'base';
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.shadow(Math.round(coverX), GROUND - 11, 30);
    const step = near > 0 && near < 1 ? Math.sin(ms / 110) * 3 : 0;
    blit(`foot_left_${look}`, coverX - 9 - 14 * lunge, GROUND - 11 - Math.max(0, step));
    blit(`foot_right_${look}`, coverX + 9, GROUND - 11 - Math.max(0, -step));
    const drawBare = () => {
      if (ms < T.hide) drawBall(pen, coverX + bare[0] + bareSide * 2, neck + bare[1] - 8, ms < T.swing + 160 ? 4 : 3); // 球は、投げずに手の中のまま
      blit(`hand_${bareSide < 0 ? 'left' : 'right'}_${look}`, coverX + bare[0], neck + bare[1]);
    };
    if (bare[1] < 0) drawBare();
    blit(partName(lunge > 0.3 ? 'core_side' : 'core_front', look), coverX, neck, 0.25 * lunge, GROUND - 16);
    blit(batterHead(look, face, false, coverFace), coverX - 6 * lunge, neck);
    if (bare[1] >= 0) drawBare();
    blit(gloveOf(look), coverX + glove[0], neck + glove[1]);
    if (called) drawBall(pen, coverX + bare[0], neck + bare[1] - 9);
    // 走者は手前に描く
    pen.shadow(Math.round(runX), GROUND + 3, 30);
    blit(`foot_left_${runLook}`, runX - 9 + 7 * stride - 3 * off, GROUND + 4);
    blit(`foot_right_${runLook}`, runX + 9 - 5 * stride, GROUND + 4);
    blit(partName(off > 0.2 && isOut && !called ? 'core_side' : 'core_front', runLook), runX, runNeck);
    const runFace = isOut && ms >= T.touch ? 'shock' : isSeen ? 'smirk' : 'base';
    blit(batterHead(runLook, runFace, isOut && off > 0.2 && ms < T.touch, runnerFace), runX, runNeck);
    const point = isSeen ? ease(between(ms, SEEN_MS, SEEN_MS + 160)) : 0; // 見破って、野手を指さす
    blit(`hand_left_${runLook}`, runX - 16 + 3 * brush, runNeck + 14 + (brush ? 5 : 0));
    blit(`hand_right_${runLook}`, runX + 16 - 3 * brush + 14 * point, runNeck + 14 + (brush ? 5 : 0) - 16 * point);
    if (lunge > 0.9) blit(gloveOf(look), coverX + glove[0], neck + glove[1]); // 触れたグラブは、走者より手前
  });
  if (brush) for (let i = 0; i < 4; i++) pen.ellipse(Math.round(runX - 12 + i * 8 + brush * 3), Math.round(GROUND - 4 + ((ms / 40 + i * 5) % 9)), 1, 1, [226, 204, 164]);
  if (isSeen) for (let y = -12; y < 4; y++) if (y !== 0 && y !== -1) pen.rect(runX - 3, runNeck - 56 + y, runX + 3, runNeck - 55 + y, y > 0 || y < -1 ? [179, 38, 30] : INK); // 「！」
  const still = isOut && ms >= T.touch && ms < T.call;
  if (still || (called && ms < T.call + 90)) {
    const [cx, cy] = [runX + 16, GROUND - 14];
    for (let y = 0; y < img.h; y++) for (let px = 0, i = y * W * 4; px < W; px++, i += 4) {
      const share = called ? 0.7 : Math.min(0.62, Math.max(0, Math.hypot(px - cx, y - cy) / 115 - 0.2));
      for (let k = 0; k < 3; k++) img.data[i + k] += ((called ? 255 : 10) - img.data[i + k]) * share;
    }
    if (still) for (let i = 0; i < 8; i++) for (let r = 10; r < 19; r++) pen.rect(cx + Math.cos(i * 0.785) * r, cy + Math.sin(i * 0.785) * r, cx + 1.5 + Math.cos(i * 0.785) * r, cy + 1.5 + Math.sin(i * 0.785) * r, [255, 236, 150]);
  }
  return img;
}

// 球を持たない投手が、うっかり投手板を踏む。塁審が気づいて、反則を告げる
function composeBalk({ pitcherLook, pitcherFace, isLeft = false, enemyTeam }, ms, W) {
  const { img, pen, dirt, dirtEdge } = drawField(W, enemyTeam);
  const mid = Math.round(W / 2);
  const look = pitcherLook ?? 'rival';
  pen.ellipse(mid, 184, 88, 26, dirtEdge);
  pen.ellipse(mid, 183, 86, 25, dirt);
  pen.rect(mid - 16, 176, mid + 16, 180, [250, 250, 244]);
  const step = ease(between(ms, BALK.cut + 120, BALK.step));
  const called = ms >= BALK.call;
  drawUmpire(pen, mid - 58, 0, called ? { call: 'foul', sinceMs: Math.min(300, ms - BALK.call) } : null, true);
  const x = mid + 34 - 26 * step;
  const swing = step > 0 && step < 1 ? Math.sin(ms / 80) * 4 : 0;
  const neck = GROUND - WAIST - 1;
  const gloveSide = isLeft ? -1 : 1;
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.shadow(Math.round(x), GROUND - 1, 30);
    blit(`foot_left_${look}`, x - 10, GROUND - Math.max(0, swing));
    blit(`foot_right_${look}`, x + 10, GROUND - Math.max(0, -swing));
    blit(partName('core_front', look), x, neck);
    blit(batterHead(look, ms > BALK.step + 80 ? 'shock' : 'base', false, pitcherFace), x, neck);
    blit(`hand_${gloveSide > 0 ? 'left' : 'right'}_${look}`, x - gloveSide * (called ? 22 : 17), neck + (called ? -8 : 13));
    blit(gloveOf(look), x + gloveSide * 17, neck + 12);
  });
  return img;
}

// scene は { kind, base, runnerLook, coverLook, pitcherLook, runnerFace, coverFace, pitcherFace, isCoverLeft, isLeft, enemyTeam }。look が null なら敵
export const composeHidden = (scene, ms, W = VIEW_W) => (scene.kind === 'balk' && ms >= BALK.cut ? composeBalk(scene, ms, W) : composeBase(scene, ms, W));

export function hiddenWords({ kind, base, runner, runs = 0 }) {
  return {
    out: { paper: { title: '隠し球', gloss: '見事に決まる', detail: runner }, line: `${runner}を、${BASES[base]}で刺した！` },
    seen: { paper: { title: '露見', gloss: '見破られた', detail: runner }, line: '見破られた！ 敵が勢いづく……' },
    balk: { paper: { title: '反則投球', gloss: 'ボーク', detail: '投手板を踏む' }, line: runs ? '走者が進み、1点を失った……' : '走者が、次の塁へ進む……' },
  }[kind];
}

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showHidden(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const { paper, line } = hiddenWords(scene);
  const layer = doc.createElement('div');
  layer.className = `ch-layer lb-layer hb-layer is-${scene.kind === 'out' ? 'good' : 'bad'}`;
  layer.innerHTML = '<canvas></canvas><span class="fx-layer fx-change"></span><b></b>';
  const papers = layer.querySelector('.fx-layer');
  papers.append(createCallPaper(doc, paper));
  papers.style.setProperty('--fx-wait', `${callMs(scene) + 60}ms`);
  layer.style.setProperty('--mw-wait', `${callMs(scene) + 160}ms`);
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
    if (ms >= hiddenMs(scene)) return void finish();
    const image = composeHidden(scene, ms);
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
