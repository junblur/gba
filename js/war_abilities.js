// 特殊能力が、任務・休養・帰還・爆撃・試合のあとにどう効くか。数字は能力の定義にある。
// warEffect は、主人公が持つときだけ働く。teamEffect は、隊の誰かが持てば働き、何人いても1人分だけ
import { ABILITY_DEFS, calcWarEffect } from './abilities.js';
import { TOUR_WEEKS } from './config.js';
import { toolWarBonus, warToolName } from './island.js';
import { ITEM_DEFS } from './items.js';

const LOW_STAMINA = 30; // 「背水」が効く体力

const heroOf = ({ team }) => (team ?? []).find(({ id }) => id === 'hero');
export const heroWarEffect = (state) => calcWarEffect(heroOf(state));

// 記録に出す、その効果を持つ能力の名前
const nameOf = (state, key) => (heroOf(state)?.abilities ?? [])
  .map((ability) => ABILITY_DEFS[ability?.id ?? ability] ?? ability)
  .find(({ warEffect }) => warEffect?.[key])?.name;

// 隊の誰かが持つ、その効果の能力。{ name, value }。いなければ null
export function teamKeeper({ team }, key) {
  const def = (team ?? []).flatMap(({ abilities = [] }) => abilities)
    .map((ability) => ABILITY_DEFS[ability?.id ?? ability]).find((ability) => ability?.teamEffect[key]);
  return def ? { name: def.name, value: def.teamEffect[key] } : null;
}
export const teamEffect = (state, key) => teamKeeper(state, key)?.value ?? 0;

// ツキが減るところを防いだら、その能力か水筒の名前。防げなければ null。どちらもないときは、乱数を使わない
export function guardLuck(state, rng) {
  if ((state.luck ?? 0) <= 0) return null;
  const keeper = teamKeeper(state, 'luckGuard');
  if (keeper && rng() < keeper.value) return keeper.name;
  const chance = toolWarBonus(state, 'luckGuard');
  return chance > 0 && rng() < chance ? warToolName(state, 'luckGuard') : null;
}
// ツキが減ったあとに呼ぶ。悪い水筒を持っていると、もう1つ減ることがある。減ったら、知らせる文を返す
export function spillLuck(state, rng) {
  const chance = -toolWarBonus(state, 'luckGuard');
  if (chance <= 0 || (state.luck ?? 0) <= 0 || rng() >= chance) return null;
  state.luck -= 1;
  return `「${warToolName(state, 'luckGuard')}」から、ツキがもう1つこぼれた……。`;
}
export const guardNote = (name) => (name ? `「${name}」でツキを守った！` : null);

// 任務に成功したときの「現地調達」。{ food, morale, itemId, note }。持つ人がいないときは null で、乱数を使わない
const FORAGED = ['fruit', 'field_crop', 'enemy_ration'];
export function forage(state, rng) {
  const keeper = teamKeeper(state, 'forageFood');
  if (!keeper) return null;
  const itemId = rng() < teamEffect(state, 'forageItem') ? FORAGED[Math.floor(rng() * FORAGED.length)] : null;
  const morale = teamEffect(state, 'forageMorale');
  return { food: keeper.value, morale, itemId, note: `「${keeper.name}」で食糧 +${keeper.value}、士気 ${morale}。${itemId ? `${ITEM_DEFS[itemId].name}も見つけた！` : ''}` };
}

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
    luckUp: mission.luckUp + luckUpAdd + teamEffect(state, 'luckUpAdd'),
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
