// 挟殺の場面と、手を選ぶボタン。元の塁は画面の右、次の塁は左。投げるたびに、追う人と待つ人が入れかわる。決まりは rundown.js
import { parkOf } from './ballparks.js';
import { createCallPaper } from './call_paper.js';
import { batterHead, composePark, partName, penOf } from './duel_view.js';
import { drawBag } from './home_play.js';
import { composePickoff } from './pickoff_view.js';
import { drawUmpire } from './plate_gear.js';
import { CHOICES, playTurn, readTurn, SIGNS } from './rundown.js';
import { teamStyle } from './team_colors.js';

const W = 230;
const H = 154; // 下から見せる高さ
const INK = [58, 24, 18];
const DUST = [226, 204, 164];
const GROUND = 176;
const NECK = 23; // 腰を落として走る
const MIDDLE = 116;
const GAPS = [62, 48]; // 手番ごとの、追う人との間合い
const POST = 88; // 待つ人までの間合い
export const TIMES = { intro: 900, turn: 1150, back: 1900, end: 1700 };
const ACT = { decide: 330, meet: 700 }; // 動きが分かれる時刻・勝負が決まる時刻
const PICKOFF_BASE_MS = 1120 + 430; // 牽制の場面の、頭から戻るところ

const clamp01 = (q) => Math.min(1, Math.max(0, q));
const ease = (q) => q * q * (3 - 2 * q);
const between = (ms, from, to) => clamp01((ms - from) / (to - from));
const mix = (a, b, q) => a.map((one, i) => one + (b[i] - one) * q);
const gloveOf = (look) => `near_glove_${look === 'rival' ? 'rival' : 'own'}`;

function drawBall(pen, x, y, size = 3) {
  pen.ellipse(Math.round(x), Math.round(y), size + 1, size + 1, INK);
  pen.ellipse(Math.round(x), Math.round(y), size, size, [255, 255, 250]);
}

// dir は向き（1 は右、-1 は左）。speed は足の動きの大きさ、low は切り返す前に腰を落とす分
function drawRunner(pen, blit, { look = 'rival', rivalFace }, { x, dir, speed, low = 0, face, ms }) {
  const swing = Math.cos(ms / 52) * speed;
  const neck = Math.round(GROUND - NECK + 6 * low);
  const lean = dir * (0.18 * speed + 0.1 * low);
  pen.shadow(Math.round(x), GROUND - 1, 30);
  const foot = dir > 0 ? 'right' : 'left';
  blit(`foot_${foot}_${look}`, x - 4 + 15 * swing - 7 * low, GROUND - Math.max(0, swing) * 4);
  blit(`hand_${dir > 0 ? 'left' : 'right'}_${look}`, x - dir * 4 - 14 * swing, neck + 10);
  blit(partName(dir > 0 ? 'core_front' : 'core_side', look), x, neck, -lean, GROUND - 6);
  blit(`foot_${foot}_${look}`, x + 4 - 15 * swing + 7 * low, GROUND - Math.max(0, -swing) * 4);
  blit(batterHead(look, face, dir < 0 && (face === 'base' || face === 'kiai'), rivalFace), x + dir * (5 * speed + 3 * low), neck);
  blit(`hand_${dir > 0 ? 'right' : 'left'}_${look}`, x + dir * 6 + 14 * swing, neck + 10);
}

