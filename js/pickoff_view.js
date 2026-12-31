// 牽制の場面。投手がすばやく回って塁へ投げ、走者が頭から戻り、野手が触れるまでを見せる。決まりは pickoff.js
import { parkOf } from './ballparks.js';
import { createCallPaper } from './call_paper.js';
import { REST } from './cheer.js';
import { batterHead, composePark, movingPen, partName, penOf, pitcherPart, VIEW_H } from './duel_view.js';
import { drawBag } from './home_play.js';
import { mirror } from './mirror.js';
import { drawUmpire } from './plate_gear.js';
import { NEAR, shrunk } from './standing_catcher.js';
import { cut, drawBall, ZOOM } from './steal_view.js';
import { teamStyle } from './team_colors.js';

const VIEW_W = 230;
const GROUND = 178;
const DUST = [226, 204, 164];
const BASES = ['一塁', '二塁', '三塁'];
// 投手: 静止・回り始め・踏み出し・離す・次の場面へ
const T = { turn: 620, step: 760, release: 850, end: 1120 };
// 塁: 反応・足を交差・飛ぶ・球が届く・触れる・判定
const B = { react: 60, cross: 210, dive: 420, catch: 640, touch: 760, call: 1240 };
export const PICKOFF_MS = T.end + B.call + 1350;
const CALL_MS = T.end + B.call;

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);

export const pickoffCues = ({ kind, isOwnBatting }) => {
  if (kind === 'caught') return [['swing', 0.5, T.release]];
  const isGood = (kind === 'out') !== isOwnBatting && kind !== 'safe';
  const wild = [['swing', 0.6, T.end + B.catch], ['dash', 0.7, CALL_MS - 300], [isOwnBatting ? 'cheer' : 'groan', 0.7, CALL_MS]];
  const tag = [['mitt', 1, T.end + B.catch], ['heart', kind === 'out' ? 1 : 0.6, T.end + B.touch], [kind === 'out' ? 'outcall' : 'strikeout', kind === 'out' ? 0.8 : 0.4, CALL_MS]];
  return [['swing', 0.5, T.release], ['dash', 0.6, T.end + B.react], ...(kind === 'wild' ? wild : [...tag, ...(kind === 'out' ? [[isGood ? 'cheer' : 'groan', 0.7, CALL_MS + 160]] : [])])];
};

const gloveOf = (look) => `near_glove_${look === 'rival' ? 'rival' : 'own'}`;
function drawField(img, pen, W, enemyTeam) {
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  return { dirt, dirtEdge };
}

