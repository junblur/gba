// 自操作式の画面。打つ：飛んでくる球に合わせて押す。投げる：球を選び、動くしるしを止める。
// 押した結果（腕前）だけを onDone で返し、打席の計算と、そのあとの映像は、作戦式と同じものを使う
import { swingForm } from './batting_form.js';
import { getControl } from './control_switch.js';
import { idlePose, MITT_SPOTS, pitchPose, playPose, TIMING } from './duel_motion.js';
import { gaugeZones, isRead, qualityOf, swingWide, touchOf } from './manual_rules.js';
import { looksOf, paintDuel } from './match_scene.js';
import { bendOf, pitchTypeOf } from './pitch_types.js';

const START_MS = -900; // 作戦を選んでから、投手が動き始めるまでの間。構えて待つ
const FLIGHT = { ms: 640, kmh: 145, rate: 1.25 }; // 指で間に合うように、作戦式の映像より、球をゆっくり飛ばす
const READY_MS = 1360; // 振り始める直前の姿勢
export const SWING_LEAD_MS = TIMING.contact - READY_MS; // 押してから、バットが球の所へ来るまで
const EARLY_MS = 60; // 手を離れるこれより前に押しても、まだ振らない
const LOST_MS = 300; // これより長く止まったら（ほかのアプリを見ていたなど）、時計を止めていたことにする
const RING = { size: 9, spread: 50, nowMs: 45 };
const BALL_SEEN = 0.4; // 外れる球は、ここまで飛んだら見分けられる（ミットが動き終わり、輪が青くなる）
const BALL_SPOT = 0;
const GAUGE_MS = 270;
const MAX_BALLS = 6;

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
    if (lastMs !== null && now - lastMs > LOST_MS) startMs += now - lastMs;
    lastMs = now;
    frameId = requestAnimationFrame(tick);
    draw(now - startMs);
  });
  return { stop: () => cancelAnimationFrame(frameId), now: () => (startMs === null ? 0 : performance.now() - startMs) };
}

// 打つ。pitch は来る球、isBall は外れた球か。onDone({ touch, isBall, gapMs })
export function startSwing({ root, ids, tacticId, meet, preview: { pitch, control }, isBall, onDone }) {
  const flightMs = flightOf(pitch.kmh);
  const arriveMs = arrivalOf(flightMs);
  const bend = bendOf(pitch);
  if (bend && ids.forms.pitcher.isLeft) bend.x *= -1;
  const looks = looksOf(ids);
  let pressedMs = null;
  setPanel(root, `<p class="mn-guide">球が本塁に来る少し前に<b>「振る！」</b>${getControl().hasRing ? '<br>大きな輪が、小さな輪に重なる時だ' : ''}<br><i class="mn-ballnote">${getControl().hasRing ? '輪が青くなったら' : '捕手のミットが横に動いたら'}、外れる球。振るな！</i></p>`, '振る！');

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
    onDone({ touch: touchOf(gapMs, swingWide({ meet, control }, tacticId), isBall), isBall, gapMs });
  });
  const unlisten = listenPress(root, () => {
    const ms = frames.now();
    if (pressedMs === null && ms + START_MS > TIMING.release - EARLY_MS) pressedMs = ms;
  });
  return { stop };
}

// 投げられる球。レベルの高い順に、直球とあわせて6つまで
export const ballsOf = (pitcher) => [null, ...[...(pitcher?.breakingBalls ?? [])].sort((a, b) => b.lv - a.lv).slice(0, MAX_BALLS - 1).map(({ name }) => name)];

// 投げる。thrown は、これまでに投げた球（古い順）。onDone({ quality, ball, isRepeated })、作戦に戻るなら onCancel
export function startThrow({ root, ids, pitcher, thrown, onDone, onCancel }) {
  const balls = ballsOf(pitcher);
  let ball = balls.find((type) => !isRead(thrown, type)) ?? null;
  const zones = gaugeZones(pitcher?.control ?? 50);
  const looks = looksOf(ids);
  const percent = (share) => `${share * 100}%`;
  const ballButtons = () => balls.map((type, i) => `<button type="button" class="mn-ball" data-ball="${i}" aria-pressed="${type === ball}">${type ? pitchTypeOf(type).name : '直球'}${isRead(thrown, type) ? '<i>読まれる</i>' : ''}</button>`).join('');
  setPanel(root, `
    <div class="mn-balls">${ballButtons()}</div>
    <div class="mn-gauge" aria-hidden="true"><i class="mn-good" style="width:${percent(zones.good)}"></i><i class="mn-perfect" style="width:${percent(zones.perfect)}"></i><i class="mn-mark"></i></div>
    <p class="mn-guide">球を選び、しるしが<b>まんなかの赤</b>に来たら<b>「投げる！」</b> <button type="button" class="mn-back">作戦に戻る</button></p>`, '投げる！');

  const markAt = (ms) => Math.sin(ms / GAUGE_MS);
  const stop = () => { frames.stop(); unlisten(); root.removeEventListener('click', choose, true); };
  const choose = (event) => {
    const button = event.target.closest?.('.mn-ball, .mn-back');
    if (!button) return;
    event.stopPropagation();
    if (button.classList.contains('mn-back')) {
      stop();
      onCancel();
      return;
    }
    ball = balls[Number(button.dataset.ball)];
    root.querySelector('.mn-balls').innerHTML = ballButtons();
  };
  root.addEventListener('click', choose, true);
  const frames = runFrames((ms) => {
    paintDuel(root, { ...idlePose(false, 9000 + ms, ids.forms), ...looks });
    const mark = root.querySelector('.mn-mark');
    if (mark) mark.style.left = `${50 + 50 * markAt(ms)}%`;
  });
  const unlisten = listenPress(root, () => {
    const isRepeated = isRead(thrown, ball);
    stop();
    onDone({ quality: qualityOf(markAt(frames.now()), zones, isRepeated), ball, isRepeated });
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
const QUALITY_WORDS = { perfect: 'ねらいどおりの球！', good: 'まずまずの球', sweet: '甘い球になった…' };
export function skillWord({ touch, isBall, gapMs, quality, isRepeated }) {
  if (quality) return isRepeated ? '同じ球が続いて、読まれた…' : QUALITY_WORDS[quality];
  if (touch === 'take') return isBall ? 'よく見た！' : '見のがした…';
  if (isBall && touch === 'miss') return '外れた球に手を出した…';
  const seconds = (Math.abs(gapMs) / 1000).toFixed(2);
  if (touch === 'core') return '芯でとらえた！';
  return `${seconds}秒 ${gapMs < 0 ? '早い' : '遅い'}`;
}