// 守る人。arm は投げる手、glove はグラブの場所（首の付け根から）。はめる手は利き手の逆
function drawFielder(pen, blit, { look = 'rival', rivalFace }, { x, y = 0, dir, speed, arm, glove, hasBall, face, ms }) {
  const swing = Math.cos(ms / 50 + 1) * speed;
  const ground = GROUND + y;
  const neck = Math.round(ground - NECK - 3);
  pen.shadow(Math.round(x), ground - 1, 30);
  const foot = dir > 0 ? 'right' : 'left';
  blit(`foot_${foot}_${look}`, x - 6 + 14 * swing, ground - Math.max(0, swing) * 4);
  blit(`foot_${foot}_${look}`, x + 6 - 14 * swing, ground - Math.max(0, -swing) * 4);
  const drawArm = () => {
    if (hasBall) drawBall(pen, x + arm[0] + (arm[1] < 0 ? Math.sign(arm[0]) * 2 : 0), neck + arm[1] - 8, 4);
    blit(`hand_left_${look}`, x + arm[0], neck + arm[1]);
  };
  if (arm[1] < 0) drawArm();
  blit(partName(dir > 0 ? 'core_front' : 'core_side', look), x, neck, -dir * 0.12 * speed, ground - 6);
  blit(batterHead(look, face, dir < 0 && (face === 'base' || face === 'kiai'), rivalFace), x + dir * 3 * speed, neck);
  if (arm[1] >= 0) drawArm();
  blit(gloveOf(look), x + glove[0], neck + glove[1]);
  return { arm: [x + arm[0], neck + arm[1] - 7], glove: [x + glove[0], neck + glove[1]] };
}

const handOf = (who) => (who.isLeft ? 1 : -1); // 投げる手の、画面での側

