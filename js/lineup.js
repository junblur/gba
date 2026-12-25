// 試合前のオーダー（打順・守備位置・先発投手）と、隊員の調子。画面は ui_lineup.js が描く。
// オーダーは { order: [隊員の id を1番から順に9つ], positions: { id: 守備位置 } } で持つ。
import { STATUS_INJURED, STATUS_SICK } from './config.js';
import { rollConditions } from './match_abilities.js';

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

// 投手は打撃の能力を、野手は投球の能力を持たない。慣れないことをするときの値
const UNTRAINED = { meet: 35, power: 35, speed: 35, control: 22 };

const homeOf = ({ pos }) => (OUTFIELD.includes(pos) ? '外' : pos);
const isPitcher = (member) => homeOf(member) === '投';
const isHurt = ({ status }) => status === STATUS_INJURED || status === STATUS_SICK;

export const POSITIONS = [...new Set(SLOTS)];

// 守備の適性。good（得意）・sub（サブ守備）・bad（苦手）
export function fitOf(member, position) {
  if (homeOf(member) === position) return 'good';
  return member.subPos?.includes(position) ? 'sub' : 'bad';
}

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

// その守備位置に置いたときの良さ。適性をいちばん重く見る
function slotValue(member, position, condition) {
  const { meet, power } = batting(member);
  const skill = position === '投' ? (member.control ?? UNTRAINED.control - 200) : (meet + power) / 2 + (member.defense ?? UNTRAINED.meet) * 0.3;
  const heroBonus = member.id === 'hero' && homeOf(member) === position ? 40 : 0;
  return FIT_RATES[fitOf(member, position)] * 150 + skill + condition * 10 + heroBonus;
}

// 9つの守備位置に、合計がいちばん良くなるように隊員を割り当てる。{ id: 守備位置 }
function assignPositions(team, conditions) {
  const full = (1 << SLOTS.length) - 1;
  let best = new Map([[0, { value: 0, picks: [] }]]);
  for (const member of team) {
    const next = new Map(best);
    for (const [mask, { value, picks }] of best) {
      SLOTS.forEach((position, slot) => {
        if (mask & (1 << slot)) return;
        const total = value + slotValue(member, position, conditions[member.name] ?? 0);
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

function isUsable(lineup, team) {
  if (!Array.isArray(lineup?.order) || lineup.order.length !== SLOTS.length || new Set(lineup.order).size !== SLOTS.length) return false;
  if (!lineup.order.every((id) => team.some((member) => member.id === id))) return false;
  return [...SLOTS].sort().join() === lineup.order.map((id) => lineup.positions?.[id]).sort().join();
}

// 試合前の準備。前の試合のオーダーがいまの隊員で組めるなら、それを使う
export function createMatchPrep(state, random = Math.random) {
  const conditions = rollTeamConditions(state.team, state.morale ?? AVERAGE_MORALE, random);
  const lineup = isUsable(state.savedLineup, state.team) ? state.savedLineup : autoLineup(state.team, conditions);
  return { week: state.week, conditions, lineup, initial: lineup, tab: 'order', selectedId: null, detailId: null };
}

function swap(lineup, tab, a, b) {
  if (tab === 'order') {
    const other = { [a]: b, [b]: a };
    return { ...lineup, order: lineup.order.map((id) => other[id] ?? id) };
  }
  return { ...lineup, positions: { ...lineup.positions, [a]: lineup.positions[b], [b]: lineup.positions[a] } };
}

// 隊員を押したとき。1人目なら選び、2人目なら入れ替える。同じ人なら選び直し
export function pickMember(prep, id) {
  const { selectedId, tab, lineup } = prep;
  if (selectedId === null) return { ...prep, selectedId: id };
  return { ...prep, selectedId: null, lineup: selectedId === id ? lineup : swap(lineup, tab, selectedId, id) };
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

// 投手を代えるときの、次の投手の打順。本職がいなければ次の打順の人
export function nextPitcherIndex(team, activeName) {
  const index = team.findIndex((member) => member.name !== activeName && Boolean(member.speedKmh));
  return index >= 0 ? index : (team.findIndex(({ name }) => name === activeName) + 1) % team.length;
}
