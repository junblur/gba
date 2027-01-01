// 好機と窮地にだけ見せる、特別な所作。形は routines.js の所作と同じで、試合の結果には効かない
import { createCurve } from './form_curve.js';
import { isScoringPosition } from './runners.js';

const CLOSE_RUNS = 3; // 点差がこれ以下のときだけ見せる
const ZOOM_MS = 3200; // 打席の所作で、絵が寄っている長さ

// ---- 次の打者の円から、打席まで ----
// 円の中のしたく（deck）を運で0〜2つ選び、ゆっくり歩き、打席に着いてからのしぐさ（arrive）を運で0〜1つ見せる。
// 好機では、画面も円から打席まで一緒に動く（duel_view.js）
export const CIRCLE_SHIFT = 232; // 右の打席から円までの離れ具合（ドット）
const START_MS = 350; // 円の中で、立って構えている時間
const SHOULDER_MS = 420; // バットを肩にかつぐまで
const WALK_MS = { right: 3400, left: 4700 }; // 左打者は、捕手のうしろを回るので遠い
const STEP_MS = 420; // 1歩の時間
const STRIDE = 11; // 足を前後に出す幅（ドット）
const FOOT_LIFT = 5;
const SETTLE_MS = 420; // 着いてから、構えるまで
const BEHIND = 27; // 左打者が、捕手と審判のうしろを通るときの奥行き（ドット）
const HOLD = { turn: 60, lift: -20, handX: -16, handY: -14, handZ: 1 }; // バットを下げて持つ
const CARRY = { hipY: 0, headY: 0, turn: -72, lift: 38, handX: -8, handY: -17, handZ: 1 }; // バットを肩にかつぐ

// 円の中のしたく。始まりと終わりは、いつも HOLD
const DECK = {
  squat: { endMs: 1300, keys: [{ at: 520, ...HOLD, lift: -6, handX: -18, handY: -11, hipY: 10, headY: 15 }, { at: 720, ...HOLD, lift: -6, handX: -18, handY: -11, hipY: 10, headY: 15 }] }, // 屈伸
  swing: { // 軽く1振り
    endMs: 1700, front: [560, 1150],
    keys: [
      { at: 420, turn: -10, lift: 55, handX: -27, handY: -33, handZ: -1, hipX: 5 }, { at: 660, turn: 95, lift: 0, handX: -10, handY: -23, handZ: 1, hipX: -3 },
      { at: 860, turn: 185, lift: 2, handX: 2, handY: -14, handZ: 1, hipX: -3 }, { at: 1150, turn: 185, lift: -4, handX: 1, handY: -13, handZ: 1, hipX: -2 }, { at: 1450, turn: 100, lift: -22, handX: -10, handY: -14, handZ: 1 },
    ],
  },
  ring: { endMs: 1300, keys: [{ at: 350, ...HOLD, lift: -40, handY: -20, headY: 4 }, { at: 520, ...HOLD, lift: -46, handY: -15, headY: 6 }, { at: 700, ...HOLD, lift: -40, handY: -21, headY: 4 }, { at: 860, ...HOLD, lift: -46, handY: -15, headY: 6 }] }, // 先を地面に当てて、重りを外す
  brim: { endMs: 1300, off: [120, 1180], keys: [{ at: 400, ...HOLD, offX: -16, offY: -51, headY: 1 }, { at: 650, ...HOLD, offX: -16, offY: -46, headY: 6 }, { at: 900, ...HOLD, offX: -16, offY: -47, headY: 5 }] }, // 帽子をかぶり直す
  look: { endMs: 1500, front: [350, 1150], keys: [{ at: 300, ...HOLD, headX: -3, headY: 1 }, { at: 700, ...HOLD, headX: 4, headY: 1 }, { at: 1050, ...HOLD, headX: 4, headY: 1 }] }, // まわりを見て、道を確かめる
};
// 打席に着いてからのしぐさ。routines.js の所作と同じ形
export const ARRIVE = {
  nod: { name: '会釈', endMs: 1150, keys: [{ at: 380, turn: 60, lift: -40, handX: -20, handY: -16, handZ: 1, headX: -3, headY: 11, hipY: 3 }, { at: 700, turn: 60, lift: -40, handX: -20, handY: -16, handZ: 1, headX: -3, headY: 11, hipY: 3 }] }, // 審判と捕手へ
  dig: { name: '足場固メ', endMs: 1300, keys: [{ at: 260, frontX: 8, frontTilt: 0.2, headY: 5 }, { at: 520, frontX: -8, frontTilt: 0, headY: 5 }, { at: 800, frontX: 8, frontTilt: 0.2, headY: 5 }, { at: 1050, frontX: -4, frontTilt: 0, headY: 4 }], dust: [260, 800] },
  sign: { name: '合図見', endMs: 1300, keys: [{ at: 300, turn: 60, lift: -10, handX: -18, handY: -18, handZ: 1, headX: 4, headY: 1 }, { at: 950, turn: 60, lift: -10, handX: -18, handY: -18, handZ: 1, headX: 4, headY: 3 }], front: [[200, 1050]] }, // 味方の席の合図を見る
};

