// 主人公の特殊能力が、任務・帰還・爆撃にどう効くか。隊員が持っていても、任務の側には効かない。数字は能力の定義（warEffect）にある
import { ABILITY_DEFS, calcWarEffect } from './abilities.js';
import { TOUR_WEEKS } from './config.js';

const LOW_STAMINA = 30; // 「背水」が効く体力

const heroOf = ({ team }) => (team ?? []).find(({ id }) => id === 'hero');
export const heroWarEffect = (state) => calcWarEffect(heroOf(state));

// 記録に出す、その効果を持つ能力の名前
const nameOf = (state, key) => (heroOf(state)?.abilities ?? [])
  .map((ability) => ABILITY_DEFS[ability?.id ?? ability] ?? ability)
  .find(({ warEffect }) => warEffect?.[key])?.name;

// 任務の成功率に足す分
export function abilityRate(state, riskId) {
  const { successRateAdd, dangerRateAdd, lowStaminaDangerRateAdd, firstWeekRateAdd } = heroWarEffect(state);
  const isFirstWeek = state.tourWeeksLeft === TOUR_WEEKS;
  const danger = riskId === 'danger' ? dangerRateAdd + (state.stamina <= LOW_STAMINA ? lowStaminaDangerRateAdd : 0) : 0;
  return successRateAdd + danger + (isFirstWeek ? firstWeekRateAdd : 0);
}

// 能力を足した任務の中身。失敗したときの体力の減りと、ツキが動く確率が変わる
export function withAbilities(state, mission) {
  const { failStaminaSave, luckUpAdd, luckDownAdd } = heroWarEffect(state);
  return {
    ...mission,
    failStamina: Math.min(0, mission.failStamina + failStaminaSave),
    luckUp: mission.luckUp + luckUpAdd,
    luckDown: mission.luckDown + luckDownAdd,
  };
}

// 任務の成否で、士気に足す分
export const abilityMorale = (state, isSuccess) => heroWarEffect(state)[isSuccess ? 'successMoraleAdd' : 'failMoraleAdd'];

// 任務で働いた能力を知らせる文。成功率と、ツキが動く確率に効く能力は、働いたかどうかを見分けられないので出さない
export function abilityNotes(state, isSuccess) {
  const notes = isSuccess
    ? [['successMoraleAdd', 'で士気上昇！']]
    : [['failStaminaSave', 'で踏んばった。'], ['failMoraleAdd', 'で士気低下。']];
  return notes.map(([key, text]) => [nameOf(state, key), text]).filter(([name]) => name).map(([name, text]) => `「${name}」${text}`);
}

// 直撃を受けてもツキが減らない能力の名前。なければ undefined
export const luckKeeper = (state) => nameOf(state, 'keepLuckInBomb');
