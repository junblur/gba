// 敬遠。1塁が空いていて、2塁か3塁に走者がいるとき、打者をわざと歩かせて、次の打者と勝負する。相手も終盤に使う。数字はすべてここで調整する
import { getRunnerList } from './runners.js';

export const PASS = { id: 'pass', name: '敬遠', lv: 4 };
export const GRUDGE = 8; // 相手に歩かされたとき。軽く見られた次の味方が意地になり、巧打に足す
export const RESOLVE = 15; // こちらが歩かせたとき。投手が覚悟を決め、次の打者にだけ制球に足す
const PITCHES = 4;
const SLOW_KMH = 104;
const RIVAL = { inning: 6, behind: 2, gap: 9, chance: 0.7 }; // 相手が使う回・相手から見たリードの上限・次の打者との力の差・割合

const isRoomy = ({ runners }) => {
  const [first, second, third] = getRunnerList(runners ?? 'なし');
  return !first && Boolean(second || third);
};
export const canPass = (m) => !m.done && m.half === 'bottom' && isRoomy(m);

// 打席の結果（small_ball.js の作戦と同じ形）。bases は、走者の名前の並び
export const playPass = ([, second, third], batterName) => ({
  kind: 'walk', label: '敬遠', isPass: true, isGood: false, keepsBatter: false, actor: batterName, aimText: '', outs: 0, bases: [batterName, second, third], runs: 0,
});
export const passPitches = () => Array.from({ length: PITCHES - 1 }, (_, i) => ({ call: 'ball', balls: i + 1, strikes: 0, spot: 1, isWide: true, type: null, lv: 0, kmh: SLOW_KMH }));
export const passPitch = () => ({ type: null, lv: 0, kmh: SLOW_KMH });

// 次の打者との勝負に効くもの。仕組みは固有の技（unique_moves.js）と同じで、1打席だけ続く
export function addAfterPass(m) {
  const isOurs = m.half === 'top'; // 自軍の攻撃＝相手が歩かせた
  const [id, name, effect] = isOurs ? ['grudge', '意地', { meet: GRUDGE }] : ['resolute', '覚悟', { control: RESOLVE }];
  m.moves = [...(m.moves ?? []), { id, name, who: '', half: m.half, left: 1, isShared: true, isMessage: true, inning: m.inningNum, effect }];
}

const strengthOf = ({ meet = 0, power = 0 }) => (meet + power) / 2;
// 相手が、いまの打者を歩かせるか。同じ打者には1回しか考えない。relief が同点か、少しだけ勝っているときに使う
export function rivalPasses(m, batter, next, random = Math.random) {
  if (m.done || m.isGuest || m.half !== 'top' || m.inningNum < RIVAL.inning || !isRoomy(m) || !batter || !next) return false;
  const lead = m.score.enemy - m.score.team;
  if (lead < 0 || lead > RIVAL.behind || strengthOf(batter) - strengthOf(next) < RIVAL.gap) return false;
  const key = `${m.inningNum}/${m.batterIndex}`;
  if (m.passKey === key) return false;
  m.passKey = key;
  return random() < RIVAL.chance;
}
export const passNotice = (batter, next) => ({ title: '敬遠', gloss: '敵の采配', detail: `次の${next.name}、意地`, text: `敵は${batter.name}を敬遠。次の${next.name}は意地になった！（巧打+${GRUDGE}）`, isShown: false });