// 投手を、本塁の側から見る。右投手として描く。isTurn は、背中側の一塁（画面の右）へ回る投げ方、そうでなければ、正面の三塁（画面の左）へ、まっすぐ踏み出す投げ方。腕を大きく引かず、回りながら耳の横から投げる
function composeThrow({ look, rivalFace, rivalLook, enemyTeam, isTurn, isSecond }, ms, W) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { dirt, dirtEdge } = drawField(img, pen, W, enemyTeam);
  const x = Math.round(W / 2);
  pen.ellipse(x, 184, 88, 26, dirtEdge);
  pen.ellipse(x, 183, 86, 25, dirt);
  pen.rect(x - 14, 177, x + 14, 180, [250, 250, 244]); // 投手板
  const turn = ease(between(ms, T.turn, T.step));
  const step = ease(between(ms, T.turn + 30, T.release - 20));
  const thrown = ease(between(ms, T.release, T.release + 130));
  const neck = GROUND - 27 + Math.round(4 * turn);
  const isUp = turn > 0.35;
  let hand = mix([-4, 9], [-25, -12], turn);
  let glove = mix([3, 9], [21, 4], turn);
  if (thrown > 0) [hand, glove] = [mix([-25, -12], [20, 3], thrown), mix([21, 4], [10, 12], thrown)];
  if (!isTurn) [hand, glove] = thrown > 0 ? [mix([25, -12], [-18, 3], thrown), mix([-21, 4], [-10, 12], thrown)] : [mix([-4, 9], [25, -12], turn), mix([3, 9], [-21, 4], turn)];
  if (isSecond) [hand, glove] = thrown > 0 ? [mix([28, -13], [2, 2], thrown), [-17, 6]] : [mix([-4, 9], [28, -13], turn), mix([3, 9], [-17, 6], turn)];
  const back = isSecond && turn > 0.4;
  const lifted = -Math.sin(step * Math.PI) * 6;
  const feet = isSecond ? [[-8 - 5 * step, -5 * step + lifted], [8 + 4 * step, 2 * step]] : isTurn ? [[-8 - 3 * step, 0], [8 + 17 * step, lifted + 2 * step]] : [[-8 - 15 * step, lifted + 2 * step], [8 + 3 * step, 0]];
  const near = movingPen({ ...img, rival: teamStyle(enemyTeam) });
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    pen.shadow(x, GROUND - 1, 34);
    blit(`foot_left_${look}`, x + feet[0][0], GROUND + feet[0][1]);
    blit(`foot_right_${look}`, x + feet[1][0], GROUND + feet[1][1]);
    const drawHand = () => {
      if (isUp && thrown === 0) drawBall(pen, [x + hand[0] - 2, neck + hand[1] - 7], 3);
      blit(`hand_left_${look}`, x + hand[0], neck + hand[1]);
    };
    const drawGlove = () => blit(gloveOf(look), x + glove[0], neck + glove[1]);
    if (back) { drawHand(); drawGlove(); }
    if (back) { // 二塁へは、うしろへ向き直る
      shrunk(near, partName('near_core_back_square', look), x, neck, NEAR);
      shrunk(near, pitcherPart('head_back', look, rivalLook), x, neck, NEAR);
    } else {
      blit(partName(isUp && isTurn ? 'core_front' : 'core_side', look), x, neck);
      blit(batterHead(look, isUp ? 'kiai' : 'base', isUp && !isTurn, rivalFace), x + Math.round((isTurn ? 3 : -3) * turn), neck);
    }
    if (!back) { drawGlove(); drawHand(); }
  });
  if (thrown > 0) {
    const side = isTurn ? 1 : -1;
    const q = between(ms, T.release + 20, T.end - 20);
    if (q < 1) drawBall(pen, isSecond ? mix([x + 20, neck - 18], [x + 4, 58], q) : mix([x + 24 * side, neck - 6], [x + 104 * side, neck + 8], q), isSecond ? Math.round(4 - 2 * q) : 4, isSecond ? [2, 7] : [-7 * side, -1]);
  }
  return img;
}

// 頭から滑りこんだ走者。体を低く寝かせ、手を塁の角へ伸ばす
function drawDiver(pen, blit, { look, face, rivalFace, x }, dive) {
  const y = GROUND;
  const air = Math.sin(Math.min(1, dive) * Math.PI) * 7;
  pen.shadow(Math.round(x - 6), y - 1, 44);
  blit(`foot_left_${look}`, x - 36, y - 3 - air * 0.4);
  blit(`foot_right_${look}`, x - 30, y - air * 0.4);
  blit(partName('core_side', look), x - 16, y - 17 - air, 0.7, y - 2);
  blit(batterHead(look, face, false, rivalFace), x + 6, y - 9 - air, 0, 0);
  blit(`hand_left_${look}`, x + 16, y - 1 - air);
  blit(`hand_right_${look}`, x + 29, y - 4 - air);
}

