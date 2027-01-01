// 終盤の熱さ。接戦の7回から、打者と投手に汗と炎を見せる度合いを決める。見た目だけで、強さには影響しない。絵は heat_view.js と bench_view.js
import { isLateClose } from './home_rules.js';
import { watchOf } from './record_watch.js';

const isScoring = (runners) => /[23]|満/.test(runners ?? '');
const LAST_INNING = 9;
const BENCH_INNING = 7; // ここから先の、同点打か勝ち越し打で、ベンチが万歳をする

// 打席に立つ前の試合から決める。{ batter, pitcher } は、それぞれ { sweat: 汗の量 0〜2, flame: 炎の強さ 0〜2 }。熱くなければ null
export function heatOf(match) {
  const tense = match && !match.done ? Math.max(0, (watchOf(match)?.stage ?? 0) - 1) : 0; // 大記録が近いと、汗をかく（record_watch.js）
  if (!match || match.done || !isLateClose(match)) return tense ? { batter: { sweat: tense, flame: 0 }, pitcher: { sweat: tense, flame: 0 } } : null;
  const isPinch = isScoring(match.runners);
  const flame = isPinch ? (match.inningNum >= LAST_INNING ? 2 : 1) : 0;
  return { batter: { sweat: 1, flame }, pitcher: { sweat: isPinch ? 2 : 1, flame: match.outs === 2 ? flame : 0 } }; // 投手の炎は、あと1人で切り抜けるとき
}

// 打席のあと、味方のベンチが万歳をするか。サヨナラなら、みんなが飛び出してくる場面（cheer.js）があるので出さない
export const isBenchJoy = ({ isOwnBatting, inningNum, runs, leadBefore }, turn) => Boolean(isOwnBatting) && inningNum >= BENCH_INNING && runs > 0 && leadBefore <= 0 && leadBefore + runs >= 0 && turn?.id !== 'sayonara';
