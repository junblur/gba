// 対戦で相手になる、ほかの人の部隊。合言葉の部隊（team_code.js）を、rivals.js の相手チームと同じ形にする。
// 絵は対戦相手の共通の絵だけを使う（look を付けない。隊員の専用の絵は、他部隊に出さない決まり）
import { matchRankOf } from './characters.js';
import { lineupTeam } from './lineup.js';
import { statsOf } from './member_stats.js';
import { BATTER_TYPES } from './shift.js';
import { lineupPower } from './team_power.js';

const TYPE_GAP = 12; // 巧打と長打力にこれだけ差があれば、その型の打者とみなす
const FAST_SPEED = 65;

// 能力値から、打者の型（ねらい方と、打球の傾向）を決める
export function batterTypeOf({ meet, power, speed, trajectory }) {
  if (power - meet >= TYPE_GAP) return 'slugger';
  if (meet - power >= TYPE_GAP) return speed >= FAST_SPEED && trajectory === 1 ? 'speed' : 'contact';
  return speed >= FAST_SPEED ? 'speed' : 'normal';
}

// 相手の力は「戦力 + 上乗せ」で計算されるので、本人の能力値から戦力を引いておく（rivals.js の enemyBattingStats）
function toPlayer(member, index, power) {
  const stats = statsOf(member);
  const type = batterTypeOf(stats);
  const { name: typeName, tendency, safety } = BATTER_TYPES[type];
  return {
    ...member, ...stats, type, typeName, tendency, safety, spot: index + 1, smallBall: 1,
    meet: stats.meet - power, power: stats.power - power, speed: stats.speed - power, control: stats.control - power,
    title: `${member.name} ${matchRankOf(member)}`,
  };
}

export function createGuestTeam({ name, team, lineup }) {
  const nine = lineupTeam(team, lineup);
  const power = lineupPower(team, lineup);
  return { name, guide: `${name}の9人と、今日の調子だ。顔の印で見分けろ。`, power, nine, players: nine.map((member, i) => toPlayer(member, i, power)) };
}
