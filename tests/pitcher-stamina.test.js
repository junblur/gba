import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { createHeroAndTeam, ensureNineMembers } from '../js/flow.js';
import { fatigueOf, tire } from '../js/pitcher_stamina.js';
import { applyMatchTactic, createRoyalMatchState } from '../js/royal_match.js';

const pitcherWith = (...ids) => ({ abilities: ids.map((id) => ABILITY_DEFS[id]) });

test('持久力が高い投手ほど、打者1人ごとの疲れが少ない。体力は0より下がらない', () => {
  assert.equal(tire(100, 45), 96);
  assert.ok(tire(100, 85) > tire(100, 45) && tire(100, 45) > tire(100, 20));
  assert.equal(tire(1, 20), 0);
});

test('疲れるほど出せる力が減り、半分で止まる', () => {
  assert.deepEqual([100, 70, 50, 10].map((stamina) => fatigueOf(pitcherWith(), stamina).rate), [1, 0.7, 0.5, 0.5]);
  assert.equal(fatigueOf(null).rate, 1);
});

test('粘り腰と死兵の意地は、疲れ切ってから効き、そのときだけ名前が出る', () => {
  assert.deepEqual(fatigueOf(pitcherWith('nebarigoshi'), 90), { rate: 0.9, labels: [] });
  assert.deepEqual(fatigueOf(pitcherWith('nebarigoshi'), 20), { rate: 0.66, labels: ['粘り腰'] });
  assert.deepEqual(fatigueOf(pitcherWith('shihei'), 20), { rate: 0.8, labels: ['死兵の意地'] });
});

test('試合でも、持久力の差が残りの体力に出て、粘り腰が結果の文章に付く', () => {
  const play = (staminaStat, stamina) => {
    const state = ensureNineMembers({ week: 16, morale: 50, items: [], eventFlags: {}, team: createHeroAndTeam('前田', '投') });
    state.team[0] = { ...state.team[0], staminaStat, abilities: [ABILITY_DEFS.nebarigoshi] };
    const match = createRoyalMatchState(state);
    const tactic = { id: 'auto_def', name: 'おまかせ', lv: 4 };
    Object.assign(match, { half: 'bottom', inningNum: 7, outs: 0, runners: 'なし', runnerNames: [null, null, null], activePitcherName: '前田', done: false, enemyPlan: null, logs: [], tactics: [tactic] });
    match.stamina.team = stamina;
    applyMatchTactic(state, match, tactic.id);
    return match;
  };
  assert.ok(play(85, 100).stamina.team > play(30, 100).stamina.team);
  assert.ok(play(45, 30).logs[1].includes('【粘り腰】'));
});
