// 選抜隊の候補。自軍の隊員と、物語で戦う部隊の選手を、同じものさしの隊員にそろえ、強さから点数を付ける。
// 部隊は対戦の予定表（royal_match.js）から引くので、部隊が増えれば、候補も増える
import { ABILITY_DEFS } from './abilities.js';
import { UNIQUE_MEMBERS } from './characters.js';
import { canPitch } from './lineup.js';
import { statsOf } from './member_stats.js';
import { rivalPitches } from './pitch_types.js';
import { ROYAL_MATCH_SCHEDULE } from './royal_match.js';
import { rivalTeam } from './rivals.js';

export const OWN_TEAM = '第一補給隊';
export const BUDGET = 100; // 9人に使える点数
export const SLOTS = ['投', '捕', '一', '二', '三', '遊', '外', '外', '外'];

const LEVEL = { base: 50, from: 42, rate: 1.1 }; // 相手の部隊の、戦力の文字の数字（shownPower）から決める、選手の基礎の力
const OWN_RAISE = 12; // 自軍の隊員は、物語の途中くらいまで育った強さにする
const GUARD = { base: 42, catching: 30, rate: 0.8, 遊: 8, 二: 6, 捕: 6, 外: 3 }; // 守りの力。守る場所ごとの上乗せ
const RAISED = ['meet', 'power', 'speed', 'arm', 'defense', 'errorAvoid', 'control', 'staminaStat'];
const RANK_COST = { kou: 3, otsu: 2, hei: 1 };
const ACE = { from: 12, rate: 0.9 };
const COST = { from: 47, rate: 2.6, min: 3, max: 40 }; // 基礎の値がこれより高いほど、点数が上がる

const clamp = (value, min, max) => Math.max(min, Math.min(max, Math.round(value)));
const abilityCost = ({ abilities = [] }) => abilities.reduce((sum, ability) => sum + (RANK_COST[ability.rank] ?? (ability.type === 'red' ? -1 : 1)), 0);

export function costOf(member) {
  const { meet, power, speed, defense, control, staminaStat, speedKmh } = statsOf(member);
  const balls = (member.breakingBalls ?? []).reduce((sum, { lv = 1 }) => sum + lv, 0);
  const value = member.pos === '投' ? control * 0.6 + staminaStat * 0.4 + (speedKmh - 132) * 0.7 + balls * 0.7 : meet * 0.5 + power * 0.27 + speed * 0.08 + defense * 0.15;
  const cost = (value - COST.from) / COST.rate + 7 + abilityCost(member);
  // 投手は1人で試合を左右するので、強いほど高くする
  return clamp(member.pos === '投' && cost > ACE.from ? cost + (cost - ACE.from) * ACE.rate : cost, COST.min, COST.max);
}

function fromRival(player, team, base, id, isReliever = false) {
  const guard = GUARD.base + (team.catching - GUARD.catching) * GUARD.rate + (GUARD[player.pos] ?? 0);
  const isPitcher = player.pos === '投';
  const { batting = 0 } = team.adjust ?? {};
  return {
    id, name: player.name, pos: player.pos, rank: player.rank, team: team.name, isUnique: Boolean(player.rival), look: player.look ?? null, subPos: [],
    trajectory: player.trajectory, meet: clamp(isPitcher ? 34 : base + player.meet - batting, 20, 95), power: clamp(isPitcher ? 32 : base + player.power - batting, 20, 95), speed: clamp(44 + player.speed * 1.6, 20, 95),
    arm: clamp(guard, 20, 90), defense: clamp(guard, 20, 90), errorAvoid: clamp(guard, 20, 90),
    ...(isPitcher ? { ...rivalPitches(team.name, isReliever), control: clamp(base + 2, 30, 90), staminaStat: clamp(player.staminaStat ?? 50, 20, 95) } : {}),
    abilities: player.abilities ?? [], epithet: player.rival?.epithet ?? null,
  };
}

function fromOwn(member) {
  const raised = Object.fromEntries(RAISED.filter((key) => typeof member[key] === 'number').map((key) => [key, Math.min(90, member[key] + OWN_RAISE)]));
  return { ...structuredClone(member), ...raised, team: OWN_TEAM, abilities: (member.abilities ?? []).map((ability) => ABILITY_DEFS[ability?.id ?? ability]).filter(Boolean) };
}

const withCost = (member) => ({ ...member, cost: costOf(member) });
let pool = null;
// 全部の候補。同じ名前の選手がいれば、相手の部隊のほうを残す（試合では、名前で見分けるため）
export function draftPool() {
  if (pool) return pool;
  const rivals = ROYAL_MATCH_SCHEDULE.flatMap(({ enemyTeam, shownPower }, t) => {
    const team = rivalTeam(enemyTeam);
    const base = LEVEL.base + (shownPower - LEVEL.from) * LEVEL.rate;
    return [...team.players.map((player, i) => fromRival(player, team, base, `rv_${t}_${i}`)), ...(team.reliever ? [fromRival(team.reliever, team, base, `rv_${t}_r`, true)] : [])];
  });
  const names = new Set(rivals.map(({ name }) => name));
  pool = [...UNIQUE_MEMBERS.filter(({ name }) => !names.has(name)).map(fromOwn), ...rivals].map(withCost);
  return pool;
}
export const poolMember = (id) => draftPool().find((member) => member.id === id) ?? null;

const fits = (member, slot) => (slot === '投' ? canPitch(member) : (['左', '中', '右'].includes(member.pos) ? '外' : member.pos) === slot || Boolean(member.subPos?.includes(slot)));
// その守備位置を守れる候補。点数の高い順
export const candidatesFor = (slot) => draftPool().filter((member) => fits(member, slot)).sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));
export const usedCost = (picks) => picks.reduce((sum, id) => sum + (poolMember(id)?.cost ?? 0), 0);
export const isFull = (picks) => picks.length === SLOTS.length && picks.every(Boolean);

// 点数の中で、9人を適当に選ぶ。残りの席の分を取っておきながら、くじで決める
export function randomPicks(random = Math.random) {
  for (let turn = 0; turn < 200; turn++) {
    const picks = Array(SLOTS.length).fill(null);
    const order = SLOTS.map((_, i) => i).sort(() => random() - 0.5);
    for (const [done, index] of order.entries()) {
      const seats = SLOTS.length - done - 1;
      const limit = BUDGET - usedCost(picks) - seats * (COST.min + 3);
      const list = candidatesFor(SLOTS[index]).filter(({ id, cost }) => !picks.includes(id) && cost <= limit);
      if (!list.length) break;
      picks[index] = list[Math.floor(random() ** 1.6 * list.length)].id;
    }
    if (isFull(picks) && usedCost(picks) >= BUDGET - 8) return picks;
  }
  return Array(SLOTS.length).fill(null);
}
