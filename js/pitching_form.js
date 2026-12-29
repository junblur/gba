// 投手の投げ方（上手・斜め上・横手・下手の4種類）。右投げで作り、左投げは duel_view.js が左右を返して描く。後ろから見た姿なので、本塁は画面の奥（上）、三塁側は右になる。
// x・y は足元の中心からのドット数（右と下が正）。z は正なら手前、負なら体の向こう側。時間はミリ秒。

import { createCurve } from './form_curve.js';
import { CLUTCH_PITCH } from './clutch_routines.js';
import { PITCH_ROUTINES, routineMs, routinePose } from './routines.js';

export const RELEASE_MS = 1100;
export const STRIDE_MS = 900; // 踏み出した足が着く時刻
const SWAY_MS = 1900; // 構えているあいだの、呼吸1回の時間
const TRAIL_FROM_MS = 1010;
const TRAIL_TO_MS = 1200;

// throw=投げる手、glove=グラブの手、front=踏み出す足（左）、pivot=軸足（右）、groundY=体の真下の地面（踏み出すと奥へ動く）
// hipY が大きいほど腰を落とす。グラブは踏み出すと体の前（本塁の側）へ出るので、後ろから見ると体に隠れる（gloveZ が負）
const PIVOT = { pivotX: -11, pivotY: 0 };
// 三塁側を向き、胸の前でグラブに球を入れて、本塁を見る（セットポジション）
const SET = {
  throwX: 15, throwY: -22, throwZ: 1,
  gloveX: 22, gloveY: -21, gloveZ: 1,
  hipX: 0, hipY: 1, headX: 1, headY: 2, lean: 0, wrist: 60,
  frontX: 14, frontY: -4, ...PIVOT,
  groundY: -1,
};

// 足と体の運び。どの投げ方でも共通で、腕の高さで変わる所は ARMS が上書きする
const STEPS = [
  { ...SET, at: 0 },
  { ...SET, at: 150 },
  // 足を上げ、手を胸の高さへ引き上げて、軸足に乗る
  { at: 520, throwX: 19, throwY: -30, throwZ: 1, wrist: 60, gloveX: 26, gloveY: -30, gloveZ: 1, hipX: -5, hipY: 0, headX: -4, headY: 0, lean: -0.05, frontX: 13, frontY: -15, ...PIVOT, groundY: 0 },
  { at: 640, throwX: 19, throwY: -31, throwZ: 1, wrist: 60, gloveX: 26, gloveY: -31, gloveZ: 1, hipX: -6, hipY: 0, headX: -5, headY: 0, lean: -0.06, frontX: 13, frontY: -16, ...PIVOT, groundY: 0 },
  // 手を割る。投げる手は引き始め、グラブは捕手へ向ける
  { at: 770, throwX: 10, throwY: -21, throwZ: 1, wrist: 150, gloveX: 30, gloveY: -34, gloveZ: -1, hipX: -3, hipY: 1, headX: -3, headY: 1, lean: -0.04, frontX: 17, frontY: -12, ...PIVOT, groundY: -1 },
  // 腰を沈めて本塁へ踏み出す。グラブを捕手へ伸ばし、投げる手は小さくたたんで上げていく
  { at: 890, throwX: 9, throwY: -29, throwZ: 1, wrist: 110, gloveX: 34, gloveY: -36, gloveZ: -1, hipX: 0, hipY: 3, headX: 0, headY: 3, lean: -0.02, frontX: 22, frontY: -7, ...PIVOT, groundY: -2 },
  // 足が着く。投げる手は耳の横。グラブは胸の高さに残して、体が早く開くのを抑える
  { at: 990, throwX: 25, throwY: -45, throwZ: 1, wrist: 40, gloveX: 30, gloveY: -34, gloveZ: -1, hipX: 5, hipY: 2, headX: 2, headY: 3, lean: -0.03, frontX: 23, frontY: -9, ...PIVOT, groundY: -4 },
  // 胸をグラブへ近づけながら、グラブを脇腹へたたむ。手は遅れて付いてくる
  { at: 1055, throwX: 37, throwY: -46, throwZ: 1, wrist: 68, gloveX: 4, gloveY: -29, gloveZ: -1, hipX: 7, hipY: 1, headX: 4, headY: 2, lean: 0, frontX: 23, frontY: -9, ...PIVOT, groundY: -5 },
  { at: RELEASE_MS, throwX: 40, throwY: -62, throwZ: 1, wrist: 20, gloveX: -23, gloveY: -23, gloveZ: -1, hipX: 8, hipY: 1, headX: 5, headY: 2, lean: 0, frontX: 23, frontY: -9, pivotX: -11, pivotY: -2, groundY: -6 },
  // 指で押し切ってから、腕が自然に振り抜ける。グラブは脇腹に留める。軸足が浮く
  { at: 1150, throwX: 33, throwY: -42, throwZ: -1, wrist: -50, gloveX: -26, gloveY: -22, gloveZ: -1, hipX: 8, hipY: 1, headX: 7, headY: 4, lean: -0.05, frontX: 23, frontY: -9, pivotX: -10, pivotY: -6, groundY: -7 },
  { at: 1230, throwX: -10, throwY: -18, throwZ: -1, wrist: -150, gloveX: -26, gloveY: -23, gloveZ: -1, hipX: 8, hipY: 1, headX: 8, headY: 6, lean: -0.08, frontX: 23, frontY: -9, pivotX: -9, pivotY: -14, groundY: -8 },
  { at: 1350, throwX: -14, throwY: -15, throwZ: 1, wrist: -170, gloveX: -26, gloveY: -23, gloveZ: -1, hipX: 8, hipY: 1, headX: 8, headY: 5, lean: -0.06, frontX: 23, frontY: -9, pivotX: -9, pivotY: -12, groundY: -8 },
  // 軸足を着き、打球に備える
  { at: 1640, throwX: 25, throwY: -19, throwZ: 1, wrist: 20, gloveX: -25, gloveY: -21, gloveZ: -1, hipX: 4, hipY: 0, headX: 4, headY: 2, lean: 0, frontX: 20, frontY: -5, pivotX: -12, pivotY: -2, groundY: -4 },
];
const NAMES = Object.keys(SET);
const smooth = (q) => q * q * (3 - 2 * q);

