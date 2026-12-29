// 打者の構えと打ち方（足の構え3種類・打法5種類・振り方3種類）と、バント。右打ちで作り、左打ちは duel_view.js が左右を返して描く。投手から見た姿なので、本塁は画面の左、投手側は手前になる。
// x・y は足元の中心からのドット数（右と下が正）。時間はミリ秒で、CONTACT_MS が球を打つ瞬間。
//
// バットは向きで持つ。turn は真上から見た向きで、0=捕手側（奥）、90=本塁側（左）、180=投手側（手前）、270=背中側（右）。
// lift は水平からの上向きの角度。奥や手前を向くと短く見えるのは、batLine が計算する。

import { createCurve } from './form_curve.js';
import { ARRIVE, CLUTCH_BAT, enterMs, walkPose } from './clutch_routines.js';
import { BAT_ROUTINES, routineMs, routinePose } from './routines.js';

export const CONTACT_MS = 1450;
const LAUNCH_MS = CONTACT_MS - 75; // 振り始め
const LIFT_MS = CONTACT_MS - 330; // 足を上げきったところ
const THROUGH_MS = CONTACT_MS - 215; // 振り子打法の足が、体の下を通るところ
const STEP_MS = CONTACT_MS - 140; // 踏み込んだところ
const TAKE_HOLD_MS = 180;
const TAKE_BACK_MS = 320;
export const FINISH_MS = CONTACT_MS + 300;
export const BAT_LENGTH = 48;
const SWAY_MS = 1500; // 構えているあいだ、体重を移す1往復の時間
const DEPTH_TO_Y = 0.36; // 手前へ出たものを、画面の下へずらす割合

// 足はスクエアスタンス。front は投手側（手前）の左足、back は捕手側（奥）の右足で、2つとも本塁から同じ距離に置く。
// 画面では奥行きになるので、x はほぼ同じで y が違う。つま先は本塁（左）を向く。踏み込みは投手のほう（y が増える向き）へ。
// handZ は手の奥行き。負なら捕手側（うしろの肩の近く）にあり、頭のうしろに隠れる。正なら体の前に出ている。
// frontTilt は投手側の足の傾き。正ならかかとを上げてつま先を下げ、負ならつま先を上げる。
// frontZ が負なら、投手側の足を捕手のほうへ引いていて、体の奥に隠れる。
// hipY が大きいほど腰を落とす。headX を負にすると、本塁側へ顔を出す
const STANCE = {
  handX: -28, handY: -29, handZ: -1, turn: 25, lift: 78,
  hipX: 2, hipY: 2, headX: -2, headY: 3, lean: 0,
  frontX: 1, frontY: 6, frontTilt: 0, frontZ: 1, backX: -1, backY: -5,
};

// 足の構え。set=構え、lift=足を上げたとき、step=踏み込んだとき、の、ふつう（並行）からの足し引き。
// 開いた構えは、踏み込みで並行に戻す。閉じた構えは、閉じたまま踏み込み、体の開きを遅らせる
export const STANCES = {
  square: { name: '並行', gloss: 'スクエア' },
  open: { name: '開き', gloss: 'オープン', set: { frontX: 13, backX: -4, headX: -3, hipX: 2 }, lift: { frontX: 8 } },
  closed: { name: '閉じ', gloss: 'クローズド', set: { frontX: -14, backX: 6, headX: 3, hipX: -2, handX: 2 }, lift: { frontX: -10, handX: 1 }, step: { frontX: -9, handX: 1 }, lateMs: 25 },
};

