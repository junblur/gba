import assert from 'node:assert/strict';
import test from 'node:test';
import { ATK_TACTICS, applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { isTacticUsable, placeRunners, playSmallBall } from '../js/small_ball.js';

const IDS = ['bunt', 'squeeze', 'steal', 'hit_and_run', 'safety'];
const PATTERNS = Array.from({ length: 8 }, (_, i) => ['甲', '乙', '丙'].map((name, base) => ((i >> base) & 1 ? name : null)));
const sceneOf = (bases, outs, extra = {}) => ({
  bases, outs, batterName: '打', stats: { meet: 50, speed: 50, lv: 4 }, speedOf: () => 50,
  hitProb: 0.27, hrProb: 0.05, safetyCount: 0, ...extra,
});
const always = (value) => () => value;

test('使える場面: 作戦ごとの走者とアウトの条件', () => {
  const usable = (id, bases, outs) => isTacticUsable(id, { bases, outs });
  assert.equal(usable('bunt', ['甲', null, null], 1), true);
  assert.equal(usable('bunt', ['甲', null, null], 2), false);
  assert.equal(usable('bunt', [null, null, null], 0), false);
  assert.equal(usable('squeeze', [null, null, '丙'], 1), true);
  assert.equal(usable('squeeze', [null, null, '丙'], 2), false);
  assert.equal(usable('squeeze', ['甲', null, null], 0), false);
  for (const id of ['steal', 'hit_and_run']) {
    assert.equal(usable(id, ['甲', null, null], 2), true);
    assert.equal(usable(id, ['甲', '乙', '丙'], 0), false);
    assert.equal(usable(id, [null, null, '丙'], 0), false);
  }
  assert.equal(usable('safety', [null, null, null], 2), true);
  assert.equal(usable('swing', [null, null, null], 2), true);
});

test('送りバント成功: 打者はアウト、走者は1つ進む', () => {
  const play = playSmallBall('bunt', sceneOf(['甲', '乙', null], 0), always(0));
  assert.deepEqual([play.bases, play.outs, play.runs], [[null, '甲', '乙'], 1, 0]);
});

test('スクイズ成功: 1点入り、打者はアウト', () => {
  const play = playSmallBall('squeeze', sceneOf([null, null, '丙'], 1), always(0));
  assert.deepEqual([play.bases, play.outs, play.runs], [[null, null, null], 1, 1]);
});

test('盗塁: 同じ打者で続ける。成功なら1つ進み、失敗なら走者がアウト', () => {
  const safe = playSmallBall('steal', sceneOf(['甲', null, '丙'], 0), always(0));
  assert.deepEqual([safe.bases, safe.outs, safe.keepsBatter], [[null, '甲', '丙'], 0, true]);
  const caught = playSmallBall('steal', sceneOf(['甲', null, null], 0), always(0.999));
  assert.deepEqual([caught.bases, caught.outs, caught.keepsBatter], [[null, null, null], 1, true]);
});

test('どの作戦・走者・アウトでも、人数が合い、アウトは3つまで', () => {
  for (const id of IDS) for (const bases of PATTERNS) for (const outs of [0, 1, 2]) {
    if (!isTacticUsable(id, { bases, outs })) {
      assert.equal(playSmallBall(id, sceneOf(bases, outs)), null);
      continue;
    }
    for (let i = 0; i < 300; i += 1) {
      const play = playSmallBall(id, sceneOf(bases, outs));
      const before = bases.filter(Boolean).length + (play.keepsBatter ? 0 : 1);
      const after = play.bases.filter(Boolean).length + play.outs + play.runs;
      // 3つ目のアウトで回が終わるときは、塁に残った人を数えなくてよい
      if (outs + play.outs < 3) assert.equal(after, before, `${id} ${bases} ${outs} ${play.label}`);
      assert.ok(outs + play.outs <= 3);
      if (outs + play.outs === 3) assert.equal(play.runs, 0);
      assert.equal(new Set(play.bases.filter(Boolean)).size, play.bases.filter(Boolean).length);
    }
  }
});

test('セーフティバント: 三塁手が前にいると、3塁側は決まりにくく、1塁側は決まりやすい', () => {
  const rate = (side) => {
    let hits = 0;
    for (let i = 0; i < 8000; i += 1) hits += playSmallBall('safety', sceneOf([null, null, null], 0, { shift: 'third', side })).outs === 0;
    return hits / 8000;
  };
  assert.ok(rate('first') > rate('third') + 0.12);
});

test('placeRunners: 前の走者から得点し、残りが順番どおりに塁へ並ぶ', () => {
  assert.deepEqual(placeRunners(['甲', null, '丙'], '打', [true, true, false], 1), ['打', '甲', null]);
  assert.deepEqual(placeRunners(['甲', null, null], '打', [true, false, false], 0), ['甲', null, null]);
  assert.deepEqual(placeRunners(['甲', '乙', '丙'], '打', [false, false, false], 4), [null, null, null]);
});

test('試合: 使えない作戦の札は出ず、走者の名前と表示が合ったまま終わる', () => {
  for (let i = 0; i < 200; i += 1) {
    const state = { week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') };
    ensureNineMembers(state);
    const match = createRoyalMatchState(state);
    let guard = 0;
    while (!match.done && guard < 500) {
      guard += 1;
      const on = [1, 2, 3].map((n) => match.runners === '満塁' || match.runners.includes(String(n)));
      if (match.half === 'top') {
        assert.ok(match.tactics.length > 0);
        for (const { id } of match.tactics) assert.ok(isTacticUsable(id, { bases: on.map((x) => (x ? '走' : null)), outs: match.outs }));
      }
      assert.deepEqual((match.runnerNames ?? [null, null, null]).map(Boolean), on);
      const special = match.tactics.find(({ id }) => IDS.includes(id)) ?? match.tactics[0];
      const { batterIndex, half, inningNum } = match;
      applyMatchTactic(state, match, special.id);
      if (match.isSameBatter) assert.deepEqual([match.batterIndex, match.half, match.inningNum], [batterIndex, half, inningNum]);
    }
    assert.ok(match.done);
  }
  assert.ok(IDS.every((id) => ATK_TACTICS.some((tactic) => tactic.id === id)));
});
