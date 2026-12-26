// 対戦の相手（guest_team.js）が守っているときの補正
import { fieldingSkill } from './fielding_skill.js';
import { misfitHitRate } from './lineup.js';
import { stuffBonus } from './pitch_types.js';

const HOMER_BASE = 50; // 自軍の守りと同じ、本塁打の打たれにくさ（royal_match.js）
const HOMER_RATE = 0.002;

// 自軍が守るときと同じ決まり（疲れ・球速・変化球・守備・肩力）で計算する
export function guestDefense({ nine }, { control, fatigue, ownPower }) {
  const pitcher = nine.find(({ pos }) => pos === '投');
  const stuff = stuffBonus(pitcher, fatigue);
  const skill = fieldingSkill(nine, ownPower);
  return {
    control: control * fatigue,
    strikeout: stuff.strikeout,
    hit: stuff.hit + skill.hit + misfitHitRate(nine),
    homer: (power) => (power - HOMER_BASE * fatigue) * HOMER_RATE,
    odds: { score: skill.score, sac: skill.sac, dp: skill.dp },
  };
}
