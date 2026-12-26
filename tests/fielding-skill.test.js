import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { fieldPose, planField } from '../js/fielding.js';
import { errorRate, fieldingSkill, rollError } from '../js/fielding_skill.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createMatchPrep } from '../js/lineup.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { SHIFTS } from '../js/shift.js';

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
      applyMatchTactic(state, match, match.tactics[guard % match.tactics.length].id);
      if (match.instructedPlay?.kind === 'error') errors.push({ play: match.instructedPlay, isDefending, log: match.logs.slice(logCount).join('／') });
    }
  }
  return errors;
}

test('失策では、だれのせいかが出て、アウトは増えず、走者は1つずつ進む。映像も合う', () => {
  const errors = collectErrors(150);
  assert.ok(errors.length > 20);
  for (const { play, isDefending, log } of errors) {
    const { before, after, outs, errorAt } = play.field;
    assert.ok(isDefending && !play.isOwnBatting);
    assert.match(log, /の打球を.+が失策！/);
    assert.equal(outs, 0);
    assert.deepEqual(after.map(Boolean), [true, before[0], before[1]]);
    assert.equal(play.runs, before[2] ? 1 : 0);
    const plan = planField(play);
    assert.equal(plan.marks.filter(({ isOut }) => isOut).length, 0);
    assert.ok(plan.fielders[errorAt].length > 1);
    for (let ms = 0; ms <= plan.endMs; ms += 50) {
      const { ball, runners } = fieldPose(plan, ms);
      assert.ok(ball.at.every(Number.isFinite) && runners.every(({ at }) => at.every(Number.isFinite)));
    }
  }
});
