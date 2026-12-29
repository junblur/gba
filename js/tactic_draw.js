// 作戦の札を引く。場面で使える作戦から4枚を選び、士気と運でレベルを決める。引かなかった作戦は「全作戦」で選べる
import { getRunnerNames } from './runners.js';
import { isTacticUsable } from './small_ball.js';
import { ATK_TACTICS, DEF_TACTICS, MAX_TACTIC_LEVEL } from './tactics.js';

// 札のレベルの運。たいていは +0 か +1 で、まれに大きく冴える。平均は、+0 と +1 が半分ずつのときとほぼ同じ
const LUCKS = [[0.58, 0], [0.32, 1], [0.08, 2], [0.02, 3]];
function rollLuck() {
  let rest = Math.random();
  return (LUCKS.find(([share]) => (rest -= share) < 0) ?? LUCKS[0])[1];
}

function rollTactics(pool, count, morale, isAutoMax6) {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const picked = copy.slice(0, count);
  const moraleBoost = Math.round(((morale ?? 50) - 50) / 25);
  return picked.map((t) => {
    const rawLv = (t.baseLv ?? 3) + moraleBoost + rollLuck();
    const maxLv = t.id.startsWith('auto_') && isAutoMax6 ? 6 : MAX_TACTIC_LEVEL;
    return {
      ...t,
      lv: Math.max(1, Math.min(maxLv, rawLv)),
    };
  });
}

// いまの場面で使える、すべての作戦
function usableTactics(m) {
  const scene = { bases: getRunnerNames(m), outs: m.outs };
  return m.half === 'top' ? ATK_TACTICS.filter(({ id }) => isTacticUsable(id, scene)) : DEF_TACTICS;
}

// 「全作戦」で選べる、引いた4枚のほかの作戦。今日は冴えていないので、レベルは低い（lv は matchup.js の extraLevelOf。null なら選べない）
export const EXTRA_LEVEL = 3;
export const extraTactics = (m, lv = EXTRA_LEVEL) => (lv && m.tactics?.length
  ? usableTactics(m).filter(({ id }) => !m.tactics.some((card) => card.id === id)).map((tactic) => ({ ...tactic, lv }))
  : []);

export function drawTactics(state, m) {
  return rollTactics(usableTactics(m), 4, state.morale ?? 50, true);
}
