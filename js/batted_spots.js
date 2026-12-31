// 打球の落ちる所と、飛び方。同じ結果でも、打席ごとに方向・高さ・速さを変える。結果（安打か凡退か）には関わらない。座標は fielding.js と同じ
import { fenceY } from './park_traits.js';
import { createRng } from './rng.js';

const HOME = [56, 87];
const TRIES = 14; // 落ちる所の候補の数
const CLEAR = 7; // 守る人から、これより近い所には落とさない
const RAD = Math.PI / 180;
// style ごとの、本塁からの距離・向き（度。0 が中堅、左が負）の広さ・落ちるまでの時間・高さ・出やすさ。roll は、落ちたあとに転がる割合
const SINGLES = [
  { style: 'line', far: [50, 64], wide: 40, ms: 600, arc: 7, share: 4 }, // 野手の前へ落ちる、鋭い当たり
  { style: 'soft', far: [43, 52], wide: 38, ms: 1000, arc: 24, share: 2, roll: 1.06 }, // 内野と外野の間へ、ふらふらと落ちる
  { style: 'through', far: [46, 54], wide: 38, ms: 760, arc: 0, share: 3, isGround: true }, // 内野の間を抜けるゴロ
  { style: 'lane', far: [52, 64], wide: 43, edge: 37, ms: 680, arc: 8, share: 1 }, // 線ぎわ
];
const ODD = { // 雪の球場の、変わった安打（park_traits.js の GROUNDS）
  slick: { style: 'slick', far: [50, 58], angles: [-26, 0, 26], ms: 520, arc: 0, share: 1, isGround: true, roll: 1.3 }, // 氷の上（snow_ground.js の ICES）をすべって、速いまま抜けるゴロ
  lost: { style: 'lost', far: [58, 68], wide: 34, ms: 1350, arc: 40, share: 1, roll: 1.04 }, // 高いフライが、ぽとりと落ちる
};
ODD.sway = { style: 'sway', far: [52, 60], wide: 34, ms: 1200, arc: 0, share: 1, isGround: true, roll: 1.1 }; // 船の揺れで曲がって、野手の間を抜けるゴロ（park_traits.js の sway）
const DOUBLES = [
  { style: 'gap', far: [70, 80], wide: 30, edge: 9, ms: 900, arc: 16, share: 4 }, // 外野の間を割る
  { style: 'lane', far: [64, 74], wide: 42, edge: 36, ms: 850, arc: 12, share: 3 }, // 線ぎわを抜ける
  { style: 'over', far: [76, 86], wide: 24, ms: 1150, arc: 32, share: 2 }, // 外野手の頭の上を越える
];
const HOMERS = [
  { style: 'liner', ms: 1300, arc: 24, over: [5, 9], share: 3 }, // 低いまま、柵を越える
  { style: 'normal', ms: 1500, arc: 40, over: [6, 13], share: 5 },
  { style: 'high', ms: 1500, arc: 56, over: [5, 9], share: 2 }, // 高く上がる
];
const HOMER_SIDES = [[-41, -16], [-15, 15], [16, 41]]; // 左・中・右の、向きの広さ（度）
const SEA_SIDES = [[-31, -20], [14, 18], [20, 31]]; // 海まで飛ばすとき。画面の外や、中堅の得点板の裏には落とさない。中堅は、左右どちらかへ寄せる

const LEAP_ANGLES = [-17, 0, 17];

const between = ([from, to], q) => from + (to - from) * q;
const distance = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);
const spotAt = (angle, far) => [HOME[0] + Math.sin(angle * RAD) * far, HOME[1] - Math.cos(angle * RAD) * far];
const sideOf = (angle) => (angle < -14 ? 0 : angle > 14 ? 2 : 1);

export function pick(weights, r) {
  let rest = r * weights.reduce((sum, w) => sum + w, 0);
  const index = weights.findIndex((w) => (rest -= w) < 0);
  return index < 0 ? 0 : index;
}

