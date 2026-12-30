// 特殊能力の一覧（ABILITY_DEFS）と、判定の部品。中身は ability_ranks.js（任務と試合でもらうもの）・ability_unique.js（固有）・ability_weak.js（弱点）
import { RANKED_ABILITIES } from './ability_ranks.js';
import { UNIQUE_ABILITIES } from './ability_unique.js';
import { WEAK_ABILITIES } from './ability_weak.js';

// type は gold（異名）・blue（特技）・red（弱点）。rank はレア度（hei・otsu・kou・toku）か unique（固有）で、弱点にはない
export const ABILITY_DEFS = Object.fromEntries(Object.entries({ ...RANKED_ABILITIES, ...UNIQUE_ABILITIES, ...WEAK_ABILITIES })
  .map(([id, def]) => [id, { id, bonus: {}, warEffect: {}, teamEffect: {}, ...def }]));

/**
 * 選手に特殊能力を追加（重複防止）
 */
export function addAbility(member, abilityId) {
  const def = ABILITY_DEFS[abilityId];
  if (!def || !member) return false;
  if (!Array.isArray(member.abilities)) member.abilities = [];
  if (member.abilities.some((a) => (typeof a === 'string' ? a : a.id) === abilityId)) {
    return false;
  }
  member.abilities.push(def);
  return true;
}

/**
 * 選手から特殊能力を削除
 */
export function removeAbility(member, abilityId) {
  if (!member || !Array.isArray(member.abilities)) return false;
  const before = member.abilities.length;
  member.abilities = member.abilities.filter((a) => (typeof a === 'string' ? a : a.id) !== abilityId);
  return member.abilities.length !== before;
}

// 能力の働く場面と効き目。flip は、両面のある能力の、悪いほうの面
export const facesOf = (def) => [def, def.flip].filter(Boolean);

/**
 * 試合用：指定トリガー（1つ、または配列）での能力補正を合算
 * suppressRed === true（一服バフ中など）のときは赤特を無効化。scales は、条件ごとの倍率（走者の数など）
 */
export function calcAbilityBonus(member, trigger, { suppressRed = false, scales = {} } = {}) {
  const total = {};
  if (!member || !Array.isArray(member.abilities)) return total;
  const triggers = ['always', 'passive', ...[trigger].flat()];

  for (const raw of member.abilities) {
    const def = typeof raw === 'string' ? ABILITY_DEFS[raw] : raw;
    if (!def) continue;
    if (suppressRed && def.type === 'red') continue;

    for (const { trigger: when, bonus } of facesOf(def)) {
      if (!triggers.includes(when)) continue;
      for (const [key, val] of Object.entries(bonus || {})) total[key] = (total[key] || 0) + val * (scales[when] ?? 1);
    }
  }
  return total;
}

/**
 * 戦争編用：主人公（または指定隊員）の warEffect を合算して返す
 */
export function calcWarEffect(member, { suppressRed = false } = {}) {
  const fx = {
    returnStaminaAdd: 0,
    failStaminaSave: 0,
    dangerRateAdd: 0,
    lowStaminaDangerRateAdd: 0,
    firstWeekRateAdd: 0, // 派遣の1週目
    successMoraleAdd: 0,
    failMoraleAdd: 0,
    luckUpAdd: 0, // 任務に成功したとき、ツキが上がる確率
    luckDownAdd: 0, // 任務に失敗したとき、ツキが減る確率
    bombAvoidAdd: 0,
    injuryRateMul: 1,
    illnessRateMul: 1, // 病気にかかる確率。かかったあとの害は diseasePenaltyMul
    diseasePenaltyMul: 1,
    upgradeCostMul: 1,
    successRateAdd: 0,
    moodLiftChance: 0, // 試合前に、隊員1人ずつの調子が1段階上がる確率
    denEntryAdd: 0, // 賭場に入るのに要るツキ
    keepLuckInBomb: false,
    surviveInstantDeathOnce: false,
  };

  if (!member || !Array.isArray(member.abilities)) return fx;

  for (const raw of member.abilities) {
    const def = typeof raw === 'string' ? ABILITY_DEFS[raw] : raw;
    if (!def || !def.warEffect) continue;
    if (suppressRed && def.type === 'red') continue;

    const w = def.warEffect;
    for (const [k, v] of Object.entries(w)) {
      if (typeof v === 'boolean') {
        fx[k] = fx[k] || v;
      } else if (k.endsWith('Mul')) {
        fx[k] *= v;
      } else {
        fx[k] += v;
      }
    }
  }
  return fx;
}
