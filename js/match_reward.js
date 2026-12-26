// 御前試合のごほうび。経験点と道具の量は、ここだけで決める
import { addItem } from './items.js';

// 最後の試合（帝国選抜隊）は、すぐエンディングになるので、ここに入れない
export const MATCH_REWARDS = {
  第二遊撃隊: { points: 20, items: [{ id: 'fruit', count: 2 }] },
  北嶺守備隊: { points: 25, items: [{ id: 'tobacco_homare', count: 1 }] },
  鉄甲連隊: { points: 30, items: [{ id: 'tobacco_homare', count: 2 }] },
  近衛独立隊: { points: 40, items: [{ id: 'tobacco_hikari', count: 1 }] },
  黒鉄大隊: { points: 50, items: [{ id: 'tobacco_hikari', count: 2 }] },
};
export const LOSER_RATE = 1 / 3; // 負けや引き分けでもらえる経験点の割合。道具はもらえない
export const BONUS = { shutout: 10, homer: 5, mostHomers: 2 };
const MORALE = { win: 10, other: -4 };

// もらえるものの一覧。ごほうびのない試合なら null
export function rewardOf(match) {
  const reward = MATCH_REWARDS[match?.enemyTeam];
  if (!reward) return null;
  const { team, enemy } = match.score;
  const isWin = team > enemy;
  const homers = Math.min(match.heroHomers ?? 0, BONUS.mostHomers);
  const lines = [
    { label: isWin ? '勝利' : team === enemy ? '引き分け' : '健闘', points: isWin ? reward.points : Math.round(reward.points * LOSER_RATE) },
    ...(isWin && enemy === 0 ? [{ label: '無失点で勝利', points: BONUS.shutout }] : []),
    ...(homers > 0 ? [{ label: `主人公の本塁打${homers}本`, points: homers * BONUS.homer }] : []),
  ];
  return {
    result: isWin ? 'win' : team === enemy ? 'draw' : 'lose',
    lines,
    points: lines.reduce((sum, { points }) => sum + points, 0),
    items: isWin ? reward.items : [],
  };
}

export const moraleOf = ({ score }) => (score.team > score.enemy ? MORALE.win : MORALE.other);

// 士気は、ごほうびのない試合でも動く
export function giveMatchReward(state, match) {
  const reward = rewardOf(match);
  state.morale = Math.max(0, Math.min(100, (state.morale ?? 50) + moraleOf(match)));
  if (!reward) return state;
  state.points = (state.points ?? 0) + reward.points;
  reward.items.forEach(({ id, count }) => addItem(state, id, count));
  return state;
}