const ease = (q) => q * q * (3 - 2 * q);
const numbersOf = (set) => Object.keys(set).filter((key) => typeof set[key] === 'number');
const sideOf = (isLeft) => (isLeft ? 'left' : 'right');
const deckMs = (deck) => (deck ? START_MS + deck.reduce((sum, id) => sum + DECK[id].endMs, 0) + SHOULDER_MS : 0);

// 歩いているあいだの、割合（0 は円の中、1 は打席）と、捕手のうしろへ回る奥行き。着いたら null。deck が null なら、すぐに歩き始める
export function walkAt(ms, { deck }, isLeft) {
  const q = Math.max(0, ms - deckMs(deck)) / WALK_MS[sideOf(isLeft)];
  if (q >= 1) return null;
  const share = 1 - (1 - q) ** 1.2; // 着く前に、少しゆっくりになる
  const around = isLeft ? ease(Math.min(1, Math.max(0, (share - 0.2) / 0.35))) * (1 - ease(Math.min(1, Math.max(0, (share - 0.86) / 0.14)))) : 0;
  return { share, up: Math.round(BEHIND * around) };
}
// 打席に着いて、構え終わる時刻
export const enterMs = ({ deck }, isLeft) => deckMs(deck) + WALK_MS[sideOf(isLeft)] + SETTLE_MS;

function deckPose(ms, deck, set) {
  let from = START_MS;
  for (const id of deck) {
    const { endMs, keys, front, off } = DECK[id];
    if (ms >= from && ms < from + endMs) {
      const at = ms - from;
      const isOff = Boolean(off) && at >= off[0] && at < off[1];
      const base = { ...set, ...HOLD, ...(off && { offX: HOLD.handX, offY: HOLD.handY }) };
      const form = createCurve([{ ...base, at: 0 }, ...keys.map((key) => ({ ...base, ...key })), { ...base, at: endMs }], numbersOf(base))(at);
      return { ...form, isOff, isFront: Boolean(front) && at >= front[0] && at < front[1] };
    }
    from += endMs;
  }
  const base = { ...set, ...HOLD };
  const q = ease(Math.min(1, Math.max(0, (ms - from) / SHOULDER_MS)));
  return { ...base, ...Object.fromEntries(Object.keys(CARRY).map((key) => [key, (base[key] ?? 0) + (CARRY[key] - (base[key] ?? 0)) * q])) };
}

