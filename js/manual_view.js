// 自操作式の画面。打つ：飛んでくる球に合わせて押す。投げる：球を選び、動くしるしを止める。
// 押した結果（腕前）だけを onDone で返し、打席の計算と、そのあとの映像は、作戦式と同じものを使う
import { swingForm } from './batting_form.js';
import { getControl } from './control_switch.js';
import { AIM_WIDE, aimResult, courseName } from './course.js';
import { idlePose, MITT_SPOTS, pitchPose, playPose, TIMING } from './duel_motion.js';
import { DIVE_AFTER_MS } from './dive_view.js';
import { diveOf, diveWord, gaugeZones, isRead, qualityOf, swingWide, touchOf } from './manual_rules.js';
import { createPlayTimeline, looksOf, paintDuel } from './match_scene.js';
import { fitOfSpot, isSpotRead, spotEdge, spotZone, startSpot } from './pitch_plan.js';
import { bendOf, pitchTypeOf } from './pitch_types.js';

const START_MS = -900; // 作戦を選んでから、投手が動き始めるまでの間。構えて待つ
const FLIGHT = { ms: 640, kmh: 145, rate: 1.25 }; // 指で間に合うように、作戦式の映像より、球をゆっくり飛ばす
const READY_MS = 1360; // 振り始める直前の姿勢
export const SWING_LEAD_MS = TIMING.contact - READY_MS; // 押してから、バットが球の所へ来るまで
const EARLY_MS = 60; // 手を離れるこれより前に押しても、まだ振らない
const LOST_MS = 300; // これより長く止まったら（ほかのアプリを見ていたなど）、時計を止めていたことにする
const LOST_STEP_MS = 100; // そのときも、少しだけは進める。まったく進めないと、とても重い端末で、ずっと終わらなくなる
const RING = { size: 9, spread: 50, nowMs: 45 };
const BALL_SEEN = 0.4; // 外れる球は、ここまで飛んだら見分けられる（ミットが動き終わり、輪が青くなる）
const BALL_SPOT = 0;
const GAUGE_MS = 270;
const MAX_BALLS = 6;
const DIVE_LOOK_MS = 420; // 上から見た映像で、打球の行き先を見せる時間
const DIVE_SLOW_MS = 2000; // きわどい打球が落ちるまで（上の時間と、飛びつく大写し）を、この長さにのばす
const DIVE_RING = 22; // 大写しの小さな輪。守備の上手い人ほど大きい
const DIVE_DEAF_MS = 560; // 画面が変わった直後の、思わず押した分は受け取らない
const DIVE_LATE_MS = 180; // 落ちたあとも、少しのあいだは押せる

const flightOf = (kmh) => FLIGHT.ms * (FLIGHT.kmh / (kmh || FLIGHT.kmh)) ** FLIGHT.rate;

// 画面の時刻 → 姿勢の時刻。手を離れてから本塁までだけを、のばす
export function poseTime(ms, flightMs) {
  const at = ms + START_MS;
  if (at <= TIMING.release) return at;
  return Math.min(TIMING.contact, TIMING.release + ((at - TIMING.release) * (TIMING.contact - TIMING.release)) / flightMs);
}
export const arrivalOf = (flightMs) => TIMING.release - START_MS + flightMs;

// 押すまでは振り始める直前で待ち、押したら振る。swungMs は、押してからの時間（null は、まだ）
export function manualSwing(atMs, swungMs, style) {
  return swingForm(swungMs === null ? Math.min(atMs, READY_MS) : READY_MS + swungMs, style);
}

function setPanel(root, html, button) {
  const deck = root.querySelector('.rm-deck-panel');
  const dock = root.querySelector('.cmd-dock');
  if (deck) deck.innerHTML = html;
  if (dock) dock.innerHTML = `<button type="button" class="tile-btn tile-wide mn-press is-cursor" data-action="manual-press"><span class="tile-char">${button}</span></button>`;
}

