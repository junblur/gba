// 御前試合の画面で、打席の絵を canvas に出し、時間に合わせて動かす。
// 姿勢は duel_motion.js、絵の組み立ては duel_view.js。
import { idlePose, PITCH_TIMING, pitchPose, playPose, resetPose, TIMING } from './duel_motion.js';
import { composeDuel } from './duel_view.js';
import { afterOf, afterWaitMs } from './after_swing.js';
import { aimOf } from './batted_spots.js';
import { planField } from './fielding.js';
import { cuesOf } from './match_cues.js';
import { composeField } from './fielding_view.js';
import { bendOf, extraFlightMs } from './pitch_types.js';
import { leadMsOf } from './pitching_form.js';
import { upscale } from './pixels.js';
import { heldForms } from './player_forms.js';
import { lookOf } from './player_looks.js';
import { composeHomePlay, HOME_MS } from './home_play.js';
import { composeThrow, THROW_MS } from './skill_show.js';
import { showBaseTag } from './base_ground.js';
import { composeDive } from './dive_view.js';
import { composeDouble, doubleBase, doubleMs } from './dp_view.js';
import { BROKEN_LABEL } from './shift.js';
import { lightNight } from './night_light.js';
import { composeGrand, GRAND_MS } from './grand_view.js';
import { composeJudge, JUDGE_MS } from './festival_view.js';
import { composeFine, fineMs } from './fine_view.js';
import { composeWall, wallMs } from './wall_view.js';
import { blunderMs, BREAK_MS, BREAK_SLOW, composeBlunder, paintBreak, STUB } from './comic_view.js';
import { LINGER_MS, SLOW, speedAt, waitMsOf } from './turning_point.js';

const TARGET_WIDTH = 290; // 画面の横に入れたいドット数の目安
const MAX_WIDTH = 480;
const MAX_STEP_MS = 100; // タブを隠して戻ったときに、早送りしない
const IDLE_INTERVAL_MS = 90;
const BEAM_SLOW = 2.2; // 光が走るあいだの、時間ののび
const BEAM_FADE_MS = 700;
const CLOSE_UPS = ['dive', 'grand', 'double', 'wall', 'clash', 'thrown', 'blunder', 'judge', 'fine']; // 大写し。明かりは style.css の dusk-3 でつける
const GRAND_REST_MS = 260; // 会心の場面のあと、結果が出るまで
const JUDGE_WAIT_MS = 75; // 球が捕手に届いてから、球審の大写しに変わるまで
const FIELD_CUT_MS = 430; // 打ってから、グラウンドの映像に変わるまで

// 1ドットを端末の何画素で描くか（整数倍）と、横に入るドット数を決める
export function sceneSize(cssWidth, dpr = 1) {
  const deviceWidth = Math.max(1, Math.round(cssWidth * dpr));
  const scale = Math.max(1, Math.round(deviceWidth / TARGET_WIDTH), Math.ceil(deviceWidth / MAX_WIDTH));
  return { scale, width: Math.ceil(deviceWidth / scale) };
}

// 遅い球ほど、手を離れてから届くまでを長くする。姿勢の時計を、そのあいだだけゆっくり（速い球では早く）進める
const FLIGHT_MS = TIMING.contact - TIMING.release;
function warp(ms, extraMs) {
  if (ms <= TIMING.release) return ms;
  if (ms < TIMING.contact + extraMs) return TIMING.release + ((ms - TIMING.release) * FLIGHT_MS) / (FLIGHT_MS + extraMs);
  return ms - extraMs;
}

// 飛んでいる途中の球に、球種の曲がりを付ける。変化球が捕手に届いたら、通ったあとをしばらく残す
const TRAIL_MS = 420;
function addBend(pose, pitch, sinceCatchMs = -1) {
  const bend = bendOf(pitch);
  if (bend && pose.pitcher.isLeft) bend.x *= -1; // 左投げは、逆に曲がる
  if (pose.ball?.from === 'pitcher') return { ...pose, ball: { ...pose.ball, bend } };
  if (pose.ball || !pitch?.type || sinceCatchMs < 0 || sinceCatchMs >= TRAIL_MS) return pose;
  return { ...pose, ball: { from: 'pitcher', to: 'mitt', q: 1, bend, fade: 1 - sinceCatchMs / TRAIL_MS } };
}