// 円から打席までの姿。plain は、ふつうの立ち方。着いてから、その人の構え（set）に移る
export function walkPose(ms, set, { deck }, isLeft, plain) {
  const startMs = deckMs(deck);
  if (ms < startMs) return deckPose(ms, deck, plain);
  const walked = ms - startMs;
  const total = WALK_MS[sideOf(isLeft)];
  const strength = Math.min(1, walked / 300, Math.max(0, total - walked) / 300); // 歩き始めと終わりは、足を小さく
  // 片足を浮かせて前へ運ぶあいだに、もう片方は地面をうしろへ送る
  const phase = (walked / STEP_MS) * Math.PI;
  const swing = Math.cos(phase) * STRIDE * strength;
  const lift = Math.sin(phase) * FOOT_LIFT * strength;
  const rise = Math.abs(Math.sin(phase)) * strength;
  const walking = {
    ...plain, ...CARRY, headY: -rise * 1.5, hipY: -rise * 1.5, handY: CARRY.handY - rise * 1.5,
    frontX: plain.frontX + swing, frontY: plain.frontY - Math.max(0, lift), frontTilt: 0, backX: plain.backX - swing, backY: plain.backY * (1 - 0.5 * strength) - Math.max(0, -lift), // 横へ歩くので、両足の奥行きをせばめる
  };
  if (walked < total) return walking;
  const q = ease(Math.min(1, (walked - total) / SETTLE_MS)); // 着いたら、構えに移る
  return { ...walking, ...Object.fromEntries(numbersOf(set).map((key) => [key, walking[key] + (set[key] - walking[key]) * q])) };
}