// 指が触れた瞬間を受け取る（click は指を離すまで届かず、遅れる）。戻り値は、受け取りをやめる関数
function listenPress(root, onPress) {
  const swallow = (event) => { event.preventDefault(); event.stopPropagation(); };
  const down = (event) => {
    if (!event.target.closest?.('.mn-press, .rm-scene, [data-action="pad-a"]')) return;
    event.preventDefault();
    root.addEventListener('click', swallow, { capture: true, once: true }); // 指を離したときの click で、映像を飛ばさない
    setTimeout(() => root.removeEventListener('click', swallow, { capture: true }), 700);
    onPress();
  };
  const key = (event) => {
    if (event.repeat || ![' ', 'Enter'].includes(event.key) || !event.target.closest?.('.mn-press, body')) return;
    event.preventDefault();
    onPress();
  };
  root.addEventListener('pointerdown', down, true);
  root.addEventListener('keydown', key, true);
  return () => {
    root.removeEventListener('pointerdown', down, true);
    root.removeEventListener('keydown', key, true);
  };
}

// 毎コマ draw を呼ぶ。間があいたら、その分だけ時計を戻す
function runFrames(draw) {
  let startMs = null;
  let lastMs = null;
  let frameId = requestAnimationFrame(function tick(now) {
    startMs ??= now;
    if (lastMs !== null && now - lastMs > LOST_MS) startMs += now - lastMs - LOST_STEP_MS;
    lastMs = now;
    frameId = requestAnimationFrame(tick);
    draw(now - startMs);
  });
  return { stop: () => cancelAnimationFrame(frameId), now: () => (startMs === null ? 0 : performance.now() - startMs) };
}

// 打つ前に、狙う場所を九分割から選ぶ。balls は相手の持ち球。onPick(マスの番号。狙わないなら null)、作戦に戻るなら onCancel
export function startAim({ root, ids, balls, onPick, onCancel }) {
  const looks = looksOf(ids);
  const { isLeft } = ids.forms.batter;
  const names = ['直球', ...balls.map(({ name }) => pitchTypeOf(name).name)];
  setPanel(root, `
    <div class="mn-aim">
      <div class="mn-zone">${Array.from({ length: 9 }, (_, cell) => `<button type="button" data-cell="${cell}" aria-label="${courseName(cell, isLeft)}"></button>`).join('')}</div>
      <div class="mn-aimside">
        <p class="mn-guide"><b>狙う場所</b>を押せ！<br><span>${isLeft ? '←内角　外角→' : '←外角　内角→'}</span><br>持ち球：${names.join('・')}<br><i class="mn-ballnote">直球は高め、落ちる球は低めに来やすい</i></p>
        <button type="button" class="mn-back">作戦に戻る</button>
      </div>
    </div>`, '狙わずに待つ');
  const stop = () => { frames.stop(); root.removeEventListener('click', choose, true); };
  const choose = (event) => {
    const button = event.target.closest?.('.mn-zone button, .mn-back, .mn-press, [data-action="pad-a"], [data-action="pad-b"]');
    if (!button) return;
    event.stopPropagation();
    event.preventDefault();
    stop();
    if (button.matches('.mn-back, [data-action="pad-b"]')) onCancel();
    else onPick(button.dataset.cell === undefined ? null : Number(button.dataset.cell));
  };
  root.addEventListener('click', choose, true);
  const frames = runFrames((ms) => paintDuel(root, { ...idlePose(true, 9000 + ms, ids.forms), ...looks, zone: { aim: null } }));
  return { stop };
}

