import assert from 'node:assert/strict';
import test from 'node:test';
import { ITEM_DEFS, useItem } from '../js/items.js';

const smoke = (id, extra = {}) => {
  const state = { stamina: 50, morale: 50, luck: 3, items: [{ id, qty: 2 }], ...extra };
  return { state, result: useItem(state, id) };
};

test('一服すると士気とツキが上がる。良い煙草ほど、うれしい', () => {
  const gains = ['tobacco_bat', 'tobacco_homare', 'tobacco_hikari'].map((id) => {
    const { state } = smoke(id);
    return [state.morale - 50, state.stamina - 50, state.luck - 3];
  });
  assert.deepEqual(gains, [[10, 0, 1], [15, 5, 1], [20, 0, 2]]);
});

test('説明の数字は、本当の効き目と同じ。結果の文にも出る', () => {
  const NAMES = { morale: '士気', stamina: '体力', luck: 'ツキ' };
  const tobaccos = Object.values(ITEM_DEFS).filter(({ isTobacco }) => isTobacco);
  assert.equal(tobaccos.length, 3);
  for (const { id, desc, effect } of tobaccos) {
    assert.equal(desc, Object.entries(effect).map(([key, amount]) => `${NAMES[key]}+${amount}`).join('・'));
    assert.ok(smoke(id).result.msg.endsWith(desc));
  }
});

test('ツキの星は10を超えない', () => {
  assert.equal(smoke('tobacco_hikari', { luck: 9 }).state.luck, 10);
});
