import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { isLearnable } from '../js/ability_awards.js';
import { bendRunning, momentsOf, noteTurn, throwHome, tryPickoff } from '../js/ability_moments.js';
import { createPlayTimeline } from '../js/match_scene.js';
import { diveWide } from '../js/manual_rules.js';
import { battingBonus, pitchingBonus, stealSpeedOf } from '../js/match_abilities.js';
import { pitchEdge } from '../js/matchup.js';
import { tire } from '../js/pitcher_stamina.js';

const player = (name, ids = [], over = {}) => ({ id: name, name, pos: '一', abilities: ids.map((id) => ABILITY_DEFS[id]), ...over });
const match = (over = {}) => ({ half: 'top', inningNum: 5, inning: '5回表', outs: 0, runners: 'なし', runnerNames: [null, null, null], score: { team: 0, enemy: 0 }, batterIndex: 0, enemyBatterIndex: 0, enemyTeam: '第二遊撃隊', enemyRelief: false, starter: '乙', activePitcherName: '乙', pinch: {}, bench: [], logs: [], ...over });
const base = { inning: 5, isScoring: false, hasRunner: false, isOnThird: false, outs: 0, lead: 1, facedCount: 9, conditions: {}, runnerCount: 0 };
const bat = (id, over) => battingBonus({ team: [player('甲', [id])], batter: player('甲', [id]), pitcher: null, scene: { ...base, ...over } }).bonus;
const pitch = (id, over) => pitchingBonus({ team: [player('乙', [id])], pitcher: player('乙', [id]), scene: { ...base, ...over } }).bonus;

test('代打・先頭・その日の安打・同点・延長の打席で効く', () => {
  const works = (id, over) => (bat(id, over).meet ?? 0) !== 0;
  assert.deepEqual([works('trump', {}), works('trump', { isPinchHit: true }), works('reserve_unit', { isPinchHit: true })], [false, true, true]);
  assert.ok(bat('shy', { isPinchHit: true }).meet < 0);
  assert.deepEqual([works('first_spear', {}), works('first_spear', { isLeadoff: true })], [false, true]);
  assert.deepEqual([works('massed_shots', {}), works('massed_shots', { isHot: true })], [false, true]);
  assert.deepEqual([-1, 0, 1].map((lead) => works('tie_breaker', { lead })), [false, true, false]);
  assert.deepEqual([9, 10].map((inning) => works('through_night', { inning })), [false, true]);
});

test('救援・先発の終盤・守り切る回・4番で効く', () => {
  const works = (id, over) => Object.values(pitch(id, over)).some((value) => value !== 0);
  assert.deepEqual([{ isRelief: true }, { isRelief: true, hasRunner: true }, { hasRunner: true }].map((over) => works('fire_brigade', over)), [false, true, false]);
  assert.deepEqual([works('reinforcement', {}), works('reinforcement', { isRelief: true })], [false, true]);
  assert.deepEqual([6, 7].map((inning) => works('night_watch', { inning, isStarter: true })), [false, true]);
  assert.equal(works('night_watch', { inning: 8, isRelief: true }), false);
  assert.deepEqual([[8, 1], [9, 0], [9, 1]].map(([inning, lead]) => works('last_bastion', { inning, lead })), [false, false, true]);
  assert.ok(pitch('head_hunt', { isCleanup: true }).enemyMeet < 0 && pitch('cleanup_fear', { isCleanup: true }).enemyMeet > 0);
  assert.deepEqual([works('regroup', {}), works('regroup', { hasReached: true })], [false, true]);
});

test('場面は、試合の記録から決まる', () => {
  const own = player('甲');
  assert.equal(momentsOf(match(), own).isLeadoff, true);
  const m = match();
  noteTurn(m, true, '甲', 'homerun'); // 先頭が本塁打なら、次の打者は走者も死もないが、先頭ではない
  assert.deepEqual([momentsOf(m, own).isLeadoff, momentsOf(m, own).isHot, momentsOf(m, player('丙')).isHot], [false, true, false]);
  assert.equal(momentsOf(match({ pinch: { 甲: '代打' } }), own).isPinchHit, true);
  assert.equal(momentsOf(match({ pinch: { 甲: '代走' } }), own).isPinchHit, false);
  assert.deepEqual([2, 3, 12].map((batterIndex) => momentsOf(match({ batterIndex }), own).isCleanup), [false, true, true]);
  const relief = momentsOf(match({ half: 'bottom', activePitcherName: '丁' }), own);
  assert.deepEqual([relief.isRelief, relief.isStarter], [true, false]);
  assert.equal(momentsOf(match({ half: 'bottom', starter: undefined }), own).isRelief, false); // 前のセーブ
  const crew = [player('声', ['bench_voice'])];
  assert.deepEqual([momentsOf(match({ bench: ['声'] }), own, crew).bench.length, momentsOf(match(), own, crew).bench.length], [1, 0]);
});