// 決着しなかった球を、時間の順に並べる。2球目からは、構えに戻る時間が頭に付く。leadMs は、振りかぶる時間
function layPitches(pitches, leadMs) {
  return pitches.reduce((laid, pitch, i) => {
    const startMs = i === 0 ? 0 : laid[i - 1].endMs;
    const offsetMs = leadMs + (i === 0 ? startMs : startMs + PITCH_TIMING.reset - (leadMs ? 0 : PITCH_TIMING.skip));
    const extraMs = extraFlightMs(pitch.kmh);
    return [...laid, { pitch, extraMs, before: pitches[i - 1], startMs, offsetMs, callMs: offsetMs + PITCH_TIMING.call + extraMs, endMs: offsetMs + PITCH_TIMING.end + extraMs }];
  }, []);
}

// 時刻（ミリ秒）から姿勢を決める。最後の1球の前に play.pitches の球が並ぶ。holdMs は、打った瞬間に止める時間
export function createPlayTimeline(shown, holdMs = 0) {
  const held = shown.manual || shown.word || shown.isHeld ? { ...shown, forms: heldForms(shown.forms) } : shown;
  // 打球が飛んだら、グラウンドを上から見た映像に変える（fielding.js）
  const plan = held.field ? planField(held) : null;
  const after = afterOf(held, plan); // 打ったあとの、打者の動き
  const play = after ? { ...held, after } : held;
  const leadMs = leadMsOf(play.forms?.pitcher);
  const laid = layPitches(play.pitches ?? [], leadMs);
  const last = laid[laid.length - 1];
  const lastStartMs = last?.endMs ?? 0;
  const lastOffsetMs = leadMs + (last ? lastStartMs + PITCH_TIMING.reset - (leadMs ? 0 : PITCH_TIMING.skip) : 0);
  const lastExtraMs = extraFlightMs(play.lastPitch?.kmh);
  const contactMs = lastOffsetMs + TIMING.contact + lastExtraMs;

  const { grand } = play; // 会心の本塁打。打った瞬間から、特別な場面に替わる
  const fieldMs = contactMs + (grand ? 0 : holdMs + (play.isBatBroken ? BREAK_MS : FIELD_CUT_MS + afterWaitMs(after)));

  // 曳光弾。投げる瞬間に大写しをはさみ、光が走るあいだは、ゆっくり進める。atOf は、守りの映像の時刻が、打席の何ミリ秒目になるか
  const cut = plan?.cut ?? null;
  const isSeen = Boolean(cut && play.cutter && !play.isOwnBatting); // 大写しは、味方が投げるときだけ
  const throwMs = isSeen ? THROW_MS : 0;
  const flyMs = cut ? (cut.endMs - cut.startMs) * BEAM_SLOW : 0;
  const lateMs = cut ? throwMs + flyMs - (cut.endMs - cut.startMs) : 0;
  const clashMs = grand ? 0 : play.fine ? plan.clashMs : play.blunder ? plan?.missMs ?? null : plan?.pivot && !play.cast ? null : plan?.clashMs ?? null; // 本塁の勝負の大写しも、映像を止めてはさむ
  const pivot = play.cast ? plan?.pivot : null; // 併殺の大写し
  const isBroken = play.label === BROKEN_LABEL;
  const clashLength = grand ? GRAND_MS : play.fine ? fineMs(play.fine.kind) : play.blunder ? blunderMs(play.blunder.kind) : play.wall ? wallMs(play.wall) : pivot ? doubleMs(isBroken, pivot.isHome) : HOME_MS;
  const skipMs = grand ? plan.resultMs - GRAND_REST_MS : plan?.show?.skipMs ?? pivot?.skipMs ?? 0; // 大写しの中で見せた動きは、くり返さない
  const atOf = (ms) => fieldMs + ms + (cut && ms >= cut.endMs ? lateMs : 0) + (clashMs !== null && ms >= clashMs ? clashLength - Math.min(skipMs, ms - clashMs) : 0);
  const duelAt = (ms) => ({ ...playPose(play, ms), ball: null, ownLook: lookOf(play.ownMemberId), rivalFace: play.rivalFace });
  const duel = grand && { hit: duelAt(TIMING.contact), after: (ms) => duelAt(TIMING.contact + ms), aim: aimOf(plan) };
  const fieldPose = (ms) => {
    const base = { plan, isOwnBatting: play.isOwnBatting, isHome: play.isHome, lefties: play.lefties };
    if (grand) return ms < clashLength ? { grand: { ...grand, duel, ms } } : { field: { ...base, ms: ms - clashLength + skipMs } };
    if (play.fine && ms >= clashMs) return ms < clashMs + clashLength ? { fine: { ...play.fine, ms: ms - clashMs } } : { field: { ...base, ms: ms - clashLength + skipMs } };
    if (pivot && ms >= clashMs) return ms < clashMs + clashLength ? { double: { ...pivot, cast: play.cast, lefties: play.lefties, isBroken, ms: ms - clashMs } } : { field: { ...base, ms: ms - clashLength + skipMs } };
    if (play.blunder && clashMs !== null && ms >= clashMs) return ms < clashMs + clashLength ? { blunder: { ...play.blunder, ms: ms - clashMs } } : { field: { ...base, ms: ms - clashLength } };
    if (play.wall && ms >= clashMs) return ms < clashMs + clashLength ? { wall: { ...play.wall, ms: ms - clashMs, look: play.isOwnBatting ? null : lookOf(play.wall.id), isLeft: play.lefties?.includes(play.wall.at), isHome: play.isHome } } : { field: { ...base, ms: ms - clashLength } };
    if (clashMs !== null && ms >= clashMs) return ms < clashMs + HOME_MS ? { clash: { ...play.home, ms: ms - clashMs, runnerLook: play.isOwnBatting ? lookOf(play.home.runnerId) : null, catcherLook: play.isOwnBatting ? null : lookOf(play.home.place ? play.home.coverId : play.ownCatcherId), isBag: Boolean(play.home.place) } } : { field: { ...base, ms: ms - HOME_MS } };
    if (!cut || ms < cut.startMs) return { field: { ...base, ms } };
    const sinceMs = ms - cut.startMs - throwMs;
    if (sinceMs < 0) return { thrown: { look: lookOf(play.cutter.id), isLeft: play.cutter.isLeft, ms: sinceMs + throwMs } };
    const { from, to } = cut;
    if (sinceMs < flyMs) return { field: { ...base, ms: cut.startMs + sinceMs / BEAM_SLOW, beam: { from, to, q: sinceMs / flyMs, fade: 0 } } };
    const fade = (sinceMs - flyMs) / BEAM_FADE_MS;
    return { field: { ...base, ms: ms - lateMs, ...(fade < 1 ? { beam: { from, to, q: 1, fade } } : {}) } };
  };

  const judgeMs = play.judge ? contactMs + JUDGE_WAIT_MS : null; // 球審の溜め。大写しのあいだ、打席の時計を止める
  const judgedMs = play.judge ? judgeMs + JUDGE_MS : null;
  const poseAt = (shownMs) => {
    if (play.judge && shownMs >= judgeMs && shownMs < judgedMs) return { judge: { kind: play.judge, ms: shownMs - judgeMs } };
    const ms = play.judge && shownMs >= judgedMs ? shownMs - JUDGE_MS : shownMs;
    if (plan && ms >= fieldMs) return fieldPose(ms - fieldMs);
    const current = laid.find(({ endMs }) => ms < endMs);
    const before = current ? current.before : last?.pitch;
    const sinceStart = ms - (current ? current.startMs : lastStartMs);
    if (before && sinceStart < PITCH_TIMING.reset) return resetPose(before, play.isOwnBatting, sinceStart / PITCH_TIMING.reset, play.bunt, play.forms);
    if (current) return addBend(pitchPose(current.pitch, play.isOwnBatting, warp(ms - current.offsetMs, current.extraMs), play.bunt, play.forms), current.pitch, current.pitch.call === 'foul' ? -1 : ms - current.callMs);
    const passedMs = warp(ms - lastOffsetMs, lastExtraMs);
    if (play.isBatBroken && ms > contactMs) { // 折れたバットを見せるあいだは、ゆっくり動かす
      const sinceMs = ms - contactMs;
      const pose = playPose({ ...play, aim: aimOf(plan) }, TIMING.contact + sinceMs * BREAK_SLOW);
      return { ...pose, batter: { ...pose.batter, face: sinceMs > 180 ? 'shock' : 'kiai', form: { ...pose.batter.form, length: STUB, trail: [] } }, broken: { ms: sinceMs, isLeft: play.forms?.batter?.isLeft } };
    }
    const pose = addBend(playPose(plan && !play.bunt ? { ...play, aim: aimOf(plan) } : play, ms <= contactMs ? passedMs : Math.max(TIMING.contact, passedMs - holdMs)), play.lastPitch);
    return Number.isInteger(play.manual?.course) ? { ...pose, course: play.manual.course } : pose; // 自操作式で打った球の場所
  };
  return {
    calls: laid.map(({ pitch, callMs }) => ({ pitch, atMs: callMs })),
    contactMs,
    fieldMs,
    plan,
    atOf,
    throwAtMs: isSeen ? fieldMs + cut.startMs : null, // 大写しが始まる時刻
    throwEndMs: isSeen ? fieldMs + cut.startMs + throwMs : null,
    homeAskMs: plan ? fieldMs + plan.homeAskMs : null,
    clashAtMs: clashMs === null ? judgeMs : fieldMs + clashMs,
    clashEndMs: clashMs === null ? judgedMs : fieldMs + clashMs + clashLength,
    flyCallMs: plan?.callMs != null ? fieldMs + plan.callMs : null, // 内野飛球の宣告
    diveMs: plan?.diveMs != null ? fieldMs + plan.diveMs : null,
    resultMs: plan ? atOf(plan.resultMs) : judgedMs ?? contactMs,
    durationMs: plan ? atOf(plan.endMs) : contactMs + holdMs + TIMING.end + (play.judge ? JUDGE_MS : 0),
    poseAt,
  };
}

