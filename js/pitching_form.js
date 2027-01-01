// 投手の投げ方（上手・斜め上・横手・下手の4種類）。右投げで作り、左投げは duel_view.js が左右を返して描く。後ろから見た姿なので、本塁は画面の奥（上）、三塁側は右になる。
// x・y は足元の中心からのドット数（右と下が正）。z は正なら手前、負なら体の向こう側。時間はミリ秒。

import { createCurve } from './form_curve.js';
import { CLUTCH_PITCH } from './clutch_routines.js';
import { legendForm, PITCH_LEGENDS } from './legends.js';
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
  // 足がいちばん高い所で、胸の前から手を割る。投げる手は腰の横へ下ろし、グラブは捕手へ伸ばす
  { at: 770, throwX: 17, throwY: -12, throwZ: 1, wrist: 165, gloveX: 32, gloveY: -38, gloveZ: -1, hipX: -3, hipY: 1, headX: -3, headY: 1, lean: -0.04, frontX: 17, frontY: -12, ...PIVOT, groundY: -1 },
  // 腰を沈めて本塁へ踏み出す。投げる手は、体の右側で円をかいて上げる。体の左へは回さない
  { at: 890, throwX: 33, throwY: -33, throwZ: 1, wrist: 95, gloveX: 35, gloveY: -42, gloveZ: -1, hipX: 0, hipY: 3, headX: 0, headY: 3, lean: -0.02, frontX: 22, frontY: -7, ...PIVOT, groundY: -2 },
  // 足が着く。投げる手は耳の横。グラブは胸の高さに残して、体が早く開くのを抑える
  { at: 990, throwX: 32, throwY: -46, throwZ: 1, wrist: 40, gloveX: 30, gloveY: -34, gloveZ: -1, hipX: 5, hipY: 2, headX: 2, headY: 3, lean: -0.03, frontX: 23, frontY: -9, ...PIVOT, groundY: -4 },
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
      890: { throwX: 31, throwY: -42, wrist: 80, gloveY: -46, lean: -0.05 }, 990: { throwX: 27, throwY: -60, wrist: 25, gloveX: 27, gloveY: -45, lean: -0.13 },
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
      520: { headY: 2 }, 640: { headY: 2 }, 770: { headY: 2 }, 890: { throwX: 34, throwY: -24, wrist: 110, gloveY: -28, headX: 2, headY: 3, lean: 0.03 }, 990: { throwX: 40, throwY: -32, wrist: 92, gloveX: 32, gloveY: -28, hipY: 3, headX: 1, headY: 4, lean: 0.06 },
      1055: { throwX: 46, throwY: -33, wrist: 66, gloveX: 8, gloveY: -25, hipY: 4, headX: 1, headY: 4, lean: 0.13 }, [RELEASE_MS]: { throwX: 58, throwY: -34, wrist: 6, hipY: 4, headX: 1, headY: 4, lean: 0.16 },
      1150: { throwX: 38, throwY: -34, wrist: -35, hipY: 4, headX: 1, headY: 4, lean: 0.1 }, 1230: { throwX: -18, throwY: -31, wrist: -95, hipY: 3, headX: 3, headY: 4, lean: 0 }, 1350: { throwX: -23, throwY: -28, wrist: -110, headX: 4, headY: 4, lean: 0 },
    },
  },
  // 股関節から深く倒し、大きく踏み出す。体の下から後ろへ大きく回す。グラブは低めに出す。地面すれすれでも手首を垂らさず、下から上へ押し上げる
  under: {
    name: '下手投げ', gloss: 'アンダースロー',
    keys: {
      770: { throwY: -11, hipY: 4, headY: 4, lean: 0.02 }, 890: { throwX: 32, throwY: -9, wrist: 150, gloveY: -28, hipY: 7, headY: 9, lean: 0.1, frontX: 25, frontY: -10 }, 990: { throwX: 42, throwY: -4, wrist: 135, gloveX: 32, gloveY: -26, hipX: 3, hipY: 10, headX: -1, headY: 13, lean: 0.24, frontX: 26, frontY: -14, groundY: -6 },
      1055: { throwX: 48, throwY: -4, wrist: 70, gloveX: 6, gloveY: -22, hipX: 3, hipY: 11, headX: -3, headY: 15, lean: 0.32, frontX: 26, frontY: -14, groundY: -8 }, [RELEASE_MS]: { throwX: 57, throwY: -11, wrist: 8, hipX: 3, hipY: 11, headX: -3, headY: 15, lean: 0.34, frontX: 26, frontY: -14, groundY: -9 },
      1150: { throwX: 46, throwY: -33, wrist: -12, hipX: 4, hipY: 9, headX: -1, headY: 12, lean: 0.26, frontX: 26, frontY: -14, groundY: -10 }, 1230: { throwX: 17, throwY: -53, wrist: -30, hipY: 6, headX: 4, headY: 8, lean: 0.1, frontX: 26, frontY: -14 },
      1350: { throwX: -6, throwY: -46, throwZ: -1, wrist: -40, hipY: 3, headX: 6, headY: 7, lean: 0.03, frontX: 26, frontY: -13 },
    },
  },
};
// 投げ始める前の構えと足運び。set は、いつもの構え（胸の前・横向き）からのちがい。
// isFacing は、打者に正面を向いて始める投げ方。turnMs で横向きになる。leadMs は、足を上げる運びより前にかかる時間（時刻は負になる）。
// steps は、足を上げるまでの運び、stride は、踏み出す幅のちがい。手は体の前（奥）にあるので、うしろからは端だけ見える
// 右投げなら、左足（front）は画面の左、右足（pivot）は右にある。軸足は板につけたまま動かさず、体のほうが軸足の上へ移っていく
// 両手は体の真ん中（胸の前）にそろえ、真ん中を通って頭の上へ上げる
const FACING = { throwX: -28, throwZ: -2, gloveX: -43, gloveZ: -2, hipX: -17, headX: -18, pivotX: 3, wrist: 0 };
export const SETUPS = {
  // イチ（前の足を二塁側へ引き、重心も頭もうしろへ）・ニ（軸足を踏みかえて板に当て、横を向く）・サン（足を上げる）
  windup: {
    name: '振りかぶり', gloss: 'ワインドアップ', isFacing: true, leadMs: 560, turnMs: 60, pivotMs: 70,
    set: { ...FACING, frontX: -40, frontY: 4 }, stride: { frontX: 4, frontY: -2, groundY: -1 },
    steps: [
      { at: -330, throwX: -14, throwY: -58, throwZ: -1, gloveX: -23, gloveY: -59, gloveZ: -1, headX: -18, headY: 5, hipX: -18, hipY: 4, frontX: -28, frontY: 13, groundY: 3 },
      { at: -190, throwX: -12, throwY: -82, throwZ: -1, wrist: 0, gloveX: -23, gloveY: -83, gloveZ: -1, headX: -18, headY: 5, hipX: -18, hipY: 4, lean: 0.02, frontX: -28, frontY: 15, groundY: 4 },
      { at: -60, throwX: -9, throwY: -84, throwZ: -1, wrist: 0, gloveX: -20, gloveY: -85, gloveZ: -1, headX: -15, headY: 3, hipX: -15, hipY: 3, lean: 0.02, frontX: -27, frontY: 13, pivotY: -1, groundY: 3 },
      { at: 70, throwX: -2, throwY: -68, throwZ: -1, gloveX: 8, gloveY: -68, gloveZ: -1, headX: -8, headY: 1, hipX: -9, hipY: 2, frontX: -17, frontY: 4, pivotX: -11, pivotY: 0, groundY: 0 },
      { at: 250, throwX: 13, throwY: -36, gloveX: 20, gloveY: -36, headX: -5, headY: 0, hipX: -6, hipY: 0, frontX: 10, frontY: -7, pivotX: -11 },
    ],
  },
  // 竜巻。振りかぶってから、打者に背中を向けるまで体をひねり（見ている側へ胸が向く）、さらに一塁のほうまで回して止め、一気にほどいて投げる。
  // twist は、体の向きが変わる時刻（twist_view.js）。頭は、体より先に戻り始める
  tornado: {
    name: '竜巻', gloss: 'トルネード', isFacing: true, leadMs: 940, turnMs: -280, pivotMs: -270,
    twist: [[110, 'twist'], [200, 'front'], [320, 'over'], [600, 'peek'], [670, 'front'], [720, 'twist'], [775, 'side']],
    set: { ...FACING, frontX: -40, frontY: 4 }, stride: { frontX: 5, frontY: -3, groundY: -1 },
    steps: [
      { at: -700, throwX: -14, throwY: -58, throwZ: -1, gloveX: -23, gloveY: -59, gloveZ: -1, headX: -18, headY: 5, hipX: -18, hipY: 4, frontX: -28, frontY: 13, groundY: 3 },
      { at: -540, throwX: -12, throwY: -84, throwZ: -1, wrist: 0, gloveX: -23, gloveY: -85, gloveZ: -1, headX: -18, headY: 5, hipX: -18, hipY: 4, lean: 0.02, frontX: -28, frontY: 15, groundY: 4 },
      { at: -410, throwX: -9, throwY: -86, throwZ: -1, wrist: 0, gloveX: -20, gloveY: -87, gloveZ: -1, headX: -15, headY: 3, hipX: -15, hipY: 3, lean: 0.02, frontX: -27, frontY: 13, pivotY: -1, groundY: 3 },
      { at: -270, throwX: -2, throwY: -70, throwZ: -1, gloveX: 8, gloveY: -70, gloveZ: -1, headX: -8, headY: 1, hipX: -9, hipY: 2, frontX: -17, frontY: 4, pivotX: -11, pivotY: 0, groundY: 0 },
      { at: -50, throwX: 13, throwY: -38, gloveX: 21, gloveY: -38, headX: -5, headY: 0, hipX: -6, hipY: 0, frontX: 12, frontY: -10, pivotX: -11 },
      { at: 140, throwX: 8, throwY: -30, gloveX: 15, gloveY: -31, headX: -7, headY: -1, hipX: -8, hipY: 0, lean: 0.03, frontX: 15, frontY: -24, pivotX: -11 },
      { at: 260, throwX: -7, throwY: -26, wrist: 20, gloveX: 1, gloveY: -27, headX: -9, headY: -2, hipX: -9, hipY: 1, lean: 0.05, frontX: 8, frontY: -15, pivotX: -11 },
      { at: 380, throwX: -27, throwY: -24, wrist: -20, gloveX: -19, gloveY: -26, headX: -12, headY: 0, hipX: -10, hipY: 3, lean: 0.13, frontX: -3, frontY: -14, pivotX: -11 },
      { at: 590, throwX: -33, throwY: -21, wrist: -30, gloveX: -25, gloveY: -23, headX: -14, headY: 3, hipX: -11, hipY: 6, lean: 0.17, frontX: -7, frontY: -12, pivotX: -11 },
      { at: 690, throwX: -8, throwY: -18, wrist: 60, gloveX: 9, gloveY: -28, headX: -8, headY: 2, hipX: -7, hipY: 5, lean: 0.07, frontX: 12, frontY: -16, pivotX: -11 },
    ],
    // 投げ終わると、回った勢いで、一塁のほうへ体が流れる
    keys: {
      770: { throwX: 14, throwY: -12, frontX: 24, frontY: -16, lean: 0.02 }, 1230: { throwX: -22, hipX: 3, headX: 1, pivotX: -20, pivotY: -15, lean: -0.16 },
      1350: { throwX: -32, hipX: -5, headX: -7, pivotX: -30, pivotY: -8, lean: -0.14 }, 1640: { throwX: 12, gloveX: -36, hipX: -8, headX: -9, pivotX: -28, pivotY: 0, frontX: 12 },
    },
  },
  // イチ（軸足に体重を乗せる）・ニ（そのまま足を上げる）。前の足は、はじめから半歩うしろ。頭はうしろへ下がらず、止まらずに運ぶ
  relaxed: {
    name: '振りかぶらず', gloss: 'ノーワインドアップ', isFacing: true, leadMs: 180, turnMs: 130,
    set: { ...FACING, pivotX: 1, frontX: -40, frontY: 12 },
    steps: [{ at: 110, throwX: -1, throwY: -25, throwZ: -1, gloveX: 5, gloveY: -25, gloveZ: -1, hipX: -8, headX: -8, frontX: -18, frontY: 4, pivotX: -11 }, { at: 300, throwX: 15, throwY: -27, gloveX: 22, gloveY: -27, hipX: -6, headX: -5, frontX: 11, frontY: -8, pivotX: -11 }],
  },
  // 止まった姿から始める（セットポジション）
  chest: { name: '胸の前', gloss: 'セット' },
  face: { name: '顔の前', gloss: 'セット・グラブで顔をかくす', set: { throwX: 3, throwY: -27, gloveX: 5, gloveY: -27, headY: 2 } },
  low: { name: '腹の前', gloss: 'セット・低く構える', set: { throwY: 12, gloveY: 12, headY: 1 } },
};
// 足の上げ方。quick は、地面をすべらせて近くへ踏み出す
export const KICKS = {
  normal: { name: '普通', gloss: 'ひざを腰まで' },
  high: { name: '高上げ', gloss: 'ひざを胸まで', keys: { 520: { frontX: 27, frontY: -27, hipX: -7, gloveY: -40, throwY: -40, lean: -0.1 }, 640: { frontX: 28, frontY: -32, hipX: -8, headX: -8, gloveY: -43, throwY: -43, lean: -0.13 }, 770: { frontX: 27, frontY: -21, gloveY: -38 } }, stride: { frontX: 2, frontY: -1 } },
  pause: { name: '二段', gloss: '上げた足を一度下ろし、また上げる', keys: { 520: { frontX: 21, frontY: -7 }, 640: { frontX: 23, frontY: -23, gloveY: -35, throwY: -35 } }, first: { frontX: 23, frontY: -21 } },
  quick: { name: 'すり足', gloss: 'クイック', keys: { 520: { frontX: 15, frontY: -5, hipX: -2, throwY: -24, gloveY: -24 }, 640: { frontX: 16, frontY: -6, hipX: -2, throwY: -25, gloveY: -25 }, 770: { frontX: 18, frontY: -6, hipX: 0 } }, stride: { frontX: -4, frontY: 3, groundY: 1 } },
};
const plus = (key, change = {}) => ({ ...key, ...Object.fromEntries(Object.entries(change).map(([name, value]) => [name, key[name] + value])) });
// 前の足をうしろへ引く投げ方では、足が画面の下へ出ないよう、少し前（奥）に立つ
const FORWARD = 11;
const HEIGHTS = ['throwY', 'gloveY', 'hipY', 'headY', 'frontY', 'pivotY', 'groundY'];
const forwardOf = ({ setup, legend } = {}) => (SETUPS[setup]?.isFacing || legendForm(PITCH_LEGENDS, legend).isForward ? FORWARD : 0);
const stand = (key, style) => plus(key, Object.fromEntries(HEIGHTS.map((name) => [name, -forwardOf(style)])));
const baseOf = (setup, legend) => plus(plus(SET, SETUPS[setup]?.set), legendForm(PITCH_LEGENDS, legend).set);
const setOf = ({ setup, legend } = {}) => stand(baseOf(setup, legend), { setup, legend });
function buildThrow(arm, setup, kick, legend) {
  const { keys: unique = {}, extra: between = [], hurryMs = 0 } = legendForm(PITCH_LEGENDS, legend); // 伝説ノ型だけの姿
  const { keys } = ARMS[arm] ?? ARMS.over;
  const { steps: lead = [], stride: wide, leadMs = 0, twist, keys: own = {} } = SETUPS[setup] ?? {};
  const { keys: kicks = {}, first, stride } = twist ? {} : KICKS[kick] ?? {}; // 竜巻は、足の上げ方が決まっている
  const set = baseOf(setup, legend);
  const start = lead.length ? [{ ...set, at: -leadMs }] : [{ ...set, at: 0 }, { ...set, at: Math.max(150, hurryMs) }];
  const main = STEPS.slice(2).filter(({ at }) => (!twist || at > 700) && unique[at] !== null).map((step) => {
    const made = { ...step, ...kicks[step.at], ...keys[step.at], ...own[step.at], ...unique[step.at] };
    return step.at >= 890 ? plus(plus(made, stride), wide) : made;
  });
  const extra = first ? [{ ...STEPS[2], ...lead[lead.length - 1], ...first, at: 335 }] : []; // 二段の、1回目
  const added = between.map((step) => ({ ...STEPS[3], ...step }));
  return createCurve([...start, ...lead.map((step) => ({ ...set, ...step })), ...extra, ...added, ...main].sort((a, b) => a.at - b.at).map((key) => stand(key, { setup, legend })), NAMES);
}
const LAST = STEPS[STEPS.length - 1];
const curves = new Map();
// style は { arm, setup, kick }。投げ方だけなら、名前を渡してもよい
function formOf(style = {}) {
  const { arm = 'over', setup = 'chest', kick = 'normal', legend = '' } = typeof style === 'string' ? { arm: style } : style;
  const id = `${arm}/${setup}/${kick}/${legend}`;
  if (!curves.has(id)) curves.set(id, buildThrow(arm, setup, kick, legend));
  return curves.get(id);
}