// 塁を、投手の側から見る。走者は左から戻る。kind は out・safe・wild
function composeBase({ kind, runnerLook, coverLook, runnerFace, coverFace, isCoverLeft = false, enemyTeam }, ms, W) {
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { dirt, dirtEdge } = drawField(img, pen, W, enemyTeam);
  pen.rect(0, 152, W, 153, dirtEdge);
  pen.rect(0, 153, W, img.h, dirt);
  const mid = Math.round(W / 2);
  const bag = mid + 26;
  const isWild = kind === 'wild';
  const called = ms >= B.call && !isWild;
  const isOut = kind === 'out';
  drawUmpire(pen, mid - 30, 0, called ? { call: isOut ? 'out' : 'safe', sinceMs: Math.min(300, ms - B.call) } : null, true);
  drawBag(pen, bag, 172);
  const cross = ease(between(ms, B.react, B.cross));
  const run = between(ms, B.react, B.dive);
  const dive = between(ms, B.dive, isOut ? B.touch + 40 : B.catch + 40); // 刺されるときは、少し遅れる
  const reach = isOut ? 40 : 34;
  const x = mid - 46 + 16 * ease(run) + (bag - reach + 6 - (mid - 30)) * (1 - (1 - dive) ** 2);
  const jump = isWild ? Math.sin(between(ms, B.catch - 180, B.catch + 260) * Math.PI) * 20 : 0;
  const tag = isWild ? 0 : ease(between(ms, B.catch, B.touch));
  const rise = isWild ? ease(between(ms, B.catch + 260, B.catch + 460)) : 0;
  const away = isWild ? between(ms, B.catch + 460, PICKOFF_MS - T.end - 350) : 0;
  const coverX = bag + 22;
  const coverNeck = GROUND - 12 - 27 - jump + 8 * tag;
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    // 受ける野手。塁の奥に立ち、捕ってすぐ、走者の手の前へグラブを落とす
    pen.shadow(coverX, GROUND - 13, 28);
    blit(`foot_left_${coverLook}`, coverX - 11, GROUND - 13 - jump);
    blit(`foot_right_${coverLook}`, coverX + 9, GROUND - 13 - jump);
    const twist = isCoverLeft ? 0 : tag; // 右投げの人は左手のグラブを、体の前を横切って走者へ伸ばすので、上半身がかたむく
    blit(partName('core_front', coverLook), coverX - 3 * twist, coverNeck, -0.3 * twist, GROUND - 18);
    const upset = isWild && ms > B.catch;
    blit(batterHead(coverLook, upset ? 'shock' : called && isOut ? 'kiai' : 'base', false, coverFace), coverX - 6 * twist, coverNeck);
    const cheerUp = called && isOut ? 34 : 0;
    const bare = isCoverLeft ? 'right' : 'left'; // グラブをはめない手
    if (isCoverLeft || cheerUp || !twist) blit(`hand_${bare}_${coverLook}`, coverX + REST[bare][0] - (isCoverLeft ? 0 : 6 * twist), coverNeck + REST[bare][1] - cheerUp);
    const isRunningOn = rise > 0;
    if (ms < B.dive) { // 次の塁側の足を交差させて、向きを変える
      const ground = GROUND;
      const swing = Math.cos(ms / 48);
      const neck = ground - 21;
      pen.shadow(Math.round(x), ground - 1, 30);
      const isTurning = ms >= B.react;
      const right = isTurning ? mix([-14, 0], [13, 1], cross) : [-14, 0];
      blit(`foot_right_${runnerLook}`, x + (isTurning ? 8 - 14 * cross + (cross === 1 ? 6 * swing : 0) : 14), ground);
      blit(partName('core_front', runnerLook), x + 4 * cross, neck, -0.22 * cross, ground - 6);
      blit(`foot_right_${runnerLook}`, x + right[0], ground + right[1] - Math.sin(cross * Math.PI) * 4);
      blit(batterHead(runnerLook, isTurning ? 'shock' : 'base', false, runnerFace), x + 8 * cross, neck);
      blit(`hand_left_${runnerLook}`, x - 15 + 10 * cross, neck + 13);
      blit(`hand_right_${runnerLook}`, x + 15 + 6 * cross, neck + 13 - 8 * cross);
    } else if (isRunningOn) { // 球が逸れて、起き上がって次の塁へ
      const rx = x + 10 - 150 * away ** 1.5;
      const neck = GROUND - 14 - 9 * rise;
      const swing = Math.cos(ms / 50);
      pen.shadow(Math.round(rx), GROUND - 1, 30);
      blit(`foot_left_${runnerLook}`, rx - 2 + 15 * swing, GROUND - Math.max(0, swing) * 3);
      blit(partName('core_side', runnerLook), rx - 3, neck, 0.2, GROUND - 6);
      blit(`foot_left_${runnerLook}`, rx - 2 - 15 * swing, GROUND);
      blit(batterHead(runnerLook, 'kiai', true, runnerFace), rx - 8, neck);
      blit(`hand_left_${runnerLook}`, rx - 4 - 13 * swing, neck + 8);
    } else drawDiver(pen, blit, { look: runnerLook, face: called ? (isOut ? 'shock' : 'smirk') : 'kiai', rivalFace: runnerFace, x }, dive);
    const open = isWild && ms > B.catch - 180 ? [isCoverLeft ? -14 : 14, -26] : isCoverLeft ? [-17, 12] : mix([15, 12], [-4, 10], between(ms, 260, B.catch - 60)); // 球に合わせて、体の前へ出す
    const glove = mix(open, [-26 + (isOut ? 0 : 3), 24], tag); // 上から、かぶせるように触れる
    blit(gloveOf(coverLook), coverX + glove[0], coverNeck + glove[1]);
  });
  // 土けむり
  if (ms > B.dive) for (let i = 0; i < 8; i++) {
    const age = (ms - B.dive - 90 - i * 32) / 700;
    if (age > 0 && age < 1) pen.ellipse(Math.round(x - 26 - i * 5 - age * 14), Math.round(GROUND - 2 - age * (8 + (i % 3) * 6)), Math.max(1, Math.round((4 + (i % 3)) * (1 - age))), Math.max(1, Math.round(3 * (1 - age))), DUST);
  }
  // 牽制球は、手前から来る。逸れた球は、野手の頭の上を抜ける
  const goal = isWild ? [coverX + 26, 70] : [coverX + (isCoverLeft ? -17 : -4), coverNeck + (isCoverLeft ? 12 : 10)];
  const q = between(ms, 200, isWild ? B.catch + 120 : B.catch);
  if (q > 0 && q < 1) drawBall(pen, mix([mid - 56, 214], goal, q), Math.round(6 - 3 * q), [-6, 6]);
  const still = !isWild && ms >= B.touch && ms < B.call;
  if (still || (called && ms < B.call + 90)) {
    const [cx, cy] = [bag - 4, 168];
    for (let y = 0; y < img.h; y++) for (let px = 0, i = y * W * 4; px < W; px++, i += 4) {
      const share = called ? 0.7 : Math.min(0.6, Math.max(0, Math.hypot(px - cx, y - cy) / 120 - 0.2));
      for (let k = 0; k < 3; k++) img.data[i + k] += ((called ? 255 : 10) - img.data[i + k]) * share;
    }
    if (still) for (let i = 0; i < 8; i++) for (let r = 7; r < 15; r++) pen.rect(cx + Math.cos(i * 0.785) * r, cy + Math.sin(i * 0.785) * r, cx + 1.5 + Math.cos(i * 0.785) * r, cy + 1.5 + Math.sin(i * 0.785) * r, [255, 236, 150]);
  }
  return img;
}

