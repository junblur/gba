// 仲間の投手の、変化球の成長。試合のあとに、持っている球のレベルが1つ上がるか、新しい球を1つ覚える。
// 主人公は経験点で育てるので、ここでは伸びない。特別な球（pitch_types.js の isSpecial）は覚えない
import { growthOf } from './form_growth.js';
import { PITCH_TYPES } from './pitch_types.js';

const BENCH_CHANCE = 0.5; // 最後までベンチにいた投手が伸びる割合。試合に出れば、途中からでも必ず伸びる
const NEW_CHANCE = 0.3; // 新しい球を覚える割合。そのほかは、レベルが上がる
const MAX_BALLS = 4; // これだけ持っていたら、もう新しい球は覚えない。教わった特別な球は数えない
const MAX_LEVEL = 7;
const NAMES = Object.keys(PITCH_TYPES).filter((id) => !PITCH_TYPES[id].isSpecial);
const pick = (list, random) => list[Math.floor(random() * list.length)];

// フォームの苦手な球は覚えない。得意な球があれば、そこから選ぶ
function newBallFor(member, balls, random) {
  const unknown = NAMES.filter((id) => !balls.some(({ name }) => name === id) && growthOf(member, `break:${id}`) !== 'hard');
  const easy = unknown.filter((id) => growthOf(member, `break:${id}`) === 'easy');
  return pick(easy.length > 0 ? easy : unknown, random);
}

function rollGrowth(member, random) {
  const balls = member.breakingBalls ?? [];
  const growing = balls.filter(({ lv }) => lv < MAX_LEVEL);
  const canLearn = balls.filter(({ name }) => !PITCH_TYPES[name]?.isSpecial).length < MAX_BALLS;
  if (canLearn && (growing.length === 0 || random() < NEW_CHANCE)) return { id: member.id, ball: newBallFor(member, balls, random), lv: 1, isNew: true };
  if (growing.length === 0) return null;
  const { name, lv } = pick(growing, random);
  return { id: member.id, ball: name, lv: lv + 1, isNew: false };
}

// 試合のあとに1回だけ決める
export const rollMatePitches = ({ team = [] }, { bench = [] }, random = Math.random) => team.slice(1)
  .filter(({ id, pos }) => pos === '投' && (!bench.includes(id) || random() < BENCH_CHANCE))
  .map((member) => rollGrowth(member, random)).filter(Boolean);

export function giveMatePitches(state, growths = []) {
  for (const { id, ball, lv, isNew } of growths) {
    const member = state.team.find((mate) => mate.id === id);
    if (!member) continue;
    const balls = member.breakingBalls ?? [];
    member.breakingBalls = isNew ? [...balls, { name: ball, lv }] : balls.map((known) => (known.name === ball ? { ...known, lv } : known));
  }
}
