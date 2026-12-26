// 試合前のオーダー（打順・守備位置・先発投手）と、隊員の調子。画面は ui_lineup.js が描く。
// オーダーは { order: [隊員の id を1番から順に9つ], positions: { id: 守備位置 } } で持つ。
import { STATUS_INJURED, STATUS_SICK } from './config.js';
import { rollConditions } from './match_abilities.js';
import { UNTRAINED } from './member_stats.js';

const SLOTS = ['投', '捕', '一', '二', '三', '遊', '外', '外', '外'];
const OUTFIELD = ['左', '中', '右']; // 古いセーブの外野手

export const FIT_RATES = { good: 1, sub: 0.88, bad: 0.6 };
// 調子。値は能力への影響の割合で、1 なら +10、0.5 なら +5（match_abilities.js の CONDITION_SWING）
export const CONDITIONS = [
  { value: 1, share: 0.1 },
  { value: 0.5, share: 0.2 },
  { value: 0, share: 0.4 },
  { value: -0.5, share: 0.2 },
  { value: -1, share: 0.1 },
];
const WORST_CONDITION = -1;
const AVERAGE_MORALE = 50;
const MORALE_SHIFT = 0.1; // 士気が最高・最低のとき、好調・不調の側へ寄せる割合
const EXTREME_ABILITY = 'choushi_kyokutan';

const STAY_BONUS = 30;
const CANNOT_PITCH = -10000; // 投手の適性がない人を、おまかせで登板させないための値
const PITCHER_IN_FIELD = -60; // 打てる投手でも、おまかせではなるべく野手に回さない
const KMH_VALUE = 1; // 投手の良さ。球速が1キロ速いと、制球1つ分
const BREAK_VALUE = 3; // 変化球のレベル1つで、制球3つ分

const homeOf = ({ pos }) => (OUTFIELD.includes(pos) ? '外' : pos);
const isPitcher = (member) => homeOf(member) === '投';
const isHurt = ({ status }) => status === STATUS_INJURED || status === STATUS_SICK;

export const POSITIONS = [...new Set(SLOTS)];

// 守備の適性。good（得意）・sub（サブ守備）・bad（苦手）
export function fitOf(member, position) {
  if (homeOf(member) === position) return 'good';
  return member.subPos?.includes(position) ? 'sub' : 'bad';
}

// 登板できるのは、本職の投手と、サブ守備に投手がある隊員だけ
export const canPitch = (member) => Boolean(member) && fitOf(member, '投') !== 'bad';
// 登板も、ほかの守備もできる人（二刀流）
export const isTwoWay = (member) => canPitch(member) && POSITIONS.some((position) => position !== '投' && fitOf(member, position) !== 'bad');
export const pitcherIdOf = ({ order, positions }) => order.find((id) => positions[id] === '投');

function rollCondition(morale, random) {
  const shift = ((morale - AVERAGE_MORALE) / AVERAGE_MORALE) * MORALE_SHIFT;
  let rest = random() - shift;
  return (CONDITIONS.find(({ share }) => (rest -= share) < 0) ?? CONDITIONS[CONDITIONS.length - 1]).value;
}

const hasExtremeMood = ({ abilities = [] }) => abilities.some((ability) => (ability?.id ?? ability) === EXTREME_ABILITY);

// 全員の調子を決める。{ 名前: 調子 }。負傷・戦病なら絶不調、調子極端なら絶好調か絶不調に寄る
export function rollTeamConditions(team, morale = AVERAGE_MORALE, random = Math.random) {
  return Object.fromEntries(team.map((member) => {
    if (isHurt(member)) return [member.name, WORST_CONDITION];
    if (hasExtremeMood(member)) return [member.name, rollConditions([member], random)[member.name] ?? 0];
    return [member.name, rollCondition(morale, random)];
  }));
}

const batting = ({ meet = UNTRAINED.meet, power = UNTRAINED.power, speed = UNTRAINED.speed }) => ({ meet, power, speed });

function pitchingValue({ control = UNTRAINED.control, speedKmh = UNTRAINED.speedKmh, breakingBalls = [] }) {
  const levels = breakingBalls.reduce((sum, { lv, level }) => sum + (lv ?? level ?? 1), 0);
  return control + (speedKmh - UNTRAINED.speedKmh) * KMH_VALUE + levels * BREAK_VALUE;
}

