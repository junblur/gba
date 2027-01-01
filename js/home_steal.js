// 本盗。三塁の走者が、投手の動きを盗んで本塁へ走る。攻撃の打席の前に、1試合に1回だけ使える。数字はすべてここで調整する。
// 一・三塁のときは、重盗（double_steal.js）を使う
import { abilitiesOf, stealSpeedOf } from './match_abilities.js';
import { carryOn, plateOf } from './pickoff.js';
import { formOf, setupGuard } from './player_forms.js';
import { notePlay, noteSteals } from './player_record.js';
import { enemyPitcherOf, nineOf, rivalTeam } from './rivals.js';
import { formatRunners, getRunnerNames } from './runners.js';
import { recordPlay } from './scoreboard.js';
import { moveEffects } from './unique_moves.js';

export const HOME_STEAL = {
  base: 0.28, speed: 0.008, // 走力50のときの割合と、走力1ごとの増え方
  look: { away: 0.12, calm: 0, stare: -0.12 }, // 投手の様子
  lefty: 0.12, // 左投手は、三塁に背中を向けて構える
  rightBatter: 0.04, // 右打者が、捕手から走者をかくす
  guard: { average: 45, rate: 0.004, max: 0.12 }, // 捕手の守備力。1につき変わる量と、変わる幅。投げずに触れるだけなので、肩は関係ない
  min: 0.05, max: 0.78,
};
const LOOKS = ['away', 'away', 'away', 'calm', 'calm', 'calm', 'calm', 'stare', 'stare', 'stare'];
export const LOOK_LINES = { away: '投手は、三塁の走者を見ていない！', calm: '投手は、ときどき三塁を見ている', stare: '投手が、三塁の走者をにらんでいる' };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const AVERAGE_SPEED = 50;
const PATTERNS = ['3塁', '2・3塁'];
export const canHomeSteal = (m) => !m.done && !m.isGuest && m.half === 'top' && PATTERNS.includes(m.runners) && !m.hasHomeStolen;

// 投手の様子。打席ごとに決まり、何度見ても変わらない
export function lookOfPitcher(m) {
  const seed = [...`${plateOf(m)}/${m.week ?? m.enemyTeam}/${m.score.team}-${m.score.enemy}`].reduce((sum, letter) => (Math.imul(sum, 31) + letter.codePointAt(0)) >>> 0, 7);
  return LOOKS[seed % LOOKS.length];
}

// 相手の捕手の守備力。部隊ごとの守りの力に、捕手の守備の能力（鉄壁守備など）を足す
export function catcherGuardOf(m) {
  const catcher = nineOf(m).find(({ pos }) => pos === '捕');
  return rivalTeam(m.enemyTeam).catching + abilitiesOf(catcher).reduce((sum, { bonus }) => sum + (bonus?.defense ?? 0), 0);
}

// 成功の割合と、その内訳。parts は [言葉, 割合の足し引き] の並びで、確かめる欄に出す
export function homeStealOdds(m, team, isLeftBatter) {
  const name = getRunnerNames(m)[2];
  const runner = team.find((member) => member.name === name);
  const pitcher = enemyPitcherOf(m);
  const guard = catcherGuardOf(m);
  const legs = runner?.speed ?? stealSpeedOf(null); // 分からなければ、ふつうの走力
  const gift = (stealSpeedOf(runner, m.pinch) - legs + moveEffects(m).steal) * HOME_STEAL.speed; // 走者の特殊能力（電光石火・神速・落伍兵など）
  const pitcherGuards = abilitiesOf(pitcher).map(({ name: title, bonus }) => [title, -(bonus?.runGuard ?? 0)]).filter(([, rate]) => rate);
  const giftNames = abilitiesOf(runner).filter(({ trigger }) => trigger === 'steal').map(({ name: title }) => title).join('・') || '走者の勢い';
  const look = lookOfPitcher(m);
  const parts = [
    [`${name}の走力${Math.round(legs)}`, HOME_STEAL.base + (legs - AVERAGE_SPEED) * HOME_STEAL.speed],
    [giftNames, gift],
    ['投手が見ていない', look === 'away' ? HOME_STEAL.look.away : 0], ['投手がにらんでいる', look === 'stare' ? HOME_STEAL.look.stare : 0],
    ['左投手', formOf(pitcher).throws === 'L' ? HOME_STEAL.lefty : 0], ['右打者がかくす', isLeftBatter ? 0 : HOME_STEAL.rightBatter],
    ...pitcherGuards, ['投手の投げ方', -setupGuard(pitcher)],
    [`捕手の守備力${guard}`, clamp((HOME_STEAL.guard.average - guard) * HOME_STEAL.guard.rate, -HOME_STEAL.guard.max, HOME_STEAL.guard.max)],
  ].filter(([, rate], i) => i === 0 || Math.abs(rate) >= 0.005);
  return { rate: clamp(parts.reduce((sum, [, rate]) => sum + rate, 0), HOME_STEAL.min, HOME_STEAL.max), parts, look, name };
}

// 本盗をする。hands は { redraw, advance }
export function orderHomeSteal(m, { team, isLeftBatter = false }, hands, random = Math.random) {
  if (!canHomeSteal(m)) return null;
  const { rate, look, name } = homeStealOdds(m, team, isLeftBatter);
  const isSafe = random() < rate;
  const [, second] = getRunnerNames(m);
  // 2塁の走者は、そのすきに3塁へ進む
  const names = [null, null, second || null];
  Object.assign(m, { hasHomeStolen: true, runnerNames: names, runners: formatRunners(names.map(Boolean)) });
  const [outs, runs] = isSafe ? [0, 1] : [1, 0];
  m.outs += outs;
  m.score.team += runs;
  if (runs) recordPlay(m, runs, null);
  notePlay(m, { isOwnBatting: true, keepsBatter: true, outs, runs });
  noteSteals(m, [isSafe && name]);
  m.homeSteal = { isSafe, look, name, second: second || null, isLeftBatter };
  m.logs.push(`${m.inning}：本盗！ ${isSafe ? `${name}が投手のすきを突いて生還！ 1点！` : `${name}は本塁で刺された。（${m.outs}死）`}${second && m.outs < 3 ? ` ${second}は3塁へ。` : ''}`);
  carryOn(m, hands);
  return m.homeSteal;
}