// view は { side（追う人のいる側。-1 は左）, turn, phase, seen（見えている気配の手）, play（1手の結果） }
function composeChase(scene, view, ms) {
  const { cast, enemyTeam } = scene;
  const { side, turn, phase, seen, play } = view;
  const img = composePark(W, enemyTeam);
  const pen = { ...penOf(img) };
  const { grass, dirt, dirtEdge } = parkOf(enemyTeam).duel;
  for (let y = 90; y < img.h; y++) pen.rect(0, y, W, y + 1, grass[Math.floor((y - 90) / 9) % 2]);
  pen.rect(0, 152, W, 153, dirtEdge);
  pen.rect(0, 153, W, img.h, dirt);
  drawBag(pen, 12, 172);
  drawBag(pen, 218, 172);
  const [chaser, receiver] = side < 0 ? [cast.chaser, cast.receiver] : [cast.receiver, cast.chaser];
  const isTurn = phase === 'turn';
  const isOut = isTurn && play.result === 'out';
  const isWild = isTurn && play.result === 'wild';
  const isThrown = isTurn && play.defense === 'throw';
  const isCut = isTurn && play.runner === 'cut';
  const clock = isOut && ms > ACT.meet ? ACT.meet : ms;
  const act = isTurn ? ease(between(clock, ACT.decide, ACT.meet)) : 0;
  const early = isTurn ? between(clock, 0, ACT.decide) : 0;
  const sway = isTurn ? 0 : Math.sin(ms / 420) * 6;
  const gap = GAPS[Math.min(turn, GAPS.length - 1)];
  const away = -side; // 走者が、追う人から逃げる向き
  // 走者。粘るならそのまま逃げ、切り返すなら、追う人のわきへ向かう
  let runX = MIDDLE + sway + away * (8 * early + act * (isCut ? (isThrown ? -26 : -14) : isThrown && isOut ? POST - 34 : 22));
  if (isWild) runX = MIDDLE + 8 * away + -1 * (MIDDLE + 60) * ease(between(ms, ACT.decide, TIMES.turn + 250));
  const chaseSpeed = isTurn && play.defense === 'chase' ? 1 : seen === 'throw' ? 0.15 : 0.75;
  let chaseX = MIDDLE + side * gap + sway * 1.2;
  if (isTurn && !isThrown) chaseX = mix([chaseX], [isOut ? runX + side * 25 : MIDDLE + away * 22 + side * (gap - 14)], Math.max(early * 0.4, act))[0];
  if (isThrown) chaseX += side * 26 * act; // 投げたら、走路の外へ抜ける
  const postX = MIDDLE + away * POST;
  const cocked = isTurn ? isThrown && clock < ACT.decide + 40 : seen === 'throw';
  const flown = isThrown ? between(clock, ACT.decide + 40, ACT.meet - (isOut ? 90 : 20)) : 0;
  const tag = isOut ? ease(between(clock, ACT.meet - 130, ACT.meet)) : 0;
  const isCrouched = isTurn ? isCut && clock < ACT.decide : seen === 'cut';
  const runDir = isWild ? -1 : isTurn && isCut && clock >= ACT.decide ? side : away;
  const called = isOut && ms > ACT.meet + 150;
  drawUmpire(pen, MIDDLE + side * 46, 0, called ? { call: 'out', sinceMs: Math.min(300, ms - ACT.meet - 150) } : null, true);
  const spots = {};
  pen.dyed(teamStyle(enemyTeam), (blit) => {
    // 待つ人。走路から半歩ずれて立ち、両手を挙げて呼ぶ
    const post = handOf(receiver);
    const reach = [runX - postX + away * -6, 12];
    const call = Math.sin(ms / 130) * 3;
    const waitGlove = isWild ? [-post * 18, -40] : mix([-post * 20, -20 + call], [-post * 12, 2], between(flown, 0.5, 1));
    spots.post = drawFielder(pen, blit, receiver, {
      x: postX, y: -9, dir: -away, speed: isWild && flown >= 1 ? 0 : 0.15, ms, hasBall: false, face: isWild && flown > 0.7 ? 'shock' : 'kiai',
      arm: isThrown && flown > 0.4 ? [post * 17, 12] : [post * 20, -20 - call], glove: isThrown ? mix(waitGlove, reach, tag) : waitGlove,
    });
    const throwHand = handOf(chaser);
    const ear = [throwHand * 31, cocked ? -20 : -12];
    const isBallOut = isThrown && clock >= ACT.decide + 40;
    const front = () => {
      spots.chase = drawFielder(pen, blit, chaser, {
        x: chaseX, y: isBallOut ? -16 * act : 0, dir: isThrown && act > 0.3 ? side : away, speed: isBallOut ? 0.7 : chaseSpeed * (cocked ? 0.2 : 1), ms, hasBall: !isBallOut, face: isWild && flown > 0.8 ? 'shock' : 'kiai',
        arm: isBallOut ? mix(ear, [away * 20, 4], between(clock, ACT.decide + 40, ACT.decide + 160)) : isOut && !isThrown ? mix(ear, [runX - chaseX - away * 8, 6], tag) : ear, glove: [-throwHand * 17, 9],
      });
    };
    if (isBallOut) front();
    drawRunner(pen, blit, cast.runner, { x: runX, dir: runDir, speed: isCrouched ? 0.1 : isOut && clock >= ACT.meet ? 0.3 : isTurn ? 1 : 0.55, low: isCrouched ? 1 : 0, ms: clock, face: isOut && clock >= ACT.meet ? 'shock' : isTurn && ms > ACT.meet && play.result !== 'out' ? 'smirk' : 'kiai' });
    if (!isBallOut) front();
  });
  if (flown > 0 && (flown < 1 || isWild)) {
    const goal = isWild ? [postX + away * 30, 64] : spots.post.glove;
    const from = [MIDDLE + side * gap + away * 14, GROUND - NECK - 14];
    const [bx, by] = mix(from, goal, isWild ? between(ms, ACT.decide + 40, ACT.meet + 60) : flown);
    if (!isWild || ms < ACT.meet + 60) drawBall(pen, bx, by - Math.sin(flown * Math.PI) * 12, 4);
  }
  // 切り返したときの土けむり
  if (isCut && !isWild) for (let i = 0; i < 6; i++) {
    const age = (clock - ACT.decide - i * 34) / 480;
    if (age > 0 && age < 1) pen.ellipse(Math.round(MIDDLE + away * (14 + i * 4 + age * 12)), Math.round(GROUND - 2 - age * (6 + (i % 3) * 5)), Math.max(1, Math.round(4 * (1 - age))), Math.max(1, Math.round(3 * (1 - age))), DUST);
  }
  if (isOut && ms >= ACT.meet && ms < ACT.meet + 150) {
    const [sx, sy] = isThrown ? spots.post.glove : [runX + side * 10, GROUND - NECK + 2];
    for (let y = 0; y < img.h; y++) for (let px = 0, i = y * W * 4; px < W; px++, i += 4) {
      const share = Math.min(0.62, Math.max(0, Math.hypot(px - sx, y - sy) / 110 - 0.2));
      for (let k = 0; k < 3; k++) img.data[i + k] += (10 - img.data[i + k]) * share;
    }
    for (let i = 0; i < 8; i++) for (let r = 8; r < 17; r++) pen.rect(sx + Math.cos(i * 0.785) * r, sy + Math.sin(i * 0.785) * r, sx + 1.5 + Math.cos(i * 0.785) * r, sy + 1.5 + Math.sin(i * 0.785) * r, [255, 236, 150]);
  }
  return img;
}

