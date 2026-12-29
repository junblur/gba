import assert from 'node:assert/strict';
import test from 'node:test';
import { composeDuel } from '../js/duel_view.js';
import { ALL_BREAKING_BALLS, createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { showPitchTag } from '../js/pitch_call.js';
import { bendAt, bendOf, extraFlightMs, PITCH_TYPES, rivalPitches, stuffBonus, throwPitch } from '../js/pitch_types.js';
import { applyMatchTactic, createRoyalMatchState, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { TEAM_NAMES } from '../js/team_colors.js';

test('覚えられる変化球と、相手の投手の変化球には、全部曲がり方がある', () => {
  assert.deepEqual(ALL_BREAKING_BALLS.map(({ name }) => name).sort(), Object.keys(PITCH_TYPES).filter((id) => !PITCH_TYPES[id].isSpecial).sort());
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) {
    for (const { name } of rivalPitches(enemyTeam).breakingBalls) assert.ok(PITCH_TYPES[name], `${enemyTeam} ${name}`);
  }
  assert.equal(new Set(ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => rivalPitches(enemyTeam))).size, ROYAL_MATCH_SCHEDULE.length);
});

test('投げる球: 持っている球種だけを投げ、変化球は直球より遅い。緩急重視で変化球が増え、疲れると遅くなる', () => {
  const pitcher = { speedKmh: 140, breakingBalls: [{ name: 'カーブ', lv: 3 }] };
  const roll = (options) => Array.from({ length: 4000 }, () => throwPitch(pitcher, options));
  const usual = roll({});
  assert.deepEqual(new Set(usual.map(({ type }) => type)), new Set([null, 'カーブ']));
  const average = (list) => list.reduce((sum, { kmh }) => sum + kmh, 0) / list.length;
  assert.ok(average(usual.filter(({ type }) => type)) < average(usual.filter(({ type }) => !type)) - 20);
  const share = (list) => list.filter(({ type }) => type).length / list.length;
  assert.ok(share(roll({ tacticId: 'changeup' })) > share(usual) + 0.1);
  assert.ok(average(roll({ freshness: 0.5 })) < average(usual) - 2);
  assert.ok(throwPitch({}).kmh < 125);
});

test('曲がり: 手を離れる所と着く所は直球と同じで、途中だけずれる。レベルが高いほど大きい', () => {
  for (const type of Object.keys(PITCH_TYPES)) {
    const [low, high] = [bendOf({ type, lv: 1 }), bendOf({ type, lv: 7 })];
    for (const q of [0, 1]) assert.ok(Math.hypot(bendAt(high, q).x, bendAt(high, q).y) < 1e-9, type);
    const size = (bend) => Math.hypot(bendAt(bend, 0.6).x, bendAt(bend, 0.6).y);
    assert.ok(size(high) > size(low) && size(low) > 2, type);
  }
  assert.equal(bendOf({ type: null }), null);
});

test('遅い球は届くまでが長く、速い球は短い', () => {
  assert.ok(extraFlightMs(105) > 100 && extraFlightMs(155) < 0);
  assert.equal(extraFlightMs(undefined), 0);
  const at = (kmh) => createPlayTimeline({ kind: 'strikeout', isOwnBatting: true, runs: 0, pitches: [], lastPitch: { type: null, kmh } }).contactMs;
  assert.ok(at(105) > at(155) + 150);
});

test('どの球種でも、時刻が進めば球も進み、絵を描ける', () => {
  for (const type of [null, ...Object.keys(PITCH_TYPES)]) {
    const pitch = { type, lv: 5, kmh: 112 };
    const play = { kind: 'strikeout', isOwnBatting: true, runs: 0, pitches: [{ call: 'ball', balls: 1, strikes: 0, spot: 1, ...pitch }], lastPitch: pitch };
    const timeline = createPlayTimeline(play);
    let last = 0;
    for (let ms = 0; ms <= timeline.durationMs; ms += 40) {
      const pose = timeline.poseAt(ms);
      if (pose.ball?.from === 'pitcher') { assert.ok(pose.ball.q >= last); last = pose.ball.q; } else last = 0;
      composeDuel(pose, 290, TEAM_NAMES[0]);
    }
  }
});

test('球速と変化球を上げるほど、三振が増えて打たれにくい', () => {
  const start = stuffBonus({ speedKmh: 132, breakingBalls: [{ name: 'カーブ', lv: 1 }] });
  assert.deepEqual([start.strikeout, Math.abs(start.hit)], [0, 0]);
  const strong = stuffBonus({ speedKmh: 150, breakingBalls: [{ name: 'カーブ', lv: 5 }, { name: 'フォーク', lv: 4 }] });
  assert.ok(strong.strikeout > 0.05 && strong.hit < -0.02);
  assert.deepEqual(stuffBonus({}), { strikeout: 0, hit: 0 });
});

test('疲れると、球速と変化球の効き目が落ち、三振が減って安打が増える', () => {
  const ace = { speedKmh: 150, breakingBalls: [{ name: 'カーブ', lv: 5 }, { name: 'フォーク', lv: 4 }] };
  const [fresh, tired, spent] = [1, 0.75, 0.5].map((freshness) => stuffBonus(ace, freshness));
  assert.ok(fresh.strikeout > tired.strikeout && tired.strikeout > spent.strikeout);
  assert.ok(fresh.hit < tired.hit && tired.hit < spent.hit);
  assert.deepEqual(stuffBonus(ace), fresh);
});

test('試合の1球ごとに、球種と速さが付く', () => {
  const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') });
  const match = createRoyalMatchState(state);
  state.royalMatch = match;
  for (let i = 0; i < 40 && !match.done; i += 1) {
    applyMatchTactic(state, match, match.tactics[0]?.id ?? 'auto_atk');
    const play = match.instructedPlay;
    if (play) for (const pitch of [...play.pitches, play.lastPitch]) assert.ok(pitch.kmh > 80 && pitch.kmh < 170);
  }
  assert.doesNotThrow(() => showPitchTag({ querySelector: () => null }, { kmh: 130 }));
});
