// 打席に入ったとき・投げる前の、お決まりの動き（所作）。構えの絵に重ねるだけで、試合の結果には効かない
// keys は、時刻（ミリ秒）ごとの姿勢。書いていない値は、その人の構えのまま。初めと終わりは、いつも構えに戻る
import { DUST_MS } from './dust.js';
import { createCurve } from './form_curve.js';

const PAUSE_MS = 250; // 構えてから、動き始めるまで

const NONE = { name: 'なし', gloss: '' };

// off は、片方の手をバットから離している時間（手の位置は offX・offY）。front は、正面を向いている時間
export const BAT_ROUTINES = {
  none: NONE,
  swing: {
    name: '素振り', gloss: '軽く2回振る', endMs: 2300,
    keys: [
      { at: 350, turn: -10, lift: 55, handX: -27, handY: -33, handZ: -1, hipX: 5 },
      { at: 620, turn: 95, lift: 0, handX: -10, handY: -23, handZ: 1, hipX: -3 },
      { at: 820, turn: 185, lift: 2, handX: 2, handY: -14, handZ: 1, hipX: -3 },
      { at: 1200, turn: 0, lift: 50, handX: -27, handY: -32, handZ: -1, hipX: 5 },
      { at: 1450, turn: 95, lift: 0, handX: -10, handY: -23, handZ: 1, hipX: -3 },
      { at: 1650, turn: 185, lift: 2, handX: 2, handY: -14, handZ: 1, hipX: -3 },
    ],
    front: [[480, 1000], [1320, 1900]],
  },
  plate: {
    name: '本塁たたき', gloss: 'バットで本塁を2回たたく', endMs: 2000,
    keys: [
      { at: 450, turn: 55, lift: -20, handX: -19, handY: -23, handZ: 1, headX: -5, headY: 5 },
      { at: 600, turn: 55, lift: -44, handX: -19, handY: -20, handZ: 1, headX: -5, headY: 6 },
      { at: 800, turn: 55, lift: -18, handX: -19, handY: -24, handZ: 1, headX: -5, headY: 5 },
      { at: 950, turn: 55, lift: -44, handX: -19, handY: -20, handZ: 1, headX: -5, headY: 6 },
      { at: 1250, turn: 55, lift: -20, handX: -19, handY: -23, handZ: 1, headX: -4, headY: 5 },
    ],
  },
  point: {
    name: '予告', gloss: 'バットで外野の空を指す', endMs: 2500,
    keys: [
      { at: 600, turn: 218, lift: 52, handX: 25, handY: -27, handZ: 1, headY: 1, lean: 0.05 },
      { at: 1700, turn: 218, lift: 56, handX: 26, handY: -29, handZ: 1, headY: 0, lean: 0.06 },
    ],
    front: [[350, 2000]],
  },
  feet: {
    name: '足場ならし', gloss: '前の足で土をかく', endMs: 2100,
    keys: [
      { at: 300, frontX: 9, frontTilt: 0.2, headY: 5 }, { at: 520, frontX: -9, frontTilt: 0, headY: 5 }, { at: 760, frontX: 9, frontTilt: 0.2, headY: 5 },
      { at: 980, frontX: -9, frontTilt: 0, headY: 5 }, { at: 1250, frontX: 4, frontY: -2, headY: 4 }, { at: 1450, frontY: 7, headY: 4, hipY: 4 },
    ],
    dust: [300, 760, 1400],
  },
  bow: {
    name: '一礼', gloss: '帽子のつばに手を添え、礼', endMs: 2100,
    keys: [
      { at: 450, turn: 60, lift: -40, handX: -20, handY: -17, handZ: 1, headX: -2, headY: 3, offX: -16, offY: -52 },
      { at: 800, turn: 60, lift: -40, handX: -20, handY: -15, handZ: 1, headX: -2, headY: 10, hipY: 3, offX: -16, offY: -45 },
      { at: 1200, turn: 60, lift: -40, handX: -20, handY: -15, handZ: 1, headX: -2, headY: 10, hipY: 3, offX: -16, offY: -45 },
      { at: 1550, turn: 60, lift: -40, handX: -20, handY: -17, handZ: 1, headX: -2, headY: 2, offX: -16, offY: -53 },
    ],
    front: [[300, 1800]], off: [[150, 1950]],
  },
  hop: {
    name: '跳ね', gloss: 'その場で軽く2回跳ねる', endMs: 1900,
    keys: [300, 900].flatMap((at) => [{ at }, { at: at + 90, hipY: 7, headY: 8, handY: -24 }, { at: at + 260, hipY: -12, headY: -12, handY: -44, frontY: -7, backY: -17 }, { at: at + 430, hipY: 6, headY: 7, handY: -25 }]),
    dust: [730, 1330],
  },
  core: {
    name: '芯たたき', gloss: '手のひらで、バットの芯をたたく', endMs: 2300,
    keys: [
      { at: 450, turn: 92, lift: 24, handX: -8, handY: -16, handZ: 1, headX: -5, headY: 4, offX: -42, offY: -52 },
      ...[650, 1000, 1350].flatMap((at) => [{ at, turn: 92, lift: 20, handX: -8, handY: -16, handZ: 1, headX: -5, headY: 5, offX: -40, offY: -34 }, { at: at + 170, turn: 92, lift: 25, handX: -8, handY: -16, handZ: 1, headX: -5, headY: 4, offX: -42, offY: -52 }]),
    ],
    front: [[300, 1900]], off: [[250, 1950]],
  },
  stretch: {
    name: '背のばし', gloss: 'バットを頭の上に上げ、左右へ伸びる', endMs: 2600,
    keys: [
      { at: 500, turn: 90, lift: 0, handX: 24, handY: -88, handZ: 1, offX: -20, offY: -88, headY: 1, hipY: -2 }, { at: 950, turn: 90, lift: -14, handX: 14, handY: -90, handZ: 1, offX: -29, offY: -80, headX: -8, headY: 3, lean: 0.2 },
      { at: 1500, turn: 90, lift: 14, handX: 32, handY: -80, handZ: 1, offX: -11, offY: -91, headX: 6, headY: 3, lean: -0.2 }, { at: 1950, turn: 90, lift: 0, handX: 24, handY: -88, handZ: 1, offX: -20, offY: -88, headY: 1, hipY: -2 },
    ],
    front: [[250, 2250]], off: [[330, 2180]],
  },
  pat: {
    name: '帽子たたき', gloss: '帽子の上をたたいて、気合を入れる', endMs: 2000,
    keys: [
      { at: 400, turn: 60, lift: -40, handX: -20, handY: -17, handZ: 1, offX: 2, offY: -92, headY: 2 },
      ...[560, 860, 1160].flatMap((at) => [{ at, turn: 60, lift: -40, handX: -20, handY: -16, handZ: 1, offX: 2, offY: -72, headY: 7 }, { at: at + 150, turn: 60, lift: -40, handX: -20, handY: -17, handZ: 1, offX: 2, offY: -92, headY: 2 }]),
    ],
    front: [[250, 1700]], off: [[150, 1800]],
  },
};

