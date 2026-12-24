// 打者の構えと打ち方（右打ち・1種類）と、バント。投手から見た姿なので、本塁は画面の左、投手側は手前になる。
// x・y は足元の中心からのドット数（右と下が正）。時間はミリ秒で、CONTACT_MS が球を打つ瞬間。
//
// バットは向きで持つ。turn は真上から見た向きで、0=捕手側（奥）、90=本塁側（左）、180=投手側（手前）、270=背中側（右）。
// lift は水平からの上向きの角度。奥や手前を向くと短く見えるのは、batLine が計算する。

export const CONTACT_MS = 1450;
const LAUNCH_MS = CONTACT_MS - 75; // 振り始め
const STEP_MS = CONTACT_MS - 140; // 踏み込んだところ
const TAKE_HOLD_MS = 180;
const TAKE_BACK_MS = 320;
export const FINISH_MS = CONTACT_MS + 270;
export const BAT_LENGTH = 48;
const SWAY_MS = 1500; // 構えているあいだ、体重を移す1往復の時間
const DEPTH_TO_Y = 0.36; // 手前へ出たものを、画面の下へずらす割合

// 足はスクエアスタンス。front は投手側（手前）の左足、back は捕手側（奥）の右足で、2つとも本塁から同じ距離に置く。
// 画面では奥行きになるので、x はほぼ同じで y が違う。つま先は本塁（左）を向く。踏み込みは投手のほう（y が増える向き）へ。
// hipY が大きいほど腰を落とす。headX を負にすると、本塁側へ顔を出す
const STANCE = {
  handX: -25, handY: -27, turn: 25, lift: 78,
  hipX: 2, hipY: 2, headX: -2, headY: 3,
  frontX: 1, frontY: 5, backX: -1, backY: -4,
};

// ease: ゆっくり動き出して、ゆっくり止まる区間。ないところは一定の速さで振り抜く
const FORM = [
  { at: 0, ...STANCE },
  { at: CONTACT_MS - 650, ...STANCE },
  // 足を上げ、体重を後ろ（右）へ移して、手を引く
  { at: CONTACT_MS - 330, ease: true, handX: -21, handY: -32, turn: -20, lift: 60, hipX: 6, hipY: 1, headX: 3, headY: 2, frontX: 0, frontY: -3, backX: -1, backY: -4 },
  // 踏み込んで腰を沈める。手はまだ後ろに残す
  { at: CONTACT_MS - 140, ease: true, handX: -23, handY: -31, turn: -28, lift: 55, hipX: 1, hipY: 3, headX: 0, headY: 4, frontX: 1, frontY: 9, backX: -1, backY: -4 },
  // 腰が先に回り、バットの先が遅れて寝る
  { at: LAUNCH_MS, handX: -24, handY: -26, turn: 18, lift: 22, hipX: -1, hipY: 3, headX: 0, headY: 4, frontX: 1, frontY: 9, backX: -1, backY: -4 },
  { at: CONTACT_MS - 35, handX: -22, handY: -23, turn: 58, lift: 2, hipX: -2, hipY: 3, headX: 0, headY: 4, frontX: 1, frontY: 9, backX: 0, backY: -4 },
  { at: CONTACT_MS, handX: -19, handY: -21, turn: 96, lift: -4, hipX: -3, hipY: 3, headX: 1, headY: 4, frontX: 1, frontY: 9, backX: 0, backY: -4 },
  // 前へ大きく払い、肩の上まで振り抜く
  { at: CONTACT_MS + 45, handX: -11, handY: -17, turn: 145, lift: -6, hipX: -3, hipY: 3, headX: 1, headY: 4, frontX: 1, frontY: 9, backX: 0, backY: -4 },
  { at: CONTACT_MS + 90, handX: 2, handY: -16, turn: 200, lift: 0, hipX: -3, hipY: 2, headX: 0, headY: 3, frontX: 1, frontY: 9, backX: 0, backY: -4 },
  { at: CONTACT_MS + 140, handX: 17, handY: -21, turn: 258, lift: 14, hipX: -3, hipY: 1, headX: -1, headY: 2, frontX: 1, frontY: 9, backX: 0, backY: -4 },
  { at: FINISH_MS, ease: true, handX: 25, handY: -31, turn: 318, lift: 34, hipX: -3, hipY: 1, headX: -2, headY: 1, frontX: 1, frontY: 9, backX: 0, backY: -4 },
];

const smooth = (q) => q * q * (3 - 2 * q);