// scene は { from, runner, isOwnBatting, cast（chaser・receiver・runner の { look, rivalFace, isLeft }）, enemyTeam }
export function composeRundown(scene, view, ms) {
  const { cast } = scene;
  const image = view.phase === 'back' // 元の塁へ、頭から戻る（牽制の場面と同じ）
    ? composePickoff({ kind: 'safe', base: scene.from, isLeft: false, isOwnBatting: scene.isOwnBatting, runnerLook: cast.runner.look, runnerFace: cast.runner.rivalFace, coverLook: cast.receiver.look, coverFace: cast.receiver.rivalFace, isCoverLeft: cast.receiver.isLeft, enemyTeam: scene.enemyTeam }, PICKOFF_BASE_MS + ms, W)
    : composeChase(scene, view, ms);
  const top = image.h - H;
  return { w: W, h: H, data: image.data.slice(top * W * 4) };
}

const BASES = ['一塁', '二塁', '三塁', '本塁'];
export function rundownWords({ from, runner, isOwnBatting }, result) {
  return {
    out: { paper: { title: '挟殺', gloss: '挟んでアウト', detail: runner }, line: isOwnBatting ? `${runner}、挟まれて刺された……` : `${runner}を、挟んで刺した！` },
    back: { paper: { title: '帰塁', gloss: '逃げ切った', detail: runner }, line: `${runner}、粘って${BASES[from]}へ戻った！` },
    wild: { paper: { title: '悪送球', gloss: '送球が逸れた', detail: runner }, line: `${runner}、${BASES[from + 1]}へ！` },
  }[result];
}

const isGoodFor = (isOwnBatting, result) => (result === 'out') !== isOwnBatting;

