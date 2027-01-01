// 敵の重盗（一・三塁）。1塁の走者が走り、守る側が、二塁へ投げるか・途中で切って本塁へ返すか・投げないかを選ぶ。
// 3塁の走者は、本塁を突くときと、塁に残るときがある。気配を見て読む。数字はすべてここで調整する
import { DOUBLE, rateOf } from './double_steal.js';
import { memberAt } from './fielding_skill.js';
import { carryOn, plateOf } from './pickoff.js';
import { notePlay } from './player_record.js';
import { startRecap } from './recap.js';
import { runSpeedOf, stealGuard } from './rival_staff.js';
import { createRng } from './rng.js';
import { rivalTeam } from './rivals.js';
import { formatRunners, getRunnerNames } from './runners.js';
import { recordPlay } from './scoreboard.js';
import { coverOf } from './steal_play.js';

export const FOE = {
  base: 0.22, legs: 1.2, // 1打席ごとに仕掛ける割合。足の速い部隊（rivals.js の legs）ほど多い
  gap: 4, // これより点差が開いたら、仕掛けない
  goes: 0.65, // 3塁の走者が、本塁を突くつもりの割合
  honest: 0.78, // 見えている気配が、本当の割合
  second: { ...DOUBLE.second, base: 0.45 }, home: { ...DOUBLE.home, base: 0.22 }, // 走者が助かる割合。読みが当たれば止められるよう、自軍の重盗（double_steal.js）より低い
};
export const FOE_CHOICES = [
  { id: 'second', name: '二塁へ', note: '走った走者を刺す' },
  { id: 'cut', name: '本塁へ', note: '途中で捕って返す' },
  { id: 'hold', name: '投げない', note: '二・三塁になる' },
];
export const FOE_SIGNS = {
  go: ['三塁の走者が、体を傾けた！', '「本塁へ」が効きそうだ'],
  stay: ['三塁の走者は、塁を離れない', '「二塁へ」が効きそうだ'],
};

export function startFoeDouble(m, isLeftBatter, random = Math.random) {
  if (m.done || m.isGuest || m.half !== 'bottom' || m.runners !== '1・3塁' || m.isSameBatter || m.foeDoubleKey === plateOf(m) || Math.abs(m.score.team - m.score.enemy) > FOE.gap) return false;
  m.foeDoubleKey = plateOf(m);
  if (random() >= FOE.base + (rivalTeam(m.enemyTeam).legs ?? 0) * FOE.legs) return false;
  const [first, , third] = getRunnerNames(m);
  m.foeDouble = { first, third, cover: coverOf(0, isLeftBatter), seed: Math.floor(random() * 2 ** 31) };
  return true;
}

// 3塁の走者のつもりと、見えている気配。何度見ても変わらない
export function readFoe({ seed }) {
  const { next } = createRng(seed);
  const isGoing = next() < FOE.goes;
  return { isGoing, seen: (next() < FOE.honest) === isGoing ? 'go' : 'stay', rolls: [next(), next()] };
}

export const foeRates = (m, team) => {
  const guard = stealGuard(memberAt(team, '捕'));
  return { second: rateOf(FOE.second, runSpeedOf(m, m.foeDouble.first), guard), home: rateOf(FOE.home, runSpeedOf(m, m.foeDouble.third), guard) };
};

// choice の結果。形は double_steal.js と同じ。isHomeSafe が null なら、3塁の走者は本塁へ走っていない
export function playFoe(foe, choice, { second, home }, outs) {
  const { isGoing, rolls } = readFoe(foe);
  if (choice === 'hold') return { kind: 'hold', isSecondSafe: true, isHomeSafe: null };
  if (choice === 'cut') return { kind: 'cut', isSecondSafe: true, isHomeSafe: isGoing ? rolls[0] < home : null };
  const isSecondSafe = rolls[0] < second;
  if (!isGoing) return { kind: 'race', isSecondSafe, isHomeSafe: null };
  return { kind: 'race', isSecondSafe, isHomeSafe: isSecondSafe ? true : outs >= 2 ? null : rolls[1] >= DOUBLE.twin };
}

// 途中で閉じたときに、気配のとおりに決める
export const autoFoe = (m, team) => playFoe(m.foeDouble, readFoe(m.foeDouble).seen === 'go' ? 'cut' : 'second', foeRates(m, team), m.outs);

export function foeLine({ first, third }, { kind, isSecondSafe, isHomeSafe }) {
  if (kind === 'hold') return `投げずに、本塁を守った。${first}は二塁へ。`;
  if (kind === 'cut') return isHomeSafe === null ? `三塁の${third}は動かない。${first}は二塁へ。` : isHomeSafe ? `${third}の足が早い！ 本塁へ生還。` : `${third}を、本塁で刺した！`;
  if (isSecondSafe) return isHomeSafe ? `${first}は二塁へ、${third}は本塁へ。` : `${first}の足が早い！ 二塁へ。`;
  return isHomeSafe === null ? `${first}を、二塁で刺した！` : isHomeSafe ? `${first}は刺したが、${third}が生還。` : `${first}も${third}も、2人とも刺した！`;
}

// 結果を試合に入れる。hands は { redraw, advance }
export function finishFoeDouble(m, end, hands, pitcherName) {
  const { foeDouble: foe } = m;
  if (!foe) return null;
  m.foeDouble = null;
  const { isSecondSafe, isHomeSafe } = end;
  const [outs, runs] = [Number(!isSecondSafe) + Number(isHomeSafe === false), Number(isHomeSafe === true)];
  m.outs += outs;
  m.score.enemy += runs;
  const names = [null, isSecondSafe ? foe.first : null, isHomeSafe === null ? foe.third : null];
  Object.assign(m, { runnerNames: names, runners: formatRunners(names.map(Boolean)) });
  if (runs) recordPlay(m, runs, null);
  notePlay(m, { isOwnBatting: false, keepsBatter: true, outs, runs, pitcher: pitcherName });
  m.logs.push(`${m.inning}：敵の重盗！ ${foeLine(foe, end)}${outs ? `（${m.outs}死）` : ''}`);
  startRecap(m); // ここまでの点は、もう場面で見せた。前の記録を残すと、得点ボードの数字がずれる
  carryOn(m, hands);
  return end;
}
