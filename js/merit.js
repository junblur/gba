// 武勲。勝ち抜き戦（gauntlet.js）で勝つとたまり、新しい物語の始めに、経験点や特殊能力に換えて受け継げる。物語のセーブとは別の場所に残す
import { ABILITY_DEFS } from './abilities.js';

export const MERIT_KEY = 'quietfront.merit.v1';
export const WIN_MERITS = [1, 2, 3, 4, 5, 10]; // 何人目の相手に勝ったかで決まる、もらえる武勲
export const INHERIT = { points: 10, pointCost: 3, maxTimes: 5, abilityCost: 10 }; // 経験点は1口ごと、5口まで。能力は1つまで
const LEGACY = { batter: ['kouki_up', 'power_hit', 'sekkou', 'juukenjutsu', 'teppeki', 'slide_in'], pitcher: ['nebarigoshi', 'kishou', 'zangou', 'left_seal', 'indirect_fire', 'lie_in_wait'] };
const BLANK = { points: 0, best: 0, runs: 0, clears: 0 };

const isCount = (value) => Number.isInteger(value) && value >= 0;
export function loadMerit(storage = window.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(MERIT_KEY) ?? '{}');
    return Object.fromEntries(Object.entries(BLANK).map(([key, blank]) => [key, isCount(saved?.[key]) ? saved[key] : blank]));
  } catch {
    return { ...BLANK };
  }
}
export function saveMerit(merit, storage = window.localStorage) {
  try {
    storage.setItem(MERIT_KEY, JSON.stringify(merit));
    return true;
  } catch {
    return false;
  }
}

export const meritsFor = (wins) => WIN_MERITS.slice(0, wins).reduce((sum, one) => sum + one, 0);
// 勝ち抜き戦が終わったときに1回だけ足す。{ merit, isBest }
export function addRun(wins, storage = window.localStorage) {
  const before = loadMerit(storage);
  const merit = { points: before.points + meritsFor(wins), best: Math.max(before.best, wins), runs: before.runs + 1, clears: before.clears + Number(wins >= WIN_MERITS.length) };
  saveMerit(merit, storage);
  return { merit, isBest: wins > before.best };
}

export const legacyAbilities = (pos) => LEGACY[pos === '投' ? 'pitcher' : 'batter'].map((id) => ABILITY_DEFS[id]);
// plan は { times（経験点の口数）, abilityId }
export const planCost = ({ times = 0, abilityId = null } = {}) => times * INHERIT.pointCost + (abilityId ? INHERIT.abilityCost : 0);
export const canAfford = (plan, points) => planCost(plan) <= points && (plan.times ?? 0) <= INHERIT.maxTimes;

// 新しい物語に、受け継いだ物を足す。守備を変えて選べなくなった能力は、足さない（武勲も減らさない）
export function inherit(state, plan, storage = window.localStorage) {
  const merit = loadMerit(storage);
  const ability = legacyAbilities(state.team[0]?.pos).find(({ id }) => id === plan?.abilityId) ?? null;
  const fixed = { times: plan?.times ?? 0, abilityId: ability?.id ?? null };
  if (planCost(fixed) === 0 || !canAfford(fixed, merit.points)) return state;
  saveMerit({ ...merit, points: merit.points - planCost(fixed) }, storage);
  const [hero, ...mates] = state.team;
  const isKnown = (hero.abilities ?? []).some((one) => (one?.id ?? one) === ability?.id);
  return { ...state, points: (state.points ?? 0) + fixed.times * INHERIT.points, team: [ability && !isKnown ? { ...hero, abilities: [...(hero.abilities ?? []), ability] } : hero, ...mates] };
}