function sampleForm(ms) {
  const next = FORM.findIndex((key) => key.at > ms);
  if (next === -1) return FORM[FORM.length - 1];
  if (next === 0) return FORM[0];
  const from = FORM[next - 1];
  const to = FORM[next];
  const linear = (ms - from.at) / (to.at - from.at);
  const q = to.ease ? smooth(linear) : linear;
  return Object.fromEntries(Object.keys(STANCE).map((name) => [name, from[name] + (to[name] - from[name]) * q]));
}

function chestView(ms) {
  if (ms < LAUNCH_MS) return 'side';
  return ms < CONTACT_MS + 90 ? 'front' : 'open';
}

// 振るフォーム。trail は、直前にバットが通った場所（残像）
export function swingForm(ms) {
  const isSweeping = ms > LAUNCH_MS + 10 && ms < FINISH_MS - 60;
  const trail = isSweeping ? [64, 56, 48, 40, 32, 24, 16, 8, 0].map((before) => sampleForm(Math.max(LAUNCH_MS, ms - before))) : [];
  return { ...sampleForm(ms), chest: chestView(ms), isHeadSide: ms < CONTACT_MS + 60, trail };
}

const mixForm = (from, to, q) => Object.fromEntries(
  Object.keys(STANCE).map((name) => [name, from[name] + (to[name] - from[name]) * q]),
);
const STILL = { chest: 'side', isHeadSide: true, trail: [] };

// 見送るフォーム。踏み込んだところで手を止め、構えに戻る
export function takeForm(ms) {
  if (ms <= STEP_MS) return swingForm(ms);
  const q = smooth(Math.min(1, (ms - STEP_MS - TAKE_HOLD_MS) / TAKE_BACK_MS));
  return { ...mixForm(sampleForm(STEP_MS), STANCE, ms < STEP_MS + TAKE_HOLD_MS ? 0 : q), ...STILL };
}

// バントの構え。投手へ体を正対させて両足を左右に開き、バットを本塁の上に寝かせる。slide は、先のほうを持つ手の位置（バットの長さに対する割合）
const BUNT = {
  handX: -3, handY: -18, turn: 94, lift: 8,
  hipX: -3, hipY: 5, headX: -5, headY: 6,
  frontX: 11, frontY: 3, backX: -10, backY: 0,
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

function blendBunt(q) {
  return { ...mixForm(STANCE, BUNT, q), slide: BUNT_SLIDE * q, chest: q < 0.5 ? 'side' : 'front', isHeadSide: q < 0.5, isFacing: q >= 0.5, trail: [] };
}

// バントのフォーム。style は bunt（早めに構える）か safety（直前まで隠す）
export function buntForm(ms, style = 'bunt') {
  const { from, to } = BUNT_TURN[style];
  const form = blendBunt(smooth(Math.min(1, Math.max(0, (ms - from) / (to - from)))));
  const give = giveAt(ms);
  return { ...form, handX: form.handX + BUNT_GIVE.x * give, handY: form.handY + BUNT_GIVE.y * give };
}

// バントの構えから、次の球の構えへ戻る。q は 0〜1
export function resetBunt(q) {
  return blendBunt(1 - smooth(q));
}

// 振り終えた姿から、次の球の構えへ戻る。q は 0〜1
export function resetStance(q) {
  const finish = FORM[FORM.length - 1];
  // バットは背中側を回って、短いほうの向きで戻す
  const form = mixForm(finish, { ...STANCE, turn: STANCE.turn + 360 }, smooth(q));
  return { ...form, ...STILL, chest: q < 0.4 ? 'open' : q < 0.7 ? 'front' : 'side' };
}

// 構え。体重を小さく左右へ移しながら、バットの先で円を描く
export function stanceForm(ms = 0) {
  const phase = (ms / SWAY_MS) * Math.PI * 2;
  const sway = Math.sin(phase);
  return {
    ...STANCE,
    hipX: STANCE.hipX + sway * 1.5,
    hipY: STANCE.hipY + Math.cos(phase * 2) * 0.7,
    headX: STANCE.headX + sway * 0.8,
    handX: STANCE.handX + sway * 0.8,
    handY: STANCE.handY + Math.cos(phase * 2) * 0.8,
    turn: STANCE.turn + Math.sin(phase) * 50,
    lift: STANCE.lift - 3 + Math.cos(phase) * 3,
    chest: 'side',
    isHeadSide: true,
    trail: [],
  };
}

// 握りの位置から見た、バットの先の位置と、手前（正）か奥（負）か
export function batLine({ turn, lift }) {
  const around = (turn * Math.PI) / 180;
  const up = (lift * Math.PI) / 180;
  const depth = -Math.cos(around) * Math.cos(up);
  return {
    x: -Math.sin(around) * Math.cos(up) * BAT_LENGTH,
    y: (-Math.sin(up) + depth * DEPTH_TO_Y) * BAT_LENGTH,
    depth,
  };
}