// isBare は、球をグラブに入れたままの所作。toss は、球を放っている時間と高さ
export const PITCH_ROUTINES = {
  none: NONE,
  salute: {
    name: '敬礼', gloss: '打者に敬礼する', endMs: 2100, isBare: true,
    keys: [{ at: 450, throwX: 31, throwY: -50, wrist: -62, headY: 1 }, { at: 1500, throwX: 31, throwY: -50, wrist: -62, headY: 1 }],
    front: [[250, 1800]],
  },
  toss: {
    name: '球遊び', gloss: '球を2回、真上に放る', endMs: 2300,
    keys: [
      { at: 350, throwX: 34, throwY: -22, wrist: 0 }, { at: 460, throwX: 34, throwY: -30, wrist: 0 }, { at: 900, throwX: 34, throwY: -21, wrist: 0 },
      { at: 1050, throwX: 34, throwY: -30, wrist: 0 }, { at: 1500, throwX: 34, throwY: -21, wrist: 0 }, { at: 1750, throwX: 30, throwY: -22, wrist: 20 },
    ],
    toss: [[460, 890, 34], [1050, 1490, 40]],
  },
  arm: {
    name: '腕回し', gloss: '肩を大きく回す', endMs: 2400, isBare: true,
    keys: [
      { at: 350, throwX: 22, throwY: -12, wrist: 180 }, { at: 550, throwX: 44, throwY: -34, wrist: 90 }, { at: 750, throwX: 24, throwY: -62, wrist: 0 }, { at: 950, throwX: 4, throwY: -36, wrist: -90 },
      { at: 1150, throwX: 22, throwY: -12, wrist: -180 }, { at: 1350, throwX: 44, throwY: -34, wrist: -270 }, { at: 1550, throwX: 24, throwY: -62, wrist: -360 }, { at: 1750, throwX: 4, throwY: -36, wrist: -450 }, { at: 1950, throwX: 14, throwY: -16, wrist: -540 },
    ],
    unwind: 'wrist',
  },
  powder: {
    name: '粉はたき', gloss: '手に白い粉をつける', endMs: 2300, isBare: true,
    keys: [
      { at: 400, throwX: 30, throwY: -3, wrist: 180, hipY: 8, headY: 9, headX: 3 }, { at: 650, throwX: 30, throwY: -3, wrist: 180, hipY: 8, headY: 9, headX: 3 },
      { at: 1050, throwX: 36, throwY: -34, wrist: 10, hipY: 1, headY: 2 }, { at: 1180, throwX: 36, throwY: -27, wrist: 10 }, { at: 1300, throwX: 36, throwY: -34, wrist: 10 }, { at: 1430, throwX: 36, throwY: -27, wrist: 10 }, { at: 1650, throwX: 34, throwY: -30, wrist: 10 },
    ],
    puff: [1060, 1300],
  },
  breath: {
    name: '深呼吸', gloss: '肩で大きく息をする', endMs: 2500,
    keys: [
      { at: 700, headY: -4, hipY: -2, throwY: -29, gloveY: -28 }, { at: 1000, headY: -4, hipY: -2, throwY: -29, gloveY: -28 },
      { at: 1700, headY: 6, hipY: 4, throwY: -17, gloveY: -16 }, { at: 1950, headY: 6, hipY: 4, throwY: -17, gloveY: -16 },
    ],
  },
  pound: {
    name: '球たたき', gloss: '球をグラブに、2回たたきこむ', endMs: 1900,
    keys: [350, 850].flatMap((at) => [{ at, throwX: 46, throwY: -34, wrist: 60 }, { at: at + 170, throwX: 24, throwY: -23, wrist: 80, gloveX: 20, headY: 4 }, { at: at + 300, throwX: 26, throwY: -24, wrist: 80 }]),
  },
  blow: {
    name: '粉吹き', gloss: '指先の粉を、ふっと吹く', endMs: 2100, isBare: true,
    keys: [{ at: 500, throwX: 29, throwY: -38, wrist: 10, headX: 3, headY: 3 }, { at: 850, throwX: 29, throwY: -38, wrist: 10, headX: 4, headY: 1 }, { at: 1000, throwX: 29, throwY: -38, wrist: 10, headX: 7, headY: 4 }, { at: 1450, throwX: 29, throwY: -38, wrist: 10, headX: 7, headY: 4 }],
    puff: [1020],
  },
  hide: {
    name: '面かくし', gloss: 'グラブで顔をかくし、合図を見る', endMs: 2500,
    keys: [{ at: 550, throwX: 24, throwY: -47, throwZ: -1, gloveX: 33, gloveY: -48, gloveZ: -1, headX: 5, headY: 7, hipY: 3, lean: 0.04 }, { at: 1900, throwX: 24, throwY: -47, throwZ: -1, gloveX: 33, gloveY: -48, gloveZ: -1, headX: 5, headY: 7, hipY: 3, lean: 0.04 }],
  },
  nod: {
    name: 'うなずき', gloss: '捕手の合図に、2回うなずく', endMs: 1800,
    keys: [{ at: 300, headY: 0 }, { at: 500, headY: 10, headX: 3 }, { at: 750, headY: 0 }, { at: 950, headY: 10, headX: 3 }, { at: 1250, headY: 1 }],
  },
};

