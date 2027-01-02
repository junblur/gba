// 特殊能力のもらい方。任務ではまれに、試合では活躍した隊員がもらう。割合はすべてここで決める（任務の割合だけ config.js）
import { FUTAE, IKAI } from './kaii.js';
import { ABILITY_DEFS, addAbility } from './abilities.js';
import { UNIQUE_MEMBERS } from './characters.js';
import { MISSION_ABILITY, RARE_MISSION_ABILITY } from './config.js';
import { rankDeeds } from './match_deeds.js';

export const MEDAL = 'kunshou'; // 生還勲章。金糸勲章と一緒にもらい（final_scenes.js）、次のプレイにも引き継ぐ
const HERO = 'hero';
// 試合ごとの、レア度の割合。後の試合ほど、レア度が高い
export const MATCH_RANKS = {
  第二遊撃隊: { hei: 0.7, otsu: 0.3, kou: 0 },
  北嶺守備隊: { hei: 0.55, otsu: 0.4, kou: 0.05 },
  鉄甲連隊: { hei: 0.35, otsu: 0.5, kou: 0.15 },
  近衛独立隊: { hei: 0.2, otsu: 0.5, kou: 0.3 },
  黒鉄大隊: { hei: 0.1, otsu: 0.45, kou: 0.45 },
  海王団: { hei: 0.1, otsu: 0.45, kou: 0.45 },
  密林義勇団: { hei: 0.25, otsu: 0.5, kou: 0.25 },
  灰燼特攻飛行隊: { hei: 0.15, otsu: 0.45, kou: 0.4 },
  帝国選抜隊: { toku: 1 },
};
const FINAL_TEAM = '帝国選抜隊';
// 殊勲（いちばん活躍した人）と敢闘（2番目）が、能力をもらえる確率
export const CHANCES = { best: { win: 1, other: 0.5 }, second: { win: 0.4, other: 0 } };

const RANK_ORDER = ['hei', 'otsu', 'kou'];
const DEFS = Object.values(ABILITY_DEFS);
const pick = (list, random) => list[Math.floor(random() * list.length)];
export const roleOf = ({ pos }) => (pos === '投' ? 'pitcher' : 'batter');
const canField = ({ pos, subPos = [] }, position) => pos === position || subPos.includes(position);
const hasAbility = ({ abilities = [] }, id) => abilities.some((ability) => (ability?.id ?? ability) === id);

// その人が、まだ持っていなくて、役に立つ能力だけ
export const isLearnable = (member, role) => ({ id, role: target, needs, excludes, isHeroOnly }) =>
  (!isHeroOnly || member.id === HERO) && !hasAbility(member, excludes) && (target === 'both' || target === role) && (!needs || canField(member, needs)) && !hasAbility(member, id);

function rollRank(ranks, random) {
  let rest = random();
  return Object.keys(ranks).find((rank) => (rest -= ranks[rank]) < 0) ?? Object.keys(ranks).at(-1);
}

// 引いたレア度の能力を全部持っているときは、近い低いほうから探す。何もなければ null
export function rollGood(member, role, ranks, random) {
  const rank = rollRank(ranks, random);
  const lower = RANK_ORDER.slice(0, Math.max(0, RANK_ORDER.indexOf(rank))).reverse();
  const allowed = [rank, ...lower, ...RANK_ORDER.filter((other) => ranks[other] > 0)];
  const pools = allowed.map((name) => DEFS.filter((def) => def.rank === name).filter(isLearnable(member, role)));
  const pool = pools.find(({ length }) => length > 0);
  return pool ? pick(pool, random) : null;
}

// 任務で付く能力。良い能力は丙と乙だけ、残りは弱点。何も付けられなければ null
export function rollMissionAbility(member, random = Math.random) {
  const role = roleOf(member);
  if (random() < MISSION_ABILITY.good) return rollGood(member, role, MISSION_ABILITY.ranks, random);
  const pool = DEFS.filter(({ isEarned }) => isEarned).filter(isLearnable(member, role));
  return pool.length > 0 ? pick(pool, random) : null;
}

