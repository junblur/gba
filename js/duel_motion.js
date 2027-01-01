// 御前試合の1打席の動き。「結果と時刻 → 姿勢」だけを決める（描くのは duel_view.js）。
// 打者は batting_form.js、投手は pitching_form.js にフォームがある。球の位置は画面の役割（投手・本塁など）から数える。時間はミリ秒。

import { loosePose } from './loose_motion.js';
import { walkAt } from './clutch_routines.js';
import { afterPose, leanFoul } from './after_swing.js';
import { buntForm, CONTACT_MS, entryForm, resetBunt, resetStance, swingForm, takeForm } from './batting_form.js';
import { RELEASE_MS, readyForm, resetSet, STRIDE_MS, throwForm } from './pitching_form.js';

export const TIMING = { release: RELEASE_MS, contact: CONTACT_MS, flight: 600, react: 380, end: 1500 };
const LATE_SWING_MS = 75; // 三振のときの振り遅れ

const BATTER_FACES = { strikeout: 'cry', out: 'shock', error: 'smirk', walk: 'smirk', single: 'smirk', double: 'smirk', triple: 'smirk', homerun: 'smirk' };

// 打球の行き先。x は画面幅に対する割合、y はドット、arc は山なりの高さ、size は手前へ来たときの大きさ
const HIT_PATHS = {
  out: { x: 0.36, y: 112, arc: 26, size: 3 },
  error: { x: 0.36, y: 112, arc: 26, size: 3 }, // 打ち取った打球なので、凡退と同じ
  single: { x: 0.52, y: 196, arc: 0, size: 6 },
  double: { x: 1.06, y: 92, arc: 14, size: 7 },
  triple: { x: 1.06, y: 92, arc: 14, size: 7 },
  homerun: { x: 0.4, y: -14, arc: 10, size: 8 },
};

// バントの打球。投手の後ろから見るので、画面の右が3塁側、左が1塁側。
// arc が負の球は、先に地面へ落ちてからころがる。pop だけは小さく上がる
const BUNT_PATHS = {
  first: { x: 0.43, y: 174, arc: -5, size: 4, ms: 950 },
  third: { x: 0.9, y: 178, arc: -10, size: 4, ms: 1000 },
  gap: { x: 0.68, y: 186, arc: -6, size: 5, ms: 950 }, // 投手と3塁手の間に、勢いを殺して置く
  push: { x: 0.86, y: 212, arc: -6, size: 7, ms: 900 }, // 前に出た内野手の間へ押し出す
  pitcher: { x: 0.4, y: 182, arc: -4, size: 5, ms: 650 }, // 投手の正面（失敗）
  pop: { x: 0.46, y: 128, arc: 22, size: 3, ms: 700 },
};
const AIM_WIDTH = 0.6; // いちばん端へ飛んだときの、画面の真ん中からの幅
const BUNT_FOUL_PATH = { x: 0.93, y: 160, arc: -4, size: 3 }; // 3塁線の外

// 途中の1球の時間。call は判定を出す時刻、end は次の球へ移る時刻、reset は構えに戻る時間、skip は2球目以降に省く静止
export const PITCH_TIMING = { call: CONTACT_MS + 60, end: CONTACT_MS + 680, reset: 260, skip: 120 };
const MITT_READY_MS = TIMING.contact - 60;
const FOUL_PATH = { x: 0.98, y: 34, arc: 34, size: 2 };
// 捕手のミットの動き（構えた位置からのドット数）。並びは pitch_sequence.js の spot
export const MITT_SPOTS = {
  ball: [{ x: -24, y: -4 }, { x: -4, y: -30 }, { x: 18, y: 7 }],
  looking: [{ x: -7, y: -3 }, { x: 6, y: -5 }, { x: 0, y: 3 }],
  swinging: [{ x: -14, y: 5 }, { x: 0, y: 0 }, { x: 4, y: 6 }],
  foul: [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }],
};
const HAS_SWING = { ball: false, looking: false, swinging: true, foul: true };

const STRIKEOUT_CATCH_SHARE = 0.12; // 三振の球がミットに届くまでの、打球の時間に対する割合

const mix = (a, b, q) => a + (b - a) * q;