// その守備位置に置いたときの良さ。適性をいちばん重く見る
function slotValue(member, position, condition) {
  if (position === '投' && !canPitch(member)) return CANNOT_PITCH;
  const { meet, power } = batting(member);
  const skill = position === '投' ? pitchingValue(member) : (meet + power) / 2 + (member.defense ?? UNTRAINED.meet) * 0.3;
  // 主人公は必ず先発させ、できれば得意な位置に置く
  const heroBonus = member.id === 'hero' ? 1000 + (homeOf(member) === position ? 40 : 0) : 0;
  const strayed = isPitcher(member) && position !== '投' ? PITCHER_IN_FIELD : 0;
  return FIT_RATES[fitOf(member, position)] * 150 + strayed + skill + condition * 10 + heroBonus;
}

// 9つの守備位置に、合計がいちばん良くなるように隊員を割り当てる。{ id: 守備位置 }。
// current があれば、いまの位置からなるべく動かさない
function assignPositions(team, conditions, current = {}) {
  const full = (1 << SLOTS.length) - 1;
  let best = new Map([[0, { value: 0, picks: [] }]]);
  for (const member of team) {
    const next = new Map(best);
    for (const [mask, { value, picks }] of best) {
      SLOTS.forEach((position, slot) => {
        if (mask & (1 << slot)) return;
        const total = value + slotValue(member, position, conditions[member.name] ?? 0) + (current[member.id] === position ? STAY_BONUS : 0);
        const nextMask = mask | (1 << slot);
        if (total > (next.get(nextMask)?.value ?? -Infinity)) next.set(nextMask, { value: total, picks: [...picks, [member.id, position]] });
      });
    }
    best = next;
  }
  return Object.fromEntries(best.get(full)?.picks ?? []);
}

// 4番・3番・1番・2番・5番の順に、向いた隊員を選ぶ。残りは打てる順で、投手は最後
const BATTING_ROLES = [
  { spot: 3, weights: { meet: 0.7, power: 1.4, speed: 0 } },
  { spot: 2, weights: { meet: 1.2, power: 0.9, speed: 0.1 } },
  { spot: 0, weights: { meet: 0.9, power: 0, speed: 1.2 } },
  { spot: 1, weights: { meet: 1.2, power: 0, speed: 0.6 } },
  { spot: 4, weights: { meet: 0.8, power: 1.2, speed: 0 } },
];
const ALL_ROUND = { meet: 1, power: 0.8, speed: 0.4 };

function battingScore(member, { meet, power, speed }, condition) {
  const stats = batting(member);
  return stats.meet * meet + stats.power * power + stats.speed * speed + condition * 10 * (meet + power);
}

function arrangeOrder(team, positions, conditions) {
  const starters = team.filter(({ id }) => positions[id]);
  const pitcher = starters.find(({ id }) => positions[id] === '投');
  const rest = starters.filter((member) => member !== pitcher);
  const takeBest = (weights) => {
    const score = (member) => battingScore(member, weights, conditions[member.name] ?? 0);
    const best = rest.reduce((a, b) => (score(b) > score(a) ? b : a));
    return rest.splice(rest.indexOf(best), 1)[0].id;
  };
  const order = [];
  for (const { spot, weights } of BATTING_ROLES) order[spot] = takeBest(weights);
  while (rest.length) order.push(takeBest(ALL_ROUND));
  return [...order, pitcher.id];
}

// おまかせ。能力・適性・調子を見て、オーダーを組む
export function autoLineup(team, conditions = {}) {
  const positions = assignPositions(team, conditions);
  return { order: arrangeOrder(team, positions, conditions), positions };
}

