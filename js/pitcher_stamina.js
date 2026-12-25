// 投手の疲れ。持久力の値が高いほど、打者1人ごとの疲れが少ない。疲れるほど制球が落ちる
import { calcAbilityBonus } from './abilities.js';
import { abilitiesOf, LINEUP_SIZE } from './match_abilities.js';

const FULL_STAMINA = 100;
// 持久力の値がふつうの投手の、打者1人ごとの疲れ。値が1高いごとに、少しずつ減る
const AVERAGE_STAT = 45;
const BASE_DRAIN = 4;
const DRAIN_PER_STAT = 0.05;
const MIN_DRAIN = 1;
// 疲れ切っても残る力の割合。粘り腰・死兵の意地があると、能力の数字1につき2%ずつ上がる
export const TIRED_FLOOR = 0.5;
const FLOOR_PER_BONUS = 0.02;

const drainOf = (stat) => Math.max(MIN_DRAIN, BASE_DRAIN - (stat - AVERAGE_STAT) * DRAIN_PER_STAT);

// 打者1人と対戦したあとの、残りの体力（0〜100）
export const tire = (stamina, stat) => Math.max(0, stamina - drainOf(stat));

// 味方の励まし（慰問の華）で、登板中の投手の持久力に足す値。先頭9人にいるあいだだけ効く
export function staminaSupport(team) {
  const abilities = team.slice(0, LINEUP_SIZE).flatMap(abilitiesOf).filter(({ trigger }) => trigger === 'team_stamina');
  return calcAbilityBonus({ abilities }, 'team_stamina').staminaStat ?? 0;
}

// 残りの体力で出せる力の割合と、その場面で働いた能力の名前
export function fatigueOf(pitcher, stamina = FULL_STAMINA) {
  const abilities = abilitiesOf(pitcher).filter(({ trigger }) => trigger === 'fatigue');
  const bonus = calcAbilityBonus({ abilities }, 'fatigue').staminaStat ?? 0;
  const floor = TIRED_FLOOR + bonus * FLOOR_PER_BONUS;
  const left = stamina / FULL_STAMINA;
  return { rate: Math.max(floor, left), labels: left < floor ? abilities.map(({ name }) => name) : [] };
}
