// ラウ（密林義勇団の中堅手。rivals.js の hunts）の、3つの技。数字はすべてここで調整する
// 神出鬼没：抜けそうな当たりを、柵のツタの中から飛び出して捕る。密林迷彩：走者に出ると、姿が見えず奪塁が決まりやすい。精密射撃：矢のような返球で、本塁や次の塁をねらう走者を刺す
// 神出鬼没は、作戦を指示した打席（映像が出る）では、その試合で1度見るまで出やすくする（first）。本編では1試合しか戦わないため。out は、もともと凡退になる打球を、飛び出して捕る形で見せる割合。勝ちやすさは変わらない
import { memberAt } from './fielding_skill.js';
import { rivalTeam } from './rivals.js';

export const HUNT = { long: 0.8, short: 0.16, steal: 16, throwCut: 0.26, first: { long: 1, short: 0.2, out: 0.17 } }; // 中堅への長打と単打を捕る割合・奪塁の足の上乗せ・本塁へ返れる割合の減り方。肩と守備は rivals.js の guard
export const LURK_LABEL = '神出鬼没';
export const [HIDE_LABEL, SNIPE_LABEL] = ['密林迷彩', '精密射撃'];
const CENTER = '中';

export const hunterOf = (team) => rivalTeam(team).players.find(({ hunts }) => hunts) ?? null;
const isOnGuard = (m) => m.half === 'top' && !m.isGuest;
// いま中堅を守っている、ラウ。いなければ null。5人内野では、中堅も内野にいる
export function hunterInCenter(m, { fielders, shift }) {
  if (!isOnGuard(m) || shift === 'five') return null;
  const hunter = hunterOf(m.enemyTeam);
  const center = hunter && memberAt(fielders, CENTER);
  return center?.name === hunter?.name ? center : null;
}
const centerShare = (sides) => (sides ? sides[1] / sides.reduce((sum, one) => sum + one, 0) : 1 / 3);

// 安打になるはずの当たりを、捕るか。捕れば { at, name, result: 'catch', isLurk }。場面は jungle_hunter_view.js
export function rollLurk(m, { fielders, sides, shift, isLong, isFirst = false }, random = Math.random) {
  const hunter = hunterInCenter(m, { fielders, shift });
  if (!hunter || random() >= centerShare(sides) * (isFirst ? HUNT.first : HUNT)[isLong ? 'long' : 'short']) return null;
  return { at: CENTER, name: hunter.name, id: null, result: 'catch', isLurk: true };
}

// ただの凡退を、神出鬼没の捕球に変える人。映像が出る打席で、まだ見ていないときだけ。rollOut（out_play.js）で使う
export const lurkerFor = (m, scene, isShown) => (isShown && !m.hasSeenLurk ? hunterInCenter(m, scene) : null);
export function lurkOut(result, { name }) {
  const wall = { at: CENTER, name, id: null, result: 'catch', isLurk: true };
  return { ...result, label: LURK_LABEL, text: `の抜けそうな当たりを、葉の中から${name}が飛び出して捕った！ ${LURK_LABEL}`, wall, field: { wall } }; // field は、守備の映像（fielding.js）へ渡す分
}

// 単打で2塁の走者が返る勝負。球を追うのがラウなら、本人を返す
export function rollSniper(m, { fielders, sides, shift }, random = Math.random) {
  const hunter = hunterInCenter(m, { fielders, shift });
  return hunter && random() < centerShare(sides) ? { name: hunter.name, at: CENTER, arm: hunter.arm, defense: hunter.defense, isHunter: true } : null;
}

// 塁に出たときの、走る速さの上乗せ
export const hideSpeed = (m, name) => (m.half === 'bottom' && !m.isGuest && name && hunterOf(m.enemyTeam)?.name === name ? HUNT.steal : 0);
export const isHidden = (m, name) => hideSpeed(m, name) > 0;
