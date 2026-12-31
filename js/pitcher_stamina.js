// 投手の疲れ。持久力の値が高いほど、打者1人ごとの疲れが少ない。疲れるほど、制球・球速・変化球のキレが落ちる
import { calcAbilityBonus } from './abilities.js';
import { abilitiesOf, isCutOff, LINEUP_SIZE } from './match_abilities.js';

const FULL_STAMINA = 100;
// 持久力の値がふつうの投手の、打者1人ごとの疲れ。値が1高いごとに、少しずつ減る
const AVERAGE_STAT = 45;
const BASE_DRAIN = 4;
const DRAIN_PER_STAT = 0.05;
const MIN_DRAIN = 1;
// 疲れ切っても残る力の割合。粘リ腰・九死一生があると、能力の数字1につき2%ずつ上がる
export const TIRED_FLOOR = 0.5;
const FLOOR_PER_BONUS = 0.02;

const drainOf = (stat) => Math.max(MIN_DRAIN, BASE_DRAIN - (stat - AVERAGE_STAT) * DRAIN_PER_STAT);

// 打者1人と対戦したあとの、残りの体力（0〜100）
// extra は、相手の打者の能力（持久戦）で余分に減る分
export const tire = (stamina, stat, extra = 0) => Math.max(0, stamina - drainOf(stat) - extra);

// 登板中の投手の持久力に足す値。味方の励まし（慰問ノ華・兵站）は先頭9人にいるあいだだけ、投手自身の能力（鉄腕・早癒など）は登板中だけ効く
export function staminaSupport(team, pitcher, options) {
  const cheers = isCutOff(pitcher) ? [] : team.slice(0, LINEUP_SIZE).flatMap(abilitiesOf).filter(({ trigger }) => trigger === 'team_stamina');
  const own = abilitiesOf(pitcher).filter(({ trigger }) => trigger === 'stamina');
  return calcAbilityBonus({ abilities: [...cheers, ...own] }, ['team_stamina', 'stamina'], options).staminaStat ?? 0;
}

// 残りの体力で出せる力の割合と、その場面で働いた能力の名前
export function fatigueOf(pitcher, stamina = FULL_STAMINA) {
  const abilities = abilitiesOf(pitcher).filter(({ trigger }) => trigger === 'fatigue');
  const bonus = calcAbilityBonus({ abilities }, 'fatigue').staminaStat ?? 0;
  const floor = TIRED_FLOOR + bonus * FLOOR_PER_BONUS;
  const left = stamina / FULL_STAMINA;
  return { rate: Math.max(floor, left), labels: left < floor ? abilities.map(({ name }) => name) : [] };
}