export const CLUTCH_BAT = {
  gaze: {
    name: '打棒見つめ', gloss: 'バットを立てて、じっと見る', endMs: 2600,
    keys: [
      { at: 550, turn: 90, lift: 84, handX: -21, handY: -22, handZ: 1, headX: -4, headY: 2 },
      { at: 1300, turn: 90, lift: 88, handX: -21, handY: -25, handZ: 1, headX: -4, headY: 0 },
      { at: 2000, turn: 90, lift: 86, handX: -21, handY: -24, handZ: 1, headX: -4, headY: 3 },
    ],
  },
  line: {
    name: '軸合わせ', gloss: 'バットを投手へ向けて、ねらう', endMs: 2300,
    keys: [
      { at: 500, turn: 78, lift: 12, handX: -24, handY: -31, handZ: 1, headX: -4, headY: 2 },
      { at: 1000, turn: 78, lift: 20, handX: -26, handY: -33, handZ: 1, headX: -5, headY: 2 },
      { at: 1650, turn: 78, lift: 16, handX: -25, handY: -32, handZ: 1, headX: -5, headY: 2 },
    ],
  },
  breath: {
    name: '深呼吸', gloss: '肩で大きく息をする', endMs: 2500,
    keys: [
      { at: 650, headY: -4, hipY: -2, handY: -36 }, { at: 1000, headY: -4, hipY: -2, handY: -36 },
      { at: 1650, headY: 7, hipY: 4, handY: -23 }, { at: 1950, headY: 7, hipY: 4, handY: -23 },
    ],
  },
  sleeve: {
    name: '袖引キ', gloss: 'バットを立てて前に出し、袖を引く', endMs: 2500,
    keys: [
      { at: 500, turn: 90, lift: 84, handX: -31, handY: -25, handZ: 1, offX: 3, offY: -24, headX: -2 },
      { at: 1000, turn: 90, lift: 88, handX: -32, handY: -28, handZ: 1, offX: 3, offY: -24, headX: -2 },
      { at: 1180, turn: 90, lift: 88, handX: -32, handY: -28, handZ: 1, offX: 9, offY: -29, headX: -2 },
      { at: 1400, turn: 90, lift: 88, handX: -32, handY: -28, handZ: 1, offX: 3, offY: -24, headX: -2 },
      { at: 1580, turn: 90, lift: 88, handX: -32, handY: -28, handZ: 1, offX: 9, offY: -29, headX: -2 },
      { at: 1900, turn: 90, lift: 86, handX: -30, handY: -27, handZ: 1, offX: 3, offY: -24, headX: -2 },
    ],
    off: [[250, 2200]],
  },
  whirl: {
    name: '打棒回シ', gloss: '手首で、バットの先を小さく回す', endMs: 2150,
    keys: [
      { at: 350, turn: 90, lift: 88, handX: -22, handY: -26, handZ: 1 }, { at: 435, turn: 114, lift: 84, handX: -20.9, handY: -25.6, handZ: 1 },
      { at: 520, turn: 124, lift: 74, handX: -20.5, handY: -24.8, handZ: 1 }, { at: 605, turn: 114, lift: 64, handX: -20.9, handY: -24.0, handZ: 1 },
      { at: 690, turn: 90, lift: 60, handX: -22.0, handY: -23.6, handZ: 1 }, { at: 775, turn: 66, lift: 64, handX: -23.1, handY: -24.0, handZ: 1 },
      { at: 860, turn: 56, lift: 74, handX: -23.5, handY: -24.8, handZ: 1 }, { at: 945, turn: 66, lift: 84, handX: -23.1, handY: -25.6, handZ: 1 },
      { at: 1030, turn: 90, lift: 88, handX: -22.0, handY: -26.0, handZ: 1 }, { at: 1115, turn: 114, lift: 84, handX: -20.9, handY: -25.6, handZ: 1 },
      { at: 1200, turn: 124, lift: 74, handX: -20.5, handY: -24.8, handZ: 1 }, { at: 1285, turn: 114, lift: 64, handX: -20.9, handY: -24.0, handZ: 1 },
      { at: 1370, turn: 90, lift: 60, handX: -22.0, handY: -23.6, handZ: 1 }, { at: 1455, turn: 66, lift: 64, handX: -23.1, handY: -24.0, handZ: 1 },
      { at: 1540, turn: 56, lift: 74, handX: -23.5, handY: -24.8, handZ: 1 }, { at: 1625, turn: 66, lift: 84, handX: -23.1, handY: -25.6, handZ: 1 },
      { at: 1710, turn: 90, lift: 88, handX: -22.0, handY: -26.0, handZ: 1 },
    ],
  },
  far: {
    name: '遠見', gloss: '遠くの空を見てから、投手をにらむ', endMs: 2500,
    keys: [
      { at: 500, turn: 60, lift: 30, handX: -20, handY: -22, handZ: 1, headY: -1, lean: -0.05 }, { at: 1300, turn: 60, lift: 32, handX: -20, handY: -22, handZ: 1, headY: -1, lean: -0.05 },
      { at: 1700, turn: 40, lift: 50, handX: -24, handY: -28, handZ: 1, headY: 5, headX: -3 }, { at: 2150, headY: 5, headX: -3 },
    ],
    front: [[350, 1500]],
  },
  trace: {
    name: '本塁ナゾリ', gloss: 'バットの先で、本塁をなぞる', endMs: 2300,
    keys: [
      { at: 450, turn: 90, lift: -36, handX: -3, handY: -20, handZ: 1, headX: -5, headY: 6, hipY: 3 },
      { at: 1000, turn: 90, lift: -36, handX: -26, handY: -20, handZ: 1, headX: -7, headY: 7, hipY: 3 },
      { at: 1500, turn: 90, lift: -36, handX: -3, handY: -20, handZ: 1, headX: -5, headY: 6, hipY: 3 },
      { at: 1800, turn: 70, lift: 10, handX: -18, handY: -26, handZ: 1, headX: -3, headY: 2 },
    ],
  },
};