// 鷲尾の「不死身」。部隊にいて、まだ覚えていないときだけ。覚えなければ null
export function rollRareAbility({ week, team = [] }, random = Math.random) {
  const { memberId, ability, fromWeek, chance } = RARE_MISSION_ABILITY;
  const member = week >= fromWeek && team.find(({ id }) => id === memberId);
  if (!member || hasAbility(member, ability) || random() >= chance) return null;
  return { member, ability: ABILITY_DEFS[ability] };
}

// 試合のごほうびの能力。[{ title, memberId, name, abilityId }]。試合が終わったときに1回だけ決めて、match.awards に残す
export function rollMatchAwards({ team = [] }, match, random = Math.random) {
  const ranks = MATCH_RANKS[match.enemyTeam];
  if (!ranks) return [];
  const isFinal = match.enemyTeam === FINAL_TEAM;
  const result = match.score.team > match.score.enemy ? 'win' : 'other';
  const honor = (title, chance, deed) => {
    const member = deed && team.find(({ name }) => name === deed.name);
    if (!member || random() >= chance[result]) return null;
    const ability = rollGood(member, deed.role, ranks, random);
    return ability && { title, memberId: member.id, name: member.name, abilityId: ability.id };
  };
  const [best, second] = rankDeeds(match);
  return [
    honor('殊勲', CHANCES.best, best),
    !isFinal && honor('敢闘', CHANCES.second, second),
  ].filter(Boolean);
}

// 殊勲の隊員が、弱点を1つ克服する。{ memberId, name, abilityId }。なければ null。最後の試合のあとは、もう使わない。
// 固有の隊員が初めから持つ弱点は、その人らしさなので消えない（直すのは出来事だけ）
export const OVERCOME_CHANCE = 0.3;
const isInborn = ({ id }, weakness) => hasAbility(UNIQUE_MEMBERS.find((member) => member.id === id) ?? {}, weakness.id);
export function rollOvercome({ team = [] }, match, random = Math.random) {
  if (!MATCH_RANKS[match.enemyTeam] || match.enemyTeam === FINAL_TEAM) return null;
  const [best] = rankDeeds(match);
  const member = best && team.find(({ name }) => name === best.name);
  const weaknesses = DEFS.filter((def) => def.type === 'red' && hasAbility(member ?? {}, def.id) && !isInborn(member, def));
  if (weaknesses.length === 0 || random() >= OVERCOME_CHANCE) return null;
  return { memberId: member.id, name: member.name, abilityId: pick(weaknesses, random).id };
}

export function giveAwards({ team = [] }, awards = []) {
  for (const { name, abilityId } of awards) addAbility(team.find((member) => member.name === name), abilityId);
}

// 次の主人公に引き継ぐ能力。生還勲章と、怪異ルートの2つの結末でもらうもの
export const KEPT_HONORS = [MEDAL, FUTAE, IKAI];
// いまの主人公が持っているものと、前のプレイから受け継いだもの。hasMedal は、前の版のセーブで生還勲章だけを残していた印
export const keptHonors = ({ team = [], hasMedal = false, keptHonors: kept = [] }) => KEPT_HONORS.filter((id) => kept.includes(id) || (id === MEDAL && hasMedal)
  || team.some((member) => member.id === HERO && hasAbility(member, id)));
export const withHonors = (team, honors) => team.map((member) => (member.id === HERO
  ? { ...member, abilities: [...(member.abilities ?? []), ...honors.filter((id) => !hasAbility(member, id)).map((id) => ABILITY_DEFS[id])] } : member));

// 結末の名簿で、名前に添える能力（引き継ぐものと、レア度「特」）
export const honorsOf = ({ abilities = [] }) => abilities.filter(({ id, rank }) => KEPT_HONORS.includes(id) || rank === 'toku');
