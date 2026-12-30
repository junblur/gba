// 賭場の盤。出目ごとに並べる能力の決まり。勝負の流れは den.js
import { ABILITY_DEFS } from './abilities.js';
import { isLearnable, roleOf } from './ability_awards.js';
import { isTwoWay } from './lineup.js';

export const DEN_ONLY = ['chouhan', 'itten', 'kitsunebi']; // ここでしか覚えられない能力
export const FOX = 'kitsunetsuki'; // ここでしか付かない弱点
const FOX_CHANCE = 0.25; // 赤い目が「狐憑キ」になる割合
// 決まった出来事で覚える、主人公の固有の能力。生還勲章と、隊員の固有は出さない（作者の指定）
export const HERO_OWN = ['shien', 'imon', 'gunsen', 'karakuri_arm', 'secchu'];

const DEFS = Object.values(ABILITY_DEFS);
const ranked = (rank) => DEFS.filter((def) => def.rank === rank).map(({ id }) => id);
export const [HEI, OTSU, KOU] = ['hei', 'otsu', 'kou'].map(ranked);
const EARNED_WEAK = DEFS.filter(({ isEarned }) => isEarned).map(({ id }) => id);

export const heroOf = ({ team = [] }) => team.find(({ id }) => id === 'hero');

// まだ持っていなくて、主人公の役に立つ能力か。二刀流なら、投打のどちらの能力でもよい
export function canLearn(hero, id) {
  const roles = isTwoWay(hero) ? ['batter', 'pitcher'] : [roleOf(hero)];
  return roles.some((role) => isLearnable(hero, role)(ABILITY_DEFS[id]));
}

// 盤に能力を並べる。同じ能力は2つ置かず、雑嚢の中（bag）の能力も出さない。どの組にも残りがなければ、その目は空（null）にする
export function dealBoard(hero, random = Math.random, bag = []) {
  const [denEnd, ownEnd] = random() < 0.5 ? [2, 12] : [12, 2]; // 賭場限定と主人公の固有は、左右を勝負ごとに入れ替える
  const weak = () => (random() < FOX_CHANCE ? [[FOX], EARNED_WEAK] : [EARNED_WEAK, [FOX]]);
  const plan = [
    [denEnd, [DEN_ONLY, KOU, OTSU, HEI]], [ownEnd, [HERO_OWN, KOU, OTSU, HEI]],
    [3, [KOU, OTSU, HEI]], [11, [KOU, OTSU, HEI]], [4, [OTSU, KOU, HEI]], [10, [OTSU, KOU, HEI]],
    [5, weak()], [9, weak()], [6, [HEI, OTSU, KOU]], [8, [HEI, OTSU, KOU]],
  ];
  return plan.reduce((board, [total, groups]) => {
    const placed = [...bag, ...Object.values(board)];
    const pool = groups.map((ids) => ids.filter((id) => !placed.includes(id) && canLearn(hero, id))).find(({ length }) => length > 0);
    return { ...board, [total]: pool ? pool[Math.floor(random() * pool.length)] : null };
  }, {});
}