// 打つ。pitch は来る球、isBall は外れた球か、course は来る場所、aim は狙った場所（null は狙わない、undefined は九分割を使わない）。
// onDone({ touch, isBall, gapMs, course, aimed })
export function startSwing({ root, ids, tacticId, meet, preview: { pitch, control }, isBall, course, aim, onDone }) {
  const hasZone = aim !== undefined;
  const aimed = isBall ? 'none' : aimResult(aim, course);
  const flightMs = flightOf(pitch.kmh);
  const arriveMs = arrivalOf(flightMs);
  const bend = bendOf(pitch);
  if (bend && ids.forms.pitcher.isLeft) bend.x *= -1;
  const looks = looksOf(ids);
  let pressedMs = null;
  setPanel(root, `<p class="mn-guide">${hasZone ? `狙い：<b>${aim === null ? 'なし' : courseName(aim, ids.forms.batter.isLeft)}</b><br>` : ''}球が本塁に来る少し前に<b>「振る！」</b>${getControl().hasRing ? '<br>大きな輪が、小さな輪に重なる時だ' : ''}<br><i class="mn-ballnote">${getControl().hasRing ? '輪が青くなったら' : '捕手のミットが横に動いたら'}、外れる球。振るな！</i></p>`, '振る！');

  const poseAt = (ms) => {
    if (ms + START_MS < 0) return idlePose(true, 9000, ids.forms); // 間
    const at = poseTime(ms, flightMs);
    const flown = Math.max(0, 1 - (arriveMs - ms) / flightMs); // 手を離れてから、どこまで来たか
    const pose = isBall
      ? pitchPose({ call: 'ball', spot: BALL_SPOT }, true, at, null, ids.forms)
      : playPose({ kind: 'single', isOwnBatting: true, runs: 0, forms: ids.forms }, Math.min(at, TIMING.contact - 1));
    if (isBall) {
      const { x, y } = MITT_SPOTS.ball[BALL_SPOT];
      const moved = Math.min(1, flown / BALL_SEEN);
      pose.mitt = { x: x * moved, y: y * moved };
    }
    if (hasZone) pose.zone = { aim };
    if (hasZone && !isBall) pose.course = course;
    if (pose.ball && bend) pose.ball = { ...pose.ball, bend };
    pose.batter = { ...pose.batter, face: 'base', form: manualSwing(at, pressedMs === null ? null : ms - pressedMs, ids.forms.batter) };
    const left = (arriveMs - SWING_LEAD_MS - ms) / flightMs; // 0 になった時が、押す時
    if (getControl().hasRing && pressedMs === null && left < 1 && left > -SWING_LEAD_MS / flightMs) {
      pose.ring = { size: RING.size, outer: RING.size + Math.max(0, left) * RING.spread, color: isBall && flown >= BALL_SEEN ? 'ball' : Math.abs(left * flightMs) < RING.nowMs ? 'now' : 'wait' };
    }
    return pose;
  };
  const stop = () => { frames.stop(); unlisten(); };
  const frames = runFrames((ms) => {
    paintDuel(root, { ...poseAt(ms), ...looks });
    if (ms < arriveMs) return;
    stop();
    const gapMs = pressedMs === null ? null : pressedMs + SWING_LEAD_MS - arriveMs;
    onDone({ touch: touchOf(gapMs, swingWide({ meet, control }, tacticId) * AIM_WIDE[aimed], isBall), isBall, gapMs, aimed, ...(hasZone && { course }) });
  });
  const unlisten = listenPress(root, () => {
    const ms = frames.now();
    if (pressedMs === null && ms + START_MS > TIMING.release - EARLY_MS) pressedMs = ms;
  });
  return { stop };
}

// 投げられる球。レベルの高い順に、直球とあわせて6つまで。教わった特別な球は、レベルが低くても必ず入れる
export function ballsOf(pitcher) {
  const known = [...(pitcher?.breakingBalls ?? [])].sort((a, b) => b.lv - a.lv);
  const isSpecial = ({ name }) => Boolean(pitchTypeOf(name).isSpecial);
  const specials = known.filter(isSpecial);
  const others = known.filter((ball) => !isSpecial(ball)).slice(0, Math.max(0, MAX_BALLS - 1 - specials.length));
  return [null, ...known.filter((ball) => specials.includes(ball) || others.includes(ball)).map(({ name }) => name)];
}

