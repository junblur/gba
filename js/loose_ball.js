// 投手と捕手の乱れ。死球（打者に当たる）・暴投（投手のせいで球がそれる）・捕逸（捕手が捕りそこなう）。両チームに同じように起きる。数字はすべてここで調整する
import { COURSES, LOOSE_STYLES } from './loose_motion.js';
import { getRunnerList } from './runners.js';

export const LOOSE = 'loose';
const AVERAGE = { control: 50, catching: 50 };
const HIT = { share: 0.055, control: 0.0025, inside: 2, min: 0.02, max: 0.25 }; // 四球のうち、死球になる割合。control は制球1ごとの増減、inside は内角攻めのときの倍率
const WILD = { base: 0.012, control: 0.025, min: 0.003, max: 0.04 }; // 走者がいる打席ごとの割合。control・catching は、平均より1低いごとの増え方（割合）
const PASSED = { base: 0.007, catching: 0.025, min: 0.001, max: 0.025 };
const BLOCK = { base: 0.5, catching: 0.012, min: 0.15, max: 0.9 }; // 手前で跳ねる球を、捕手が体で止める割合。catching は捕球1ごとの増減
const PASS_WILD = 0.04; // 敬遠の球がそれる割合
export const REVENGE = { gain: 6, batters: 3 }; // 当てられたチームが怒り、続く打者の巧打と長打力に足す

const pickOne = (list, random) => list[Math.floor(random() * list.length)];
const clamp = (value, { min, max }) => Math.min(max, Math.max(min, value));
export const isHitBatter = (control, tacticId, random = Math.random) => random() < clamp((HIT.share + (AVERAGE.control - control) * HIT.control) * (tacticId === 'inside' ? HIT.inside : 1), HIT);
export const wildRate = (control, slip = 1) => clamp(WILD.base * (1 + (AVERAGE.control - control) * WILD.control) * slip, WILD);
export const passedRate = (catching = AVERAGE.catching) => clamp(PASSED.base * (1 + (AVERAGE.catching - catching) * PASSED.catching), PASSED);

export const blockRate = (catching = AVERAGE.catching) => clamp(BLOCK.base + (catching - AVERAGE.catching) * BLOCK.catching, BLOCK);

export const plateKey = (m) => `${m.inningNum}/${m.half}/${m.batterIndex}/${m.enemyBatterIndex}`;
const hasRunner = ({ runners }) => getRunnerList(runners ?? 'なし').some(Boolean);

// 打席の前に1回だけ試す。起きたら { kind, style }（kind は wild・passed・block）、起きなければ null。battery は守る側の { control, catching }、slip は雨と雪で滑る倍率
export function rollLoose(m, { control, catching, slip }, random = Math.random) {
  const key = plateKey(m);
  if (m.done || m.looseKey === key || !hasRunner(m)) return null;
  m.looseKey = key;
  const [roll, wild] = [random(), wildRate(control, slip)];
  if (roll < wild) return random() < blockRate(catching) ? { kind: 'block', style: 'block' } : { kind: 'wild', style: 'low' }; // 手前で跳ねる球は、捕手が止めることもある
  if (roll < wild * 1.5) return { kind: 'wild', style: pickOne(LOOSE_STYLES.wild, random) };
  return roll < wild * 1.5 + passedRate(catching) ? { kind: 'passed', style: pickOne(LOOSE_STYLES.passed, random) } : null;
}
// 敬遠の球は、もともと外す高い球なので、手前では跳ねない
export const rollWildPass = (m, random = Math.random) => (hasRunner(m) && random() < PASS_WILD ? { kind: 'wild', style: pickOne(LOOSE_STYLES.wild, random) } : null);

export const WORDS = { wild: '暴投', passed: '捕逸', block: '死守' };
export const STYLE_NOTES = { low: '地面で跳ねた', high: '高すぎた', side: '横へ外れた', spill: '弾いた', through: '後ろへ逸らした', block: '体で止めた' };

// だれの責任か。暴投は投手、捕逸は捕手
export const blamedOf = (kind, { pitcher, catcher }) => (kind === 'wild' ? pitcher : catcher) ?? '捕手';
export const droppedText = ({ kind }, battery, runs) => `、振り逃げ！（${blamedOf(kind, battery)}の${WORDS[kind]}）${runs ? '1点' : ''}`;

// 振り逃げ。1塁が空いているか、2死のとき、3つ目の正球を捕手が捕れなければ、三振した打者も1塁へ走れる。起きなければ null
const DROPPED_TIMES = 1.5; // 3つ目の正球は、低い変化球が多いので、ふだんより捕りにくい
export function rollDropped([first], outs, { control, catching, slip }, random = Math.random) {
  if (first && outs < 2) return null;
  const roll = random() / DROPPED_TIMES;
  const wild = wildRate(control, slip) * 2 * (1 - blockRate(catching)); // 体で止めれば、打者は1塁でアウト
  const kind = roll < wild ? 'wild' : roll < wild + passedRate(catching) ? 'passed' : null;
  return kind && { kind, style: kind === 'wild' ? 'low' : pickOne(LOOSE_STYLES.passed, random), course: pickOne(COURSES, random) }; // 高い球や外れた球は、振らない
}
// 走者が全員1つ進む。打席は続く。形は small_ball.js の作戦と同じ
export const playLoose = ([first, second, third], kind, who) => ({
  kind: 'out', label: WORDS[kind], isLoose: true, isGood: true, keepsBatter: true, actor: who, aimText: 'の', outs: 0, bases: [null, first, second], runs: third ? 1 : 0,
});

// 場面（loose_view.js）と、メッセージ欄の材料。いつも true を返す
export function noteLoose(m, { kind, who, style, runs = 0 }, random = Math.random) {
  m.loose = { kind, who, runs, style, course: style === 'side' ? 'outer' : pickOne(COURSES, random), key: plateKey(m) };
  m.notices = [...(m.notices ?? []), { title: WORDS[kind], text: kind === 'block' ? `${who}が、跳ねた球を体で止めた！ 走者は進めない！` : `${who}の${WORDS[kind]}（${STYLE_NOTES[style]}）！ ${runs ? '走者が進み、1点が入った！' : '走者が進んだ！'}`, isShown: true }]; // 紙は、場面の中で出す
  return true;
}

// 死球のあと。当てられたチームの、続く打者の打力が上がる
export function addRevenge(m) {
  const isOurs = m.half === 'top';
  const { gain, batters } = REVENGE;
  m.moves = [...(m.moves ?? []), { id: 'revenge', name: '報復', who: '', half: m.half, left: batters, isShared: true, isMessage: true, inning: m.inningNum, effect: isOurs ? { meet: gain, power: gain } : { enemyMeet: gain } }];
  m.notices = [...(m.notices ?? []), { title: '報復', gloss: `${isOurs ? '味方' : '敵'}が怒る・${batters}人`, detail: `${isOurs ? '打力' : '巧打'}+${gain}`, text: isOurs ? `当てられて、みんなが怒った！ 次の${batters}人の打力+${gain}` : `敵が怒った。次の${batters}人の巧打+${gain}`, isShown: false }];
}