test('併殺・生還・奪塁・体力・球種・飛びつきの能力', () => {
  const odds = { dp: 0.1, score: 0.5, sac: 1 };
  assert.ok(bendRunning(odds, { batting: { rollOver: -0.6 } }).dp < 0.05);
  assert.ok(bendRunning(odds, { pitching: { doublePlay: 1 } }).dp > 0.19);
  assert.ok(bendRunning(odds, { runner: player('甲', ['force_through']) }).score > 0.6);
  assert.deepEqual(bendRunning(odds, {}), odds);
  const rider = player('甲', ['dispatch_rider'], { speed: 50 });
  assert.deepEqual([stealSpeedOf(rider), stealSpeedOf(rider, { 甲: '代走' })], [50, 70]);
  assert.equal(tire(50, 45, 5), tire(50, 45) - 5);
  assert.equal(tire(1, 45, 5), 0);
  assert.deepEqual([null, 'curve'].map((type) => pitchEdge(player('乙', ['high_velocity']), { type }).k > 0), [true, false]);
  assert.deepEqual([null, 'curve'].map((type) => pitchEdge(player('乙', ['masterwork']), { type }).hit < 0), [false, true]);
  assert.ok(diveWide(50, 0.3) > diveWide(50));
});

test('見張リ番は、1塁の走者を1打席に1回だけ試して刺す', () => {
  const m = match({ half: 'bottom', runners: '1塁', runnerNames: ['敵', null, null] });
  const guard = player('乙', ['lookout']);
  assert.equal(tryPickoff(m, guard, () => 0.99), false);
  assert.equal(tryPickoff(m, guard, () => 0), false); // 同じ打席では、もう試さない
  m.enemyBatterIndex += 1;
  assert.equal(tryPickoff(m, player('乙'), () => 0), false);
  assert.equal(tryPickoff(m, guard, () => 0), true);
  assert.deepEqual([m.outs, m.runners, m.runnerNames[0], m.notices.length], [1, 'なし', null, 1]);
});

test('曳光弾は、外野にいるときだけ本塁で刺し、映像でも走者が本塁でアウトになる', () => {
  const thrower = (pos) => [player('甲', ['tracer'], { pos })];
  assert.deepEqual([throwHome(thrower('外'), () => 0)?.name, throwHome(thrower('一'), () => 0), throwHome(thrower('外'), () => 0.99)], ['甲', null, null]);
  for (const roll of [[0.1, 0.1, 0.1], [0.5, 0.5, 0.5], [0.9, 0.9, 0.9]]) {
    const field = { shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, true, false], after: [true, false, false], outsBefore: 1, outs: 1, outAt: 1, isCutHome: true, roll };
    const forms = { batter: { stance: 'square', method: 'normal', swing: 'normal', routine: 'none' }, pitcher: { arm: 'over', routine: 'none' } };
    const { plan } = createPlayTimeline({ kind: 'single', runs: 0, label: '本塁憤死', pitches: [], forms, isOwnBatting: false, lastPitch: { type: null, kmh: 130 }, field }, 0);
    const runner = plan.runners.find(({ from }) => from === 2);
    assert.deepEqual([runner.isOut, runner.to], [true, 4]);
    assert.ok(plan.marks.some(({ isOut }) => isOut));
  }
});

test('守備位置が決まっている能力は、守れる人だけが覚える', () => {
  const learns = (id, pos) => isLearnable({ id: 'x', pos, abilities: [] }, 'batter')(ABILITY_DEFS[id]);
  assert.deepEqual([learns('tracer', '外'), learns('tracer', '遊'), learns('rifle_arm', '捕'), learns('rifle_arm', '外')], [true, false, true, false]);
});
