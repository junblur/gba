import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { fieldPose, planField } from '../js/fielding.js';
import { advanceOnError, ERROR_KINDS, errorRate, fieldingSkill, rivalNine, rollError } from '../js/fielding_skill.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createMatchPrep } from '../js/lineup.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { crowdOf } from '../js/match_cues.js';
import { describeEffect } from '../js/match_effects.js';
import { addRecap, startRecap } from '../js/recap.js';
import { rivalTeam } from '../js/rivals.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { SHIFTS } from '../js/shift.js';
import { turningPointOf } from '../js/turning_point.js';

const nine = (stats) => ['投', '捕', '一', '二', '三', '遊', '外', '外', '外'].map((pos, i) => ({ name: `兵${i}`, pos, ...stats }));

test('守備が高いほど、相手の安打が減る', () => {
  const [low, high] = [20, 80].map((defense) => fieldingSkill(nine({ defense })).hit);
  assert.ok(high < low - 0.05);
});

test('外野の肩は走者の生還を、内野と捕手の肩は併殺を変える', () => {
  const withArm = (isTarget, arm) => fieldingSkill(nine({ arm: 47 }).map((member) => (isTarget(member) ? { ...member, arm } : member)));
  const isOutfielder = ({ pos }) => pos === '外';
  const [outLow, outHigh] = [20, 80].map((arm) => withArm(isOutfielder, arm));
  const [inLow, inHigh] = [20, 80].map((arm) => withArm(({ pos }) => pos !== '外' && pos !== '投', arm));
  assert.ok(outHigh.score < outLow.score && outHigh.sac < outLow.sac);
  assert.equal(outHigh.dp, outLow.dp);
  assert.ok(inHigh.dp > inLow.dp);
  assert.equal(inHigh.score, inLow.score);
});

test('捕球が高いほど失策が減り、投手の能力は守りに数えない', () => {
  assert.ok(errorRate({ errorAvoid: 80 }) < errorRate({ errorAvoid: 50 }) && errorRate({ errorAvoid: 50 }) < errorRate({ errorAvoid: 20 }));
  const team = nine({ defense: 50, arm: 50, errorAvoid: 50 });
  assert.deepEqual(fieldingSkill(team.map((member) => (member.pos === '投' ? { ...member, defense: 1, arm: 1 } : member))), fieldingSkill(team));
  for (let i = 0; i < 100; i += 1) assert.notEqual(rollError(team, () => (i / 100) * 0.02)?.at, '投');
  assert.equal(rollError(team, () => 0.99), null);
});

function collectErrors(games) {
  const errors = [];
  const shifts = Object.keys(SHIFTS);
  for (let i = 0; i < games; i += 1) {
    const state = ensureBench(ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') }));
    state.team = state.team.map((member) => ({ ...member, errorAvoid: 1 }));
    const match = createRoyalMatchState(state, null, createMatchPrep(state));
    state.royalMatch = match;
    for (let guard = 0; !match.done && guard < 200; guard += 1) {
      match.ownShift = shifts[(i + guard) % shifts.length];
      const isDefending = match.half === 'bottom';
      const logCount = match.logs.length;
      match.instructedPlay = null; // 敵の重盗（foe_double.js）を先に決めたときは、打席は進まない
      applyMatchTactic(state, match, match.tactics[guard % match.tactics.length].id);
      if (match.instructedPlay?.kind === 'error') errors.push({ play: match.instructedPlay, isDefending, log: match.logs.slice(logCount).join('／') });
    }
  }
  return errors;
}

test('失策は両軍に起き、だれが何をしたかが出て、種類どおりに進む。映像も合う', () => {
  const errors = collectErrors(150);
  for (const isDefending of [true, false]) assert.ok(errors.filter((error) => error.isDefending === isDefending).length > 20);
  for (const kind of Object.keys(ERROR_KINDS)) assert.ok(errors.some(({ play }) => play.error.kind === kind), kind);
  for (const { play, isDefending, log } of errors) {
    const { before, after, outs, errorAt } = play.field;
    const { word, gloss, bases } = ERROR_KINDS[play.error.kind];
    assert.equal(isDefending, !play.isOwnBatting);
    assert.ok(log.includes(`${play.error.name}が${word}（${gloss}）！`), log);
    assert.equal(outs, 0);
    const moved = advanceOnError(before, play.error.kind);
    assert.deepEqual(after.map(Boolean), moved.bases);
    assert.equal(play.runs, moved.runs);
    const plan = planField(play);
    assert.equal(plan.marks.filter(({ isOut }) => isOut).length, 0);
    assert.equal(plan.marks.filter(({ isMiss }) => isMiss).length, 1);
    assert.equal(plan.runners.at(-1).to, bases);
    assert.ok(play.error.kind === 'tunnel' || plan.fielders[errorAt].length > 1);
    for (let ms = 0; ms <= plan.endMs; ms += 50) {
      const { ball, runners } = fieldPose(plan, ms);
      assert.ok(ball.at.every(Number.isFinite) && runners.every(({ at }) => at.every(Number.isFinite)));
    }
  }
});

test('失策の進み方は、悪送球だけ2つずつになる', () => {
  assert.deepEqual(advanceOnError([true, true, true], 'tunnel'), { runs: 1, bases: [true, true, true] });
  assert.deepEqual(advanceOnError([true, true, true], 'wild'), { runs: 2, bases: [false, true, true] });
  assert.deepEqual(advanceOnError([null, null, null], 'drop'), { runs: 0, bases: [true, false, false] });
});

test('後の相手ほど失策が少なく、「転がせ」では内野の失策だけが、多く起きる', () => {
  const rates = ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => errorRate(rivalNine(rivalTeam(enemyTeam))[0]));
  assert.deepEqual(rates, [...rates].sort((a, b) => b - a));
  const team = rivalNine(rivalTeam('第二遊撃隊'));
  const countOf = (options) => Array.from({ length: 20000 }, () => rollError(team, Math.random, options)).filter(Boolean);
  const grounders = countOf({ isGrounder: true });
  assert.ok(grounders.length > countOf({}).length * 1.2);
  assert.ok(grounders.every(({ kind }) => kind !== 'drop'));
});

test('失策の紙・得点ボード・観客の声・筆文字', () => {
  const play = { kind: 'error', label: '誤射', error: { name: '小暮', at: '二', kind: 'wild' }, runs: 1, isGood: true, isOwnBatting: true, inningNum: 8, leadBefore: 0, batterName: '前田' };
  const effect = describeEffect({ ...play, inningNum: 3 });
  assert.deepEqual([effect.title, effect.gloss, effect.detail, effect.tone], ['誤射', '悪送球', '小暮　1点', 'good']);
  assert.equal(describeEffect({ ...play, inningNum: 3, isOwnBatting: false }).tone, 'bad');
  assert.equal(turningPointOf(play), null); // 相手の失策を「決勝打」とは呼ばない
  assert.equal(crowdOf({ ...play, runs: 0 })[0], 'cheer');
  assert.equal(crowdOf({ ...play, runs: 0, isOwnBatting: false })[0], 'groan');
  const match = { half: 'top', inningNum: 3, outs: 1, logs: [] };
  startRecap(match);
  addRecap(match, play, [false, true, false]);
  assert.equal(match.recap.plays[0].label, '不覚');
});
