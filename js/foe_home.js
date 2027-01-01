// 敵の本盗。三塁の走者が前へ出てくる。本当に走るのか、おどかしなのかを読んで、守る側が、本塁へ・三塁へ・打者と勝負、を選ぶ。1試合に1回まで。
// 一・三塁のときは、敵の重盗（foe_double.js）。数字はすべてここで調整する
import { memberAt } from './fielding_skill.js';
import { abilitiesOf } from './match_abilities.js';
import { carryOn, keepScene, moveRunners, plateOf } from './pickoff.js';
import { formOf, setupGuard } from './player_forms.js';
import { notePlay } from './player_record.js';
import { startRecap } from './recap.js';
import { runSpeedOf } from './rival_staff.js';
import { nineOf } from './rivals.js';
import { createRng } from './rng.js';
import { startRundown } from './rundown.js';
import { formatRunners, getRunnerNames } from './runners.js';
import { recordPlay } from './scoreboard.js';

export const FOE_HOME = {
  base: 0.22, legs: 0.014, eager: 0.2, min: 0.08, // 1打席ごとに仕掛ける割合。走力1ごとに増え、奪塁の得意な走者（電光石火など）はさらに多い
  gap: 3, // これより点差が開いたら、仕掛けない
  goes: 0.6, honest: 0.78, // 本当に走る割合と、見えている気配が本当の割合
  average: 52, speed: 0.008, lefty: 0.1, guard: { average: 47, rate: 0.004, max: 0.12 }, // 走者の足・左投手・捕手の守備力で変わる量
  home: { base: 0.22, min: 0.05, max: 0.6 }, // 走ってきたとき、本塁へ速く投げて、それでも生還される割合
  pitch: { base: 0.85, min: 0.6, max: 0.95 }, // 走ってきたのに、打者と勝負したとき
  caught: { base: 0.45, left: 0.3 }, // 走ってきたとき、三塁へ投げて、はさめる割合。左投手は、三塁に背中を向けている
  picked: { base: 0.3, left: 0.18, max: 0.5 }, wild: 0.06, // おどかしの走者を、三塁への牽制で刺す割合と、悪送球の割合
  tire: 2.5, // 外して投げたときと、牽制したときの、投手の体力
};
export const FOE_HOME_CHOICES = [
  { id: 'home', name: '本塁へ', note: '外して速く投げる' },
  { id: 'third', name: '三塁へ', note: '牽制で刺す' },
  { id: 'pitch', name: '打者と勝負', note: '気にせず投げる' },
];
export const FOE_HOME_SIGNS = {
  go: ['走者のかかとが、浮いた！', '「本塁へ」が効きそうだ'],
  stay: ['走者の重心は、三塁に残っている', '「三塁へ」が効きそうだ'],
};
const THIRD = 2;
const PATTERNS = ['3塁', '2・3塁'];
const clamp = (value, { min = 0, max = 1 }) => Math.min(max, Math.max(min, value));
const isLefty = (pitcher) => formOf(pitcher).throws === 'L';
const sumOf = (member, key) => abilitiesOf(member).reduce((sum, { bonus }) => sum + (bonus?.[key] ?? 0), 0);

// 走者の足と、仕掛ける割合
const stealSkillsOf = (m, name) => abilitiesOf(nineOf(m).find((player) => player.name === name)).filter(({ trigger }) => trigger === 'steal');
const legsOf = (m, name) => runSpeedOf(m, name) + stealSkillsOf(m, name).reduce((sum, { bonus }) => sum + (bonus?.speed ?? 0), 0) - FOE_HOME.average;
export const dashChance = (m, name) => clamp(FOE_HOME.base + legsOf(m, name) * FOE_HOME.legs + (stealSkillsOf(m, name).some(({ bonus }) => bonus?.speed > 0) ? FOE_HOME.eager : 0), FOE_HOME);

export function startFoeHome(m, random = Math.random) {
  if (m.done || m.isGuest || m.half !== 'bottom' || !PATTERNS.includes(m.runners) || m.isSameBatter || m.hasFoeHome || m.foeHomeKey === plateOf(m) || Math.abs(m.score.team - m.score.enemy) > FOE_HOME.gap) return false;
  m.foeHomeKey = plateOf(m);
  const name = getRunnerNames(m)[THIRD];
  if (!name || random() >= dashChance(m, name)) return false;
  Object.assign(m, { hasFoeHome: true, foeHome: { name, seed: Math.floor(random() * 2 ** 31) } });
  return true;
}

// 走者のつもりと、見えている気配。何度見ても変わらない
export function readFoeHome({ seed }) {
  const { next } = createRng(seed);
  const isGoing = next() < FOE_HOME.goes;
  return { isGoing, seen: (next() < FOE_HOME.honest) === isGoing ? 'go' : 'stay', roll: next() };
}

