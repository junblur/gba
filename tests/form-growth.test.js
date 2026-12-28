import assert from 'node:assert/strict';
import test from 'node:test';
import { ABILITY_DEFS } from '../js/abilities.js';
import { getUpgradeCost } from '../js/flow.js';
import { FORM_GROWTH, growthNames, growthOf } from '../js/form_growth.js';
import { FORM_CHOICES } from '../js/player_forms.js';
import { upgradeGroupsOf } from '../js/upgrade_menu.js';

const pitcher = (pitchArm) => ({ id: 'hero', pos: '投', pitchArm, speedKmh: 130, control: 40, staminaStat: 40, breakingBalls: [], abilities: [] });
const batter = (method) => ({ id: 'hero', pos: '遊', method, trajectory: 2, meet: 40, power: 40, speed: 40, arm: 40, defense: 40, errorAvoid: 40, abilities: [] });

test('いまのフォームで上げやすい能力は2割引き、上げにくい能力は2割増し', () => {
  const costs = (hero, ...keys) => keys.map((key) => getUpgradeCost(hero, key));
  assert.deepEqual(costs(pitcher('under'), 'break:シンカー', 'break:フォーク', 'break:シュート', 'speedKmh'), [28, 42, 35, 22]);
  assert.deepEqual(costs(pitcher('over'), 'break:シンカー', 'break:フォーク', 'speedKmh'), [42, 28, 15]);
  assert.deepEqual(costs(batter('flamingo'), 'power', 'meet', 'arm'), [12, 17, 14]);
  assert.deepEqual(costs(batter('normal'), 'power', 'meet', 'speed'), [14, 14, 14]);
});

test('軍扇ノ才の割引とも重なる', () => {
  const gifted = { ...batter('flamingo'), abilities: [ABILITY_DEFS.gunsen] };
  assert.equal(getUpgradeCost(gifted, 'power'), Math.ceil(14 * 0.8 * 0.8));
});

test('表に書いた能力は、どれも育成の画面にあり、得意と苦手が重ならない', () => {
  const keysOf = (hero) => upgradeGroupsOf(hero).flatMap(({ items }) => items.map(({ key }) => key));
  const keys = { pitchArm: keysOf(pitcher('over')), method: keysOf(batter('normal')) };
  for (const [group, forms] of Object.entries(FORM_GROWTH)) {
    assert.deepEqual(Object.keys(forms).sort(), Object.keys(FORM_CHOICES[group]).sort());
    for (const [form, { easy, hard }] of Object.entries(forms)) {
      [...easy, ...hard].forEach((key) => assert.ok(keys[group].includes(key), `${form} ${key}`));
      assert.equal(new Set([...easy, ...hard]).size, easy.length + hard.length);
      assert.ok(!growthNames(group, form).easy.includes(undefined));
    }
  }
  assert.deepEqual([growthOf(pitcher('side'), 'break:シュート'), growthOf(pitcher('side'), 'break:フォーク'), growthOf(pitcher('side'), 'control')], ['easy', 'hard', null]);
});