// 打法（間の取り方）。値は、その場面での姿そのもの。lean は、足を上げる前に入る動き
export const METHODS = {
  normal: { name: '普通', gloss: '' },
  // 体の正面に立て、肩の力を抜く。いちど手を下げる反動で、うしろへ引く
  kannushi: {
    name: '神主打法', gloss: '体の前に立てる', isStill: true,
    set: { handX: -36, handY: -22, handZ: 1, turn: 90, lift: 86, headY: 1, hipY: 0 },
    lean: { before: 230, handX: -32, handY: -15, handZ: 1, turn: 60, lift: 80, headY: 2, lean: -0.03 }, lift: { handX: -26, handY: -37, turn: -30, lift: 52, frontY: 1 },
  },
  // 頭の高さを変えず、うしろの足1本に長く乗る
  flamingo: {
    name: '一本足打法', gloss: '足を高く上げる', holdLift: 270,
    set: { handX: -28, handY: -32 }, lift: { frontX: -6, frontY: -18, frontTilt: 0.35, hipX: 5, hipY: 2, headX: 1, headY: 3, lean: 0.05, handX: -27, handY: -38, turn: 5, lift: 74 }, step: { headY: 3 },
  },
  // 投手側の足を振り子のように使う。地面すれすれに、うしろの足の横まで引き、同じ道を戻して、ふつうの幅で踏み込む。
  // 目線がぶれないよう、頭と上体は構えた所から動かさない
  pendulum: {
    name: '振り子打法', gloss: '前の足を後ろへ引く', sway: 0.8, tap: { y: -3, x: 0, tilt: 0.3 },
    set: { handX: -29, handY: -31, turn: 60, lift: 80, headY: 1, hipY: 0 },
    lean: { before: 300, hipX: 1, hipY: 1, headX: -2, headY: 2, handX: -30, handY: -29, frontY: 7 },
    holdLift: 70,
    lift: { frontX: -10, frontY: -10, frontTilt: 0.3, frontZ: -1, hipX: 3, hipY: 1, headX: -1, headY: 2, lean: 0, handX: -27, handY: -35 },
    swingThrough: { frontX: -5, frontY: 1, frontTilt: 0.15, frontZ: 1 }, step: { frontY: 9, hipX: 1, hipY: 2, headX: -1, headY: 3, lean: 0.01 },
  },
  // 足を上げない。つま先を地面につけたまま、かかとを上げ、ひざを内へ入れて間を取る。かかとを下ろすのが、振り始めの合図
  slide: {
    name: 'すり足打法', gloss: 'かかとだけ上げる', staysDown: true, sway: 0.6, tap: { y: 0, x: 0, tilt: 0.35 },
    set: { handX: -27, handY: -32, hipY: 3 },
    lift: { frontX: 0, frontY: 3, frontTilt: 0.6, hipX: 4, hipY: 3, headX: 0, headY: 4, lean: 0.05, handY: -36 }, step: { frontY: 8, headX: 0 },
  },
};

// 振り方の違い。set=構え、raise=足を上げたとき、back=ためるとき、step=踏み込んだとき、path=球をとらえる前後（打つ瞬間からのミリ秒ごと）、finish=振り抜いたとき、の足し引き。
// contact は path のすべての場面に足す。length はバットの長さ（巧打は短く持つ）
export const SWINGS = {
  normal: {},
  // 足を広く取り、うしろの足に深く乗ってためる。下から上への軌道で、体の前（投手寄り）でとらえ、高い位置まで大きく振り抜く
  power: {
    set: { frontY: 2, backY: -1, hipX: 1, hipY: 1 }, raise: { frontY: -4, hipX: 2 },
    back: { handX: 3, handY: -6, turn: -38, hipX: 4, hipY: 1, lean: 0.05 }, step: { frontY: 3 },
    contact: { hipX: -4, hipY: 1, headX: -1, headY: 1, lean: 0.05 },
    path: { [-48]: { handY: 3, lift: -7 }, [-24]: { handY: 4, lift: -9 }, 0: { turn: 10, handY: -2 }, 38: { turn: 8, handY: -5, lift: 13 }, 80: { turn: 8, handY: -8, lift: 22 } },
    finish: { handX: 5, handY: -14, turn: 40, lift: 20, hipX: -5, headX: -1, lean: 0.12 }, finishMs: 80,
  },
  // 足をあまり上げず、短く持って、反動を小さくする。地面と平行の軌道で、体の近くまで引きつけてとらえ、手を小さく回して胸の前で止める
  compact: {
    raise: { frontY: 5, hipX: -2 },
    back: { handX: -2, handY: 7, turn: 26, lift: 12 }, step: { frontY: -1 },
    contact: { handX: -5, hipX: 2, headX: 1, lean: -0.04 },
    path: { [-48]: { handY: 1 }, [-24]: { turn: -4, handY: 1, lift: 2 }, 0: { turn: -14, handX: -1, handY: 3 }, 38: { turn: -10, handY: 1, lift: 5 }, 80: { turn: -8, handY: -1, lift: 4 } },
    finish: { handX: -19, handY: 9, turn: -50, lift: -14, hipX: 2, headX: 1, lean: -0.05 }, finishMs: -40, length: 39,
  },
};