// 構えているあいだの、小さな揺れ
// forms は { batter: { stance, swing, isLeft }, pitcher: { arm, isLeft } }。ないところは、右打ちの並行の構えと、右の上手投げ
// ms は打席に入ってからの時間。自軍の人が先に所作をし、相手は少し遅れて始める
export const RIVAL_WAIT_MS = 900;
export function idlePose(isOwnBatting, ms = 0, forms = {}) {
  const rivalMs = Math.max(0, ms - RIVAL_WAIT_MS);
  const batterMs = isOwnBatting || forms.batter?.entrance ? ms : rivalMs; // 歩いてくる打者は、待たずに動き出す
  return {
    isOwnBatting,
    batter: { ...forms.batter, face: 'base', hop: 0, walk: forms.batter?.entrance ? walkAt(batterMs, forms.batter.entrance, forms.batter.isLeft) : null, form: entryForm(batterMs, forms.batter) },
    pitcher: { ...forms.pitcher, form: readyForm(isOwnBatting ? rivalMs : ms, forms.pitcher?.routine, forms.pitcher) },
    ball: null,
  };
}

const pitcherPose = (forms, ms) => ({ ...forms?.pitcher, form: throwForm(ms, forms?.pitcher) });

// aim は、打球の向き（batted_spots.js の aimOf）。なければ、いつもの向き
function ballAt(kind, ms, aim = null) {
  if (ms < TIMING.release) return null;
  if (ms < TIMING.contact) {
    return { from: 'pitcher', to: 'plate', q: (ms - TIMING.release) / (TIMING.contact - TIMING.release), size: 2 };
  }
  const q = (ms - TIMING.contact) / TIMING.flight;
  if (kind === 'strikeout') return q < STRIKEOUT_CATCH_SHARE ? { from: 'plate', to: 'mitt', q: q / STRIKEOUT_CATCH_SHARE, size: 2 } : null;
  if (q >= 1) return null;
  const path = { ...HIT_PATHS[kind], ...(aim === null ? {} : { x: 0.5 + aim * AIM_WIDTH }) };
  return { from: 'plate', to: path, q, arc: path.arc, size: mix(2, path.size, q) };
}

// 踏み込みと捕球で出る土ぼこりが、出てから何ミリ秒か。catchMs が null なら捕手は捕らない
function dustAt(ms, catchMs) {
  return { strideMs: ms - STRIDE_MS, mittMs: catchMs === null ? -1 : ms - catchMs };
}

function buntBallAt(path, ms) {
  if (ms < TIMING.contact) return ballAt('out', ms);
  const passed = Math.min(1, (ms - TIMING.contact) / path.ms);
  if (path.arc > 0 && passed >= 1) return null; // 捕られた
  const q = path.arc > 0 ? passed : 1 - (1 - passed) ** 2; // ころがる球は、だんだん遅くなる
  return { from: 'plate', to: path, q, arc: path.arc, size: mix(2, path.size, q) };
}

// play.bunt は { style, ball }。結果の表情は、作戦が決まったかどうかで決める
function buntPose(play, ms) {
  const isResultShown = ms >= TIMING.contact + TIMING.react;
  const after = play.after && afterPose(play.after, ms - TIMING.contact, play.forms?.batter);
  return {
    isOwnBatting: play.isOwnBatting,
    batter: { ...play.forms?.batter, face: isResultShown ? (play.isGood ? 'smirk' : 'shock') : 'base', hop: 0, form: buntForm(ms, play.bunt.style, play.forms?.batter), ...after },
    pitcher: pitcherPose(play.forms, ms),
    ball: buntBallAt(BUNT_PATHS[play.bunt.ball], ms),
    dust: dustAt(ms, null),
  };
}

function batterFace(kind, ms) {
  if (kind === 'walk') return ms < TIMING.contact + TIMING.react ? 'base' : BATTER_FACES.walk;
  if (ms < TIMING.contact) return 'base'; // 当たる瞬間まで、目を開けて球を見る
  return ms < TIMING.contact + TIMING.react ? 'kiai' : BATTER_FACES[kind];
}

