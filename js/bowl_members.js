// 隊員を、四人の丼勝負に出る姿に変える。育てた能力が札に、変化球か長打力が足す痛手に、能力値が体力になる
import { ABILITY_DEFS } from './abilities.js';
import { linesOf } from './bowl_lines.js';
import { BOWL_MESSAGES, BOWL_MOVES } from './bowl_skills.js';
import { statsOf } from './member_stats.js';
import { messageIdOf } from './messengers.js';
import { kinOf, pitchTypeOf } from './pitch_types.js';
import { moveIdOf } from './unique_moves.js';

export const LOOKS = ['hero', 'hirata', 'kuroda', 'saeki', 'gaspar', 'unique_shortstop', 'unique_pitcher', 'washio', 'hayase', 'teim', 'touji', 'akai_1', 'akai_2', 'akai_3', 'recruit']; // img/bowl/faces.png の左からの順
export const ABSENT = 'akai_1'; // 赤井男。敵になっているので、選べない
export const PARTY = 3; // 主人公のほかに選ぶ人数
const MAX_CARD = 9;
const HP = { base: 23, per: 7, max: 36 }; // 能力値 7 につき、体力 1
const SHARP = { per: 4, max: 3 }; // 変化球のレベルの合計 4 につき、キレ 1
const PACE = { touji: 3.4, gaspar: 1.35 }; // 息の速さ
const LAG = { akai_2: 900 }; // 息の遅れ

const ABILITY_IDS = Object.keys(ABILITY_DEFS);
const GUARD_IDS = ['teppeki', 'donou', 'nebarigoshi', 'hayaie', 'zangou', 'crawl', 'cook_duty', 'jinx', 'reserve_unit', 'slide_in', 'reinforcement']; // 丙のうち、守りの札になる能力
const RANK_NUMS = { otsu: 4, kou: 6 }; // 乙は4〜6、甲は6〜8
const RANK_SHIFT = { otsu: 0, kou: 2 }; // 「大砲」や「剛弾」が、いちばん強い8になるようにずらす
const LIFTS = { hei: 1, otsu: 2, kou: 2 }; // 控えから倍率に乗るときに、足す数
const MAX_LIFT = 3; // 特等と固有
export const roleOf = (num) => (num <= 3 ? 'guard' : num <= 6 ? 'plain' : 'heavy');
const cardNum = (id, index) => {
  const { rank } = ABILITY_DEFS[id];
  if (rank === 'hei') return GUARD_IDS.includes(id) ? 2 + (index % 2) : 4;
  return rank in RANK_NUMS ? RANK_NUMS[rank] + ((index + RANK_SHIFT[rank]) % 3) : MAX_CARD; // 特等と固有は9
};
function cardOf(id) {
  const index = ABILITY_IDS.indexOf(id);
  const num = cardNum(id, index);
  return { icon: index, name: ABILITY_DEFS[id].name, num, role: roleOf(num), lift: LIFTS[ABILITY_DEFS[id].rank] ?? MAX_LIFT };
}
// 能力が足りない隊員の札。絵は、近い能力のもの
const basic = (name, num, like) => ({ icon: ABILITY_IDS.indexOf(like), name, num, role: roleOf(num), isBasic: true });
const BASICS = [basic('踏ン張リ', 2, 'fujimi'), basic('体当タリ', 4, 'desperate'), basic('破レカブレ', 7, 'rough_warrior')];
const DECK = 4; // 1人の札の数

const isWeak = ({ type }) => type === 'red';
export function deckOf({ abilities = [] }) {
  const own = [...new Set(abilities.filter((ability) => !isWeak(ability)).map(({ id }) => id))].filter((id) => ABILITY_IDS.includes(id)).map(cardOf);
  const strong = [...own].sort((a, b) => b.num - a.num);
  const guard = strong.find(({ role }) => role === 'guard') ?? BASICS[0]; // 守りは、必ず1枚
  const rest = [...strong.filter((card) => card !== guard).slice(0, DECK - 1), ...[...BASICS.slice(1), BASICS[0]]];
  return [guard, ...rest].slice(0, DECK).map((card, key) => ({ ...card, key }));
}

// 曲がり方。特別な球は、もとの球と同じ
const WAY_KINDS = { side: 'side', curve: 'side', drop: 'drop', sink: 'drop', jam: 'jam' };
const wayOf = (name) => WAY_KINDS[pitchTypeOf(name).way ?? pitchTypeOf(kinOf(name)).way] ?? null;
const levelOf = ({ lv, level }) => lv ?? level ?? 1;
function armOf(member) {
  const balls = member.breakingBalls ?? [];
  const best = balls.reduce((top, ball) => (!top || levelOf(ball) > levelOf(top) ? ball : top), null);
  return best ? { name: pitchTypeOf(best.name).gloss || best.name, way: wayOf(best.name), lv: levelOf(best), isBall: true } : { name: '長打', way: null, lv: Math.round(statsOf(member).power / 10), isBall: false };
}
const sharpOf = ({ breakingBalls = [] }) => Math.min(SHARP.max, Math.floor(breakingBalls.reduce((sum, ball) => sum + levelOf(ball), 0) / SHARP.per));
function maxHpOf(member) {
  const { power, defense, staminaStat } = statsOf(member);
  return Math.min(HP.max, HP.base + Math.round(Math.max((power + defense) / 2, member.breakingBalls?.length ? staminaStat : 0) / HP.per));
}

export const lookOf = ({ id }) => (LOOKS.includes(id) ? id : 'recruit');
export function fighterOf(member) {
  const max = maxHpOf(member);
  const [move, msg] = [moveIdOf(member), messageIdOf(member)];
  return {
    id: member.id, look: lookOf(member), name: member.name, max, hp: max, arm: armOf(member), sharp: sharpOf(member), deck: deckOf(member), lines: linesOf(member.id),
    move: BOWL_MOVES[move] ? move : 'devotion', msg: BOWL_MESSAGES[msg] ? msg : 'cheer', hasMove: true, hasMsg: true, pace: PACE[member.id] ?? 1, lag: LAG[member.id] ?? 0,
  };
}
export const candidatesOf = ({ team = [] }) => team.filter(({ id }) => id !== 'hero'); // 仲間に選ぶ人の一覧（赤井男も並ぶ）
export const canJoin = ({ id }) => id !== 'hero' && id !== ABSENT;
const strengthOf = ({ max, deck, arm }) => max + arm.lv + deck.map(({ num }) => num).sort((a, b) => b - a).slice(0, DECK).reduce((sum, num) => sum + num, 0);
export const pickStrong = (state) => candidatesOf(state).filter(canJoin).map(fighterOf).sort((a, b) => strengthOf(b) - strengthOf(a)).slice(0, PARTY).map(({ id }) => id);
