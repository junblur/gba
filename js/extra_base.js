// 欲張リ走塁。単打で二塁へ、二塁打で三塁へ、もう1つ先の塁をねらう。球を追う外野手の肩と守備で、間に合う割合が変わる。
// 味方は、きわどいときだけ自分で決める。敵は、見こみがあれば自分から走ってくる。数字はすべてここで調整する
import { memberAt } from './fielding_skill.js';

const AVERAGE = 50;
const RATE = { 2: 0.6, 3: 0.55, speed: 0.011, arm: 0.011, defense: 0.006, spread: 0.3, min: 0.05, max: 0.95 }; // spread は、打球の落ちた所によるばらつき
const ASK = { min: 0.4, max: 0.82, hunter: 0.15 }; // この間なら、きく。hunter は、球を追うのが精密射撃のラウ（jungle_hunter.js）のときの下限。無茶でも、いどめる
const FOE = { min: 0.5, go: 0.8 }; // 敵が走る見こみと、走る割合
const FREE = 0.68; // 本塁へ送球するすきに、打者が二塁へ進める見こみ
const FOE_SPREAD = 16; // 敵の外野手の、肩と守備の個人差（部隊の守りの力からの、最大の差）
const OUTFIELD = ['左', '中', '右'];
export const EXTRA_OUT = { 2: '二塁憤死', 3: '三塁憤死' };
const PLACES = { 2: '二塁', 3: '三塁' };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const pick = (weights, roll) => {
  let rest = roll * weights.reduce((sum, one) => sum + one, 0);
  return Math.max(0, weights.findIndex((one) => (rest -= one) < 0));
};

// 外野手の肩と守備。敵は部隊ごとの数字しかないので、名前で決まる個人差を付ける。肩の強い人は、守備が少し苦手
export function outfielderOf(fielders, at, isFoe) {
  const member = memberAt(fielders, at);
  if (!member) return null;
  const { name = '', arm = AVERAGE, defense = AVERAGE } = member;
  const seed = [...name].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7);
  if (member.isHunter) return { name, at, arm, defense, isHunter: true }; // 精密射撃（jungle_hunter.js）
  const gap = isFoe ? (seed % (FOE_SPREAD * 2 + 1)) - FOE_SPREAD : 0;
  return { name, at, arm: clamp(Math.round(arm + gap), 1, 99), defense: clamp(Math.round(defense - gap * 0.6), 1, 99) };
}

export function extraRate(base, { speed, guard, depth }) {
  return clamp(RATE[base] + ((speed ?? AVERAGE) - AVERAGE) * RATE.speed - (guard.arm - AVERAGE) * RATE.arm - (guard.defense - AVERAGE) * RATE.defense + (depth - 0.5) * RATE.spread, RATE.min, RATE.max);
}

// 球を追う外野手を選ぶ。sides は左・中・右への行きやすさ、roll は乱数。5人内野では、中堅は内野にいる
export function pickGuard(fielders, sides, shift, isFoe, roll) {
  const weights = (sides ?? [1, 1, 1]).map((one, i) => (shift === 'five' && OUTFIELD[i] === '中' ? 0 : one));
  return outfielderOf(fielders, OUTFIELD[pick(weights, roll)], isFoe);
}

// もう1つ先の塁をねらえるか。play は { kind, next（打ったあとの塁。打者も入っている）, speed, fielders, sides（左・中・右への行きやすさ）, shift, batterName, isFree（本塁へ送球した） }。
// dice は、振っておいた4つの乱数（球の向き・落ちた所・走者の運・敵の気持ち）。ねらえなければ null。返り値は { base, isGoing, isSafe, isFree, home }。home は、本塁の勝負（home_play.js）と同じ形で、画面がそのまま使う
export function tryExtra(m, { kind, next, speed, fielders, sides, shift, batterName, isFree }, [side, depth, luck, will]) {
  const base = { single: 2, double: 3 }[kind];
  if (!base || next[base - 1] || (isFree && base !== 2)) return null;
  const isOwn = m.half === 'top';
  const guard = pickGuard(fielders, sides, shift, isOwn && !m.isGuest, side);
  if (!guard) return null;
  const rate = extraRate(base, { speed, guard, depth });
  if (isFree) return rate >= FREE ? { base, isGoing: true, isSafe: true, isFree: true, home: null } : null;
  const isAsked = isOwn && rate >= (guard.isHunter ? ASK.hunter : ASK.min) && rate <= ASK.max;
  const isGoing = isOwn ? isAsked && m.homeChoice === true : rate >= FOE.min && will < FOE.go;
  const isSafe = luck < rate;
  if (!isAsked && !isGoing) return null;
  return { base, isGoing, isSafe, isFree: false, home: { rate, isAsked, isGoing, isSafe, isShown: isGoing, name: batterName, kind: base === 2 ? 'second' : 'third', from: 0, guard, place: PLACES[base] } };
}
export const extraText = ({ base, isSafe, home }, outs) => (isSafe ? `果敢に${PLACES[base]}を陥れた！` : `${PLACES[base]}をねらったが、${home.guard.name}の返球で${PLACES[base]}憤死！（${outs}死）${home.guard.isHunter ? '【精密射撃】' : ''}`);