// play.manual は、自操作式のとき（manual_view.js）。gapMs は打つ側が押した時のずれで、null は振らなかった。投げる側では gapMs がなく、打者は作戦式と同じに振る
function swingOf({ kind, manual, forms, judge }, ms) {
  if (judge === 'strikeout') return takeForm(ms, forms?.batter); // 見逃し三振（festival.js）
  if (manual && 'gapMs' in manual) return manual.gapMs === null ? takeForm(ms, forms?.batter) : swingForm(ms - manual.gapMs, forms?.batter);
  return swingForm(kind === 'strikeout' ? ms - LATE_SWING_MS : ms, forms?.batter);
}

// 球審の判定（plate_gear.js）。球がミットに入ってから動く
const umpireAt = (call, ms) => (ms >= PITCH_TIMING.call ? { call, sinceMs: ms - PITCH_TIMING.call } : null);

export function playPose(play, ms) {
  if (play.bunt) return buntPose(play, ms);
  if (play.kind === 'walk') return walkPose(play, ms);
  const after = play.after && afterPose(play.after, ms - TIMING.contact - (play.kind === 'strikeout' ? LATE_SWING_MS : 0), play.forms?.batter); // 打ったあとの動き
  const isJumping = !play.after && play.kind === 'homerun' && ms >= TIMING.contact + TIMING.react;
  return {
    isOwnBatting: play.isOwnBatting,
    batter: {
      ...play.forms?.batter,
      face: play.dropped && ms >= TIMING.contact ? 'shock' : batterFace(play.kind, ms),
      hop: isJumping ? Math.round(Math.abs(Math.sin((ms - TIMING.contact - TIMING.react) / 110)) * 7) : 0,
      form: swingOf(play, ms),
      ...after,
    },
    pitcher: pitcherPose(play.forms, ms),
    ball: ballAt(play.kind, ms, play.aim),
    dust: dustAt(ms, play.kind === 'strikeout' ? TIMING.contact + TIMING.flight * STRIKEOUT_CATCH_SHARE : null),
    umpire: play.kind === 'strikeout' && !play.dropped ? umpireAt('out', ms) : null,
    // 振り逃げ。空振りした球を捕手が捕れず、打者はあわてて走り出す
    ...(play.dropped ? { ...loosePose({ ...play.dropped, isLeft: play.forms?.batter?.isLeft, isLeftPitcher: play.forms?.pitcher?.isLeft }, ms), dust: dustAt(ms, null) } : {}),
  };
}

// 敬遠。捕手は立って構え、球が投手の手を離れてから、打者と反対の外側へ踏み出して受ける（離れる前に枠から出ると反則になる）。
// ready は構えている所、out は受ける所。ミットは左手（画面では右）にはめる。左打者では反対側へ出る
const WIDE = { right: { ready: -11, out: -27 }, left: { ready: 8, out: 30 }, mitt: { x: 15, y: -17 } };
function wideOf({ isWide }, forms, share) {
  if (!isWide) return {};
  const { ready, out } = forms.batter?.isLeft ? WIDE.left : WIDE.right;
  const shift = Math.round(ready + (out - ready) * share);
  return { catcher: { shift, isStepping: share > 0 && share < 1 }, mitt: { x: shift + WIDE.mitt.x, y: WIDE.mitt.y } };
}
const stepShare = (ms) => Math.min(1, Math.max(0, (ms - TIMING.release) / (MITT_READY_MS - TIMING.release)));

function mittAt({ call, spot }, ms) {
  const target = MITT_SPOTS[call][spot];
  const q = Math.min(1, Math.max(0, (ms - TIMING.release) / (MITT_READY_MS - TIMING.release)));
  const scoop = target.y > 0 ? 7 * Math.sin(Math.PI * q) : 0; // 低い球は、ミットを下からすくい上げるように出す
  return { x: target.x * q, y: target.y * q + scoop };
}

function pitchedBall(call, ms, bunt) {
  if (ms < TIMING.release) return null;
  if (call === 'foul') {
    if (ms < TIMING.contact) return ballAt('out', ms);
    const q = (ms - TIMING.contact) / TIMING.flight;
    const path = bunt ? BUNT_FOUL_PATH : FOUL_PATH;
    return q < 1 ? { from: 'plate', to: path, q, arc: path.arc, size: 2 } : null;
  }
  const q = (ms - TIMING.release) / (PITCH_TIMING.call - TIMING.release);
  return q < 1 ? { from: 'pitcher', to: 'mitt', q, size: 2 } : null;
}

