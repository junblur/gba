import assert from 'node:assert/strict';
import test from 'node:test';
import { ensureBench } from '../js/bench.js';
import { INITIAL_STATE } from '../js/config.js';
import { createHeroAndTeam, doMission, ensureNineMembers } from '../js/flow.js';

const start = (pos) => {
  const state = ensureNineMembers({ ...structuredClone(INITIAL_STATE), week: 5, tourWeeksLeft: 4, items: [], eventFlags: {}, eventCounts: {}, visitedFronts: [], front: 'south', team: createHeroAndTeam('前田', pos) });
  return ensureBench(state);
};
const powersOf = (state) => Object.fromEntries(state.team.filter((one) => one.pos === '投').map(({ id, control, staminaStat }) => [id, control + staminaStat]));
const grownIn = (pos) => {
  const state = start(pos);
  const before = powersOf(state);
  for (let i = 0; i < 400; i++) doMission(Object.assign(state, { week: 5, stamina: 100, food: 80, screen: 'base' }), 'danger');
  const after = powersOf(state);
  return Object.keys(before).map((id) => [id, after[id] - before[id]]);
};

test('主人公が野手なら、仲間の投手は控えも、任務で制球と持久力が育つ', () => {
  const grown = grownIn('遊');
  assert.ok(grown.length >= 2, '控えの投手もいる');
  assert.ok(grown.every(([, up]) => up > 0), JSON.stringify(grown));
});

test('主人公が投手なら、今までどおり球速だけが育つ', () => {
  assert.ok(grownIn('投').every(([, up]) => up === 0));
});