export const CLUTCH_PITCH = {
  peer: {
    name: '合図読ミ', gloss: '身を低くして、捕手の合図を見る', endMs: 2500,
    keys: [
      { at: 450, hipY: 7, headY: 13, headX: 6, throwX: 4, throwY: -12, gloveX: 26, gloveY: -10 },
      { at: 1050, hipY: 7, headY: 13, headX: 3, throwX: 4, throwY: -12, gloveX: 26, gloveY: -10 },
      { at: 1200, hipY: 7, headY: 13, headX: 9, throwX: 4, throwY: -12, gloveX: 26, gloveY: -10 },
      { at: 1500, hipY: 7, headY: 13, headX: 6, throwX: 4, throwY: -12, gloveX: 26, gloveY: -10 },
      { at: 1650, hipY: 7, headY: 16, headX: 6, throwX: 4, throwY: -12, gloveX: 26, gloveY: -10 },
      { at: 1850, hipY: 7, headY: 13, headX: 6, throwX: 4, throwY: -12, gloveX: 26, gloveY: -10 },
    ],
  },
  dig: {
    name: '足場掘リ', gloss: '前の足で、土をならす', endMs: 2200,
    keys: [
      { at: 300, frontX: 24, frontY: -5, headY: 6, hipX: -2 }, { at: 550, frontX: 6, frontY: -3, headY: 6, hipX: -2 }, { at: 800, frontX: 25, frontY: -5, headY: 6, hipX: -2 },
      { at: 1050, frontX: 6, frontY: -3, headY: 6, hipX: -2 }, { at: 1350, frontX: 17, frontY: -14, headY: 5 }, { at: 1500, frontX: 17, frontY: -3, headY: 7, hipY: 4 }, { at: 1800, frontX: 15, frontY: -4, headY: 4, hipY: 3 },
    ],
    dust: [320, 820, 1500],
  },
  neck: {
    name: '首回シ', gloss: '首を左右に振って、力を抜く', endMs: 2200,
    keys: [
      { at: 350, headX: -6, headY: 4 }, { at: 700, headX: 8, headY: 4 }, { at: 1050, headX: -6, headY: 4 }, { at: 1350, headX: 1, headY: 0 },
      { at: 1600, headX: 1, headY: 0 }, { at: 1850, headX: 1, headY: 5, hipY: 3 },
    ],
  },
  brim: {
    name: '帽子直シ', gloss: '帽子を深くかぶり直す', endMs: 2100, isBare: true,
    keys: [
      { at: 420, throwX: 29, throwY: -48, wrist: -58, headY: 1 }, { at: 720, throwX: 29, throwY: -43, wrist: -58, headY: 7 },
      { at: 980, throwX: 29, throwY: -48, wrist: -58, headY: 2 }, { at: 1250, throwX: 29, throwY: -42, wrist: -58, headY: 8 }, { at: 1550, throwX: 29, throwY: -43, wrist: -58, headY: 7 },
    ],
  },
  sweat: {
    name: '汗ヌグイ', gloss: '腕で、ひたいの汗をふく', endMs: 2200, isBare: true,
    keys: [
      { at: 420, throwX: 30, throwY: -40, wrist: -80, headY: 1 }, { at: 850, throwX: 12, throwY: -42, throwZ: -1, wrist: -80, headY: 3, headX: 3 },
      { at: 1250, throwX: 30, throwY: -40, wrist: -80, headY: 1 }, { at: 1600, throwX: 36, throwY: -8, wrist: 150, headY: 1 },
    ],
    front: [[250, 1450]],
  },
  vow: {
    name: '球ニ誓ウ', gloss: '球を胸に当てて、念じる', endMs: 2600,
    keys: [
      { at: 550, throwX: 9, throwY: -25, wrist: 0, gloveX: 14, gloveY: -26, headY: 8 }, { at: 1700, throwX: 9, throwY: -26, wrist: 0, gloveX: 14, gloveY: -27, headY: 9 },
      { at: 2050, throwX: 9, throwY: -28, wrist: 0, gloveX: 14, gloveY: -29, headY: -1 },
    ],
    front: [[300, 2250]],
  },
};