// 背中の向き。side=三塁側を向く、square=本塁に正対、open=一塁側へひねり切る
function backView(ms, { isFacing, turnMs, twist } = {}) {
  if (isFacing && ms < turnMs) return 'square';
  const turned = twist?.filter(([at]) => ms >= at).pop()?.[1];
  if (turned && turned !== 'side') return turned; // こちらに胸や顔が見える
  if (ms < 1030) return 'side';
  if (ms >= 1450) return 'square';
  return ms < 1150 ? 'square' : 'open';
}

// 足を上げる運びより前に、あと何ミリ秒いるか
export const leadMsOf = ({ setup, legend } = {}) => (SETUPS[setup]?.leadMs ?? 0) - (legendForm(PITCH_LEGENDS, legend).hurryMs ?? 0);

export function throwForm(ms, style) {
  const form = formOf(style);
  const isWhipping = ms > TRAIL_FROM_MS && ms < TRAIL_TO_MS;
  const trail = isWhipping
    ? [50, 40, 30, 20, 10, 0].map((before) => form(Math.max(TRAIL_FROM_MS, ms - before)))
    : [];
  const [lookFrom, lookTo] = legendForm(PITCH_LEGENDS, style?.legend).look ?? [Infinity, 0];
  return { ...form(ms), isLookingAway: ms >= lookFrom && ms < lookTo, back: backView(ms, SETUPS[style?.setup]), hasBall: ms < RELEASE_MS, forward: forwardOf(style), pivotDustMs: ms - (SETUPS[style?.setup]?.pivotMs ?? Infinity), trail };
}

