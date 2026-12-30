// 備え。任務や試合の前に使っておくと、あとで効く道具。いま効いている物は state.gear に { 道具の id: 残り } で残す
// 残りは、週で効く物なら残りの週の数、1回だけ効く物なら 1。その週の仕事を始めると1つ減り、0 になっても、その週の終わりまでは効く
import { isUnwell } from './illness.js';
import { CONDITIONS } from './lineup.js';
import { GEAR_DEFS } from './rations.js';
import { heroWarEffect } from './war_abilities.js';

const WHOLE_MATCH = 999; // 試合が終わるまで続く
export const MAP_RATE = 0.1; // 古びた地図で上がる、任務の成功率
export const STITCHED_DAMAGE_RATE = 0.5; // 千人針で、直撃の傷が減る割合

const spanOf = (id) => GEAR_DEFS[id]?.span;
const leftOf = ({ gear }, id) => gear?.[id] ?? 0;
// 使ってあって、もう一度は使えないか
export const isPrepared = (state, id) => leftOf(state, id) > 0;
// その週の間、効いているか（油紙の外套と千人針）
export const isCovered = (state, id) => state.gear?.[id] !== undefined;

const without = (gear, isGone) => Object.fromEntries(Object.entries(gear ?? {}).filter(([id, left]) => !isGone(id, left)));

export const prepared = ({ gear }, id) => ({ ...gear, [id]: GEAR_DEFS[id].weeks ?? 1 });

// 1週の仕事を始める。前の週で終わった物を外し、残りの週を減らす
export const startGearWeek = (gear) => Object.fromEntries(Object.entries(without(gear, (id, left) => spanOf(id) === 'weeks' && left <= 0))
  .map(([id, left]) => [id, spanOf(id) === 'weeks' ? left - 1 : left]));

export const mapRate = (state) => (isPrepared(state, 'old_map') ? MAP_RATE : 0);
export const withoutMap = (gear) => without(gear, (id) => spanOf(id) === 'mission');
export const withoutMatchGear = (gear) => without(gear, (id) => spanOf(id) === 'match');

// 試合の始めに付く効き目（royal_match.js の activeBuffs の形）
export const gearBuffs = (state) => Object.values(GEAR_DEFS)
  .filter(({ id, buff }) => buff && isPrepared(state, id))
  .map(({ name, buff }) => ({ target: 'team', effect: buff, duration: WHOLE_MATCH, label: name }));
export const matchGearNames = (state) => Object.values(GEAR_DEFS).filter(({ id, span }) => span === 'match' && isPrepared(state, id)).map(({ name }) => name);

// 式神ノ札。相手の全員の調子を、1段階下げる
const LADDER = CONDITIONS.map(({ value }) => value);
const lowered = (value) => LADDER[Math.min(LADDER.length - 1, LADDER.indexOf(value) + 1)];
export const cursedConditions = (state, conditions) => (isPrepared(state, 'spirit_charm')
  ? Object.fromEntries(Object.entries(conditions).map(([name, value]) => [name, lowered(value)])) : conditions);

// 煙草（tobacco.js）で上がる、味方の調子。state.smokeMoods に、上がる隊員の id を並べて残す。何本吸っても1段階まで。主人公の「九棚遺志」でも、隊員ごとに確率で上がる（煙草と合わせて1段階まで）。ケガか病気の人には効かない
const raised = (value) => LADDER[Math.max(0, LADDER.indexOf(value) - 1)];
export function liftedConditions(state, conditions, random = Math.random) {
  const { team, smokeMoods = [] } = state;
  const { moodLiftChance } = heroWarEffect(state);
  const isLucky = () => moodLiftChance > 0 && random() < moodLiftChance; // 能力がなければ、乱数を使わない
  const names = team.filter((member) => !isUnwell(member) && (smokeMoods.includes(member.id) || isLucky())).map(({ name }) => name);
  return Object.fromEntries(Object.entries(conditions).map(([name, value]) => [name, names.includes(name) ? raised(value) : value]));
}

// 道具袋で、使うボタンの代わりに出す札。まだ使っていなければ null
export function gearStatus(state, id) {
  if (spanOf(id) === 'den') return ['賭場で', '使う'];
  if (!isPrepared(state, id)) return null;
  const until = { weeks: `あと${leftOf(state, id)}週`, mission: '次の任務', match: '次の試合' }[spanOf(id)];
  return ['準備済み', until];
}