// 性格に合わせた、固有の隊員の所作。ほかの人は、打席ごとに運で決まる
const OWN = {
  hero: ['gaze', 'vow'], hirata: ['whirl', 'dig'], kuroda: ['line', 'peer'], saeki: ['trace', 'brim'], gaspar: ['line', 'sweat'],
  unique_pitcher: ['breath', 'neck'], unique_shortstop: ['sleeve', 'brim'], washio: ['line', 'dig'], hayase: ['trace', 'brim'], teim: ['sleeve', 'brim'], touji: ['gaze', 'peer'],
};
const OWN_SHARE = 0.55; // その人の決まった所作をする割合。残りは、ほかの所作から運で選ぶ
const BAT_CHOICES = [...Object.keys(CLUTCH_BAT), 'plate', 'feet']; // 打者は、ふだんの所作の2つもする（routines.js）
const PITCH_CHOICES = [...Object.keys(CLUTCH_PITCH), 'powder'];
const DECK_ODDS = { squat: 0.5, swing: 0.55, ring: 0.2, brim: 0.2, look: 0.15 };
const MAX_DECK = 2;

// 言葉から決まる乱数。画面を描き直しても、同じ打席では同じ動きになる
export function diceOf(seed) {
  let value = [...seed].reduce((sum, letter) => Math.imul(sum ^ letter.codePointAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), value | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
function pickFor(member, choices, index, dice) {
  const own = OWN[member?.id]?.[index];
  const [luck, which] = [dice(), dice()];
  return own && luck < OWN_SHARE ? own : choices[Math.floor(which * choices.length)];
}
function pickEntrance(dice, isPan) {
  const deck = Object.keys(DECK_ODDS).filter((id) => dice() < DECK_ODDS[id]).slice(0, MAX_DECK);
  const luck = dice();
  const arrive = deck.length < MAX_DECK && luck < 0.6 ? Object.keys(ARRIVE)[Math.floor((luck / 0.6) * 3)] : null; // 動きが多くなりすぎないように
  return { deck: isPan ? deck : null, arrive, isPan };
}

// 接戦で、2塁か3塁に走者がいる。攻撃なら好機（good）、守備なら窮地（bad）。どちらでもなければ null
export function clutchOf({ runners = '', score = { team: 0, enemy: 0 }, half }) {
  if (!isScoringPosition(runners) || Math.abs(score.team - score.enemy) > CLOSE_RUNS) return null;
  return half === 'top' ? { tone: 'good', word: '好機' } : { tone: 'bad', word: '窮地' };
}

// いつもの所作の代わりに、特別な所作をさせる。主人公が所作を選んでいれば、大事な場面でも、それをする。seed は打席ごとに変わる言葉、isPan は、画面が打者を追うか（好機だけ）
export function withClutch(forms, batter, pitcher, { isPan = false, seed = '' } = {}) {
  const dice = diceOf(seed);
  const keeps = (member, routine) => member?.id === 'hero' && routine && routine !== 'none';
  const [bat, entrance, pitch] = [pickFor(batter, BAT_CHOICES, 0, dice), pickEntrance(dice, isPan), pickFor(pitcher, PITCH_CHOICES, 1, dice)];
  return {
    batter: { ...forms.batter, routine: keeps(batter, forms.batter.routine) ? forms.batter.routine : bat, entrance },
    pitcher: { ...forms.pitcher, routine: keeps(pitcher, forms.pitcher.routine) ? forms.pitcher.routine : pitch },
  };
}

// 文字を出し、絵を少し寄せる。sinceMs は、打者が替わってからの時間（描き直しても、続きから見せる）
export function showClutch(scene, { tone, word }, sinceMs, { entrance, isLeft }) {
  const zoomAt = tone === 'good' ? enterMs(entrance, isLeft) + (entrance.arrive ? ARRIVE[entrance.arrive].endMs : 0) - 200 : 0; // 好機は、打席に着いてから寄る
  if (!scene || sinceMs >= zoomAt + ZOOM_MS) return;
  scene.classList.add('cl-zoom', `is-${tone}`);
  scene.style.setProperty('--since', `${-Math.round(sinceMs)}ms`);
  scene.style.setProperty('--zoom', `${Math.round(zoomAt - sinceMs)}ms`);
  scene.insertAdjacentHTML('beforeend', `<p class="cl-word is-${tone}" aria-label="${word}"><b>${word[0]}</b><b>${word[1]}</b></p>`);
}