// 投げる。thrown は、これまでに投げた球（古い順）。onDone({ quality, ball, isRepeated })、作戦に戻るなら onCancel
// plan は配球（{ wait, hint, spots }。wait は打者の待ち、spots はこれまでに投げた場所）。使わないなら null
export function startThrow({ root, ids, pitcher, thrown, plan = null, onDone, onCancel }) {
  const balls = ballsOf(pitcher);
  let ball = balls.find((type) => !isRead(thrown, type)) ?? null;
  const sides = { isLeftBatter: ids.forms.batter.isLeft, isLeftPitcher: ids.forms.pitcher.isLeft };
  let cell = plan ? startSpot(plan.spots) : null;
  const zonesNow = () => gaugeZones(pitcher?.control ?? 50, plan ? spotZone(cell) : 1);
  const looks = looksOf(ids);
  const percent = (share) => `${share * 100}%`;
  const ballButtons = () => balls.map((type, i) => `<button type="button" class="mn-ball" data-ball="${i}" aria-pressed="${type === ball}">${type ? pitchTypeOf(type).name : '直球'}${isRead(thrown, type) ? '<i>読まれる</i>' : ''}</button>`).join('');
  const MARKS = { good: '◎', bad: '△', plain: '' }; // 球と場所の相性
  const spotButtons = () => Array.from({ length: 9 }, (_, spot) => `<button type="button" data-cell="${spot}" aria-pressed="${spot === cell}" aria-label="${courseName(spot, sides.isLeftBatter)}">${isSpotRead(plan.spots, spot) ? '<i>読</i>' : MARKS[fitOfSpot(ball, spot, sides)]}</button>`).join('');
  const gaugeZonesHtml = () => {
    const zones = zonesNow();
    return `<i class="mn-good" style="width:${percent(zones.good)}"></i><i class="mn-perfect" style="width:${percent(zones.perfect)}"></i>`;
  };
  const guide = plan
    ? `<div class="mn-aim"><div class="mn-zone is-small">${spotButtons()}</div><div class="mn-aimside"><p class="mn-guide"><b>${plan.hint}</b><br><span>${sides.isLeftBatter ? '←内角　外角→' : '←外角　内角→'}</span><br><i class="mn-ballnote">◎は球に合う所。四隅は難しいが、打たれにくい</i></p><button type="button" class="mn-back">作戦に戻る</button></div></div>`
    : '<p class="mn-guide">球を選び、しるしが<b>まんなかの赤</b>に来たら<b>「投げる！」</b> <button type="button" class="mn-back">作戦に戻る</button></p>';
  setPanel(root, `
    <div class="mn-balls">${ballButtons()}</div>${plan ? guide : ''}
    <div class="mn-gauge" aria-hidden="true"><span class="mn-zones">${gaugeZonesHtml()}</span><i class="mn-mark"></i></div>${plan ? '' : guide}`, '投げる！');

  const markAt = (ms) => Math.sin(ms / GAUGE_MS);
  const stop = () => { frames.stop(); unlisten(); root.removeEventListener('click', choose, true); };
  const choose = (event) => {
    const button = event.target.closest?.('.mn-ball, .mn-back, .mn-zone button');
    if (!button) return;
    event.stopPropagation();
    if (button.classList.contains('mn-back')) {
      stop();
      onCancel();
      return;
    }
    if (button.dataset.cell === undefined) ball = balls[Number(button.dataset.ball)];
    else cell = Number(button.dataset.cell);
    root.querySelector('.mn-balls').innerHTML = ballButtons();
    if (!plan) return;
    root.querySelector('.mn-zone').innerHTML = spotButtons();
    root.querySelector('.mn-zones').innerHTML = gaugeZonesHtml();
  };
  root.addEventListener('click', choose, true);
  const frames = runFrames((ms) => {
    paintDuel(root, { ...idlePose(false, 9000 + ms, ids.forms), ...looks, ...(plan && { zone: { aim: cell } }) });
    const mark = root.querySelector('.mn-mark');
    if (mark) mark.style.left = `${50 + 50 * markAt(ms)}%`;
  });
  const unlisten = listenPress(root, () => {
    const isRepeated = isRead(thrown, ball) || (plan !== null && isSpotRead(plan.spots, cell));
    const quality = qualityOf(markAt(frames.now()), zonesNow(), isRepeated);
    stop();
    onDone({ quality, ball, isRepeated, ...(plan && { spot: cell, course: quality === 'sweet' ? 4 : cell, edge: spotEdge({ ball, cell, wait: plan.wait, sides }) }) }); // 甘い球は、真ん中に入る
  });
  return { stop };
}

