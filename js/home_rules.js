// 三塁打と、本塁の勝負の決まり。単打で2塁の走者が本塁へ走るとき、走力と、相手の外野の肩力・守備・送球のうまさで、生還できる割合が決まる。数字はすべてここで調整する

import { aimOf } from './fielding_skill.js';

const AVERAGE = 50;
const SAFE = { base: 0.24, speed: 0.008, arm: 0.007, defense: 0.004, twoOuts: 0.1, aim: 0.1, depth: 0.36, min: 0.08, max: 0.96 }; // depth は、打球の深さによるばらつき
const GO_RATE = 0.6; // 自動のときは、これより高ければ走る
const TRIPLE = { base: 0.1, speed: 0.007, min: 0.02, max: 0.3 }; // 二塁打になる当たりのうち、三塁打にする割合
const CLOSE_RATE = 0.75; // 自動でも大写しにする、きわどさ
const CLOSE_GAP = 2;
const LATE_INNING = 7;
const HERO = 'hero';
const isOutfielder = ({ pos }) => pos === '外';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const averageOf = (members, key) => {
  const known = members.filter((member) => typeof member[key] === 'number');
  return known.length ? known.reduce((sum, member) => sum + member[key], 0) / known.length : AVERAGE;
};

// park は、球場による倍率（park_traits.js）
export const isTriple = (speed, random = Math.random, park = 1) => random() < clamp(TRIPLE.base + (speed - AVERAGE) * TRIPLE.speed, TRIPLE.min, TRIPLE.max) * park;

// 生還できる割合。score は守り方や固有の技の分（shift.js の score）、depth は打球の深さ（0〜1）。外野の3人と捕手で守る
export function homeRate({ speed, fielders, outs, score, depth }) {
  const guards = fielders.slice(0, 9).filter((member) => isOutfielder(member) || member.pos === '捕');
  const arm = averageOf(guards.filter(isOutfielder), 'arm');
  const defense = averageOf(guards, 'defense');
  return clamp(
    SAFE.base + score + (speed - AVERAGE) * SAFE.speed - (arm - AVERAGE) * SAFE.arm - (defense - AVERAGE) * SAFE.defense
      - guards.filter(isOutfielder).reduce((sum, member) => sum + aimOf(member), 0) * SAFE.aim + (outs === 2 ? SAFE.twoOuts : 0) + (depth - 0.5) * SAFE.depth, SAFE.min, SAFE.max,
  );
}

// 送球のうまさの合計
export const homeAim = (members) => members.reduce((sum, member) => sum + aimOf(member), 0);

// 自分で決める場面か。7回からの接戦と、主人公が打者か走者のとき
export const isAskedHome = ({ half, inningNum, score }, ids) => half === 'top'
  && ((inningNum >= LATE_INNING && Math.abs(score.team - score.enemy) <= CLOSE_GAP) || ids.includes(HERO));

// 本塁へ走るか、生還できたか。choice は自分で決めた答え（true・false）で、なければ自動。canAsk なら、きかれる場面
export function runHome(rate, { choice, canAsk = false, isLate = false }, random = Math.random) {
  const isGoing = choice ?? rate >= GO_RATE;
  const isSafe = random() < rate;
  return { rate, isAsked: canAsk, isGoing, isSafe, isShown: isGoing && (canAsk || !isSafe || (isLate && rate < CLOSE_RATE)) };
}

export const isLateClose = ({ inningNum, score }) => inningNum >= LATE_INNING && Math.abs(score.team - score.enemy) <= CLOSE_GAP;

// 画面に出す言葉。「七割」のように、1割きざみで言う
const TENTHS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function rateText(rate) {
  const tenths = clamp(Math.round(rate * 10), 1, 9);
  return `成功は${TENTHS[tenths]}割ほど`;
}