// scene は { kind, base, isLeft, isOwnBatting, pitcherLook, runnerLook, coverLook, pitcherFace, runnerFace, coverFace, isCoverLeft（左投げの野手）, enemyTeam }。look が null なら敵
export function composePickoff(scene, ms, W = VIEW_W) {
  const { base, isLeft, enemyTeam } = scene;
  const crop = (img) => cut(img, Math.round((W - ZOOM.w) / 2), VIEW_H - ZOOM.h);
  if (ms >= T.end) return composeBase({ ...scene, runnerLook: scene.runnerLook ?? 'rival', coverLook: scene.coverLook ?? 'rival' }, ms - T.end, W);
  const isTurn = isLeft === (base === 2); // 背中側の塁へ回るか
  const image = composeThrow({ look: scene.pitcherLook ?? 'rival', rivalFace: scene.pitcherFace, rivalLook: scene.pitcherArt, enemyTeam, isTurn, isSecond: base === 1 }, ms, W);
  return crop(isLeft ? mirror(image) : image); // 左投手の一塁への牽制は、右投手の三塁への牽制と、左右が逆なだけで同じ形になる
}

export function pickoffWords({ kind, base, runner, pitcher, isOwnBatting, runs = 0 }) {
  const place = BASES[base];
  return {
    out: { paper: { title: '牽制死', gloss: '牽制でアウト', detail: pitcher }, line: isOwnBatting ? `${runner}、${place}で刺された！` : `${runner}を、${place}で刺した！` },
    caught: { paper: null, line: '' },
    safe: { paper: null, line: `${runner}、間一髪で${place}へ戻った` },
    wild: { paper: { title: '悪送球', gloss: '牽制が逸れた', detail: pitcher }, line: runs ? '走者が進み、1点が入った！' : '走者が次の塁へ！' },
  }[kind];
}

// 試合の絵の上に重ねて見せる。押すか、時間が来たら onEnd
export function showPickoff(stage, scene, onEnd) {
  const doc = stage.ownerDocument;
  const { paper, line } = pickoffWords(scene);
  const layer = doc.createElement('div');
  layer.className = `ch-layer lb-layer pk-layer is-${scene.kind !== 'safe' && (scene.kind === 'out') === scene.isOwnBatting ? 'bad' : 'good'}`;
  layer.innerHTML = '<canvas></canvas><span class="fx-layer fx-change"></span><b></b>';
  const papers = layer.querySelector('.fx-layer');
  if (paper) papers.append(createCallPaper(doc, paper));
  papers.style.setProperty('--fx-wait', `${CALL_MS + 60}ms`);
  layer.style.setProperty('--mw-wait', `${CALL_MS + 160}ms`);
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
    if (ms >= (scene.kind === 'caught' ? T.end : PICKOFF_MS)) return void finish(); // 挟まれたときは、続きを rundown_view.js が見せる
    const image = composePickoff(scene, ms);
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