// 絵が描けなくても試合は続けられるよう、失敗は記録して枠を隠す
export function paintDuel(root, pose) {
  const wrapper = root.querySelector('.rm-scene');
  if (!wrapper || wrapper.hidden || wrapper.clientWidth === 0) return;
  try {
    const dpr = window.devicePixelRatio || 1;
    const { scale, width } = sceneSize(wrapper.clientWidth, dpr);
    // 風は構えと打席をまたいで続くので、画面を開いてからの時刻で動かす
    const { enemyTeam } = wrapper.dataset;
    const isNight = wrapper.dataset.dusk === '3'; // 延長は、かがり火と投光器で照らす
    const picture = pose.fine ? composeFine({ ...pose.fine, enemyTeam }, pose.fine.ms, width) : pose.judge ? composeJudge(pose.judge, pose.judge.ms, width) : pose.blunder ? composeBlunder({ ...pose.blunder, enemyTeam }, pose.blunder.ms, width) : pose.dive ? composeDive({ ...pose.dive, enemyTeam }, width) : pose.grand ? composeGrand({ ...pose.grand, enemyTeam }, pose.grand.ms, width) : pose.double ? composeDouble({ ...pose.double, enemyTeam }, pose.double.ms, width) : pose.wall ? composeWall({ ...pose.wall, enemyTeam }, pose.wall.ms, width) : pose.clash ? composeHomePlay({ ...pose.clash, enemyTeam }, pose.clash.ms, width) : pose.thrown ? composeThrow(pose.thrown, width, enemyTeam) : pose.field ? composeField(pose.field, width, enemyTeam) : composeDuel({ ...pose, isNight }, width, enemyTeam, performance.now());
    if (pose.broken) paintBreak(picture, pose.broken);
    if (isNight && (pose.field || !Object.keys(pose).some((key) => CLOSE_UPS.includes(key)))) lightNight(picture, pose.field ? 'field' : 'duel', performance.now());
    const image = upscale(picture, scale);
    showBaseTag(wrapper, pose.double ? doubleBase(pose.double, pose.double.ms) : pose.clash ? pose.clash.place ?? '本塁' : '');
    wrapper.classList?.toggle('is-field', Boolean(pose.fine || pose.judge || pose.field || pose.dive || pose.blunder || pose.wall || pose.double || pose.grand));
    wrapper.classList?.toggle('is-near', CLOSE_UPS.some((key) => pose[key]));
    wrapper.classList?.toggle('is-wall', Boolean(pose.fine || pose.judge || pose.dive || pose.blunder || pose.wall || pose.double || pose.grand)); // 外野席が見えるよう、上の札をかくす
    const canvas = wrapper.querySelector('canvas');
    if (canvas.width !== image.w || canvas.height !== image.h) {
      canvas.width = image.w;
      canvas.height = image.h;
      canvas.style.width = `${image.w / dpr}px`;
      canvas.style.height = `${image.h / dpr}px`;
    }
    canvas.getContext('2d').putImageData(new ImageData(image.data, image.w, image.h), 0, 0);
  } catch (error) {
    console.error('打席の絵を描けませんでした', error);
    wrapper.hidden = true;
  }
}

