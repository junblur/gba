// 勲章。条件を数え、司令本部へ帰ったときに授かる。持っているだけで、任務・帰還・爆撃・物語の試合に効く（表は medal_defs.js）
import { hasItem } from './items.js';
import { AWARDS, MEDALS } from './medal_defs.js';

const WHOLE_MATCH = 999; // 試合が終わるまで続く
const NO_COUNTS = { strikeouts: 0, homers: 0, wins: 0, missions: 0, dodges: 0 };

// 前の版のセーブには数がないので、0 から数える
export const countsOf = ({ medalCounts }) => ({ ...NO_COUNTS, ...medalCounts });
const withCounts = (state, gains) => {
  const counts = countsOf(state);
  return { ...counts, ...Object.fromEntries(Object.entries(gains).map(([key, gain]) => [key, counts[key] + gain])) };
};

export const countMission = (state, isSuccess) => withCounts(state, { missions: isSuccess ? 1 : 0 });
// 直撃を受けたら、続けてかわした数は 0 に戻る
export const countDodge = (state, isHit) => (isHit ? { ...countsOf(state), dodges: 0 } : withCounts(state, { dodges: 1 }));
export const countMatch = (state, { score, tally = {} }) => withCounts(state, {
  strikeouts: tally.strikeouts ?? 0, homers: tally.homers ?? 0, wins: score.team > score.enemy ? 1 : 0,
});

// 1打席ごとに、部隊で奪った三振と、打った本塁打を数える
export function tallyPlay(tally = { strikeouts: 0, homers: 0 }, isOwnBatting, kind) {
  if (isOwnBatting && kind === 'homerun') return { ...tally, homers: tally.homers + 1 };
  if (!isOwnBatting && kind === 'strikeout') return { ...tally, strikeouts: tally.strikeouts + 1 };
  return tally;
}

function isEarned(state, { afterWeek, goal, members }) {
  if (afterWeek) return state.week > afterWeek;
  if (goal) return countsOf(state)[goal.count] >= goal.at;
  return members.every((id) => state.team?.some((member) => member.id === id));
}

// いま授かる勲章。なければ null
export const dueMedal = (state) => AWARDS.find((id) => !hasItem(state, id) && isEarned(state, MEDALS[id])) ?? null;

export const heldMedals = (state) => Object.keys(MEDALS).filter((id) => hasItem(state, id));

// 任務の成功率（success）・爆弾のよけやすさ（bombAvoid）・帰還のたびの体力と士気（homeStamina・homeMorale）に足す数
export const medalWarBonus = (state, key) => heldMedals(state).reduce((sum, id) => sum + (MEDALS[id].war?.[key] ?? 0), 0);

// 試合の始めに付く効き目（royal_match.js の activeBuffs の形）
export const medalBuffs = (state) => heldMedals(state)
  .filter((id) => MEDALS[id].buff)
  .map((id) => ({ target: 'team', effect: MEDALS[id].buff, duration: WHOLE_MATCH, label: MEDALS[id].name }));
