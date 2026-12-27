// 主人公の素質。ゲームを始めるときに1回だけ、初めの能力値・球種・特殊能力を運で決める（作者の指定）。割合と幅は、すべてここで決める
import { ABILITY_DEFS } from './abilities.js';
import { isLearnable, roleOf } from './ability_awards.js';
import { PITCH_TYPES } from './pitch_types.js';

export const GENIUS_CHANCE = 0.01; // 天才型。初めから「軍扇ノ才」を持つ
export const GOOD_CHANCE = 0.1; // 初めから、レア度の低い能力（丙）を1つ持つ
export const WEAK_CHANCE = 0.1; // 初めから、弱点を1つ持つ
const GENIUS_ABILITY = 'gunsen';

// stat は能力値の幅（20〜29 がG、40〜49 がE、50〜59 がD）、rolls は引く回数（いちばん良いものを使う）、
// trajectory は弾道とその割合、balls は初めの変化球のレベル（1つにつき1球種）
export const TALENTS = {
  normal: { stat: [20, 49], rolls: 1, speedKmh: [122, 132], trajectory: { 1: 0.4, 2: 0.45, 3: 0.15 }, balls: [1] },
  genius: { stat: [20, 59], rolls: 2, speedKmh: [130, 138], trajectory: { 2: 0.45, 3: 0.4, 4: 0.15 }, balls: [2, 1] },
};
const PITCHING = ['control', 'staminaStat'];
const BATTING = ['meet', 'power', 'speed', 'arm', 'defense', 'errorAvoid'];

const DEFS = Object.values(ABILITY_DEFS);
const pick = (list, random) => list[Math.floor(random() * list.length)];
const between = ([min, max], random) => min + Math.floor(random() * (max - min + 1));

function rollTrajectory(shares, random) {
  let rest = random();
  return Number(Object.keys(shares).find((level) => (rest -= shares[level]) < 0) ?? Object.keys(shares).at(-1));
}

function rollBalls(levels, random) {
  return levels.reduce((balls, lv) => {
    const unused = Object.keys(PITCH_TYPES).filter((name) => !balls.some((ball) => ball.name === name));
    return [...balls, { name: pick(unused, random), lv }];
  }, []);
}

function rollAbilities(pos, isGenius, random) {
  const canLearn = isLearnable({ pos }, roleOf({ pos }));
  const goods = DEFS.filter(({ rank }) => rank === 'hei').filter(canLearn);
  const weaks = DEFS.filter(({ isEarned }) => isEarned).filter(canLearn);
  return [
    isGenius && ABILITY_DEFS[GENIUS_ABILITY],
    random() < GOOD_CHANCE && pick(goods, random),
    random() < WEAK_CHANCE && pick(weaks, random),
  ].filter(Boolean);
}

// 主人公に重ねる値。createHeroAndTeam（flow.js）に渡す
export function rollTalent(pos, random = Math.random) {
  const isGenius = random() < GENIUS_CHANCE;
  const { stat, rolls, speedKmh, trajectory, balls } = TALENTS[isGenius ? 'genius' : 'normal'];
  const rollStat = () => Math.max(...Array.from({ length: rolls }, () => between(stat, random)));
  const stats = Object.fromEntries((pos === '投' ? PITCHING : BATTING).map((key) => [key, rollStat()]));
  return {
    ...stats,
    ...(pos === '投'
      ? { speedKmh: between(speedKmh, random), breakingBalls: rollBalls(balls, random) }
      : { trajectory: rollTrajectory(trajectory, random) }),
    abilities: rollAbilities(pos, isGenius, random),
  };
}