// ownMemberId は自軍の打者か投手、ownCatcherId は自軍の捕手、rivalFace は相手の打者か捕手の顔
export function looksOf({ ownMemberId, ownCatcherId, rivalFace, heat = null }) {
  return { ownLook: lookOf(ownMemberId), catcherLook: lookOf(ownCatcherId), rivalFace, heat };
}

// 所作のあいだは細かく、そのあとはゆっくり描き直す
const ROUTINE_MS = 13000;
const ROUTINE_INTERVAL_MS = 40;

// 構えの絵を、小さく動かし続ける。startMs は、いまの打者が打席に入った時刻。ids は画面に出る人（looksOf を参照）。戻り値は止める関数
export function startIdle(root, isOwnBatting, ids = {}, startMs = performance.now()) {
  const looks = looksOf(ids);
  let timerId = null;
  const paint = () => {
    const ms = Math.max(0, performance.now() - startMs); // にらみ合い（climax.js）のあいだは、まだ始まらない
    paintDuel(root, { ...idlePose(isOwnBatting, ms, ids.forms), ...looks });
    timerId = setTimeout(paint, ms < ROUTINE_MS ? ROUTINE_INTERVAL_MS : IDLE_INTERVAL_MS);
  };
  paint();
  return () => clearTimeout(timerId);
}

