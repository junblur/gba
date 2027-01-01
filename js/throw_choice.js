// 返球ノ選択。単打で2塁の走者が本塁へ走ったとき、守る側は「本塁で刺す」か「2塁へ投げて、うしろの走者を止める」かを選ぶ。
// 味方の守りでは、いつも自分で決める。敵は、点差に余裕があるか、刺せそうにないと、本塁をあきらめることがある。数字はすべてここで調整する
import { pickGuard } from './extra_base.js';

const SHIFT = { arm: 0.007, defense: 0.002 }; // 球を追う外野手が、外野の平均より良い分だけ、刺しやすくなる
const FOE = { lead: 3, hopeless: 0.85, gives: 0.4 }; // 敵があきらめる、リードと、走者の助かる割合。そのときに、あきらめる割合
const AVERAGE = 50;
const averageOf = (members, key) => (members.length ? members.reduce((sum, member) => sum + (member[key] ?? AVERAGE), 0) / members.length : AVERAGE);

// 味方の守りで、球を追う外野手と、その人の肩による割合の増減
export function guardFor(m, { fielders, sides, shift }, random) {
  if (m.half !== 'bottom') return null;
  const guard = pickGuard(fielders, sides, shift, false, random());
  const outfield = fielders.filter(({ pos }) => pos === '外');
  return guard && { ...guard, edge: (guard.arm - averageOf(outfield, 'arm')) * SHIFT.arm + (guard.defense - averageOf(outfield, 'defense')) * SHIFT.defense };
}

// 本塁へ走られたあとの、守る側の決断。home は runHome の結果、guard は味方の守りのときだけ。
// 返り値は { home（画面で使う形）, isConceded（本塁をあきらめた）, isForced（自分で「本塁へ」と決めた。うしろの走者が進む） }
export function decideThrow(m, home, { guard, runSpeed, will }) {
  if (!home?.isGoing) return { home, isConceded: false, isForced: false };
  const isConceded = guard ? m.homeChoice === false : m.half === 'top' && will < FOE.gives && (m.score.enemy - m.score.team >= FOE.lead || home.rate >= FOE.hopeless);
  const isForced = Boolean(guard) && m.homeChoice === true;
  const seen = guard ? { ...home, isAsked: true, kind: 'throw', guard, runSpeed } : home;
  return { home: { ...seen, ...(isConceded ? { isSafe: true, isShown: false, isConceded } : isForced ? { isShown: true } : {}) }, isConceded, isForced };
}

// 本塁へ投げたすきに、うしろの走者が1つ進む。next は打ったあとの塁で、書きかえる
export function advanceTrailer(next, hasFirst) {
  const from = hasFirst ? 1 : 0;
  if (!next[from] || next[from + 1]) return false;
  [next[from], next[from + 1]] = [false, true];
  return true;
}
export const throwText = ({ half }, { guard }, hasFirst) => (half === 'top' ? ' 敵は本塁をあきらめ、二塁へ投げた' : ` ${guard.name}は二塁へ返球。${hasFirst ? 'うしろの走者' : '打者'}を止めた`);