// 投げ終えた姿から、次の球の構えへ戻る。q は 0〜1
export function resetSet(q, style = {}) {
  const SET = setOf(style);
  const finish = stand({ ...LAST, ...SETUPS[style.setup]?.keys?.[LAST.at] }, style);
  const eased = smooth(q);
  const form = Object.fromEntries(NAMES.map((name) => [name, finish[name] + (SET[name] - finish[name]) * eased]));
  // グラブは、体の前を通って戻る。胸の横に出てから、手前に描く
  return { ...form, gloveZ: q > 0.85 ? 1 : -1, back: q < 0.5 || SETUPS[style.setup]?.isFacing ? 'square' : 'side', hasBall: q > 0.6, forward: forwardOf(style), trail: [] };
}

// 本塁を見て待つ姿。ゆっくり息をする
export function setForm(ms = 0, style = {}) {
  const SET = setOf(style);
  const phase = (ms / SWAY_MS) * Math.PI * 2;
  const breath = Math.sin(phase);
  return {
    ...SET,
    hipY: SET.hipY + breath * 0.6,
    headY: SET.headY + breath,
    throwY: SET.throwY + breath,
    gloveY: SET.gloveY + breath,
    back: SETUPS[style.setup]?.isFacing ? 'square' : 'side',
    hasBall: true,
    forward: forwardOf(style),
    trail: [],
  };
}

// 投げる前の姿。所作（routines.js）をしてから、本塁を見て待つ
export function readyForm(entryMs, routineId, style = {}) {
  const routine = PITCH_ROUTINES[routineId] ?? CLUTCH_PITCH[routineId];
  const pose = routinePose(routine, setOf(style), entryMs);
  if (!pose) return setForm(Math.max(0, entryMs - routineMs(routine)), style);
  return { ...pose, back: pose.isFront || SETUPS[style.setup]?.isFacing ? 'square' : 'side', hasBall: !pose.isBare, forward: forwardOf(style), trail: [] };
}

// 指先にかかった球の、手の中心からのずれ
const FINGER_REACH = 10;
export const ballOnFingers = ({ throwX, throwY, wrist }) => {
  const around = (wrist * Math.PI) / 180;
  return { x: throwX + Math.sin(around) * FINGER_REACH, y: throwY - Math.cos(around) * FINGER_REACH };
};

// 球が手を離れる位置
export const releasePoint = (arm) => ballOnFingers(formOf(arm)(RELEASE_MS));