// 打球の通り道から、守る人までの、いちばん近い距離（ゴロだけ）
function passGap(to, players) {
  return Math.min(...players.map(([name, at]) => {
    if (name === '投' || distance(at, HOME) > distance(to, HOME)) return Infinity;
    const q = ((at[0] - HOME[0]) * (to[0] - HOME[0]) + (at[1] - HOME[1]) * (to[1] - HOME[1])) / distance(to, HOME) ** 2;
    return distance(at, [0, 1].map((i) => HOME[i] + (to[i] - HOME[i]) * q));
  }));
}

// 安打の落ちる所。守る人の少ない所ほど選ばれやすい。weights は、左・中・右への行きやすさ
export function hitSpot(isLong, players, weights, r, odd = null) {
  const { next } = createRng(Math.floor(r * 2 ** 31));
  const styles = odd ? [ODD[odd]] : isLong ? DOUBLES : SINGLES;
  const spots = Array.from({ length: TRIES }, () => {
    const style = styles[pick(styles.map(({ share }) => share), next())];
    const { far, wide, edge = 0, isGround, angles } = style;
    const angle = angles ? angles[Math.floor(next() * angles.length)] + (next() - 0.5) * 4 : (next() < 0.5 ? -1 : 1) * between([edge, wide], next());
    const at = spotAt(angle, between(far, next()));
    const near = Math.min(...players.map(([, spot]) => distance(spot, at)));
    const isBlocked = isGround && passGap(at, players) < CLEAR;
    return { ...style, at, near, score: isBlocked || near < CLEAR ? 0 : near * weights[sideOf(angle)] };
  });
  if (!spots.some(({ score }) => score > 0)) return spots.reduce((best, one) => (one.near > best.near ? one : best));
  return spots[pick(spots.map(({ score }) => score), next())];
}

// 柵に当たる長打。side は 0（左）・1（中）・2（右）。当たる所と、柵までの時間・高さ
export function offWallSpot(side, r, fenceAt, at = null) {
  if (at) return { style: 'wall', ms: 1250, arc: 34, at }; // 柵の手前に立つ帆柱
  const angle = between(HOMER_SIDES[side], 0.12 + 0.76 * r);
  return { style: 'wall', ms: 1100, arc: 26, at: spotAt(angle, fenceAt(angle)) };
}
// 柵ぎわで跳ぶ外野手（wall_catch.js）が追う打球
export const leapSpot = (side, fenceAt) => ({ ms: 1500, arc: 42, at: spotAt(LEAP_ANGLES[side], fenceAt(LEAP_ANGLES[side]) + 8) });

// 本塁打の落ちる所。side は 0（左）・1（中）・2（右）。fenceAt は、その向きの柵までの距離
// overSea は、観客席を越えて海まで飛ばす分
export function homerSpot(side, r, fenceAt, overSea = 0) {
  const { next } = createRng(Math.floor(r * 2 ** 31) + 77);
  const style = HOMERS[pick(HOMERS.map(({ share }) => share), next())];
  const angle = between((overSea ? SEA_SIDES : HOMER_SIDES)[side], next()) * (overSea && side === 1 && r < 0.5 ? -1 : 1);
  return { ...style, at: spotAt(angle, fenceAt(angle) + overSea + between(style.over, next())) };
}

// 柵のふちの一点。向きごとの、柵までの距離（球場ごとに形が違う。park_traits.js）
export function fenceFar(angle, park) {
  let far = 40;
  while (far < 100) {
    const [x, y] = spotAt(angle, far);
    if (y <= fenceY(park, x)) break;
    far += 0.5;
  }
  return far;
}

// 打席の絵で、球の飛ぶ向き。投手のうしろから見るので、画面の右が左翼。-1（右翼）〜 1（左翼）
export const aimOf = (plan) => {
  const [x, y] = plan.ball[0].to;
  return Math.max(-1, Math.min(1, (HOME[0] - x) / Math.max(12, HOME[1] - y)));
};