// 割合。home・pitch は走者が生還する割合、caught は三塁へ投げてはさめる割合、picked はおどかしの走者を刺す割合
export function foeHomeRates(m, team, pitcher) {
  const catcher = memberAt(team, '捕');
  const { guard } = FOE_HOME;
  const skill = ((catcher?.defense ?? guard.average) + sumOf(catcher, 'defense') - guard.average) * guard.rate;
  const edge = legsOf(m, m.foeHome.name) * FOE_HOME.speed + (isLefty(pitcher) ? FOE_HOME.lefty : 0) - sumOf(pitcher, 'runGuard') - setupGuard(pitcher) - clamp(skill, { min: -guard.max, max: guard.max });
  const side = isLefty(pitcher) ? 'left' : 'base';
  return {
    home: clamp(FOE_HOME.home.base + edge, FOE_HOME.home), pitch: clamp(FOE_HOME.pitch.base + edge / 2, FOE_HOME.pitch),
    caught: FOE_HOME.caught[side], picked: clamp(FOE_HOME.picked[side] + sumOf(pitcher, 'pickoff'), FOE_HOME.picked), wild: FOE_HOME.wild,
  };
}

// choice の結果。kind は safe（生還）・out（本塁で刺す）・caught（三塁でもどれず、はさむ）・picked（三塁で刺す）・wild（悪送球）・back（走者は三塁へ戻る）
export function playFoeHome(foe, choice, rates) {
  const { isGoing, roll } = readFoeHome(foe);
  const kind = choice === 'third'
    ? (isGoing ? (roll < rates.caught ? 'caught' : 'safe') : roll < rates.picked ? 'picked' : roll < rates.picked + rates.wild ? 'wild' : 'back')
    : isGoing ? (roll < rates[choice] ? 'safe' : 'out') : 'back';
  return { choice, kind };
}
// 途中で閉じたときに、気配のとおりに決める
export const autoFoeHome = (foe, rates) => playFoeHome(foe, readFoeHome(foe).seen === 'go' ? 'home' : 'third', rates);

const LINES = {
  safe: (name) => `${name}が、すきを突いて生還。1点を失った。`, out: (name) => `${name}を、本塁で刺した！`, caught: (name) => `${name}は、三塁と本塁の間に挟まれた！`,
  picked: (name) => `前へ出すぎた${name}を、三塁で刺した！`, wild: () => '三塁への牽制が逸れた！ 1点を失った。', back: (name) => `${name}は、三塁へ戻った。`,
};

// 結果を試合に入れる。hands は { redraw, advance }
export function finishFoeHome(m, { choice, kind }, hands, pitcher, isLeftBatter = false) {
  const { foeHome: foe } = m;
  if (!foe) return null;
  m.foeHome = null;
  if (choice !== 'pitch') m.stamina = { ...m.stamina, team: Math.max(0, m.stamina.team - FOE_HOME.tire) };
  const second = getRunnerNames(m)[1] || null;
  const [outs, runs] = [Number(['out', 'picked'].includes(kind)), Number(['safe', 'wild'].includes(kind))];
  const isPickoff = choice === 'third' && kind !== 'safe';
  if (isPickoff) { // 牽制の場面（pickoff_view.js）で見せる
    keepScene(m, { picked: 'out', back: 'safe' }[kind] ?? kind, { pitcher, base: THIRD, runner: foe.name, runs });
    m.pickoff.isOrdered = true;
  } else if (choice !== 'pitch' || kind !== 'back') m.homeSteal = { isFoe: true, isSafe: kind === 'safe', isBack: kind === 'back', isThird: choice === 'third', name: foe.name, second, isLeftBatter };
  m.logs.push(`${m.inning}：敵の本盗！ ${LINES[kind](foe.name)}${outs ? `（${m.outs + 1}死）` : ''}`);
  if (['picked', 'wild'].includes(kind)) moveRunners(m, THIRD, kind === 'wild' ? 'wild' : 'out');
  else if (outs || runs) { // 二塁の走者は、そのすきに三塁へ進む
    const names = [null, null, second];
    Object.assign(m, { runnerNames: names, runners: formatRunners(names.map(Boolean)) });
    m.outs += outs;
    m.score.enemy += runs;
    if (runs) recordPlay(m, runs, null);
  }
  if (outs || runs) notePlay(m, { isOwnBatting: false, keepsBatter: true, outs, runs, pitcher: pitcher?.name });
  startRecap(m); // ここまでの点は、もう場面で見せた。前の記録を残すと、得点ボードの数字がずれる
  if (kind === 'caught') startRundown(m, { from: THIRD, runner: foe.name });
  else if (kind !== 'back') carryOn(m, hands);
  return { choice, kind };
}
