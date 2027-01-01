import assert from 'node:assert/strict';
import test from 'node:test';
import { armEdge, armLeft, enterFoeMound, enterMound, startFoeWarm, startWarm, tickWarm, warmStateOf } from '../js/bullpen.js';
import { BULLPEN_CUES, BULLPEN_MS, composeBullpen } from '../js/bullpen_view.js';
import { ensureBench } from '../js/bench.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { MATCH_SOUNDS } from '../js/match_sound_data.js';
import { createRivalStaff, manageRival } from '../js/rival_staff.js';
import { applyMatchTactic, createRoyalMatchState, createStoryPrep } from '../js/royal_match.js';
import { commitSubstitution, isReady, openSubstitution, pickSubstitute } from '../js/substitution.js';
import { renderWarmBar } from '../js/ui_bullpen.js';
import { renderSubstitutionScreen } from '../js/ui_substitution.js';

const baseMatch = (change = {}) => ({ half: 'bottom', activePitcherName: '甲', stamina: { team: 20, enemy: 90 }, logs: [], inningNum: 6, ...change });
const after = (batters) => {
  const m = baseMatch();
  startWarm(m, { id: 'b', name: '乙' });
  for (let i = 0; i < batters; i++) tickWarm(m);
  enterMound(m, { id: 'b', name: '乙' });
  m.activePitcherName = '乙';
  return m;
};

test('打者の数だけ温まり、待たせすぎると疲れる', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 23, 24].map(warmStateOf), ['cold', 'cold', 'half', 'half', 'ready', 'ready', 'stale']);
});

test('冷えたまま出すと、最初の3人に弱い。仕上がっていれば、少し強い', () => {
  const [cold, half, ready, stale] = [0, 2, 4, 24].map(after);
  const controls = [cold, half, ready, stale].map((m) => armEdge(m).control);
  assert.ok(controls[0] < controls[1] && controls[1] < 0 && controls[2] > 0 && controls[3] === 0);
  assert.ok(armEdge(cold).kmh < 0);
  assert.deepEqual([ready.stamina.team, stale.stamina.team, ready.warm], [100, 80, null]);
  assert.equal(armLeft(cold), 3);
  for (let i = 0; i < 3; i++) tickWarm(cold);
  assert.deepEqual([armEdge(cold).control, armLeft(cold)], [0, 0], '4人目からは、ふつう');
});

test('先発には効かない。攻撃のあいだは、味方の投手の人数を数えない', () => {
  assert.equal(armEdge(baseMatch()).control, 0);
  const m = after(0);
  m.half = 'top';
  tickWarm(m);
  assert.equal(armEdge(m).control, 0, '攻撃中は、敵の投手を見る');
  m.half = 'bottom';
  assert.equal(armLeft(m), 3);
});

const start = (half = 'bottom') => {
  const state = ensureBench(ensureNineMembers({ week: 16, morale: 50, luck: 4, food: 50, stamina: 80, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '遊') }));
  const m = createRoyalMatchState(state, null, createStoryPrep(state));
  state.royalMatch = m;
  Object.assign(m, { half, done: false, rundown: null, foeDouble: null, foeHome: null, pinch: {} });
  return { state, m };
};
test('交代の画面から、攻撃中でも守備中でも、控え投手に準備を命じられる', () => {
  for (const half of ['top', 'bottom']) {
    const { state, m } = start(half);
    openSubstitution(state, m, 'warm');
    assert.match(renderSubstitutionScreen(state), /肩慣ラシ[^]*準備中の投手/);
    assert.equal(isReady(state.team, m), false);
    const pitcher = state.team.find(({ id, pos }) => m.bench.includes(id) && pos === '投') ?? state.team.find(({ id, subPos = [] }) => m.bench.includes(id) && subPos.includes('投'));
    if (!pitcher) continue;
    const nine = [...m.lineup.order];
    pickSubstitute(m, pitcher.id, state.team);
    assert.equal(isReady(state.team, m), true);
    assert.equal(commitSubstitution(state, m), true);
    assert.deepEqual([m.warm.id, m.warm.count, m.lineup.order], [pitcher.id, 0, nine], '交代はしない');
    assert.match(renderWarmBar(m), /肩慣ラシ[^]*冷エ/);
    openSubstitution(state, m, 'warm');
    pickSubstitute(m, pitcher.id, state.team);
    assert.equal(isReady(state.team, m), false, '同じ人には、もう命じられない');
  }
});

test('敵も準備を始め、知らせる。ピンチでも、温まるまでは代えられない', () => {
  const m = { enemyTeam: '第二遊撃隊', enemyPower: 42, half: 'top', inningNum: 7, outs: 0, runners: '2塁', batterIndex: 3, enemyBatterIndex: 20, score: { team: 1, enemy: 1 }, stamina: { team: 50, enemy: 40 }, pitchCount: { team: 80, enemy: 90 }, activeBuffs: [], ...createRivalStaff() };
  manageRival(m, false, () => 0.999);
  assert.equal(m.enemyRelief, false);
  assert.match(m.notices[0].title, /敵 肩慣ラシ/);
  assert.match(renderWarmBar(m), /敵の肩慣ラシ/);
  for (let i = 0; i < 2; i++) tickWarm(m);
  m.batterIndex += 1;
  manageRival(m, false, () => 0.999);
  assert.equal(m.enemyRelief, true);
  assert.deepEqual([m.foeArm.state, m.foeWarm], ['half', null]);
  assert.ok(armEdge(m).control < 0);
  const calm = { half: 'top', inningNum: 7, stamina: { enemy: 90 } };
  assert.equal(startFoeWarm(calm, { name: '速水' }, true), false);
  enterFoeMound(calm, { name: '速水' });
  assert.equal(calm.foeArm.state, 'cold', '準備なしで出れば、冷えている');
});

test('打席が進むと温まり、試合の結果にも、仕上がりの言葉が付く', () => {
  const { state, m } = start();
  Object.assign(m, { needsIntervention: true, tactics: [{ id: 'auto_def', lv: 4 }], warm: { id: 'x', name: '乙', count: 0 }, arm: { name: m.activePitcherName, state: 'cold', faced: 0 } });
  const logs = m.logs.length;
  applyMatchTactic(state, m, 'auto_def');
  assert.ok(m.warm.count >= 1 && m.arm.faced >= 1);
  assert.ok(m.logs.slice(logs).some((log) => log.includes('【冷エた肩】')));
});

test('場面は、右投げでも左投げでも描ける。音は、あるものだけ', () => {
  for (const isLeft of [true, false]) for (let ms = 0; ms < BULLPEN_MS; ms += 120) assert.ok(composeBullpen({ look: 'own', isLeft, enemyTeam: '鉄甲連隊' }, ms).data.length > 0);
  for (const [name, volume, ms] of BULLPEN_CUES) assert.ok(MATCH_SOUNDS[name] && volume > 0 && ms < BULLPEN_MS);
});
