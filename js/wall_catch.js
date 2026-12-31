// 塀際の美技。柵を越える打球に外野手が跳びつき、まれに本塁打をもぎ取る。両チームに同じように起きる。数字はすべてここで調整する
import { memberAt } from './fielding_skill.js';

export const WALL = {
  catch: 0.07, defense: 0.0015, min: 0.02, max: 0.18, // 捕る割合。守備が average より1高いごとに defense ずつ増える
  miss: 0.12, // 跳んだが、届かない割合（捕れるかどうかは、最後まで分からない）
  average: 50,
};
export const WALL_LABEL = '塀際の美技';
export const WALL_SAC = '塀際の犠飛'; // 捕ったが、3塁の走者は返った。打数に数えない
const SIDES = { normal: ['左', '中', '右'], five: ['左', '右'] };

export const catchRate = (fielder) => Math.min(WALL.max, Math.max(WALL.min, WALL.catch + ((fielder?.defense ?? WALL.average) - WALL.average) * WALL.defense));

// 柵を越える打球のたびに1回試す。tall・leap は球場のちがい（park_traits.js）。{ at, name, id, result: 'catch' か 'miss' } を返す。ふつうの本塁打なら null
export function rollWall(fielders, { shift = 'normal', tall = [], leap = 1 } = {}, random = Math.random) {
  const sides = (SIDES[shift] ?? SIDES.normal).filter((side) => !tall.includes(side)); // 高い壁には、跳びつけない
  const at = sides[Math.floor(random() * sides.length)];
  const fielder = memberAt(fielders, at);
  if (!fielder) return null;
  const [roll, rate] = [random(), catchRate(fielder) * leap];
  const result = roll < rate ? 'catch' : roll < rate + WALL.miss * leap ? 'miss' : null;
  return result && { at, name: fielder.name, id: fielder.id ?? null, result };
}

// 捕ったときの結果（playHit の返り値の一部）。3塁の走者は、2死でなければ、捕ってから本塁へ返る。advances（「号令」）なら、ほかの走者も1つ進む
export function playWall([first, second, third], names, outs, advances = false) {
  const canRun = outs < 2;
  const isSac = Boolean(third) && canRun;
  const isMoving = Boolean(advances) && canRun;
  return {
    label: isSac ? WALL_SAC : WALL_LABEL, runs: isSac ? 1 : 0,
    bases: isMoving ? [false, first, second] : [first, second, third && !isSac], names: isMoving ? [null, names[0], names[1]] : isSac ? [names[0], names[1], null] : names,
  };
}
