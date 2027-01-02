import assert from 'node:assert/strict';
import test from 'node:test';
import { boughCues, boughMs, composeBough } from '../js/bough_view.js';
import { planField, fieldPose } from '../js/fielding.js';
import { rollGround } from '../js/park_traits.js';
import { composeWall, wallMs } from '../js/wall_view.js';

const TEAM = '密林義勇団';
const rolled = (second) => { let n = 0; return rollGround(TEAM, 0, () => [0, second][n++]); };
const play = { kind: 'single', label: '枝ニ当ル', runs: 0, field: { shift: 'normal', tendency: 'normal', trajectory: 2, before: [false, false, false], after: [true, false, false], outsBefore: 0, outs: 0, park: TEAM, ground: 'bough', outAt: null, roll: [0.5, 0.5, 0.5] } };

test('枝に当たった打球は、たまにオランウータンが受ける。どちらも単打', () => {
  const [plain, ape] = [rolled(0.99), rolled(0)];
  assert.deepEqual([plain.label, ape.label], ['枝ニ当ル', '枝ニ当ル']);
  assert.ok(!plain.wall.isApe && ape.wall.isApe);
  assert.match(ape.text, /オランウータン/);
  assert.equal(rollGround('近衛独立隊', 0, () => 0)?.wall, undefined);
});

test('指示した打席では、1度見るまで起きやすく、最初は必ずオランウータン。ほかの球場は変わらない', () => {
  const first = (team, roll) => { let n = 0; return rollGround(team, 0, () => [roll, 0.99][n++], false, true); };
  assert.equal(rollGround(TEAM, 0, () => 0.1), null);
  assert.equal(first(TEAM, 0.1).wall.isApe, true);
  for (const other of ['近衛独立隊', '海王団']) assert.deepEqual(first(other, 0.1), rollGround(other, 0, () => 0.1));
});

test('打球は高いまま枝に届き、そこで大写しをはさんで、真下へ落ちる', () => {
  const plan = planField(play);
  const at = (ms) => fieldPose(plan, ms).ball;
  assert.ok(plan.clashMs > 300);
  const [before, after] = [at(plan.clashMs - 1), at(plan.clashMs + 1)];
  assert.ok(before.height > 25 && Math.abs(before.height - after.height) < 3);
  assert.ok(Math.hypot(before.at[0] - after.at[0], before.at[1] - after.at[1]) < 1);
  assert.ok(at(plan.clashMs + 400).height < 8);
});

test('場面は、はじめから終わりまで描ける。音は、場面の中で鳴る', () => {
  for (const isApe of [false, true]) {
    assert.equal(wallMs({ isBough: true, isApe }), boughMs(isApe));
    for (let ms = 0; ms < boughMs(isApe); ms += 150) assert.equal(composeBough({ isApe }, ms, 210).data.length, 210 * 200 * 4);
    assert.deepEqual(composeWall({ isBough: true, isApe, enemyTeam: TEAM }, 600, 210).data, composeBough({ isApe }, 600, 210).data);
    for (const [, , ms] of boughCues(isApe)) assert.ok(ms >= 0 && ms < boughMs(isApe));
  }
});
