// 御前試合のごほうび。経験点と道具の量は、ここだけで決める
import { featMorale, keepFeats } from './feats.js';
import { keepRecords } from './player_record.js';
import { removeAbility } from './abilities.js';
import { giveAwards } from './ability_awards.js';
import { addItem } from './items.js';
import { FULL_LUCK } from './config.js';
import { teamEffect, teamKeeper } from './war_abilities.js';
import { giveMatePitches, rollMatePitches } from './mate_pitches.js';
import { countMatch } from './medals.js';
import { matchPay, matchPyoOf } from './pyo.js';

// 最後の試合（帝国選抜隊）は、もう使う場面がないので、経験点も道具もない。能力だけをもらう（ability_awards.js）
export const MATCH_REWARDS = {
  第二遊撃隊: { points: 20, items: [{ id: 'fruit', count: 2 }] },
  北嶺守備隊: { points: 25, items: [{ id: 'tobacco_homare', count: 1 }] },
  鉄甲連隊: { points: 30, items: [{ id: 'tobacco_homare', count: 2 }] },
  密林義勇団: { points: 35, items: [{ id: 'tobacco_homare', count: 2 }] }, // 番外試合
  近衛独立隊: { points: 40, items: [{ id: 'tobacco_hikari', count: 1 }] },
  灰燼特攻飛行隊: { points: 45, items: [{ id: 'tobacco_hikari', count: 1 }] }, // 番外試合
  黒鉄大隊: { points: 50, items: [{ id: 'tobacco_hikari', count: 2 }] },
  海王団: { points: 50, items: [{ id: 'tobacco_hikari', count: 2 }] }, // 番外試合（extra_matches.js）
  帝国選抜隊: { points: 0, items: [], isFinal: true },
};
export const LOSER_RATE = 1 / 3; // 負けや引き分けでもらえる経験点の割合。道具はもらえない
export const BONUS = { shutout: 10, homer: 5, mostHomers: 2 };
const MORALE = { win: 10, other: -4 };
// 試合に出た仲間が、1試合で伸びる量。勝ち負けは問わない。主人公は経験点で育てるので、ここでは伸びない。
// 相手の強さ（royal_match.js の enemyPower）は、この伸びに合わせてある。片方を変えたら、もう片方も見直す
export const MATE_GROWTH = 4;
// 主人公が野手のときに、投手の仲間の制球と持久力が伸びる量。自分で投げて抑えられない分、終盤の失点が増えすぎないようにする
export const ACE_GROWTH = 8;
const ACE_STATS = ['control', 'staminaStat'];
export const needsAce = ({ team = [] }) => team.length > 0 && team[0].pos !== '投';
const GROWING_STATS = ['meet', 'power', 'speed', 'arm', 'defense', 'errorAvoid', 'control', 'staminaStat'];

// もらえるものの一覧。知らない相手なら null
export function rewardOf(match) {
  const reward = MATCH_REWARDS[match?.enemyTeam];
  if (!reward) return null;
  const { team, enemy } = match.score;
  const isWin = team > enemy;
  const homers = Math.min(match.heroHomers ?? 0, BONUS.mostHomers);
  const lines = reward.isFinal ? [] : [
    { label: isWin ? '勝利' : team === enemy ? '引き分け' : '健闘', points: isWin ? reward.points : Math.round(reward.points * LOSER_RATE) },
    ...(isWin && enemy === 0 ? [{ label: '無失点で勝利', points: BONUS.shutout }] : []),
    ...(homers > 0 ? [{ label: `主人公の本塁打${homers}本`, points: homers * BONUS.homer }] : []),
  ];
  return {
    isFinal: Boolean(reward.isFinal),
    result: isWin ? 'win' : team === enemy ? 'draw' : 'lose',
    lines,
    points: lines.reduce((sum, { points }) => sum + points, 0),
    items: isWin ? reward.items : [],
    pyo: reward.isFinal ? 0 : matchPyoOf(match),
  };
}

// 仲間の投手の変化球の成長。画面に出す前に1回だけ決めて、試合に残す（開き直しても変わらない）
export const rollMateGrowth = (state, match) => (rewardOf(match)?.isFinal === false ? rollMatePitches(state, match) : []);

export const moraleOf = ({ score }) => (score.team > score.enemy ? MORALE.win : MORALE.other);

// 勝ったときに、隊の誰かの能力（凱旋）で増える士気とツキ。{ name, morale, luck }。なければ null。最後の試合のあとは、もう使わない
export function triumphOf(state, match) {
  const keeper = rewardOf(match)?.isFinal === false && match.score.team > match.score.enemy ? teamKeeper(state, 'winMorale') : null;
  return keeper ? { name: keeper.name, morale: keeper.value, luck: teamEffect(state, 'winLuck') } : null;
}

// 最後までベンチにいた隊員は、試合に出ていない
function growMates(team = [], bench = []) {
  const growthOf = ({ pos }, key) => (needsAce({ team }) && pos === '投' && ACE_STATS.includes(key) ? ACE_GROWTH : MATE_GROWTH);
  for (const member of team.slice(1)) {
    if (bench.includes(member.id)) continue;
    for (const key of GROWING_STATS) {
      if (typeof member[key] === 'number') member[key] = Math.min(100, member[key] + growthOf(member, key));
    }
  }
}

export function giveMatchReward(state, match) {
  keepRecords(state, match);
  keepFeats(state, match.feats);
  const reward = rewardOf(match);
  const triumph = triumphOf(state, match);
  state.morale = Math.max(0, Math.min(100, (state.morale ?? 50) + moraleOf(match) + featMorale(match.feats) + (triumph?.morale ?? 0)));
  if (triumph) state.luck = Math.min(FULL_LUCK, (state.luck ?? 0) + triumph.luck);
  if (!reward) return state;
  state.medalCounts = countMatch(state, match);
  state.points = (state.points ?? 0) + reward.points;
  Object.assign(state, matchPay(state, reward.pyo));
  reward.items.forEach(({ id, count }) => addItem(state, id, count));
  giveAwards(state, match.awards);
  if (match.overcome) removeAbility(state.team.find(({ id }) => id === match.overcome.memberId), match.overcome.abilityId);
  if (!reward.isFinal) {
    growMates(state.team, match.bench);
    giveMatePitches(state, match.matePitches);
  }
  return state;
}
