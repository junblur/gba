// 守る力（守備・肩力・捕球）を打席の結果に効かせる。失策は両軍に起きる。数字はすべてここで調整する。
// 平均（AVERAGE）は、ふつうの先発9人の値。平均どおりの守りなら、結果はほとんど変わらない。投手は数えない
import { ABILITY_DEFS, calcAbilityBonus } from './abilities.js';
import { UNTRAINED } from './member_stats.js';

const NINE = 9;
const AVERAGE = { defense: 47, outfieldArm: 45, infieldArm: 50, errorAvoid: 45 };
const DEFENSE = { rate: 0.0015, max: 0.04 }; // 8人の守備の平均1につき、相手の安打の確率を下げる量
const FIRST_ENEMY_POWER = 42; // 初戦の相手の戦力。これより強い相手ほど打球が鋭く、守備も高くないと追いつけない
const SHARPNESS = 1.2; // 相手の戦力1につき、求められる守備が上がる量
const ARM = { rate: 0.01, min: 0.6, max: 1.4 }; // 肩力1につき、走者の進みやすさと併殺の倍率を変える量
const ERROR = { base: 0.048, rate: 0.0011, min: 0.008, max: 0.13 }; // 打ち取った打球を、その人が失策する確率
const HIT_TRADE_SHARE = 0.45; // 失策で増える出塁の分だけ、安打を減らす。失策の確率1につき減らす量
const GROUNDER_ERROR_RATE = 1.5; // 「転がせ」は、失策を誘いやすい
const AIM = { good: 0.35, bad: 0.25 }; // 送球のうまい人は、悪送球のうち残る割合。へたな人は、悪送球になる割合に足す分
const WILD_THROW = { base: 0.4, rate: 0.008, min: 0.1, max: 0.7 }; // 内野の失策が悪送球になる割合。肩力が低いほど多い
// 失策の種類（作者が選んだA案）。word は紙に出す言葉、gloss は野球の言葉、bases は打者と走者が進む塁の数
export const ERROR_KINDS = {
  tunnel: { word: '防線突破', gloss: 'トンネル', bases: 1 },
  drop: { word: '捕獲失敗', gloss: '落球', bases: 1 },
  wild: { word: '誤射', gloss: '悪送球', bases: 2 },
};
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
    hit: -clamp(defense * DEFENSE.rate, -DEFENSE.max, DEFENSE.max) - ERROR.base * HIT_TRADE_SHARE,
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

// 物語の相手の守り。捕球と肩力は、部隊ごとの catching を全員に当てる（rivals.js）
export const rivalNine = ({ players, catching }) => players.map(({ name, pos, guard }) => ({ name, pos, errorAvoid: catching, arm: catching, defense: catching, ...(guard ? { ...guard, isHunter: true } : {}) })); // guard は、その人だけの肩と守備（jungle_hunter.js）

// 相手の失策で増える出塁の分だけ減らす、自軍の安打の確率
export const errorHitTrade = (nine) => errorRate(nine[0]) * HIT_TRADE_SHARE;

// 送球のうまさ。照準器なら1、照準狂イなら-1
export const aimOf = ({ abilities = [] }, options) => calcAbilityBonus({ abilities: abilities.map((ability) => ABILITY_DEFS[ability?.id ?? ability]).filter((ability) => ability?.trigger === 'aim') }, 'aim', options).aim ?? 0;

const isSureInRain = ({ abilities = [] } = {}) => abilities.some((ability) => ABILITY_DEFS[ability?.id ?? ability]?.trigger === 'wet'); // 雨中行軍

// 一塁手は、自分で塁を踏むので投げない。捕手の股は抜けない
function kindOf({ at, member, isInfield }, random) {
  if (!isInfield) return 'drop';
  if (at === '捕') return 'wild';
  if (at === '一') return 'tunnel';
  const wild = clamp(WILD_THROW.base + (AVERAGE.infieldArm - (member.arm ?? UNTRAINED.arm)) * WILD_THROW.rate, WILD_THROW.min, WILD_THROW.max) + (aimOf(member) < 0 ? AIM.bad : 0);
  return random() < wild ? 'wild' : 'tunnel';
}

// 打球の飛んだ野手を1人選び、失策したら { name, at, kind } を返す。at は映像（fielding.js）で使う位置。しなければ null。
// options.isGrounder は「転がせ」、options.shift は守り方（5人内野では、中堅も内野にいる）
export function rollError(team, random = Math.random, options = {}) {
  const sides = [...OUTFIELD];
  const spots = fieldersOf(team)
    .map((member) => ({ member, at: isOutfielder(member) ? sides.shift() : member.pos }))
    .filter(({ at }) => CHANCES[at])
    .map((spot) => ({ ...spot, isInfield: !OUTFIELD.includes(spot.at) || (options.shift === 'five' && spot.at === '中') }))
    .filter(({ isInfield }) => isInfield || !options.isGrounder);
  let rest = random() * spots.reduce((sum, { at }) => sum + CHANCES[at], 0);
  const target = spots.find(({ at }) => (rest -= CHANCES[at]) < 0);
  const rate = (options.isGrounder ? GROUNDER_ERROR_RATE : 1) * (isSureInRain(target?.member) ? 1 : options.slip ?? 1); // slip は、雨や雪で手がすべる分
  if (!target || random() >= errorRate(target.member, options) * rate) return null;
  const kind = kindOf(target, random);
  if (kind === 'wild' && aimOf(target.member, options) > 0 && random() >= AIM.good) return null; // うまい人は、送球がそれない
  return { name: target.member.name, at: target.at, kind };
}

// 守る位置（映像の名前。左・中・右・三…）にいる隊員
export function memberAt(team, at) {
  const sides = [...OUTFIELD];
  return fieldersOf(team).find((member) => (isOutfielder(member) ? sides.shift() : member.pos) === at) ?? null;
}

// 失策のあとの塁と得点。bases は1〜3塁に走者がいるか
export function advanceOnError([first, second, third], kind) {
  return ERROR_KINDS[kind].bases === 2
    ? { runs: [second, third].filter(Boolean).length, bases: [false, true, Boolean(first)] }
    : { runs: third ? 1 : 0, bases: [true, Boolean(first), Boolean(second)] };
}

export const errorText = ({ name, kind }) => `${name}が${ERROR_KINDS[kind].word}（${ERROR_KINDS[kind].gloss}）！`;