// 途中の球でもバントの構えをするか。セーフティは、見送る球では構えを見せない
const showsBunt = (call, bunt) => Boolean(bunt) && (bunt.style !== 'safety' || HAS_SWING[call]);

function pitchBatterForm(call, ms, bunt, style) {
  if (showsBunt(call, bunt)) return buntForm(ms, bunt.style, style);
  if (!HAS_SWING[call]) return takeForm(ms, style);
  return swingForm(call === 'swinging' ? ms - LATE_SWING_MS : ms, style);
}
const foulForm = (pitch, form, ms) => (pitch.call === 'foul' ? leanFoul(form, pitch, ms - TIMING.contact) : form);

// 決着しなかった1球の姿勢。bunt は、バントの作戦のときだけ渡す
export function pitchPose(pitch, isOwnBatting, ms, bunt = null, forms = {}) {
  const isSwinging = !bunt && HAS_SWING[pitch.call] && ms >= TIMING.contact && ms < TIMING.contact + TIMING.react;
  return {
    isOwnBatting,
    batter: { ...forms.batter, face: isSwinging ? 'kiai' : 'base', hop: 0, form: foulForm(pitch, pitchBatterForm(pitch.call, ms, bunt, forms.batter), ms) },
    pitcher: pitcherPose(forms, ms),
    ball: pitchedBall(pitch.call, ms, bunt),
    mitt: mittAt(pitch, ms),
    dust: dustAt(ms, pitch.call === 'foul' ? null : PITCH_TIMING.call),
    umpire: umpireAt(pitch.call, ms),
    ...wideOf(pitch, forms, stepShare(ms)),
  };
}

// 死球。球が体に当たって足元へ落ち、打者はとび上がって痛がる
const DROP_MS = 420;
function hitPose(pose, play, ms) {
  const spot = play.isHeadHit ? 'head' : 'body'; // 頭に当たると、乱闘寸前になる（brawl_view.js）
  const sinceMs = ms - TIMING.contact;
  const ball = ms < TIMING.release ? null
    : sinceMs < 0 ? { from: 'pitcher', to: spot, q: (ms - TIMING.release) / (TIMING.contact - TIMING.release), size: 2 }
      : sinceMs < DROP_MS ? { from: spot, to: 'feet', q: sinceMs / DROP_MS, arc: play.isHeadHit ? 34 : 12, size: 2 } : null;
  const shake = sinceMs > 0 && sinceMs < 900 ? Math.round(Math.sin(sinceMs / 28) * 2) : 0;
  return {
    ...pose, ball, mitt: { x: 0, y: 0 }, dust: dustAt(ms, null), umpire: null,
    batter: { ...pose.batter, face: sinceMs < 0 ? 'base' : sinceMs < 260 ? 'shock' : 'cry', hop: sinceMs > 0 && sinceMs < 300 ? Math.round(Math.sin((sinceMs / 300) * Math.PI) * 10) : 0, shake },
  };
}

// 四球になる最後の1球。外れた球を見送る
function walkPose(play, ms) {
  const pose = pitchPose({ call: 'ball', spot: 0, isWide: play.isPass }, play.isOwnBatting, ms, null, play.forms);
  if (play.isHitByPitch) return hitPose(pose, play, ms);
  return { ...pose, batter: { ...pose.batter, face: batterFace('walk', ms), ...(play.after && afterPose(play.after, ms - TIMING.contact, play.forms?.batter)) } };
}

// 前の1球を終えて、構えに戻る途中の姿勢。q は 0〜1
export function resetPose(pitch, isOwnBatting, q, bunt = null, forms = {}) {
  const swingBack = () => (HAS_SWING[pitch.call] ? resetStance(q, forms.batter) : takeForm(PITCH_TIMING.end, forms.batter));
  const mitt = mittAt(pitch, TIMING.contact);
  return {
    isOwnBatting,
    batter: { ...forms.batter, face: 'base', hop: 0, form: showsBunt(pitch.call, bunt) ? resetBunt(q, forms.batter) : swingBack() },
    pitcher: { ...forms.pitcher, form: resetSet(q, forms.pitcher) },
    ball: null,
    mitt: { x: mitt.x * (1 - q), y: mitt.y * (1 - q) },
    ...wideOf(pitch, forms, 1 - q),
  };
}
