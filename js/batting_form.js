// 打者の構えと打ち方（足の構え3種類・打法5種類・振り方3種類）と、バント。右打ちで作り、左打ちは duel_view.js が左右を返して描く。投手から見た姿なので、本塁は画面の左、投手側は手前になる。
// x・y は足元の中心からのドット数（右と下が正）。時間はミリ秒で、CONTACT_MS が球を打つ瞬間。
//
// バットは向きで持つ。turn は真上から見た向きで、0=捕手側（奥）、90=本塁側（左）、180=投手側（手前）、270=背中側（右）。
// lift は水平からの上向きの角度。奥や手前を向くと短く見えるのは、batLine が計算する。

import { createCurve } from './form_curve.js';
import { BAT_LEGENDS, legendForm } from './legends.js';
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
  wide: { name: '広め', gloss: 'ワイド', set: { frontX: 6, frontY: 2, backX: -7, backY: -2, hipY: 8, headY: 9, handY: 9 }, lift: { frontX: 5, frontY: 5, backX: -6, backY: -2, hipY: 6, headY: 6, handY: 4 }, step: { backX: -4, backY: -2, hipY: 2, headY: 2 } },
  narrow: { name: '狭め', gloss: 'ナロー', set: { frontY: -6, backY: 4, hipY: -5, headY: -8, handY: -8 }, lift: { hipY: -3, headY: -5, handY: -4 } },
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
  // 足をまったく動かさない。腰の回転だけで振る
  nostep: {
    name: '足上げず', gloss: 'ノーステップ', staysDown: true, sway: 0.5, tap: { y: 0, x: 0, tilt: 0 },
    set: { frontY: 8, hipY: 4, headY: 4 },
    lift: { frontX: 1, frontY: 8, hipX: 5, hipY: 5, headX: 1, headY: 5, lean: 0.05, turn: -28 }, step: { frontY: 8, hipY: 5 },
  },
  // 手を一度下げて、その反動で引き上げる
  hitch: {
    name: '反動打法', gloss: 'ヒッチ', sway: 1.2, tap: { y: -2, x: 0, tilt: 0.2 },
    lean: { before: 250, handX: -27, handY: -13, turn: 40, lift: 66, hipY: 4, headY: 5 }, lift: { handY: -42, turn: -15, lift: 66 },
  },
};