const BASE_FORM = [
  { at: 0, ...STANCE },
  { at: CONTACT_MS - 650, ...STANCE },
  // 足を上げ、体重をうしろの足へ。手は、つられて少しうしろ・上へ上がるだけ
  { at: LIFT_MS, handX: -27, handY: -35, handZ: -1, turn: -20, lift: 60, hipX: 6, hipY: 1, headX: 3, headY: 2, lean: 0.04, frontX: 0, frontY: -3, frontTilt: 0, frontZ: 1, backX: -1, backY: -4 },
  // 踏み込んで腰を沈める。手はうしろに残し、体との間に「割れ」を作る
  { at: STEP_MS, handX: -27, handY: -35, handZ: -1, turn: -30, lift: 56, hipX: 0, hipY: 3, headX: 1, headY: 4, lean: 0.03, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: -1, backY: -4 },
  // 握りの端（グリップエンド）から出す。バットの先はまだ寝かせず、うしろに残す
  { at: LAUNCH_MS, handX: -29, handY: -27, handZ: -0.6, turn: -8, lift: 40, hipX: -2, hipY: 4, headX: 0, headY: 4, lean: 0.05, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 0, backY: -4 },
  { at: CONTACT_MS - 48, handX: -23, handY: -25, handZ: 0.6, turn: 20, lift: 17, hipX: -3, hipY: 4, headX: 0, headY: 4, lean: 0.07, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 1, backY: -5 },
  { at: CONTACT_MS - 24, handX: -14, handY: -25, handZ: 1, turn: 56, lift: 3, hipX: -4, hipY: 4, headX: -1, headY: 4, lean: 0.09, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 2, backY: -5 },
  // 手は体の近くを通し、バットの芯（先寄り）で球をとらえる。顔を残して、上の手で押し込む
  { at: CONTACT_MS, handX: -9, handY: -24, handZ: 1, turn: 94, lift: -5, hipX: -4, hipY: 4, headX: -1, headY: 4, lean: 0.1, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 2, backY: -6 },
  // 手首を返さず、両手を投手のほうへ大きく伸ばす
  { at: CONTACT_MS + 38, handX: -10, handY: -16, handZ: 1, turn: 126, lift: -7, hipX: -4, hipY: 4, headX: -2, headY: 4, lean: 0.11, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 2, backY: -7 },
  { at: CONTACT_MS + 80, handX: -3, handY: -11, handZ: 1, turn: 164, lift: -5, hipX: -4, hipY: 3, headX: -2, headY: 4, lean: 0.11, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 2, backY: -7 },
  // 伸ばしきってから手首が返り、肩口へ振り抜く
  { at: CONTACT_MS + 122, handX: 9, handY: -14, handZ: 1, turn: 218, lift: 5, hipX: -4, hipY: 2, headX: 0, headY: 3, lean: 0.1, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 2, backY: -7 },
  { at: CONTACT_MS + 172, handX: 20, handY: -25, handZ: 1, turn: 272, lift: 20, hipX: -4, hipY: 1, headX: -1, headY: 2, lean: 0.09, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 2, backY: -6 },
  { at: FINISH_MS, handX: 25, handY: -34, handZ: 1, turn: 324, lift: 38, hipX: -3, hipY: 1, headX: -2, headY: 1, lean: 0.08, frontX: 1, frontY: 9, frontTilt: 0, frontZ: 1, backX: 1, backY: -6 },
];

const smooth = (q) => q * q * (3 - 2 * q);
const add = (key, change = {}) => ({ ...key, ...Object.fromEntries(Object.entries(change).map(([name, value]) => [name, key[name] + value])) });

function buildForm(stanceId, methodId, swingId) {
  const stance = STANCES[stanceId] ?? STANCES.square;
  const method = METHODS[methodId] ?? METHODS.normal;
  const swing = SWINGS[swingId] ?? SWINGS.normal;
  const set = add(add({ ...STANCE, ...method.set }, stance.set), swing.set);
  const [first, ready, lifted, stepped, ...sweep] = BASE_FORM;
  // 振り子打法で引いた足は、どの構えでも、うしろの足の横に来る
  const liftChange = method.swingThrough ? { ...stance.lift, frontX: 0 } : stance.lift;
  const lift = add(add(add({ ...lifted, ...method.lift }, liftChange), swing.back), method.staysDown ? {} : swing.raise);
  const step = add(add(add({ ...stepped, ...method.step }, stance.step), swing.back), swing.step);
  const feet = { frontX: step.frontX, frontY: step.frontY };
  const liftStart = LIFT_MS - (method.holdLift ?? 0);
  const { before, ...leanChange } = method.lean ?? {};
  const through = method.swingThrough && { ...lift, ...add(method.swingThrough, { frontX: (stance.lift?.frontX ?? 0) / 2 }), hipX: (lift.hipX + step.hipX) / 2, headX: (lift.headX + step.headX) / 2, at: THROUGH_MS };
  const keys = [
    { ...first, ...set },
    { ...ready, ...set, at: Math.min(ready.at, LIFT_MS - 320 - (before ? 90 : method.holdLift ?? 0)) },
    ...(before ? [{ ...add(add({ ...STANCE, ...method.set, ...leanChange }, stance.set), swing.set), at: LIFT_MS - before }] : []),
    ...(method.holdLift ? [{ ...lift, at: liftStart }] : []),
    lift, ...(through ? [through] : []), step,
    ...sweep.map((key) => {
      const isFinish = key.at > CONTACT_MS + 100;
      const turned = isFinish ? add({ ...key, ...feet }, swing.finish) : add(add({ ...key, ...feet }, swing.contact), swing.path?.[key.at - CONTACT_MS]);
      return key.at === FINISH_MS ? { ...turned, at: FINISH_MS + (swing.finishMs ?? 0) } : turned;
    }),
  ];
  return { set, keys, tap: method.tap, curve: createCurve(keys, Object.keys(STANCE)), length: swing.length ?? BAT_LENGTH, isStill: method.isStill, sway: method.sway ?? 1, lateMs: stance.lateMs ?? 0 };
}

