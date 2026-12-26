// 上から見たグラウンドでの、守備の立ち位置。シフトの図（ui_shift.js）と、打ったあとの映像（fielding.js）で使う。
// 野球中継と同じ、本塁が下の向き。[x, y] は横 0〜112、縦は上ほど小さい
export const SPOTS = {
  左: [25, 27], 中: [56, 15], 右: [87, 27], 三: [28, 54], 遊: [41, 39], 二: [71, 39], 一: [84, 54], 投: [56, 61],
};

// シフトごとに、通常から動く選手だけを書く
export const MOVES = {
  normal: {},
  bunt: { 三: [39, 72], 一: [73, 72], 二: [86, 56], 遊: [55, 38] },
  third: { 三: [39, 72] },
  first: { 一: [73, 72] },
  dp: { 遊: [48, 36], 二: [65, 36] },
  pull: { 左: [19, 31], 中: [40, 18], 右: [72, 21], 遊: [35, 42], 二: [55, 36] },
  shallow: { 左: [27, 34], 中: [56, 25], 右: [85, 34] },
  deep: { 左: [23, 19], 中: [56, 5], 右: [89, 19] },
  in: { 左: [27, 36], 中: [56, 27], 右: [85, 36], 三: [35, 64], 遊: [45, 48], 二: [67, 48], 一: [77, 64] },
  five: { 左: [38, 20], 中: [56, 42], 右: [74, 20], 三: [33, 62], 一: [79, 62] },
};

// 左右の入れかえ。打者が左打ちのとき、引っ張りに備える布陣は右へ寄せる
const PAIRS = { 左: '右', 右: '左', 三: '一', 一: '三', 遊: '二', 二: '遊' };
const FIELD_WIDTH = 112;
const mirror = (moves) => Object.fromEntries(Object.entries({ ...SPOTS, ...moves })
  .filter(([name]) => moves[name])
  .map(([name, [x, y]]) => [PAIRS[name] ?? name, [FIELD_WIDTH - x, y]]));
const MIRRORED = ['pull'];

export const movesOf = (shiftId, isLeft = false) => (isLeft && MIRRORED.includes(shiftId) ? mirror(MOVES[shiftId]) : MOVES[shiftId]) ?? {};
export const spotsOf = (shiftId, isLeft) => ({ ...SPOTS, ...movesOf(shiftId, isLeft) });