// バットの構え。足の構え・打法と組み合わせる。足を上げるときには、どの構えからも、いつもの引いた形になる
export const HOLDS = {
  plain: { name: '普通', gloss: '' },
  flat: { name: '寝かせ', gloss: 'バットを寝かせる', circle: 0.12, set: { handX: -27, handY: -37, handZ: 1, turn: 82, lift: 8 } },
  carry: { name: '担ぎ', gloss: '肩に担いで待つ', circle: 0.08, set: { handX: -12, handY: -21, handZ: 1, turn: -72, lift: 34 } },
  crouch: { name: '低め', gloss: '身をかがめる', circle: 0.7, set: { handX: -29, handY: -19, hipX: 4, hipY: 10, headX: -6, headY: 14, lean: -0.06 } },
  loose: { name: '脱力', gloss: 'だらりと下げる', circle: 0.25, set: { handX: -21, handY: -13, handZ: 1, turn: 78, lift: 14, hipY: 4, headX: -3, headY: 7 } },
  front: { name: '突き出し', gloss: '体の前へ出す', circle: 0.3, set: { handX: -39, handY: -27, handZ: 1, turn: 128, lift: 62 } },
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

// バットの軌道。path は、球をとらえる前後の、いつもの道からのちがい。body は、球をとらえる間の体
export const PATHS = {
  level: { name: '水平', gloss: 'レベル' },
  upper: {
    name: 'すくい上げ', gloss: 'アッパー', body: { hipX: 2, lean: -0.04 },
    path: { [-75]: { handY: 5, lift: -14 }, [-48]: { handY: 4, lift: -20 }, [-24]: { handY: 1, lift: -24 }, 0: { handY: -6, lift: -13 }, 38: { handY: -13, lift: 14 }, 80: { handY: -20, lift: 34 }, 122: { handY: -22, lift: 34 }, 172: { handY: -18, lift: 26 }, 300: { handY: -14, lift: 18 } },
  },
  down: {
    name: 'たたきつけ', gloss: 'ダウン',
    path: { [-75]: { handY: -13, lift: 24 }, [-48]: { handY: -15, lift: 36 }, [-24]: { handY: -11, lift: 24 }, 0: { handY: 0, lift: 4 }, 38: { handY: 5, lift: -14 }, 80: { handY: 7, lift: -24 }, 122: { handY: 7, lift: -24 }, 172: { handY: 9, lift: -24 }, 300: { handY: 11, lift: -26 } },
  },
  inside: {
    name: '内から', gloss: 'インサイドアウト',
    path: { [-75]: { handX: 7, turn: -14 }, [-48]: { handX: 9, turn: -30, lift: 8 }, [-24]: { handX: 6, turn: -32, lift: 6 }, 0: { handX: -2, turn: -16 }, 38: { handX: -12, turn: -24 }, 80: { handX: -14, turn: -30 }, 122: { handX: -8, turn: -22 } },
  },
  door: {
    name: '遠回り', gloss: 'ドアスイング', body: { hipX: 2, lean: 0.03 },
    path: { [-75]: { handX: -10, turn: 34, lift: -24 }, [-48]: { handX: -15, turn: 40, lift: -12 }, [-24]: { handX: -14, turn: 26 }, 0: { handX: -4, turn: 6 }, 38: { handX: -12, turn: 6 }, 80: { handX: -12, turn: 4 }, 122: { handX: 2 }, 172: { handX: 7 }, 300: { handX: 8 } },
  },
  golf: {
    name: 'かち上げ', gloss: 'ゴルフ打ち', body: { hipY: 5, headY: 5, lean: -0.08 },
    path: { [-75]: { handY: 11, lift: -34 }, [-48]: { handY: 9, lift: -42 }, [-24]: { handY: 4, lift: -42 }, 0: { handY: -5, lift: -18 }, 38: { handY: -18, lift: 28 }, 80: { handY: -34, lift: 60 }, 122: { handY: -40, lift: 62 }, 172: { handY: -32, lift: 44 }, 300: { handY: -24, lift: 30 } },
  },
  chop: {
    name: '大根切り', gloss: '真上から打ち下ろす', body: { hipY: -2, headY: -3 },
    path: { [-75]: { handY: -28, lift: 34 }, [-48]: { handY: -36, lift: 64 }, [-24]: { handY: -28, lift: 56 }, 0: { handY: -4, lift: 12 }, 38: { handY: 5, lift: -24 }, 80: { handY: 7, lift: -42 }, 122: { handY: 7, lift: -44 }, 172: { handY: 12, lift: -48 }, 300: { handY: 15, lift: -50 } },
  },
};

// 振り抜き（フォロースルー）。keys は、打ったあとの姿そのもの。off は、バットから離した手の場所
export const FINISHES = {
  both: { name: '両手', gloss: '最後まで両手で振り抜く' },
  high: { name: '片手高々', gloss: '片手で、高くかかげる', off: { x: -17, y: -19 }, keys: { 172: { handX: 21, handY: -44, turn: 268, lift: 46 }, 300: { handX: 20, handY: -66, turn: 290, lift: 74, headX: -3, headY: -1, hipY: 0 } } },
  sweep: { name: '払い', gloss: '片手で、横へ払う', off: { x: -18, y: -17 }, keys: { 122: { handX: 12, handY: -18, turn: 214, lift: 2 }, 172: { handX: 25, handY: -20, turn: 250, lift: 4 }, 300: { handX: 31, handY: -22, turn: 272, lift: 8, lean: 0.12 } } },
  whip: { name: '鞭', gloss: '片手で、背中まで巻きつける', off: { x: -19, y: -23 }, keys: { 172: { handX: 26, handY: -34, turn: 290, lift: 26 }, 300: { handX: 10, handY: -27, turn: 428, lift: 14, lean: 0.14, hipX: -5 } } },
  stop: { name: '止め', gloss: '当てたところで止める', keys: { 122: { handX: -7, handY: -14, turn: 158, lift: 4, lean: 0.06 }, 172: { handX: -8, handY: -15, turn: 152, lift: 8, lean: 0.05 }, 300: { handX: -10, handY: -17, turn: 146, lift: 14, lean: 0.03 } } },
};
const OFF_FROM = 60; // 打ってから、片手を離すまで
const OFF_MS = 110;

// 打席の線（白い枠）から足が出ないように、前とうしろの端で止める
const BOX = { front: 8, back: -7 };
const inBox = (key) => ({ ...key, frontY: Math.min(BOX.front, key.frontY), backY: Math.max(BOX.back, key.backY) });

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

function buildForm(stanceId, methodId, swingId, holdId, pathId, finishId, legendId) {
  const legend = legendForm(BAT_LEGENDS, legendId); // 伝説ノ型だけの姿
  const route = PATHS[pathId] ?? PATHS.level;
  const finish = FINISHES[finishId] ?? FINISHES.both;
  const hold = HOLDS[holdId] ?? HOLDS.plain;
  const stance = STANCES[stanceId] ?? STANCES.square;
  const method = METHODS[methodId] ?? METHODS.normal;
  const swing = SWINGS[swingId] ?? SWINGS.normal;
  const set = { ...add(add({ ...STANCE, ...method.set, ...hold.set }, stance.set), swing.set), ...legend.set };
  const [first, ready, lifted, stepped, ...sweep] = BASE_FORM;
  // 振り子打法で引いた足は、どの構えでも、うしろの足の横に来る
  const liftChange = method.swingThrough ? { ...stance.lift, frontX: 0 } : stance.lift;
  const lift = add(add(add({ ...lifted, ...method.lift }, liftChange), swing.back), method.staysDown ? {} : swing.raise);
  Object.assign(lift, legend.lift);
  const step = add(add(add({ ...stepped, ...method.step }, stance.step), swing.back), swing.step);
  Object.assign(step, legend.step);
  const feet = { frontX: step.frontX, frontY: step.frontY };
  const liftStart = LIFT_MS - (method.holdLift ?? 0);
  const { before, ...leanChange } = legend.lean ?? method.lean ?? {};
  const through = method.swingThrough && { ...lift, ...add(method.swingThrough, { frontX: (stance.lift?.frontX ?? 0) / 2 }), hipX: (lift.hipX + step.hipX) / 2, headX: (lift.headX + step.headX) / 2, at: THROUGH_MS };
  const keys = [
    { ...first, ...set },
    { ...ready, ...set, at: Math.min(ready.at, LIFT_MS - 320 - (before ? 90 : method.holdLift ?? 0)) },
    ...(before ? [{ ...add(add({ ...STANCE, ...method.set, ...hold.set, ...leanChange }, stance.set), swing.set), at: LIFT_MS - before }] : []),
    ...(method.holdLift ? [{ ...lift, at: liftStart }] : []),
    lift, ...(through ? [through] : []), step,
    ...sweep.map((key) => {
      const isFinish = key.at > CONTACT_MS + 100;
      const turned = isFinish ? add({ ...key, ...feet }, swing.finish) : add(add({ ...key, ...feet }, swing.contact), swing.path?.[key.at - CONTACT_MS]);
      const since = key.at - CONTACT_MS;
      const routed = add(since <= 80 ? add(turned, route.body) : turned, route.path?.[since]);
      const ended = { ...routed, ...finish.keys?.[since], ...legend.low, ...legend.end?.[since] };
      return key.at === FINISH_MS ? { ...ended, at: FINISH_MS + (swing.finishMs ?? 0) } : ended;
    }),
  ].map(inBox);
  return { set: inBox(set), keys, off: finish.off, tap: method.tap, curve: createCurve(keys, Object.keys(STANCE)), length: swing.length ?? BAT_LENGTH, circle: legend.circle ?? hold.circle ?? (method.isStill ? 0.25 : 1), view: legend.view, wave: legend.wave, sway: method.sway ?? 1, lateMs: stance.lateMs ?? 0 };
}

// style は { stance, method, swing }
const forms = new Map();
function formOf({ stance = 'square', method = 'normal', swing = 'normal', hold = 'plain', path = 'level', finish = 'both', legend = '' } = {}) {
  const id = [stance, method, swing, hold, path, finish, legend].join('/');
  if (!forms.has(id)) forms.set(id, buildForm(stance, method, swing, hold, path, finish, legend));
  return forms.get(id);
}

const sampleForm = (ms, { curve, length }) => ({ ...curve(ms), length });

// 腰と胸は、手より先に回り始める
const HIP_LEAD_MS = 40;
function chestView(ms, lateMs) {
  if (ms < LAUNCH_MS - HIP_LEAD_MS + lateMs) return 'side';
  return ms < CONTACT_MS + 90 ? 'front' : 'open';
}

// 片手を離した姿。q は、手がバットから離れていく割合
const withOff = (form, off, q) => (off && q > 0
  ? { ...form, isOff: true, offX: form.handX + (off.x - form.handX) * Math.min(1, q), offY: form.handY + (off.y - form.handY) * Math.min(1, q) } : form);

// 伝説ノ型で、構えのあいだだけ体の向きが違うもの。足を上げるころに、いつもの向きへ戻る
const VIEW_TO_MS = LIFT_MS - 60;
const standView = ({ view }) => (view ? { chest: view, isHeadSide: view !== 'front' } : {});

// バントの構えから打つ作戦（feint_tactics.js の偽装軽打）。早めにバットを寝かせ、投手が投げるころに引いて、構えなおす
const SLASH_TURN = { from: CONTACT_MS - 1120, to: CONTACT_MS - 860, hold: CONTACT_MS - 560, back: CONTACT_MS - 330 };
const slashShare = (ms) => smooth(Math.min(1, Math.max(0, (ms - SLASH_TURN.from) / (SLASH_TURN.to - SLASH_TURN.from)))) * (1 - smooth(Math.min(1, Math.max(0, (ms - SLASH_TURN.hold) / (SLASH_TURN.back - SLASH_TURN.hold)))));

// 振るフォーム。trail は、直前にバットが通った場所（残像）
export function swingForm(ms, style) {
  const q = style?.isSlash ? slashShare(ms) : 0;
  if (q > 0) return { ...blendBunt(q, style), ...mixForm(sampleForm(ms, formOf(style)), BUNT, q) }; // 引くときは、踏み込みの途中へつなぐ
  const form = formOf(style);
  const isSweeping = ms > LAUNCH_MS + 10 && ms < FINISH_MS - 60;
  const trail = isSweeping ? [64, 56, 48, 40, 32, 24, 16, 8, 0].map((before) => sampleForm(Math.max(LAUNCH_MS, ms - before), form)) : [];
  return { ...withOff(sampleForm(ms, form), form.off, (ms - CONTACT_MS - OFF_FROM) / OFF_MS), chest: chestView(ms, form.lateMs), isHeadSide: ms < CONTACT_MS + 60, trail, ...(ms < VIEW_TO_MS ? standView(form) : {}) };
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
  const { set, length, circle, view, wave = 0, sway: rhythm, tap = { x: 0, y: 0, tilt: 0 } } = formOf(style);
  const phase = (ms / SWAY_MS) * Math.PI * 2;
  const sway = Math.sin(phase) * rhythm;
  const beat = Math.max(0, Math.sin(phase * 2)); // 前の足で、軽く拍子を取る
  const curl = (late) => wave * Math.sin(phase * 2.5 - late); // コンニャク。下から上へ、波が伝わる
  return {
    ...set,
    length,
    frontX: set.frontX + tap.x * beat,
    frontY: set.frontY + tap.y * beat,
    frontTilt: tap.tilt * beat,
    hipX: set.hipX + sway * 1.5 + curl(0) * 5,
    hipY: set.hipY + Math.cos(phase * 2) * 0.7,
    headX: set.headX + sway * 0.8 + curl(1.1) * 7,
    lean: set.lean + curl(0.6) * 0.12,
    handX: set.handX + sway * 0.8 + curl(1.8) * 7,
    handY: set.handY + Math.cos(phase * 2) * 0.8,
    turn: set.turn + Math.sin(phase) * 50 * circle,
    lift: set.lift - (3 - Math.cos(phase) * 3) * circle + curl(2.4) * 24,
    chest: 'side',
    isHeadSide: true,
    trail: [],
    ...standView({ view }),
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
