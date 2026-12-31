// 牽制。守りの打席の前に、走者のいる塁へ投げる。走る気のある走者ほど刺しやすい。相手もまれに使う。数字はすべてここで調整する
import { advanceHalf, endIfSettled } from './innings.js';
import { abilitiesOf } from './match_abilities.js';
import { notePlay } from './player_record.js';
import { formOf } from './player_forms.js';
import { addRecap } from './recap.js';
import { formatRunners, getRunnerList, getRunnerNames } from './runners.js';
import { RUNDOWN, startRundown } from './rundown.js';
import { recordPlay } from './scoreboard.js';

export const PICKOFF = {
  tries: 2, // 1打席に投げられる回数
  leaning: 0.32, calm: 0.02, // 走るつもりの走者と、そうでない走者を刺す割合
  control: 0.001, left: 0.03, second: 0.7, again: 0.6, // 制球1ごと・左投手の1塁・2塁への牽制（倍）・同じ打席の2回目（倍）
  min: 0.01, max: 0.5,
  wild: 0.05, wildControl: 0.001, wildMin: 0.02, // 悪送球の割合
  scare: 0.6, // 戻った走者が、走るのをやめる割合
  tire: 2.5, // 投手の体力
};
const RIVAL = { out: 0.005, wild: 0.003 }; // 相手の投手が、1打席ごとに刺す・悪送球する割合
const BASE_NAMES = ['1塁', '2塁', '3塁'];
export const basesOf = (base) => BASE_NAMES[base];
export const COVERS = ['一', '遊', '三'];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const plateOf = (m) => `${m.inningNum}/${m.half}/${m.batterIndex}/${m.enemyBatterIndex}`;
const triesOf = (m) => (m.pickTries?.key === plateOf(m) ? m.pickTries.count : 0);
const hasRunner = (m) => getRunnerList(m.runners ?? 'なし').some(Boolean);

export const triesLeft = (m) => PICKOFF.tries - triesOf(m);
export const canPickoff = (m) => !m.done && m.half === 'bottom' && hasRunner(m) && triesLeft(m) > 0;

// 投げる塁（0〜2）。次の塁が空いている、いちばん前の走者をねらう。いなければ、いちばん前の走者
export function targetOf(m) {
  const [first, second, third] = getRunnerList(m.runners ?? 'なし');
  if (second && !third) return 1;
  if (first && !second) return 0;
  return third ? 2 : 1;
}

const isLeaning = (m) => ['steal', 'hit_and_run'].includes(m.enemyPlan?.tacticId); // 走るつもりか
export function pickoffOdds(m, pitcher) {
  const base = targetOf(m);
  const control = (pitcher?.control ?? 50) - 50;
  const skill = abilitiesOf(pitcher).reduce((sum, { bonus }) => sum + (bonus?.pickoff ?? 0), 0);
  const chance = ((isLeaning(m) ? PICKOFF.leaning : PICKOFF.calm) + control * PICKOFF.control + skill + (base === 0 && formOf(pitcher).throws === 'L' ? PICKOFF.left : 0))
    * (base === 1 ? PICKOFF.second : 1) * (triesOf(m) ? PICKOFF.again : 1);
  return { out: clamp(chance, PICKOFF.min, PICKOFF.max), wild: Math.max(PICKOFF.wildMin, PICKOFF.wild - control * PICKOFF.wildControl) };
}

const setRunners = (m, bases, names) => Object.assign(m, { runners: formatRunners(bases), runnerNames: names });

// 走者を消す（刺した）か、全員1つ進める（悪送球）。悪送球で返った走者の数を返す
export function moveRunners(m, base, kind) {
  const names = [...getRunnerNames(m)];
  const bases = getRunnerList(m.runners).map(Boolean);
  if (kind === 'out') {
    setRunners(m, bases.map((is, i) => is && i !== base), names.map((name, i) => (i === base ? null : name)));
    m.outs += 1;
    return 0;
  }
  setRunners(m, [false, bases[0], bases[1]], [null, names[0], names[1]]);
  const runs = bases[2] ? 1 : 0;
  m.score[m.half === 'top' ? 'team' : 'enemy'] += runs;
  if (runs) recordPlay(m, runs, null);
  return runs;
}

// 場面（pickoff_view.js）の材料。key は、飛ばした打席の場面をあとから見せないための目印
export function keepScene(m, kind, { pitcher, base, runner, runs = 0 }) {
  m.pickoff = { kind, base, runner, pitcher: pitcher.name, cover: COVERS[base], isLeft: formOf(pitcher).throws === 'L', isOwnBatting: m.half === 'top', runs, key: plateOf(m) };
}
export const isFresh = (m) => m.pickoff?.isOrdered || m.pickoff?.key === plateOf(m);