// style は { stance, method, swing }
const forms = new Map();
function formOf({ stance = 'square', method = 'normal', swing = 'normal' } = {}) {
  const id = `${stance}/${method}/${swing}`;
  if (!forms.has(id)) forms.set(id, buildForm(stance, method, swing));
  return forms.get(id);
}

const sampleForm = (ms, { curve, length }) => ({ ...curve(ms), length });

// 腰と胸は、手より先に回り始める
const HIP_LEAD_MS = 40;
function chestView(ms, lateMs) {
  if (ms < LAUNCH_MS - HIP_LEAD_MS + lateMs) return 'side';
  return ms < CONTACT_MS + 90 ? 'front' : 'open';
}

// 振るフォーム。trail は、直前にバットが通った場所（残像）
export function swingForm(ms, style) {
  const form = formOf(style);
  const isSweeping = ms > LAUNCH_MS + 10 && ms < FINISH_MS - 60;
  const trail = isSweeping ? [64, 56, 48, 40, 32, 24, 16, 8, 0].map((before) => sampleForm(Math.max(LAUNCH_MS, ms - before), form)) : [];
  return { ...sampleForm(ms, form), chest: chestView(ms, form.lateMs), isHeadSide: ms < CONTACT_MS + 60, trail };
}

const mixForm = (from, to, q) => Object.fromEntries(
  Object.keys(STANCE).map((name) => [name, from[name] + (to[name] - from[name]) * q]),
);
const STILL = { chest: 'side', isHeadSide: true, trail: [] };

// 見送るフォーム。踏み込んだところで手を止め、構えに戻る
export function takeForm(ms, style) {
  if (ms <= STEP_MS) return swingForm(ms, style);
  const form = formOf(style);
  const q = smooth(Math.min(1, (ms - STEP_MS - TAKE_HOLD_MS) / TAKE_BACK_MS));
  return { ...mixForm(sampleForm(STEP_MS, form), form.set, ms < STEP_MS + TAKE_HOLD_MS ? 0 : q), length: form.length, ...STILL };
}

// バントの構え。投手へ体を正対させて両足を左右に開き、バットを本塁の上に寝かせる。slide は、先のほうを持つ手の位置（バットの長さに対する割合）
const BUNT = {
  handX: -3, handY: -18, handZ: 1, turn: 94, lift: 8,
  hipX: -3, hipY: 5, headX: -5, headY: 6, lean: 0,
  frontX: 11, frontY: 3, frontTilt: 0, frontZ: 1, backX: -10, backY: 0,
};
const BUNT_SLIDE = 0.46;
// 寝かせ始める時刻と、寝かせ終わる時刻。セーフティは、投げたあとまでふつうの構えで隠す
const BUNT_TURN = {
  bunt: { from: CONTACT_MS - 820, to: CONTACT_MS - 520 },
  safety: { from: CONTACT_MS - 260, to: CONTACT_MS - 70 },
};
const BUNT_GIVE = { x: 3, y: 1, ms: 90, backMs: 200 }; // 当たった勢いを吸うように、手を引く量と時間

function giveAt(ms) {
  const since = ms - CONTACT_MS;
  if (since <= 0) return 0;
  return since < BUNT_GIVE.ms ? since / BUNT_GIVE.ms : Math.max(0, 1 - (since - BUNT_GIVE.ms) / BUNT_GIVE.backMs);
}

function blendBunt(q, style) {
  return { ...mixForm(formOf(style).set, BUNT, q), slide: BUNT_SLIDE * q, chest: q < 0.5 ? 'side' : 'front', isHeadSide: q < 0.5, isFacing: q >= 0.5, trail: [] };
}

