// 物語の6試合の相手が守るときの補正。疲れ・球速・変化球は、自軍の投手と同じ決まりで効かせる
import { stuffBonus } from './pitch_types.js';

const HOMER_BASE = 50; // 疲れると本塁打を打たれやすくなる量の基準。自軍の守りと同じ（royal_match.js）

// fatigue は、投手が出せる力の割合（1 が元気いっぱい）。balance は rivals.js の部隊ごとの調整
export function rivalDefense(pitcher, { control, fatigue, power, balance }) {
  const stuff = stuffBonus(pitcher, fatigue);
  return {
    control: control * fatigue,
    strikeout: stuff.strikeout,
    hit: stuff.hit + balance,
    power: power - HOMER_BASE * (1 - fatigue),
  };
}
