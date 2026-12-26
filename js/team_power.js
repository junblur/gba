// 自軍の戦力。相手の戦力（royal_match.js の enemyPower）と同じものさしの数字にし、同じ段階の文字で見せる。
// 重みは、模擬試合3万6千回で、能力1つ分が得失点差をどれだけ動かしたかから決めた。同じ数字なら、ほぼ互角。
// 試合の計算や相手の強さを変えたら、ここも見直す。特殊能力・士気・道具の分は入れない
import { ensureBench } from './bench.js';
import { ensureNineMembers } from './flow.js';
import { autoLineup, lineupTeam, misfitHitRate } from './lineup.js';
import { statsOf } from './member_stats.js';
import { stuffBonus } from './pitch_types.js';

const BASE = 13.9;
const WEIGHTS = { meet: 0.357, power: 0.061, speed: 0.028, defense: 0.122, control: 0.134, staminaStat: 0.044 };
const CONTROL_HIT_RATE = 0.003; // 制球1つ分が、相手の安打の確率を下げる量。球速・変化球・苦手な守備の分を、制球に直すのに使う
const CONDITION_SWING = 10; // 調子で動く、巧打・長打力・制球の量（match_abilities.js と同じ）

// 相手の6部隊が、弱い順に F〜A になる区切り
const RANKS = [['S', 64], ['A', 60], ['B', 57], ['C', 55], ['D', 51], ['E', 46], ['F', 40]];
export const teamRankOf = (power) => RANKS.find(([, from]) => power >= from)?.[0] ?? 'G';

const averageOf = (members, valueOf) => members.reduce((sum, member) => sum + valueOf(member), 0) / members.length;

// このオーダーで戦うときの戦力。conditions（調子）を渡さなければ、全員ふつうの調子とみなす
export function lineupPower(team, lineup, conditions = {}) {
  const nine = lineupTeam(team, lineup);
  const pitcher = nine.find(({ pos }) => pos === '投');
  const fielders = nine.filter((member) => member !== pitcher);
  const swingOf = ({ name }) => (conditions[name] ?? 0) * CONDITION_SWING;
  const pitching = statsOf(pitcher);
  const hitRate = stuffBonus(pitcher).hit + misfitHitRate(nine);
  const control = pitching.control + swingOf(pitcher) - hitRate / CONTROL_HIT_RATE;
  return BASE
    + averageOf(nine, (member) => (statsOf(member).meet + swingOf(member)) * WEIGHTS.meet
      + (statsOf(member).power + swingOf(member)) * WEIGHTS.power
      + statsOf(member).speed * WEIGHTS.speed)
    + averageOf(fielders, (member) => statsOf(member).defense) * WEIGHTS.defense
    + control * WEIGHTS.control
    + pitching.staminaStat * WEIGHTS.staminaStat;
}

// 部隊の総合力。おまかせのオーダーで、全員ふつうの調子のときの戦力。
// 最初の試合までは9人に足りないので、試合前と同じように補充兵を入れて計算する（もとの隊員の一覧は変えない）
export function teamPower(team) {
  const full = ensureBench(ensureNineMembers({ team: [...team] })).team;
  return lineupPower(full, autoLineup(full));
}
