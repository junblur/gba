// 自軍の守る力（守備・肩力・捕球）を、相手の打席の結果に効かせる。数字はすべてここで調整する。
// 平均（AVERAGE）は、ふつうの先発9人の値。平均どおりの守りなら、結果はほとんど変わらない。投手は数えない
import { calcAbilityBonus } from './abilities.js';
import { UNTRAINED } from './member_stats.js';

const NINE = 9;
const AVERAGE = { defense: 47, outfieldArm: 45, infieldArm: 50, errorAvoid: 45 };
const DEFENSE = { rate: 0.0015, max: 0.04 }; // 8人の守備の平均1につき、相手の安打の確率を下げる量
const FIRST_ENEMY_POWER = 42; // 初戦の相手の戦力。これより強い相手ほど打球が鋭く、守備も高くないと追いつけない
const SHARPNESS = 1.2; // 相手の戦力1につき、求められる守備が上がる量
const ARM = { rate: 0.01, min: 0.6, max: 1.4 }; // 肩力1につき、走者の進みやすさと併殺の倍率を変える量
const ERROR = { base: 0.022, rate: 0.0009, min: 0.003, max: 0.06 }; // 打ち取った打球を、その人が失策する確率
const ERROR_HIT_TRADE = 0.01; // 失策で増える出塁の分だけ、安打を減らす
// 打球の行きやすさ。外野の3人は、オーダーの順に左・中・右とみなす
const CHANCES = { 捕: 0.3, 一: 1.5, 二: 2, 三: 2, 遊: 2.5, 左: 1, 中: 1.2, 右: 1 };
const OUTFIELD = ['左', '中', '右'];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const averageOf = (members, key, fallback) => (members.length
  ? members.reduce((sum, member) => sum + (member[key] ?? UNTRAINED[key]), 0) / members.length
  : fallback);
const fieldersOf = (team) => team.slice(0, NINE).filter(({ pos }) => pos !== '投');
const isOutfielder = ({ pos }) => pos === '外';

// team は、この試合の守備位置を pos に持つ9人。hit は相手の安打の確率への足し引き。
// score は単打で2塁から、sac は外野フライで3塁から生還する割合の倍率、dp は併殺の倍率
export function fieldingSkill(team, enemyPower = FIRST_ENEMY_POWER) {
  const fielders = fieldersOf(team);
  const armRate = (members, average) => (averageOf(members, 'arm', average) - average) * ARM.rate;
  const outfieldArm = armRate(fielders.filter(isOutfielder), AVERAGE.outfieldArm);
  const infieldArm = armRate(fielders.filter((member) => !isOutfielder(member)), AVERAGE.infieldArm);
  const advance = clamp(1 - outfieldArm, ARM.min, ARM.max);
  const needed = AVERAGE.defense + (enemyPower - FIRST_ENEMY_POWER) * SHARPNESS;
  const defense = averageOf(fielders, 'defense', needed) - needed;
  return {
    hit: -clamp(defense * DEFENSE.rate, -DEFENSE.max, DEFENSE.max) - ERROR_HIT_TRADE,
    score: advance,
    sac: advance,
    dp: clamp(1 + infieldArm, ARM.min, ARM.max),
  };
}

// 落球癖のように、失策しやすくなる弱点だけを見る。options.suppressRed なら、弱点を抑えている
export function errorRate({ errorAvoid = UNTRAINED.errorAvoid, abilities = [] }, options) {
  const { errorAvoid: change = 0 } = calcAbilityBonus({ abilities }, 'fielding', options);
  return clamp(ERROR.base + (AVERAGE.errorAvoid - errorAvoid - change) * ERROR.rate, ERROR.min, ERROR.max);
}

// 打球の飛んだ野手を1人選び、失策したら { name, at } を返す。at は映像（fielding.js）で使う位置。しなければ null
export function rollError(team, random = Math.random, options = {}) {
  const sides = [...OUTFIELD];
  const spots = fieldersOf(team)
    .map((member) => ({ member, at: isOutfielder(member) ? sides.shift() : member.pos }))
    .filter(({ at }) => CHANCES[at]);
  let rest = random() * spots.reduce((sum, { at }) => sum + CHANCES[at], 0);
  const target = spots.find(({ at }) => (rest -= CHANCES[at]) < 0);
  if (!target || random() >= errorRate(target.member, options)) return null;
  return { name: target.member.name, at: target.at };
}