// バントのフォーム。buntStyle は bunt（早めに構える）か safety（直前まで隠す）
export function buntForm(ms, buntStyle = 'bunt', style = undefined) {
  const { from, to } = BUNT_TURN[buntStyle];
  const form = blendBunt(smooth(Math.min(1, Math.max(0, (ms - from) / (to - from)))), style);
  const give = giveAt(ms);
  return { ...form, handX: form.handX + BUNT_GIVE.x * give, handY: form.handY + BUNT_GIVE.y * give };
}

// バントの構えから、次の球の構えへ戻る。q は 0〜1
export function resetBunt(q, style) {
  return blendBunt(1 - smooth(q), style);
}

// 振り終えた姿から、次の球の構えへ戻る。q は 0〜1
export function resetStance(q, style) {
  const { keys, set, length } = formOf(style);
  const finish = keys[keys.length - 1];
  // バットは背中側を回って、短いほうの向きで戻す
  const form = mixForm(finish, { ...set, turn: set.turn + 360 }, smooth(q));
  return { ...form, length, ...STILL, chest: q < 0.4 ? 'open' : q < 0.7 ? 'front' : 'side' };
}

// 構え。体重を小さく左右へ移しながら、バットの先で円を描く
export function stanceForm(ms = 0, style = undefined) {
  const { set, length, isStill, sway: rhythm, tap = { x: 0, y: 0, tilt: 0 } } = formOf(style);
  const circle = isStill ? 0.25 : 1; // 神主打法は、バットをほとんど動かさない
  const phase = (ms / SWAY_MS) * Math.PI * 2;
  const sway = Math.sin(phase) * rhythm;
  const beat = Math.max(0, Math.sin(phase * 2)); // 前の足で、軽く拍子を取る
  return {
    ...set,
    length,
    frontX: set.frontX + tap.x * beat,
    frontY: set.frontY + tap.y * beat,
    frontTilt: tap.tilt * beat,
    hipX: set.hipX + sway * 1.5,
    hipY: set.hipY + Math.cos(phase * 2) * 0.7,
    headX: set.headX + sway * 0.8,
    handX: set.handX + sway * 0.8,
    handY: set.handY + Math.cos(phase * 2) * 0.8,
    turn: set.turn + Math.sin(phase) * 50 * circle,
    lift: set.lift - (3 - Math.cos(phase) * 3) * circle,
    chest: 'side',
    isHeadSide: true,
    trail: [],
  };
}

const PLAIN = { stance: 'square', method: 'normal', swing: 'normal' }; // 歩くあいだは、だれでもふつうの足。開いた構えや閉じた構えは、打席に着いてから

// 打席に着いたあと。しぐさ（ARRIVE）があれば先に見せてから、打席での所作に移る
function afterEntrance(ms, { entrance: { arrive }, ...style }) {
  const arriveMs = routineMs(ARRIVE[arrive]);
  return ms < arriveMs ? entryForm(ms, { ...style, routine: arrive }) : entryForm(ms - arriveMs, style);
}

// 打席に入ったときの姿。所作（routines.js）をしてから、いつもの構えに入る。entryMs は、打席に入ってからの時間
export function entryForm(entryMs, style = {}) {
  const routine = BAT_ROUTINES[style.routine] ?? CLUTCH_BAT[style.routine] ?? ARRIVE[style.routine];
  const { set, length } = formOf(style);
  const { entrance } = style;
  if (entrance) { // 好機と窮地では、次の打者の円から歩いてくる
    const enteredMs = enterMs(entrance, style.isLeft);
    if (entryMs >= enteredMs) return afterEntrance(entryMs - enteredMs, style);
    const walking = walkPose(entryMs, set, entrance, style.isLeft, formOf(PLAIN).set);
    return { ...walking, length, ...STILL, ...(walking.isFront ? { chest: 'front', isHeadSide: false } : {}) };
  }
  const pose = routinePose(routine, set, entryMs);
  if (!pose) return stanceForm(Math.max(0, entryMs - routineMs(routine)), style);
  return { ...pose, length, ...STILL, ...(pose.isFront ? { chest: 'front', isHeadSide: false } : {}) };
}

// 握りの位置から見た、バットの先の位置と、手前（正）か奥（負）か
export function batLine({ turn, lift, length = BAT_LENGTH }) {
  const around = (turn * Math.PI) / 180;
  const up = (lift * Math.PI) / 180;
  const depth = -Math.cos(around) * Math.cos(up);
  return {
    x: -Math.sin(around) * Math.cos(up) * length,
    y: (-Math.sin(up) + depth * DEPTH_TO_Y) * length,
    depth,
  };
}
