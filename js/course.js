// 自操作式で打つときの、九分割の球の場所（コース）と、狙いの決まり。
// 場所は 0〜8 の番号で、画面の左上から右へ、上から下へ数える
import { kinOf, pitchTypeOf } from './pitch_types.js';

export const CELL = 11; // 1マスの大きさ（ドット）
const ROWS = ['高め', '真ん中', '低め'];

// 球の種類ごとの、来やすさ。rows は 高め・真ん中・低め、cols は 内角・真ん中・外角
const HABITS = {
  fast: { rows: [5, 2, 2], cols: [3, 2, 4] },
  low: { rows: [1, 2, 6], cols: [2.5, 2, 4] },
  side: { rows: [2, 2, 4], cols: [1, 2, 6] },
  jam: { rows: [2, 3, 4], cols: [6, 2, 1] },
};
const HABIT_OF = { side: 'side', jam: 'jam', curve: 'low', drop: 'low', sink: 'low' };
const MIRROR = { side: 'jam', jam: 'side' }; // 投手と打者の利き手がちがうと、曲がる向きが逆になる
// 球の向き。fast 直球、low 落ちる球、side 外へ逃げる球、jam 内へ食い込む球
export const habitName = (type, isSameHand) => {
  const habit = HABIT_OF[pitchTypeOf(kinOf(type)).way] ?? 'fast';
  return isSameHand ? habit : MIRROR[habit] ?? habit;
};
const habitOf = (type, isSameHand) => HABITS[habitName(type, isSameHand)];

function pick(weights, random) {
  let rest = random() * weights.reduce((sum, weight) => sum + weight, 0);
  const index = weights.findIndex((weight) => (rest -= weight) < 0);
  return index < 0 ? weights.length - 1 : index;
}

// 内角・真ん中・外角 ←→ 画面の列。右打者は画面の右に立つので、右が内角になる
const sideAt = (col, isLeftBatter) => (isLeftBatter ? col : 2 - col);

// 来る球の場所を決める。type が null なら直球
export function rollCourse(type, { isLeftBatter = false, isLeftPitcher = false } = {}, random = Math.random) {
  const { rows, cols } = habitOf(type, isLeftBatter === isLeftPitcher);
  const row = pick(rows, random);
  return row * 3 + sideAt(pick(cols, random), isLeftBatter);
}

export const courseSide = (cell, isLeftBatter = false) => ['in', 'mid', 'out'][sideAt(cell % 3, isLeftBatter)];

export function courseName(cell, isLeftBatter = false) {
  const side = ['内角', '', '外角'][sideAt(cell % 3, isLeftBatter)];
  const row = ROWS[Math.floor(cell / 3)];
  if (!side) return row === '真ん中' ? 'ど真ん中' : `真ん中${row}`;
  return row === '真ん中' ? `${side}の真ん中` : `${side}${row}`;
}

// まんなかのマスからのずれ（ドット）
export const courseOffset = (cell) => ({ x: ((cell % 3) - 1) * CELL, y: (Math.floor(cell / 3) - 1) * CELL });

// 狙いと、来た場所の近さ。hit（同じマス）・near（上下左右のとなり）・far（それより遠い）・none（狙わない）
export function aimResult(aim, course) {
  if (aim === null || aim === undefined) return 'none';
  const far = Math.abs((aim % 3) - (course % 3)) + Math.abs(Math.floor(aim / 3) - Math.floor(course / 3));
  return far === 0 ? 'hit' : far === 1 ? 'near' : 'far';
}

// 振るときの、合わせやすさ。適当に狙うと、狙わないときより少し損で、読めると得をする
export const AIM_WIDE = { hit: 1.6, near: 1, far: 0.8, none: 1 };
// 狙いが当たったときの、安打と本塁打の増え方
export const AIM_ODDS = { hit: 1.35, homer: 2 };
