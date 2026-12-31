import assert from 'node:assert/strict';
import test from 'node:test';
import { composeDouble, doubleMs } from '../js/dp_view.js';
import { withHands } from '../js/fielder_hands.js';
import { planField } from '../js/fielding.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { cuesOf } from '../js/match_cues.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { nineOf } from '../js/rivals.js';
import { BROKEN_LABEL, resolveOut } from '../js/shift.js';

const playOf = (label, roll) => ({
  kind: 'out', label, runs: 0, isOwnBatting: true, batterName: '打', pitches: [],
  field: { shift: 'normal', tendency: 'normal', trajectory: 2, before: [true, false, false], after: [label === BROKEN_LABEL, false, false], outsBefore: 0, outs: label === BROKEN_LABEL ? 1 : 2, outAt: 0, isLeft: false, roll, forced: '走' },
});
const ROLLS = Array.from({ length: 60 }, (_, i) => [(i * 0.37) % 1, (i * 0.61) % 1, (i * 0.83) % 1]);

test('併殺崩レは、走者が1塁だけの凡退の一部。塁の埋まり方は凡退と同じ', () => {
  const odds = { dp: 0, sac: 0, broken: 1 };
  assert.deepEqual(resolveOut([true, false, false], 1, odds), { bases: [true, false, false], outs: 1, runs: 0, label: BROKEN_LABEL });
  assert.equal(resolveOut([true, true, false], 1, odds).label, '');
  assert.equal(resolveOut([true, false, false], 2, odds).label, '');
});

test('二塁に入る人と一塁で受ける人が決まり、捕った人とは別の人になる', () => {
  const seen = new Set();
  for (const label of ['併殺打', BROKEN_LABEL]) for (const roll of ROLLS) {
    const { pivot, marks, resultMs, clashMs } = planField(playOf(label, roll));
    assert.ok(pivot && pivot.at !== pivot.first && clashMs === pivot.startMs && clashMs < resultMs, `${label} ${roll}`);
    assert.deepEqual(marks.map(({ isOut }) => isOut), label === BROKEN_LABEL ? [true, false] : [true, true]);
    seen.add(`${pivot.from}-${pivot.at}-${pivot.first}`);
  }
  assert.ok(seen.has('遊-二-一') && seen.has('二-遊-一'), [...seen].join());
});

test('大写しのあとは、もう見せた送球をくり返さず、結果まで進む', () => {
  for (const label of ['併殺打', BROKEN_LABEL]) for (const roll of ROLLS.slice(0, 20)) {
    const line = createPlayTimeline(withHands(playOf(label, roll), [], () => ({ look: null, rivalFace: 0 })));
    assert.ok(line.poseAt(line.clashAtMs + 50).double && line.poseAt(line.clashEndMs + 5).field);
    assert.ok(line.clashEndMs <= line.resultMs && line.resultMs - line.clashEndMs < 1200 && line.resultMs < line.durationMs, `${line.clashEndMs} ${line.resultMs} ${line.durationMs}`);
    for (const { atMs } of cuesOf({ ...playOf(label, roll), cast: {} }, line)) assert.ok(atMs < line.durationMs + 400);
  }
  assert.equal(createPlayTimeline(playOf('併殺打', ROLLS[0])).clashAtMs, null, '出る人が分からなければ、上から見た映像だけ');
});

test('本当の打席: 併殺崩レのあとは、打者が1塁の走者になる', () => {
  for (let i = 0; i < 3000; i++) {
    const state = ensureNineMembers({ week: 40, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
    const m = createRoyalMatchState(state, null, createStoryPrep(state));
    state.royalMatch = m;
    Object.assign(m, { half: 'top', inningNum: 8, outs: 0, done: false, needsIntervention: true, runners: '1塁', runnerNames: ['走者', null, null], tactics: [], isSameBatter: false, loose: null, enemyPlan: null });
    const logs = m.logs.length;
    applyMatchTactic(state, m, 'auto_atk');
    const play = m.instructedPlay;
    if (play?.label !== BROKEN_LABEL) continue;
    assert.deepEqual([play.field.after, play.field.forced], [[true, false, false], '走者']);
    assert.ok(!m.runnerNames.includes('走者'), m.logs.slice(logs).join());
    assert.ok(nineOf(m).length > 0);
    return;
  }
  assert.fail('起きなかった');
});

test('大写しは、どの球場・組み合わせでも描ける', () => {
  const cast = Object.fromEntries(['投', '捕', '一', '二', '三', '遊', 'runner', 'batter'].map((at, i) => [at, i % 2 ? { look: 'hirata' } : { look: null, rivalFace: 0 }]));
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const [from, at, first] of [['遊', '二', '一'], ['二', '遊', '一'], ['一', '遊', '投'], ['遊', '遊', '一']]) for (const isBroken of [true, false]) for (let ms = 0; ms < doubleMs(isBroken); ms += 430) {
    assert.equal(composeDouble({ from, at, first, cast, lefties: isBroken ? [at, first] : [], isBroken, enemyTeam }, ms, 230).data.length, 230 * 200 * 4);
  }
});