// 試合の絵の上に重ね、手を選ばせながら進める。終わったら onEnd({ result, scored })。返り値は { close, finish, pick }
export function showRundown(stage, scene, { outs, hasThird }, { onSound, onEnd }) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'ch-layer rd-layer';
  layer.innerHTML = '<canvas></canvas><p class="rd-sign"><b></b><span></span></p><span class="fx-layer fx-change"></span><strong class="rd-line"></strong><div class="rd-pick"></div><p class="rd-tip">気配を見て選べ。ただし、4回に1回は見せかけだ</p>';
  const [canvas, sign, papers, line, picks] = ['canvas', '.rd-sign', '.fx-layer', '.rd-line', '.rd-pick'].map((name) => layer.querySelector(name));
  const context = canvas.getContext('2d');
  const choices = CHOICES[scene.isOwnBatting ? 'offense' : 'defense'];
  let rundown = { ...scene.rundown };
  let view = { phase: 'intro', side: -1, turn: 0, seen: null, play: null };
  let startMs = performance.now();
  let frameId = null;
  let end = null;
  const go = (next) => {
    view = { ...view, ...next };
    startMs = performance.now();
  };
  const say = (title, note = '') => {
    sign.querySelector('b').textContent = title;
    sign.querySelector('span').textContent = note;
  };
  const ask = () => {
    const read = readTurn(rundown);
    say(read.sign, read.hint);
    picks.replaceChildren(...choices.map(({ id, name, note }) => {
      const button = doc.createElement('button');
      Object.assign(button, { type: 'button', textContent: name });
      button.dataset.action = 'rundown-pick';
      const small = doc.createElement('small');
      small.textContent = note;
      button.append(small);
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        pick(id);
      });
      return button;
    }));
    go({ phase: 'ask', turn: rundown.turn, seen: Object.keys(SIGNS).find((key) => SIGNS[key] === read.sign), play: null });
    onSound('heart', 0.7);
  };
  function pick(id) {
    if (view.phase !== 'ask') return;
    const play = playTurn(rundown, id, { outs, hasThird });
    rundown = { ...rundown, turn: rundown.turn + 1, scored: rundown.scored || play.isScored };
    picks.replaceChildren();
    say(...(scene.isOwnBatting ? [play.runner === 'cut' ? '切り返した！' : '粘る！', play.defense === 'throw' ? '敵は投げた！' : '敵は追ってきた！'] : [play.defense === 'throw' ? '投げた！' : '追う！', play.runner === 'cut' ? '走者は切り返した！' : '走者は逃げる！']));
    onSound('dash', 0.7);
    go({ phase: 'turn', play });
    setTimeout(() => layer.isConnected && onSound(play.result === 'out' ? 'mitt' : play.defense === 'throw' && play.result !== 'wild' ? 'mitt' : 'dash', play.result === 'out' ? 1 : 0.6), ACT.meet - 40);
  }
  const settle = (result) => {
    end = { result, scored: rundown.scored };
    const { paper, line: text } = rundownWords(scene, result);
    // 紙は、勝負のついた所と反対の側に出す
    const isRight = result === 'back' || (view.play.defense === 'throw' ? view.side < 0 : view.side > 0);
    layer.classList.add(isGoodFor(scene.isOwnBatting, result) ? 'is-good' : 'is-bad', isRight ? 'is-paper-left' : 'is-paper-right');
    say('');
    papers.append(createCallPaper(doc, paper));
    line.textContent = `${text}${rundown.scored ? '　その間に、三塁走者が生還！' : ''}`;
    onSound(result === 'out' ? 'outcall' : 'strikeout', 0.7);
    onSound(isGoodFor(scene.isOwnBatting, result) ? 'cheer' : 'groan', 0.7);
  };
  const close = () => {
    cancelAnimationFrame(frameId);
    layer.remove();
  };
  const next = (ms) => {
    if (view.phase === 'intro' && ms >= TIMES.intro) ask();
    else if (view.phase === 'turn') {
      const { result, defense } = view.play;
      if (result === 'on' && ms >= TIMES.turn) {
        if (defense === 'throw') view = { ...view, side: -view.side }; // 受けた人が、今度は追う
        ask();
      } else if (result === 'back' && ms >= TIMES.turn) {
        go({ phase: 'back' });
      } else if (['out', 'wild'].includes(result)) {
        if (!end && ms >= ACT.meet + 200) settle(result);
        if (ms >= TIMES.turn + TIMES.end) return true;
      }
    } else if (view.phase === 'back') {
      if (!end && ms >= 900) settle('back');
      if (ms >= 900 + TIMES.end) return true;
    }
    return false;
  };
  const done = () => {
    close();
    onEnd(end);
  };
  const tick = () => {
    const ms = performance.now() - startMs;
    if (next(ms)) return void done();
    const image = composeRundown(scene, view, view.phase === 'back' ? Math.min(performance.now() - startMs, TIMES.back) : performance.now() - startMs);
    if (canvas.width !== image.w) Object.assign(canvas, { width: image.w, height: image.h });
    context.putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
    frameId = requestAnimationFrame(tick);
  };
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    if (end) done(); // 結果を見たあとは、押せば進む
  });
  say('挟まれた！', scene.isOwnBatting ? `${scene.runner}を、逃がせ！` : `${scene.runner}を、刺せ！`);
  stage.append(layer);
  layer.scrollIntoView?.({ block: 'nearest' });
  tick();
  return { close, finish: () => (end ? done() : null), pick: (i) => choices[i] && pick(choices[i].id) };
}