// 守る。きわどい打球に、飛びつく。play は飛びついて捕ったことにした打席、wide は守る人の上手さ、cast は守る人の絵（{ look, isLeft }）。onDone('catch'・'stop'・'miss')
export function startDive({ root, ids, play, fromMs, holdMs, wide, who, defense, cast = {}, onSound = () => {}, onDone }) {
  const timeline = createPlayTimeline(play, holdMs);
  const { plan, fieldMs } = timeline;
  const looks = looksOf(ids);
  const slowFromMs = fieldMs - fromMs; // ここから、ゆっくりになる
  const arriveMs = slowFromMs + DIVE_SLOW_MS;
  let pressedMs = null;
  let hasSounded = false;
  let isSlow = false;
  setPanel(root, '<p class="mn-guide">投げた！　さあ、どうだ……</p>', '……'); // きわどい打球とは、飛ぶまで知らせない
  const showGuide = () => {
    setPanel(root, `<p class="mn-guide mn-dive"><b>きわどい打球！</b><br>大きな輪が、グラブの輪に重なる時に<b>「捕れ！」</b><br><i class="mn-ballnote"><span></span>（守備力${defense}）<br>${diveWord(wide)}</i></p>`, '捕れ！');
    const name = root.querySelector('.mn-dive span');
    if (name) name.textContent = who; // 名前は、選手が自由に付けられる
    root.querySelector('.rm-scene')?.scrollIntoView?.({ block: 'nearest' }); // 飛びつく絵が、画面の外に隠れないように
  };
  const stop = () => { frames.stop(); unlisten(); };
  let result = null; // 届いたあとに決まる。大写しで見せてから、onDone に渡す
  let settledMs = 0;
  const settle = (ms) => {
    result = diveOf(pressedMs === null ? null : pressedMs - arriveMs, wide);
    settledMs = ms;
    onSound(...{ catch: ['mitt', 1], stop: ['bunt', 0.6], miss: ['dash', 0.5] }[result]);
  };
  const frames = runFrames((ms) => {
    if (!hasSounded && ms + fromMs >= timeline.contactMs) { hasSounded = true; onSound('hit', 0.95); }
    if (ms < slowFromMs) { paintDuel(root, { ...timeline.poseAt(ms + fromMs), ...looks }); return; }
    if (!isSlow) { isSlow = true; showGuide(); }
    const left = (arriveMs - ms) / DIVE_SLOW_MS; // 0 になった時が、押す時
    if (ms < slowFromMs + DIVE_LOOK_MS) { paintDuel(root, { field: { plan, isOwnBatting: false, ms: plan.diveMs * Math.min(0.995, 1 - left) } }); return; }
    if (!result && ms >= arriveMs + (pressedMs === null ? DIVE_LATE_MS : 0)) settle(ms);
    const size = Math.round(DIVE_RING * Math.sqrt(wide));
    const ring = pressedMs === null && !result ? { size, outer: size + Math.max(0, left) * RING.spread * 1.6, color: Math.abs(arriveMs - ms) < RING.nowMs * wide ? 'now' : 'wait' } : null;
    paintDuel(root, { dive: { ...cast, ms, q: 1 - (arriveMs - ms) / (DIVE_SLOW_MS - DIVE_LOOK_MS), ring, result, sinceMs: ms - settledMs } });
    if (result && ms >= settledMs + DIVE_AFTER_MS) { stop(); onDone(result); }
  });
  const unlisten = listenPress(root, () => {
    const ms = frames.now();
    if (pressedMs === null && ms > slowFromMs + DIVE_DEAF_MS) { pressedMs = ms; onSound('dash', 0.7); }
  });
  return { stop };
}

// 腕前のひとことを、打席の絵の上に出す
export const hideSkillWord = (root) => root.querySelector('.mn-word')?.remove();
export function showSkillWord(root, word) {
  const scene = root.querySelector('.rm-scene');
  hideSkillWord(root);
  scene?.insertAdjacentHTML('beforeend', `<p class="mn-word">${word}</p>`);
}

// 結果の前に出す、ひとこと
const DIVE_WORDS = { catch: '好捕！', stop: 'よく止めた！', miss: 'あと一歩……' };
export const OUTFOXED = '裏をかいた！';
const QUALITY_WORDS = { perfect: 'ねらいどおりの球！', good: 'まずまずの球', sweet: '甘い球になった…' };
export function skillWord({ touch, isBall, gapMs, quality, isRepeated, aimed, dive, edge }) {
  if (dive) return DIVE_WORDS[dive];
  if (quality && isRepeated) return '続けて投げて、読まれた…';
  if (quality && edge && quality !== 'sweet') return edge.isWaited ? '待っていた所だ…！' : quality === 'perfect' ? OUTFOXED : QUALITY_WORDS.good;
  if (quality) return QUALITY_WORDS[quality];
  if (touch === 'take') return isBall ? 'よく見た！' : '見のがした…';
  if (isBall && touch === 'miss') return '外れた球に手を出した…';
  const seconds = (Math.abs(gapMs) / 1000).toFixed(2);
  if (aimed === 'hit' && ['core', 'good'].includes(touch)) return '読みどおり！';
  if (touch === 'core') return '芯でとらえた！';
  if (aimed === 'far' && ['graze', 'miss'].includes(touch)) return '狙いを外された…';
  return `${seconds}秒 ${gapMs < 0 ? '早い' : '遅い'}`;
}