// 1打席を再生する。turn は勝負どころ（turning_point.js）で、打つ少し前に onTurn を呼び、そこからゆっくり動かす。onCall は1球の判定ごとに（球の情報と、何球目か）、onLastPitch は最後の球が本塁に着いたときに、onResult は結果が出た瞬間に、onDone は再生の終わりに、1回ずつ呼ぶ。onSound は、音を鳴らす瞬間ごとに（match_cues.js）。
// 画面は途中で描き直されるので、描く先は毎回 root から探す。
export function startDuel({ root, play, holdMs, fromMs = 0, turn = null, onTurn, onSound = () => {}, onCall, onLastPitch, onThrow = () => {}, onClash = () => {}, onBreak = () => {}, onFlyCall = () => {}, stopMs = null, onStop, onResult, onDone }) {
  const timeline = createPlayTimeline(play, holdMs);
  const resultMs = timeline.resultMs + waitMsOf(turn);
  const endMs = timeline.durationMs + (turn ? LINGER_MS : 0);
  const looks = looksOf(play);
  // 自操作式では、打つ側は当たる瞬間から、投げる側は投げ始めから再生する
  // 飛びつく守備を見せたあとは、球が落ちる瞬間から
  // 本塁へ走るかを決めたあとは、三塁を回るところから
  let elapsedMs = play.isHomeChosen ? timeline.homeAskMs : play.manual?.isSeen ? timeline.contactMs : play.isDiveSeen && timeline.diveMs ? timeline.diveMs : fromMs;
  let sounds = cuesOf(play, timeline, turn, resultMs).filter(({ atMs }) => atMs >= elapsedMs);
  let lastMs = null;
  let nextCall = play.isHomeChosen ? timeline.calls.length : 0; // もう見せた判定は、くり返さない
  let hasResult = false;
  let hasLastPitch = Boolean(play.isHomeChosen);
  let hasTurned = Boolean(play.isHomeChosen);
  let clashing = false; // 本塁の勝負の大写しのあいだは true
  let hasCalled = timeline.flyCallMs === null;
  let hasBroken = !play.isBatBroken;
  let throwing = null; // 大写しのあいだは true
  let frameId = null;

  const tick = (nowMs) => {
    const speed = turn ? speedAt(elapsedMs, timeline.contactMs) : 1;
    elapsedMs += lastMs === null ? 0 : Math.min(nowMs - lastMs, MAX_STEP_MS) * speed;
    lastMs = nowMs;
    while (sounds.length > 0 && elapsedMs >= sounds[0].atMs) {
      const { name, volume } = sounds.shift();
      onSound(name, volume);
    }
    if (nextCall < timeline.calls.length && elapsedMs >= timeline.calls[nextCall].atMs) {
      nextCall += 1;
      onCall(timeline.calls[nextCall - 1].pitch, nextCall);
    }
    if (turn && !hasTurned && !hasResult && elapsedMs >= timeline.contactMs + SLOW.fromMs) {
      hasTurned = true;
      onTurn();
    }
    const isClashing = timeline.clashAtMs !== null && elapsedMs >= timeline.clashAtMs && elapsedMs < timeline.clashEndMs;
    if (isClashing !== clashing) {
      clashing = isClashing;
      onClash(isClashing);
    }
    if (!hasBroken && elapsedMs >= timeline.contactMs) {
      hasBroken = true;
      if (!hasResult) onBreak(true);
    }
    if (play.isBatBroken && elapsedMs >= timeline.fieldMs) onBreak(false);
    if (!hasCalled && elapsedMs >= timeline.flyCallMs) {
      hasCalled = true;
      if (!hasResult) onFlyCall();
    }
    if (stopMs !== null && elapsedMs >= stopMs(timeline)) {
      onStop();
      return;
    }
    const isThrowing = timeline.throwAtMs !== null && elapsedMs >= timeline.throwAtMs && elapsedMs < timeline.throwEndMs;
    if (isThrowing !== Boolean(throwing)) {
      throwing = isThrowing;
      onThrow(isThrowing);
    }
    if (!hasResult && elapsedMs >= resultMs) {
      hasResult = true;
      onResult();
    }
    if (!hasLastPitch && elapsedMs >= timeline.contactMs) {
      hasLastPitch = true;
      onLastPitch();
    }
    if (elapsedMs >= endMs) {
      onDone();
      return;
    }
    paintDuel(root, { ...timeline.poseAt(Math.min(elapsedMs, timeline.durationMs - 1)), ...looks });
    frameId = requestAnimationFrame(tick);
  };
  frameId = requestAnimationFrame(tick);

  return {
    hasResult: () => hasResult,
    skipToResult() {
      nextCall = timeline.calls.length; // 飛ばした球の判定は出さない
      sounds = sounds.filter(({ atMs }) => atMs >= resultMs); // 飛ばした場面の音は鳴らさない
      elapsedMs = Math.max(elapsedMs, resultMs);
    },
    stop() {
      cancelAnimationFrame(frameId);
    },
  };
}
