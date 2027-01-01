// 重盗（一・三塁）。1塁の走者が2塁へ走り、捕手の送球を誘って、3塁の走者が本塁を突く。攻撃の打席の前に使う。数字はすべてここで調整する。
// 一・二塁の重盗は、札の「奪塁」（small_ball.js）が、2人を同時に走らせる
import { abilitiesOf, isCutOff, stealSpeedOf } from './match_abilities.js';
import { setupGuard } from './player_forms.js';
import { carryOn } from './pickoff.js';
import { notePlay, noteSteals } from './player_record.js';
import { enemyPitcherOf } from './rivals.js';
import { formatRunners, getRunnerNames } from './runners.js';
import { recordPlay } from './scoreboard.js';
import { coverOf } from './steal_play.js';
import { moveEffects } from './unique_moves.js';

export const DOUBLE = {
  hold: 0.3, cut: 0.38, // 捕手が投げない・内野手が前で捕って本塁へ返す割合。残りは、2塁で1塁の走者と勝負する
  second: { base: 0.6, speed: 0.007, guard: 1, min: 0.2, max: 0.9 }, // 1塁の走者が、2塁で助かる割合
  home: { base: 0.42, speed: 0.008, guard: 0.5, min: 0.15, max: 0.8 }, // 返球と競って、3塁の走者が返れる割合
  twin: 0.15, // 2塁で刺したあと、本塁でも刺される割合
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const rateOf = ({ base, speed, guard, min, max }, legs, block) => clamp(base + (legs - 50) * speed - block * guard, min, max);

export const canDouble = (m) => !m.done && !m.isGuest && m.half === 'top' && m.runners === '1・3塁';

export function doubleRates(m, team) {
  const [first, , third] = getRunnerNames(m).map((name) => stealSpeedOf(team.find((member) => member.name === name), m.pinch) + moveEffects(m).steal);
  const guard = abilitiesOf(enemyPitcherOf(m)).reduce((sum, { bonus }) => sum + (bonus?.runGuard ?? 0), setupGuard(enemyPitcherOf(m)));
  const [firstGuard, , thirdGuard] = getRunnerNames(m).map((name) => (isCutOff(team.find((member) => member.name === name)) ? 0 : guard));
  return { second: rateOf(DOUBLE.second, first, firstGuard), home: rateOf(DOUBLE.home, third, thirdGuard) };
}

// 1点入る見こみと、走者を失う見こみ。2死なら、2塁で刺された時点で点は入らない
export function doubleOdds(m, team) {
  const { second, home } = doubleRates(m, team);
  const race = 1 - DOUBLE.hold - DOUBLE.cut;
  const tagged = race * (1 - second);
  return { run: race * second + DOUBLE.cut * home + (m.outs < 2 ? tagged * (1 - DOUBLE.twin) : 0), out: tagged + DOUBLE.cut * (1 - home) };
}

// kind は 'hold'（捕手が投げない。二・三塁になる）・'race'（2塁で勝負）・'cut'（本塁で勝負）。isSecondSafe・isHomeSafe は、それぞれの走者が助かったか（null は、勝負にならなかった）
function rollDouble({ second, home }, outs, random) {
  const roll = random();
  if (roll < DOUBLE.hold) return { kind: 'hold', isSecondSafe: true, isHomeSafe: null };
  if (roll < DOUBLE.hold + DOUBLE.cut) return { kind: 'cut', isSecondSafe: true, isHomeSafe: random() < home };
  if (random() < second) return { kind: 'race', isSecondSafe: true, isHomeSafe: true };
  return { kind: 'race', isSecondSafe: false, isHomeSafe: outs >= 2 ? null : random() >= DOUBLE.twin };
}

const LINES = {
  hold: ([first]) => `捕手は、3塁の走者が気になって投げられない！ ${first}が2塁へ！`,
  cut: ([, third], { isHomeSafe }) => `内野手が前で捕って本塁へ返す！ ${third}は、${isHomeSafe ? '返球より早く生還！' : '本塁で刺された。'}`,
  race: ([first, third], { isSecondSafe, isHomeSafe }) => (isSecondSafe ? `${first}が2塁を奪い、その間に${third}が生還！`
    : `${first}は2塁で刺された。${isHomeSafe ? `その間に、${third}が生還！` : isHomeSafe === null ? '' : `${third}も本塁で刺された……。`}`),
};

// 重盗をする。hands は { redraw, advance }
export function orderDouble(m, { team, isLeftBatter = false }, hands, random = Math.random) {
  if (!canDouble(m)) return null;
  const [first, , third] = getRunnerNames(m);
  const end = rollDouble(doubleRates(m, team), m.outs, random);
  const { kind, isSecondSafe, isHomeSafe } = end;
  const outs = Number(!isSecondSafe) + Number(isHomeSafe === false);
  const runs = Number(isHomeSafe === true);
  const names = [null, isSecondSafe ? first : null, kind === 'hold' ? third : null];
  m.outs += outs;
  m.score.team += runs;
  Object.assign(m, { runnerNames: names, runners: formatRunners(names.map(Boolean)) });
  if (runs) recordPlay(m, runs, null);
  notePlay(m, { isOwnBatting: true, keepsBatter: true, outs, runs });
  noteSteals(m, [isSecondSafe && first, isHomeSafe && third]);
  m.double = { ...end, first, third, cover: coverOf(0, isLeftBatter) };
  m.logs.push(`${m.inning}：重盗！ ${LINES[kind]([first, third], end)}${runs ? '1点！' : ''}${outs ? `（${m.outs}死）` : ''}`);
  carryOn(m, hands);
  return m.double;
}
