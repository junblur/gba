// 投手の投げ方（右の上手投げ・1種類）。後ろから見た姿なので、本塁は画面の奥（上）、三塁側は右になる。
// x・y は足元の中心からのドット数（右と下が正）。z は正なら手前、負なら体の向こう側。時間はミリ秒。

export const RELEASE_MS = 1100;
export const STRIDE_MS = 900; // 踏み出した足が着く時刻
const SWAY_MS = 1900; // 構えているあいだの、呼吸1回の時間
const TRAIL_FROM_MS = 1010;
const TRAIL_TO_MS = 1200;

// throw=投げる手、glove=グラブの手、front=踏み出す足（左）、pivot=軸足（右）、groundY=体の真下の地面（踏み出すと奥へ動く）
// hipY が大きいほど腰を落とす
const PIVOT = { pivotX: -11, pivotY: 0 };
// 三塁側を向き、胸の前でグラブに球を入れて、本塁を見る（セットポジション）
const SET = {
  throwX: 15, throwY: -22, throwZ: 1,
  gloveX: 22, gloveY: -21,
  hipX: 0, hipY: 1, headX: 1, headY: 2,
  frontX: 14, frontY: -4, ...PIVOT,
  groundY: -1,
};

// ease: ゆっくり動き出して、ゆっくり止まる区間。ないところは一定の速さで振り切る
const FORM = [
  { ...SET, at: 0 },
  { ...SET, at: 150 },
  // 足を上げ、手を胸の高さへ引き上げて、軸足に乗る
  { at: 520, ease: true, throwX: 19, throwY: -30, throwZ: 1, gloveX: 26, gloveY: -30, hipX: -5, hipY: 0, headX: -4, headY: 0, frontX: 13, frontY: -15, ...PIVOT, groundY: 0 },
  { at: 640, ease: true, throwX: 19, throwY: -31, throwZ: 1, gloveX: 26, gloveY: -31, hipX: -6, hipY: 0, headX: -5, headY: 0, frontX: 13, frontY: -16, ...PIVOT, groundY: 0 },
  // 腰を沈めて本塁へ踏み出す。グラブを前へ伸ばし、投げる手は後ろに下げる
  { at: 890, ease: true, throwX: 3, throwY: -11, throwZ: 1, gloveX: 34, gloveY: -34, hipX: 0, hipY: 2, headX: 1, headY: 3, frontX: 22, frontY: -7, ...PIVOT, groundY: -2 },
  // 足が着き、投げる手が後ろから上がってくる
  { at: 990, throwX: 29, throwY: -24, throwZ: 1, gloveX: 31, gloveY: -34, hipX: 4, hipY: 1, headX: 3, headY: 2, frontX: 23, frontY: -9, ...PIVOT, groundY: -4 },
  { at: 1050, throwX: 37, throwY: -52, throwZ: 1, gloveX: 4, gloveY: -26, hipX: 6, hipY: 0, headX: 4, headY: 1, frontX: 23, frontY: -9, ...PIVOT, groundY: -5 },
  // 頭の横の高い位置で放す
  { at: RELEASE_MS, throwX: 34, throwY: -76, throwZ: 1, gloveX: -15, gloveY: -24, hipX: 7, hipY: -1, headX: 5, headY: 0, frontX: 23, frontY: -9, pivotX: -11, pivotY: -2, groundY: -6 },
  // 腕を体の前から左の腰へ振り切り、軸足が浮く
  { at: 1150, throwX: 30, throwY: -46, throwZ: -1, gloveX: -18, gloveY: -24, hipX: 8, hipY: -1, headX: 8, headY: 3, frontX: 23, frontY: -9, pivotX: -10, pivotY: -6, groundY: -7 },
  { at: 1220, throwX: -12, throwY: -20, throwZ: -1, gloveX: -20, gloveY: -28, hipX: 8, hipY: 0, headX: 10, headY: 6, frontX: 23, frontY: -9, pivotX: -9, pivotY: -13, groundY: -8 },
  { at: 1330, ease: true, throwX: -14, throwY: -17, throwZ: 1, gloveX: -21, gloveY: -28, hipX: 8, hipY: 0, headX: 9, headY: 5, frontX: 23, frontY: -9, pivotX: -9, pivotY: -12, groundY: -8 },
  // 軸足を着き、打球に備える
  { at: 1620, ease: true, throwX: 25, throwY: -19, throwZ: 1, gloveX: -18, gloveY: -19, hipX: 4, hipY: 0, headX: 4, headY: 2, frontX: 20, frontY: -5, pivotX: -12, pivotY: -2, groundY: -4 },
];
const NAMES = Object.keys(SET);

const smooth = (q) => q * q * (3 - 2 * q);

function sampleForm(ms) {
  const next = FORM.findIndex((key) => key.at > ms);
  if (next === -1) return FORM[FORM.length - 1];
  if (next === 0) return FORM[0];
  const from = FORM[next - 1];
  const to = FORM[next];
  const linear = (ms - from.at) / (to.at - from.at);
  const q = to.ease ? smooth(linear) : linear;
  return Object.fromEntries(NAMES.map((name) => [name, from[name] + (to[name] - from[name]) * q]));
}

// 背中の向き。side=三塁側を向く、square=本塁に正対、open=一塁側へひねり切る
function backView(ms) {
  if (ms < 1030) return 'side';
  if (ms >= 1450) return 'square';
  return ms < 1150 ? 'square' : 'open';
}

export function throwForm(ms) {
  const isWhipping = ms > TRAIL_FROM_MS && ms < TRAIL_TO_MS;
  const trail = isWhipping
    ? [50, 40, 30, 20, 10, 0].map((before) => sampleForm(Math.max(TRAIL_FROM_MS, ms - before)))
    : [];
  return { ...sampleForm(ms), back: backView(ms), hasBall: ms < RELEASE_MS, trail };
}

// 投げ終えた姿から、次の球の構えへ戻る。q は 0〜1
export function resetSet(q) {
  const finish = FORM[FORM.length - 1];
  const eased = smooth(q);
  const form = Object.fromEntries(NAMES.map((name) => [name, finish[name] + (SET[name] - finish[name]) * eased]));
  return { ...form, back: q < 0.5 ? 'square' : 'side', hasBall: q > 0.6, trail: [] };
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

// 球が手を離れる位置
export const RELEASE_POINT = (() => {
  const { throwX, throwY } = sampleForm(RELEASE_MS);
  return { x: throwX, y: throwY - 7 };
})();
