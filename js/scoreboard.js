// 回ごとの得点と安打の記録
import { halfWord, sidesOf } from './innings.js';

const HIT_KINDS = ['single', 'double', 'triple', 'homerun'];
export const REGULAR_INNINGS = 9;

export const createLine = () => ({ team: { runs: [], hits: 0 }, enemy: { runs: [], hits: 0 } });

// 1打席の結果を書き込む。得点がなくても、その回に 0 を残す
export function recordPlay(m, runs, kind) {
  m.line ??= createLine();
  const side = m.line[m.half === 'top' ? 'team' : 'enemy'];
  side.runs[m.inningNum - 1] = (side.runs[m.inningNum - 1] ?? 0) + runs;
  if (HIT_KINDS.includes(kind)) side.hits += 1;
}

// 得点板に出す回。延長に入ったら、いちばん新しい9回分をずらして出す
export function visibleInnings({ inningNum }) {
  const last = Math.max(REGULAR_INNINGS, inningNum);
  return Array.from({ length: REGULAR_INNINGS }, (_, i) => last - REGULAR_INNINGS + 1 + i);
}

// 裏の攻撃をせずに終わった回は × にする
export function cellOf(m, side, inning) {
  const runs = m.line?.[side].runs[inning - 1];
  if (runs != null) return String(runs);
  return m.done && side === sidesOf(m)[1] && inning === m.inningNum ? '×' : '';
}

const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const toKanji = (n) => (n < 10 ? DIGITS[n] : `${n < 20 ? '' : DIGITS[Math.floor(n / 10)]}十${DIGITS[n % 10]}`);

export const turnTitle = (m) => `${toKanji(m.inningNum)}回${halfWord(m)}`;

// 打席の前と、回か攻守が変わったか。変わっていれば、知らせる文字を返す
export function describeChange(play, m) {
  const isNowAttack = m.half === 'top';
  if (m.done || (play.inningNum === m.inningNum && play.isOwnBatting === isNowAttack)) return null;
  return {
    title: turnTitle(m),
    detail: `${play.isOwnBatting === isNowAttack ? '' : '攻守交代　'}${isNowAttack ? '攻撃' : '守備'}`,
  };
}
