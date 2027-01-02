// 奪塁（盗塁）の記録。場面（steal_view.js）が見せる材料を、試合に1つだけ残す
import { isHidden } from './jungle_hunter.js';
import { noteSteals } from './player_record.js';
import { reportSteal } from './rival_staff.js';
import { nineOf } from './rivals.js';
import { startRundown } from './rundown.js';
import { runnerToGo } from './small_ball.js';

export const BASE_NAMES = ['一塁', '二塁', '三塁'];

// 塁に入って受ける人。三塁は三塁手。二塁は、右打者なら二塁手、左打者なら遊撃手（打球が飛びやすい側の人は残る）
export const coverOf = (from, isLeftBatter) => (from === 1 ? '三' : isLeftBatter ? '遊' : '二');

// special は small_ball.js の結果、runnerNames は走る前の塁。打席は続くので、打席の映像とは別に見せる
export function noteSteal(m, special, { runnerNames, ownCatcher, isLeftBatter = false }) {
  const { name, from } = runnerToGo(runnerNames);
  const isOwnBatting = m.half === 'top';
  const catcher = isOwnBatting ? nineOf(m).find(({ pos }) => pos === '捕')?.name : ownCatcher?.name;
  m.steal = { runner: name, from, isSafe: special.isGood, isCaught: Boolean(special.isCaught), isOwnBatting, catcher: catcher ?? '捕手', cover: coverOf(from, isLeftBatter), ...(isHidden(m, name) ? { isHidden: true } : {}), partner: from === 1 && !special.isCaught ? runnerNames[0] ?? null : null };
  if (isOwnBatting && special.isGood && !special.isCaught) noteSteals(m, [name, m.steal.partner]);
  if (special.isCaught) startRundown(m, { from, runner: name });
  if (isOwnBatting) return;
  m.enemyPlan = null; // 続けては走らない
  reportSteal(m, { ...special, actor: name }, catcher);
  m.notices[m.notices.length - 1].isShown = true; // 紙は、場面の中で出す
}