function note(m, kind, { pitcher, base }) {
  const runner = getRunnerNames(m)[base] ?? '走者';
  const text = {
    out: `${pitcher.name}が、${BASE_NAMES[base]}の${runner}を牽制で刺した！（${m.outs + 1}死）`, caught: `${pitcher.name}が${BASE_NAMES[base]}へ牽制。${runner}が、塁の間に挟まれた！`, safe: `${pitcher.name}が${BASE_NAMES[base]}へ牽制。${runner}は、頭から戻った。`, wild: `${pitcher.name}の牽制が逸れた！ 走者が進む！`,
  }[kind];
  keepScene(m, kind, { pitcher, base, runner });
  m.logs.push(`${m.inning}：${text}`);
  const isLast = kind === 'out' && m.outs === 2; // 攻守が替わると場面を見せられないので、紙で知らせる
  m.notices = [...(m.notices ?? []), { title: kind === 'wild' ? '悪送球' : '牽制死', gloss: '牽制', detail: runner, text: '', isShown: m.half === 'bottom' || !isLast }];
}

function settle(m, kind, pitcher, base) {
  note(m, kind, { pitcher, base });
  if (kind === 'safe' || kind === 'caught') return;
  const isOwnBatting = m.half === 'top';
  const runs = moveRunners(m, base, kind);
  m.pickoff.runs = runs;
  notePlay(m, { isOwnBatting, keepsBatter: true, outs: kind === 'out' ? 1 : 0, runs, pitcher: pitcher.name });
}

// 牽制する。結果（'out'・'safe'・'wild'）を返す。打席はそのまま続く
function throwOver(m, pitcher, random = Math.random) {
  if (!canPickoff(m) || !pitcher) return null;
  const { out, wild } = pickoffOdds(m, pitcher);
  const base = targetOf(m);
  const roll = random();
  const first = roll < out ? 'out' : roll < out + wild ? 'wild' : 'safe';
  const isCaught = isLeaning(m) && first !== 'wild' && random() < (first === 'out' ? RUNDOWN.pickOut : RUNDOWN.pickSafe);
  const kind = isCaught ? 'caught' : first; // 走る気の走者は、塁の間に取り残されることがある（rundown.js）
  m.pickTries = { key: plateOf(m), count: triesOf(m) + 1, base: first === 'safe' ? base : null }; // base は、戻った走者のいる塁（隠し球がねらう）
  m.stamina = { ...m.stamina, team: Math.max(0, m.stamina.team - PICKOFF.tire) };
  settle(m, kind, pitcher, base);
  m.pickoff.isOrdered = true;
  if (m.enemyPlan && (kind !== 'safe' || random() < PICKOFF.scare)) m.enemyPlan = { ...m.enemyPlan, tacticId: ['steal', 'hit_and_run'].includes(m.enemyPlan.tacticId) ? null : m.enemyPlan.tacticId };
  if (m.enemyPlan) m.enemyPlan = { ...m.enemyPlan, hasRunSign: false };
  return kind;
}

// 塁の上の出来事のあと、同じ打者で続ける。3死なら攻守を替えて進める。redraw は札を引き直し、advance は次に指示を出す場面まで進める
export function carryOn(m, { redraw, advance }) {
  if (endIfSettled(m)) return;
  if (m.outs >= 3) {
    advanceHalf(m);
    m.isSameBatter = false;
    advance();
  } else {
    m.isSameBatter = true;
    m.tactics = redraw();
  }
}

// 指示した牽制。戻られただけなら、札は引き直さない
export function orderPickoff(m, pitcher, hands, random = Math.random) {
  const kind = throwOver(m, pitcher, random);
  if (kind === 'caught') startRundown(m, { from: m.pickoff.base, runner: m.pickoff.runner }, random);
  else if (kind && kind !== 'safe') carryOn(m, hands);
  return kind;
}

// 相手の投手の牽制。1打席に1回だけ試し、刺すか、悪送球になったときだけ true
export function rivalPickoff(m, pitcher, random = Math.random) {
  if (m.done || m.isGuest || m.half !== 'top' || m.isSameBatter || !hasRunner(m) || !pitcher) return false;
  const key = plateOf(m);
  if (m.rivalPickKey === key) return false;
  m.rivalPickKey = key;
  const roll = random();
  const kind = roll < RIVAL.out ? 'out' : roll < RIVAL.out + RIVAL.wild ? 'wild' : null;
  if (!kind) return false;
  settle(m, kind, pitcher, targetOf(m));
  addRecap(m, { inningNum: m.inningNum, isOwnBatting: true, batterName: pitcher.name, kind: 'out', label: kind === 'out' ? '牽制死' : '悪送球', runs: m.pickoff.runs }, getRunnerList(m.runners)); // まとめて進めたときの、得点ボードに載せる
  return true;
}
