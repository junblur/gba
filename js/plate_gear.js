// 捕手の防具と、球審。形だけを決め、色を塗る道具（pen）は duel_view.js から受け取る。試合の計算には影響しない
import { GEAR_COLORS, GEAR_PARTS } from './catcher_gear_data.js';

const INK = [58, 24, 18];
const MASK_UP = 36; // 首の付け根から、面の上の端まで
const STEEL = { dark: [70, 74, 86], light: [150, 156, 170] };

// 胸当て。綿を入れた畝が、横に並ぶ。外側ほど丸くすぼめる
function drawPad(pen, x, top, { width, height, color, ribs = 4 }) {
  for (let j = 0; j < height; j++) {
    const edge = j < 2 ? 2 - j : j > height - 5 ? j - (height - 5) : 0;
    const half = width / 2 - edge;
    pen.rect(x - half - 1, top + j, x + half + 1, top + j + 1, INK);
    const tone = j % ribs === 0 ? color.dark : j % ribs === 1 ? color.light : color.base;
    if (j > 0 && j < height - 1) pen.rect(x - half, top + j, x + half, top + j + 1, tone);
  }
}

// 防具の部品を1つ描く。x は部品の真ん中、top は上の端
function drawPart(pen, name, x, top, colors, isFlipped = false) {
  GEAR_PARTS[name].forEach((row, j) => {
    const left = x - (row.length - 1) / 2;
    [...row].forEach((dot, i) => {
      if (dot === '.') return;
      const at = Math.round(left + (isFlipped ? row.length - 1 - i : i));
      pen.rect(at, top + j, at + 1, top + j + 1, colors[dot]);
    });
  });
}

// 横を向いた体に合わせて、幅を縮めて描く絵筆
const narrowed = (pen, x) => ({ ...pen, rect: (x0, y0, x1, y1, color) => pen.rect(x + (x0 - x) * 0.62, y0, x + (x0 - x) * 0.62 + 1, y1, color) });

// 胸当てとすね当て。頭より先に描く。spread は、足の開き（しゃがんでいるときは広い）。shins は、右足と左足のずれを別々に決めるとき、isTurned は横向き
export function drawCatcherGear(pen, x, waist, foot, { isRival = false, spread = 17, shins = [[-spread, 0], [spread, 0]], isTurned = false } = {}) {
  const colors = isRival ? GEAR_COLORS.rival : GEAR_COLORS.own;
  drawPart(isTurned ? narrowed(pen, x) : pen, 'chest', x, waist, colors);
  shins.forEach(([dx, dy], i) => drawPart(pen, 'shin', Math.round(x + dx), Math.round(foot + dy) - 13, colors, i === 1));
}

// 面。頭のあとに描く
export const drawCatcherMask = (pen, x, neck, isRival) => drawPart(pen, 'mask', x, neck - MASK_UP, isRival ? GEAR_COLORS.rival : GEAR_COLORS.own);

// 球審。黒い帽子と服に、面と、体の外に持つ大きな胸当て（昔の形）。打者と捕手の間に立ち、捕手の頭ごしに球を見る
const UMPIRE = {
  name: '球審', mark: ['.'], markColor: '#000000',
  colors: { cap: '#33353f', capShade: '#22242c', capLight: '#525666', brim: '#1b1d24', brimShade: '#121318', cloth: '#3a3d49', clothShade: '#282a33', accent: '#e8e4d4', shoe: '#1d1e25', shoeShade: '#121318', sock: '#282a33' },
};
const UMPIRE_LEGS = [40, 42, 51];
const UMPIRE_PAD = { base: [78, 70, 62], light: [112, 102, 90], dark: [52, 46, 40] };
export const UMPIRE_FOOT = 137;
const UMPIRE_NECK = 90; // あごを、捕手の頭のてっぺんに合わせる
const SLOT_SHIFT = 21; // 打者と捕手の間（スロットポジション）に立つ

// 手は、画面の上の得点の板に隠れない高さまで。判定の動き。手は胴からのずれで、left・right は画面の左右。call は 1球の判定（pitch_sequence.js）か、三振の 'out'
const REST = { left: [-15, 27], right: [15, 27] };
const SIGNS = {
  looking: { left: [-32, -22] }, swinging: { left: [-32, -22] }, // 右手を上げる
  foul: { left: [-32, -22], right: [32, -22] }, // 両手を上げる
  safe: { left: [-46, 6], right: [46, 6], isLoud: true }, // 両手を横に広げる
  out: { left: [-40, -19], isLoud: true }, // 三振。こぶしを横へ突き出して叫ぶ
};
const SIGN_MS = { from: 90, up: 130, hold: 430, down: 170 };
const mix = (a, b, q) => a + (b - a) * q;
const ease = (q) => q * q * (3 - 2 * q);

function raisedShare(sinceMs) {
  const ms = sinceMs - SIGN_MS.from;
  if (ms < 0) return 0;
  if (ms < SIGN_MS.up) return ease(ms / SIGN_MS.up);
  return 1 - ease(Math.min(1, Math.max(0, (ms - SIGN_MS.up - SIGN_MS.hold) / SIGN_MS.down)));
}

// 球審の立つ側（右打者の側が1、左打者の側が-1）。左打者が歩いてくる間は右側で待ち、うしろを通りすぎてから移る。share は歩いた割合
const STEP_OVER = 0.88;
export function umpireSide(isLeftBatter, share = 1) {
  if (!isLeftBatter) return 1;
  return 1 - 2 * ease(Math.min(1, Math.max(0, (share - STEP_OVER) / (1 - STEP_OVER))));
}

// umpire は { call, sinceMs }。判定のない間は null
// isBare なら、面と胴当てのない塁審
export function drawUmpire(pen, catcherX, side, umpire, isBare = false) {
  const sign = SIGNS[umpire?.call];
  const share = sign ? raisedShare(umpire.sinceMs) : 0;
  const isLoud = Boolean(sign?.isLoud) && share > 0.5;
  const x = catcherX + Math.round(side * SLOT_SHIFT);
  const neck = UMPIRE_NECK - (sign?.isLoud ? Math.round(share * 3) : 0);
  pen.dyed(UMPIRE, (blit) => {
    pen.shadow(x, UMPIRE_FOOT - 1, 26);
    blit('foot_left_rival', x - 11, UMPIRE_FOOT - 1);
    blit('foot_right_rival', x + 11, UMPIRE_FOOT - 1);
    pen.rect(x - 11, neck + (isBare ? 12 : 18), x + 11, UMPIRE_FOOT - 4, UMPIRE_LEGS); // 立っている分の足
    blit('core_front_rival', x, neck);
    if (!isBare) drawPad(pen, x, neck + 1, { width: 30, height: 27, color: UMPIRE_PAD, ribs: 5 });
    blit(isLoud ? 'head_kiai_rival' : 'head_base_rival', x, neck);
    if (!isBare) drawMask(pen, x, neck);
    for (const side of ['left', 'right']) {
      const [fromX, fromY] = REST[side];
      const [toX, toY] = sign?.[side] ?? REST[side];
      blit(`hand_${side}_rival`, x + mix(fromX, toX, share), neck + mix(fromY, toY, share));
    }
  });
}

function drawMask(pen, x, neck) {
  for (const i of [-18, -9, 0, 9, 18]) {
    pen.rect(x + i, neck - 24, x + i + 1, neck - 3, STEEL.dark);
    pen.rect(x + i + 1, neck - 24, x + i + 2, neck - 3, STEEL.light);
  }
  for (const y of [-25, -10, -3]) pen.rect(x - 19, neck + y, x + 21, neck + y + 2, STEEL.dark);
}