const within = (ranges, ms) => (ranges ?? []).some(([from, to]) => ms >= from && ms < to);
const sinceOf = (list, ms, span) => {
  const from = (list ?? []).filter((at) => ms >= at).pop();
  return from !== undefined && ms < from + span ? ms - from : -1;
};

// 所作が終わるまでの時間。無ければ 0
export const routineMs = (routine) => (routine?.endMs ? PAUSE_MS + routine.endMs : 0);

// 構え set に、所作の時刻の姿を重ねる。始まる前と終わったあとは null
export function routinePose(routine, set, msSinceStart) {
  const ms = msSinceStart - PAUSE_MS;
  if (!routine?.endMs || ms < 0 || ms >= routine.endMs) return null;
  const base = routine.off ? { ...set, offX: set.handX, offY: set.handY } : set;
  const names = Object.keys(base).filter((name) => typeof base[name] === 'number');
  const end = routine.unwind ? { ...base, [routine.unwind]: base[routine.unwind] - 720 } : base;
  const form = createCurve([{ ...base, at: 0 }, ...routine.keys.map((key) => ({ ...base, ...key })), { ...end, at: routine.endMs }], names)(ms);
  const toss = (routine.toss ?? []).find(([from, to]) => ms >= from && ms < to);
  const flown = toss && (ms - toss[0]) / (toss[1] - toss[0]);
  return {
    ...form,
    isFront: within(routine.front, ms), isBare: Boolean(routine.isBare), isOff: within(routine.off, ms),
    tossY: toss ? toss[2] * 4 * flown * (1 - flown) : 0,
    dustMs: sinceOf(routine.dust, ms, DUST_MS), puffMs: sinceOf(routine.puff, ms, DUST_MS),
  };
}
