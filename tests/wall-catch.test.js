import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { playHit } from '../js/hit_play.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { cuesOf } from '../js/match_cues.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep, ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { catchRate, playWall, rollWall, WALL, WALL_LABEL, WALL_SAC } from '../js/wall_catch.js';
import { composeWall, wallMs } from '../js/wall_view.js';

const NINE = ['捕', '一', '二', '三', '遊', '投'].map((pos) => ({ name: pos, pos })).concat(['左翼', '中堅', '右翼'].map((name) => ({ name, id: name, pos: '外', defense: 50 })));
const dice = (...rolls) => () => rolls.shift() ?? 0.99;

test('守備の良い外野手ほど、本塁打をもぎ取りやすい', () => {
  assert.equal(catchRate({ defense: 50 }), WALL.catch);
  assert.ok(catchRate({ defense: 90 }) > WALL.catch && catchRate({ defense: 0 }) === WALL.min && catchRate({ defense: 999 }) === WALL.max);
  assert.deepEqual(rollWall(NINE, {}, dice(0, 0)), { at: '左', name: '左翼', id: '左翼', result: 'catch' });
  assert.equal(rollWall(NINE, {}, dice(0.5, WALL.catch + 0.01)).result, 'miss');
  assert.equal(rollWall(NINE, {}, dice(0.5, 0.9)), null);
  assert.equal(rollWall(NINE, { shift: 'five' }, dice(0.9, 0)).at, '右');
});

test('捕れば凡退。3塁の走者は、2死でなければ返る。届かなければ本塁打のまま', () => {
  const hit = (bases, outs, ...rolls) => playHit({ outs, inningNum: 3, score: { team: 0, enemy: 0 } }, { bases, names: ['甲', '乙', '丙'], odds: { double: 0, score: 0 }, homerRate: 1, fielders: NINE, batterName: '打', ids: [] }, dice(0, ...rolls));
  const out = hit([true, false, false], 1, 0, 0);
  assert.deepEqual([out.kind, out.label, out.runs, out.outs, out.runners], ['out', WALL_LABEL, 0, 1, '1塁']);
  const sac = hit([true, false, true], 1, 0, 0);
  assert.deepEqual([sac.label, sac.runs, sac.runners, sac.names], [WALL_SAC, 1, '1塁', ['甲', '乙', null]]);
  assert.equal(hit([false, false, true], 2, 0, 0).runs, 0);
  const homer = hit([true, false, false], 1, 0, 0.1);
  assert.deepEqual([homer.kind, homer.runs, homer.wall.result], ['homerun', 2, 'miss']);
  assert.deepEqual(playWall([true, true, true], ['甲', '乙', '丙'], 0).bases, [true, true, false]);
  assert.deepEqual(playWall([true, false, false], ['甲', null, null], 1, 1).bases, [false, true, false]); // 号令
  assert.deepEqual(playWall([true, false, false], ['甲', null, null], 2, 1).bases, [true, false, false]);
});

test('本当の打席でも起き、映像と音が最後までつながる', () => {
  const seen = new Set();
  const strong = createHeroAndTeam('前田', '遊').map((one) => (one.power ? { ...one, power: 99, meet: 99 } : one)); // 本塁打をたくさん出す
  for (let i = 0; i < 9000 && seen.size < 3; i++) {
    const state = ensureNineMembers({ week: 16, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: structuredClone(strong) });
    const m = createRoyalMatchState(state, null, createStoryPrep(state));
    state.royalMatch = m;
    Object.assign(m, { half: 'top', inningNum: 3, outs: 0, done: false, needsIntervention: true, runners: '3塁', runnerNames: [null, null, '平田'], tactics: [], isSameBatter: false });
    const before = m.score.team;
    applyMatchTactic(state, m, 'swing');
    const play = m.instructedPlay;
    if (!play?.wall || play.wall.isFoul) continue; // 塀ぎわの邪飛は、out-play.test.js
    seen.add(play.wall.result);
    if (play.wall.result === 'catch') assert.deepEqual([play.kind, play.label, play.runs, m.score.team >= before + 1], ['out', WALL_SAC, 1, true]);
    const line = createPlayTimeline(play);
    assert.ok(line.poseAt(line.clashAtMs + 100).wall && line.poseAt(line.clashEndMs + 1).field);
    assert.ok(line.clashEndMs < line.resultMs && line.resultMs < line.durationMs);
    for (const { atMs } of cuesOf(play, line)) assert.ok(atMs < line.durationMs + 400);
    if (seen.size === 2) return;
  }
  assert.fail([...seen].join());
});

test('大写しは、どの球場・手でも描ける', () => {
  for (const { enemyTeam } of ROYAL_MATCH_SCHEDULE) for (const at of ['左', '中', '右']) for (const isLeft of [true, false]) for (const result of ['catch', 'miss']) for (let ms = 0; ms < wallMs({ result }); ms += 530) {
    assert.equal(composeWall({ result, at, look: isLeft ? 'gaspar' : null, isLeft, enemyTeam }, ms, 230).data.length, 230 * 200 * 4);
  }
});
