import assert from 'node:assert/strict';
import test from 'node:test';
import { applyStrength, STRENGTHS, strengthNote, strengthsOf } from '../js/strengths.js';
import { rollTalent } from '../js/talent.js';

const fielder = { trajectory: 4, meet: 30, power: 30, speed: 95, arm: 30, defense: 30, errorAvoid: 30, abilities: [] };
const pitcher = { speedKmh: 130, control: 30, staminaStat: 30, breakingBalls: [{ name: 'フォーク', lv: 1 }], abilities: [] };

test('選んだ得手の分だけ、素質に上乗せする。上限は超えない', () => {
  assert.deepEqual(applyStrength(fielder, 'meet'), { ...fielder, meet: 42 });
  assert.deepEqual(applyStrength(fielder, 'power'), { ...fielder, power: 42, trajectory: 4 });
  assert.equal(applyStrength(fielder, 'speed').speed, 100);
  assert.deepEqual(applyStrength(pitcher, 'fastball'), { ...pitcher, speedKmh: 136 });
  assert.deepEqual(applyStrength(fielder, undefined), fielder);
});

test('魔球は、選んだ球種がLv2から始まる。天才型なら、もう1つの球種も残る', () => {
  assert.deepEqual(applyStrength(pitcher, 'breaking', 'カーブ').breakingBalls, [{ name: 'カーブ', lv: 2 }]);
  const genius = { ...pitcher, breakingBalls: [{ name: 'フォーク', lv: 2 }, { name: 'シュート', lv: 1 }] };
  assert.deepEqual(applyStrength(genius, 'breaking', 'カーブ').breakingBalls, [{ name: 'カーブ', lv: 3 }, { name: 'シュート', lv: 1 }]);
  assert.deepEqual(applyStrength(genius, 'breaking', 'シュート').breakingBalls, [{ name: 'シュート', lv: 3 }]);
});

test('どの得手も、その守備の素質にある能力だけを上げる。説明も出る', () => {
  for (const pos of ['投', '遊']) {
    for (const id of strengthsOf(pos)) {
      const talent = rollTalent(pos);
      Object.keys(STRENGTHS[id].gains).forEach((key) => assert.equal(typeof talent[key], 'number', `${id} ${key}`));
      assert.doesNotMatch(strengthNote(id, 'カーブ'), /undefined/);
    }
  }
});