// 試合中の守備のおまかせ。打順は変えず、いまの9人で守備位置を決め直す。
// 本職の投手がいなくなっていて控えにいれば、守る場所のない人と代える。
// 本職が控えにもいなければ、サブ守備に投手がある人を探す
export function arrangeField(team, lineup, reserveIds, conditions = {}) {
  const find = (id) => team.find((member) => member.id === id);
  const starters = lineup.order.map(find);
  const reserves = reserveIds.map(find);
  const pickRelief = (isFit) => (starters.some(isFit) ? null : reserves.filter(isFit).sort((a, b) => b.control - a.control)[0]);
  const relief = pickRelief(isPitcher) ?? pickRelief(canPitch);
  const next = relief ? bringIn(lineup, pitcherIdOf(lineup), relief.id) : lineup;
  return { ...next, positions: assignPositions(next.order.map(find), conditions, next.positions) };
}

// このオーダーが、いまの隊員で組めるか
export function isUsableLineup(lineup, team) {
  if (!Array.isArray(lineup?.order) || lineup.order.length !== SLOTS.length || new Set(lineup.order).size !== SLOTS.length) return false;
  if (!lineup.order.every((id) => team.some((member) => member.id === id))) return false;
  if (team.some(canPitch) && !canPitch(team.find(({ id }) => id === pitcherIdOf(lineup)))) return false;
  return [...SLOTS].sort().join() === lineup.order.map((id) => lineup.positions?.[id]).sort().join();
}

// 試合前の準備。前の試合のオーダーがいまの隊員で組めるなら、それを使う
export function createMatchPrep(state, random = Math.random) {
  const conditions = rollTeamConditions(state.team, state.morale ?? AVERAGE_MORALE, random);
  const lineup = isUsableLineup(state.savedLineup, state.team) ? state.savedLineup : autoLineup(state.team, conditions);
  return { week: state.week, conditions, lineup, initial: lineup, tab: 'order', selectedId: null, detailId: null };
}

// 先発を控えと入れ替える。控えは、退く人の打順と守備位置に入る
export function bringIn(lineup, outId, inId) {
  const { [outId]: position, ...positions } = lineup.positions;
  return { order: lineup.order.map((id) => (id === outId ? inId : id)), positions: { ...positions, [inId]: position } };
}

function swap(lineup, tab, a, b) {
  const [hasA, hasB] = [a, b].map((id) => lineup.order.includes(id));
  if (!hasA && !hasB) return lineup; // 控えどうし
  if (hasA !== hasB) return hasA ? bringIn(lineup, a, b) : bringIn(lineup, b, a);
  if (tab === 'order') {
    const other = { [a]: b, [b]: a };
    return { ...lineup, order: lineup.order.map((id) => other[id] ?? id) };
  }
  return { ...lineup, positions: { ...lineup.positions, [a]: lineup.positions[b], [b]: lineup.positions[a] } };
}

// 隊員を押したとき。1人目なら選び、2人目なら入れ替える。同じ人なら選び直し。
// 投手の適性がない人をマウンドに置く入れ替えは断り、その人の id を refusedId に残す
export function pickMember({ refusedId: _past, ...prep }, id, team = []) {
  const { selectedId, tab, lineup } = prep;
  if (selectedId === null) return { ...prep, selectedId: id };
  const next = selectedId === id ? lineup : swap(lineup, tab, selectedId, id);
  const [before, after] = [lineup, next].map(pitcherIdOf);
  const newPitcher = after === before ? null : team.find((member) => member.id === after);
  if (newPitcher && !canPitch(newPitcher)) return { ...prep, selectedId: null, refusedId: after };
  return { ...prep, selectedId: null, lineup: next };
}

// オーダーどおりに並べた9人。pos はこの試合で守る位置、fit はその適性。オーダーがない試合は、名簿の順
export function lineupTeam(team, lineup) {
  if (!lineup) return team;
  return lineup.order
    .map((id) => team.find((member) => member.id === id))
    .filter(Boolean)
    .map((member) => {
      const pos = lineup.positions[member.id];
      return { ...member, ...batting(member), control: member.control ?? UNTRAINED.control, pos, fit: fitOf(member, pos) };
    });
}

const LAPSE_HIT_RATE = 0.04;
// 慣れない守備でふえる、相手の安打の確率。サブ守備なら約0.5%、苦手なら1.6%ずつ
export function misfitHitRate(team) {
  return team.reduce((sum, { fit }) => sum + (1 - (FIT_RATES[fit] ?? 1)) * LAPSE_HIT_RATE, 0);
}
