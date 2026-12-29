import assert from 'node:assert/strict';
import test from 'node:test';
import { createHeroAndTeam, ensureNineMembers, getUpgradeCost, upgradeHero } from '../js/flow.js';
import { ballEffect, BASIC_BALLS, bendAt, bendOf, PITCH_TYPES, SPECIAL_BALLS } from '../js/pitch_types.js';
import { learnableBalls, learnBall } from '../js/special_balls.js';
import { rollTalent } from '../js/talent.js';
import { decodeTeam, encodeTeam } from '../js/team_code.js';
import { upgradeGroupsOf } from '../js/upgrade_menu.js';

const hero = (more = {}) => ({ id: 'hero', name: '前田', pos: '投', speedKmh: 130, control: 40, staminaStat: 40, breakingBalls: [], abilities: [], ...more });
const keysOf = (member) => upgradeGroupsOf(member)[0].items.map(({ key }) => key);

test('特別な球は6つ。名前が重ならず、初めの素質では持たない', () => {
  assert.equal(SPECIAL_BALLS.length, 6);
  assert.equal(new Set(Object.values(PITCH_TYPES).map(({ name }) => name)).size, Object.keys(PITCH_TYPES).length);
  for (let i = 0; i < 200; i += 1) rollTalent('投').breakingBalls.forEach(({ name }) => assert.ok(BASIC_BALLS.includes(name)));
});

test('教わると覚え、もう一度教わるとレベルが上がる。野手や、ない球は覚えない', () => {
  const pitcher = hero();
  assert.equal(learnableBalls(pitcher).length, 6);
  const first = learnBall(pitcher, 'ナックル');
  assert.ok(first.isNew && first.message.includes('揺球'));
  assert.deepEqual(pitcher.breakingBalls, [{ name: 'ナックル', lv: 2 }]);
  assert.equal(learnableBalls(pitcher).length, 5);
  assert.deepEqual([learnBall(pitcher, 'ナックル').lv, pitcher.breakingBalls.length], [3, 1]);
  for (let i = 0; i < 9; i += 1) learnBall(pitcher, 'ナックル');
  assert.equal(pitcher.breakingBalls[0].lv, 7);
  assert.deepEqual([learnBall(hero({ pos: '遊' }), 'ナックル'), learnBall(pitcher, 'カーブ'), learnBall(null, 'ナックル')], [null, null, null]);
});

test('教わるまでは育成の画面に出ず、経験点でも覚えられない。教わったあとは伸ばせる', () => {
  const pitcher = hero();
  const state = { points: 999, team: [pitcher] };
  assert.ok(!keysOf(pitcher).includes('break:昇球'));
  upgradeHero(state, 'break:昇球');
  assert.deepEqual([state.points, pitcher.breakingBalls.length], [999, 0]);
  learnBall(pitcher, '昇球');
  assert.ok(keysOf(pitcher).includes('break:昇球'));
  const cost = getUpgradeCost(pitcher, 'break:昇球');
  upgradeHero(state, 'break:昇球');
  assert.deepEqual([state.points, pitcher.breakingBalls[0].lv], [999 - cost, 3]);
});

test('揺球は左右にゆれ、昇球は途中が低くて浮き上がる。どれも着く所は直球と同じ', () => {
  const xs = [0.17, 0.5, 0.83].map((q) => Math.sign(bendAt(bendOf({ type: 'ナックル', lv: 3 }), q).x));
  assert.deepEqual(xs, [1, -1, 1]);
  assert.ok(bendAt(bendOf({ type: '昇球', lv: 3 }), 0.6).y > 3);
  for (const type of SPECIAL_BALLS) {
    const end = bendAt(bendOf({ type, lv: 7 }), 1);
    assert.ok(Math.hypot(end.x, end.y) < 1e-9, type);
    assert.ok(ballEffect({ type, lv: 5 }).k > 0 && ballEffect({ type, lv: 5 }).hit < 0, type);
  }
});

test('合言葉: 特別な球も、書いて読むと元に戻る', () => {
  const breakingBalls = SPECIAL_BALLS.map((name, i) => ({ name, lv: i + 1 }));
  const state = { team: createHeroAndTeam('前田', '投', { breakingBalls }) };
  ensureNineMembers(state);
  assert.deepEqual(decodeTeam(encodeTeam(state)).team[0].breakingBalls, breakingBalls);
});
