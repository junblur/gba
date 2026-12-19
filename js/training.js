// 練習の抽選と、能力への反映。
import { TRAINING_TABLE, TRAINING_MENUS } from './config.js';
import { clampStat } from './data.js';

// 練習メニューを選んだときの結果を、表の重みに従って1つ引く。
export function rollTraining(rng, menuId) {
  if (!TRAINING_MENUS[menuId]) throw new Error(`不明な練習メニュー: ${menuId}`);
  const total = TRAINING_TABLE.reduce((sum, row) => sum + row.weight, 0);
  let x = rng.next() * total;
  // 表の順に重みを引いていき、最初に0未満になった行を選ぶ
  for (const row of TRAINING_TABLE) {
    x -= row.weight;
    if (x < 0) return { menuId, resultId: row.id, label: row.label, gain: row.gain };
  }
  // 浮動小数の誤差で残った場合は、最後の行にする
  const last = TRAINING_TABLE[TRAINING_TABLE.length - 1];
  return { menuId, resultId: last.id, label: last.label, gain: last.gain };
}

// 練習の結果を能力に足した、新しいチームを返す。元のチームは変えない。
export function applyTraining(team, menuId, gain) {
  const menu = TRAINING_MENUS[menuId];
  if (!menu) throw new Error(`不明な練習メニュー: ${menuId}`);
  return {
    ...team,
    players: team.players.map(p => {
      const isTarget = menu.target === 'all' || p.pos === '投';
      if (!isTarget) return { ...p, stats: { ...p.stats } };
      const stats = { ...p.stats };
      for (const k of menu.stats) stats[k] = clampStat(stats[k] + gain);
      return { ...p, stats };
    }),
  };
}