// 腕の高さごとの違い。腕の角度は、体の傾き（lean。正は投げる腕の側）で作る。wrist は指の向き（0=真上、90=投げる腕の側、180=真下）で、どの投げ方でも、放すときは手首を立てる
export const ARMS = {
  // 体をグラブの側へ傾け、手を頭の横まで高く引き上げる。グラブは高めから、脇腹へ縦に引き込む。真上から反対のひざの外まで、縦に振り下ろす
  over: {
    name: '上手投げ', gloss: 'オーバースロー',
    keys: {
      770: { throwX: 9 }, 890: { throwX: 5, throwY: -35, wrist: 95, gloveY: -46, lean: -0.05 }, 990: { throwX: 17, throwY: -58, wrist: 25, gloveX: 27, gloveY: -45, lean: -0.13 },
      1055: { throwX: 27, throwY: -61, wrist: 55, gloveX: 2, gloveY: -34, headX: 2, lean: -0.2 }, [RELEASE_MS]: { throwX: 21, throwY: -82, wrist: 2, headX: 1, lean: -0.27 },
      1150: { throwX: 21, throwY: -48, wrist: -60, headX: 2, headY: 5, lean: -0.24 }, 1230: { throwX: -13, throwY: -11, headX: 5, headY: 9, lean: -0.16 }, 1350: { throwX: -17, throwY: -8, headX: 6, headY: 8, lean: -0.1 },
    },
  },
  // 引き方の基準。肘をたたんで、耳の横へ小さく上げる。体が自然に傾く角度で、まっすぐ押し出す
  three: {
    name: '斜め投げ', gloss: 'スリークォーター',
    keys: { 1055: { lean: -0.08 }, [RELEASE_MS]: { throwX: 42, throwY: -62, wrist: 20, headX: 4, lean: -0.12 }, 1150: { throwX: 34, throwY: -42, lean: -0.12 } },
  },
  // 頭の高さを変えず、背中の側へ横に広く引く。グラブは低めに出し、足が着くまで残して、体の横へたたむ。水平に振っても、手首は立てる
  side: {
    name: '横手投げ', gloss: 'サイドスロー',
    keys: {
      520: { headY: 2 }, 640: { headY: 2 }, 770: { throwX: 5, headY: 2 }, 890: { throwX: -10, throwY: -27, wrist: 125, gloveY: -28, headX: 2, headY: 3, lean: 0.03 }, 990: { throwX: 15, throwY: -34, wrist: 92, gloveX: 32, gloveY: -28, hipY: 3, headX: 1, headY: 4, lean: 0.06 },
      1055: { throwX: 46, throwY: -33, wrist: 66, gloveX: 8, gloveY: -25, hipY: 4, headX: 1, headY: 4, lean: 0.13 }, [RELEASE_MS]: { throwX: 58, throwY: -34, wrist: 6, hipY: 4, headX: 1, headY: 4, lean: 0.16 },
      1150: { throwX: 38, throwY: -34, wrist: -35, hipY: 4, headX: 1, headY: 4, lean: 0.1 }, 1230: { throwX: -18, throwY: -31, wrist: -95, hipY: 3, headX: 3, headY: 4, lean: 0 }, 1350: { throwX: -23, throwY: -28, wrist: -110, headX: 4, headY: 4, lean: 0 },
    },
  },
  // 股関節から深く倒し、大きく踏み出す。体の下から後ろへ大きく回す。グラブは低めに出す。地面すれすれでも手首を垂らさず、下から上へ押し上げる
  under: {
    name: '下手投げ', gloss: 'アンダースロー',
    keys: {
      770: { throwX: 5, throwY: -18, hipY: 4, headY: 4, lean: 0.02 }, 890: { throwX: -13, throwY: -17, wrist: 170, gloveY: -28, hipY: 7, headY: 9, lean: 0.1, frontX: 25, frontY: -10 }, 990: { throwX: 18, throwY: -5, wrist: 135, gloveX: 32, gloveY: -26, hipX: 3, hipY: 10, headX: -1, headY: 13, lean: 0.24, frontX: 26, frontY: -14, groundY: -6 },
      1055: { throwX: 48, throwY: -4, wrist: 70, gloveX: 6, gloveY: -22, hipX: 3, hipY: 11, headX: -3, headY: 15, lean: 0.32, frontX: 26, frontY: -14, groundY: -8 }, [RELEASE_MS]: { throwX: 57, throwY: -11, wrist: 8, hipX: 3, hipY: 11, headX: -3, headY: 15, lean: 0.34, frontX: 26, frontY: -14, groundY: -9 },
      1150: { throwX: 46, throwY: -33, wrist: -12, hipX: 4, hipY: 9, headX: -1, headY: 12, lean: 0.26, frontX: 26, frontY: -14, groundY: -10 }, 1230: { throwX: 17, throwY: -53, wrist: -30, hipY: 6, headX: 4, headY: 8, lean: 0.1, frontX: 26, frontY: -14 },
      1350: { throwX: 1, throwY: -46, wrist: -40, hipY: 3, headX: 6, headY: 7, lean: 0.03, frontX: 26, frontY: -13 },
    },
  },
};
const LAST = STEPS[STEPS.length - 1];
const CURVES = Object.fromEntries(Object.entries(ARMS).map(([id, { keys }]) => [id, createCurve(STEPS.map((step) => ({ ...step, ...keys[step.at] })), NAMES)]));
const formOf = (arm) => CURVES[arm] ?? CURVES.over;

