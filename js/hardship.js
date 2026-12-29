// 戦場の厳しさ。任務の成功率と結果、毎週の消耗、休養、派遣から戻ったときの変化。数字は config.js
import { ACTIONS, FULL_LUCK, GLOOM, HUNGER, LUCK_ODDS, MISSIONS, RETURN_HOME, SUCCESS_LIMITS, WEEKLY_MORALE } from './config.js';
import { mapRate } from './gear.js';
import { isUnwell } from './illness.js';
import { medalWarBonus } from './medals.js';
import { toolWarBonus } from './island.js';
import { abilityRate, heroWarEffect, teamEffect } from './war_abilities.js';

const MAX_VALUE = 100;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const LIMITS = { stamina: MAX_VALUE, food: MAX_VALUE, morale: MAX_VALUE, luck: FULL_LUCK };
const NAMES = { stamina: '体力', food: '食糧', morale: '士気', luck: 'ツキ' };

// 4つの数字（体力・食糧・士気・ツキ）に増減を足した、新しい数字を返す
const changed = (state, changes) => Object.fromEntries(Object.entries(changes)
  .map(([key, amount]) => [key, clamp((state[key] ?? 0) + amount, 0, LIMITS[key])]));

export const signed = (amount) => (amount > 0 ? `+${amount}` : `${amount}`);

// 任務の成功率。ツキの星4つを基準に、星1つごとに変わる。鬼哭島の軍靴と、主人公の能力と、古びた地図と、勲章も効く
export function successRate(state, riskId) {
  const shift = ((state.luck ?? 0) - LUCK_ODDS.base) * LUCK_ODDS.step + toolWarBonus(state, 'success')
    + abilityRate(state, riskId) + mapRate(state) + medalWarBonus(state, 'success');
  return clamp(MISSIONS[riskId].success + shift, SUCCESS_LIMITS.min, SUCCESS_LIMITS.max);
}

// 任務の成否で変わる、体力とツキ
export function missionToll({ stamina, failStamina, luckUp, luckDown }, isSuccess, rng) {
  const hasLuckChanged = rng() < (isSuccess ? luckUp : luckDown);
  return { stamina: isSuccess ? stamina : failStamina, luck: hasLuckChanged ? (isSuccess ? 1 : -1) : 0 };
}

// 1週が過ぎたときの消耗。飢えと、士気の低さは、体力にひびく
export function passHardWeek(state) {
  const eaten = teamEffect(state, 'weeklyFood');
  const tired = { ...state, ...changed(state, { ...(eaten && { food: eaten }), morale: Math.min(0, WEEKLY_MORALE + teamEffect(state, 'weeklyMorale')) }) };
  const isHungry = tired.food <= 0;
  const hungry = isHungry ? { ...tired, ...changed(tired, HUNGER) } : tired;
  const isGloomy = hungry.morale <= GLOOM.at;
  const { stamina, morale } = isGloomy ? { ...hungry, ...changed(hungry, { stamina: GLOOM.stamina }) } : hungry;
  const notes = [isHungry && '食糧が尽きた……。隊は飢えている。', isGloomy && '士気が低く、足取りが重い……。'].filter(Boolean);
  return { stamina, morale, food: tired.food, notes };
}

// 休養は、1回の派遣で1度だけ。ケガ人か病人がいれば、体力が満タンでも休める
export const canRest = ({ stamina, hasRested, team = [] }) => !hasRested && (stamina < MAX_VALUE || team.some(isUnwell));

// 食糧がないと、休んでもあまり回復しない
export const restGain = ({ food }) => (food <= 0 ? ACTIONS.rest.hungryStamina : ACTIONS.rest.stamina);

// 派遣から戻ったときの、体力・ツキ・食糧
export const homeStamina = (state) => RETURN_HOME.stamina + heroWarEffect(state).returnStaminaAdd + medalWarBonus(state, 'homeStamina');
// isLuckKept なら、ツキは減らない
export const returnHome = (state, isLuckKept = false) => changed(state, { ...RETURN_HOME, stamina: homeStamina(state), morale: medalWarBonus(state, 'homeMorale'), ...(isLuckKept && { luck: 0 }) });

// 1週で実際にどれだけ変わったかを「体力 -12／食糧 +2」のように並べる。変わらなかったものは書かない
export function changeLine(before, after) {
  return Object.entries(NAMES)
    .map(([key, name]) => [name, (after[key] ?? 0) - (before[key] ?? 0)])
    .filter(([, amount]) => amount !== 0)
    .map(([name, amount]) => `${name} ${signed(amount)}`)
    .join('／');
}