// 背中の向き。side=三塁側を向く、square=本塁に正対、open=一塁側へひねり切る
function backView(ms) {
  if (ms < 1030) return 'side';
  if (ms >= 1450) return 'square';
  return ms < 1150 ? 'square' : 'open';
}

export function throwForm(ms, arm) {
  const form = formOf(arm);
  const isWhipping = ms > TRAIL_FROM_MS && ms < TRAIL_TO_MS;
  const trail = isWhipping
    ? [50, 40, 30, 20, 10, 0].map((before) => form(Math.max(TRAIL_FROM_MS, ms - before)))
    : [];
  return { ...form(ms), back: backView(ms), hasBall: ms < RELEASE_MS, trail };
}

// 投げ終えた姿から、次の球の構えへ戻る。q は 0〜1
export function resetSet(q) {
  const finish = LAST;
  const eased = smooth(q);
  const form = Object.fromEntries(NAMES.map((name) => [name, finish[name] + (SET[name] - finish[name]) * eased]));
  // グラブは、体の前を通って戻る。胸の横に出てから、手前に描く
  return { ...form, gloveZ: q > 0.85 ? 1 : -1, back: q < 0.5 ? 'square' : 'side', hasBall: q > 0.6, trail: [] };
}

// 本塁を見て待つ姿。ゆっくり息をする
export function setForm(ms = 0) {
  const phase = (ms / SWAY_MS) * Math.PI * 2;
  const breath = Math.sin(phase);
  return {
    ...SET,
    hipY: SET.hipY + breath * 0.6,
    headY: SET.headY + breath,
    throwY: SET.throwY + breath,
    gloveY: SET.gloveY + breath,
    back: 'side',
    hasBall: true,
    trail: [],
  };
}

// 投げる前の姿。所作（routines.js）をしてから、本塁を見て待つ
export function readyForm(entryMs, routineId) {
  const routine = PITCH_ROUTINES[routineId] ?? CLUTCH_PITCH[routineId];
  const pose = routinePose(routine, SET, entryMs);
  if (!pose) return setForm(Math.max(0, entryMs - routineMs(routine)));
  return { ...pose, back: pose.isFront ? 'square' : 'side', hasBall: !pose.isBare, trail: [] };
}

// 指先にかかった球の、手の中心からのずれ
const FINGER_REACH = 10;
export const ballOnFingers = ({ throwX, throwY, wrist }) => {
  const around = (wrist * Math.PI) / 180;
  return { x: throwX + Math.sin(around) * FINGER_REACH, y: throwY - Math.cos(around) * FINGER_REACH };
};

// 球が手を離れる位置
export const releasePoint = (arm) => ballOnFingers(formOf(arm)(RELEASE_MS));
