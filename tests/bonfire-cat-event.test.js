import assert from 'node:assert/strict';
import test from 'node:test';
import { BONFIRE_GUESTS, BONFIRE_SCENES } from '../js/bonfire_scenes.js';
import { CAT_GUESTS, CAT_SCENES } from '../js/cat_scenes.js';
import { BONFIRE, BONFIRE_FROM, CAT, CAT_WEEKS, dueEvent, eventPage, isBonfireDue, isCatDue } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 41, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, items: [],
  eventFlags: {}, eventCounts: {}, front: 'north', screen: 'base', visitedFronts: ['north'], team: structuredClone(TEAM), ...scene,
});
const play = (id, step) => ({ ...start({ week: 160 }), screen: 'event', event: { id, step, page: 0 } });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const CASES = [
  ...BONFIRE_SCENES.map((_, step) => ({ id: BONFIRE, step, guests: BONFIRE_GUESTS })),
  { id: CAT, step: 0, guests: CAT_GUESTS },
];

test('火の番は、北方だけで、決まった週から4週以上あけて3回起きる', () => {
  BONFIRE_FROM.forEach((week, met) => {
    const due = (scene) => isBonfireDue(start({ week, eventCounts: { bonfire: met }, ...scene }));
    assert.deepEqual([due(), due({ week: week - 1 }), due({ front: 'south' }), due({ eventFlags: { bonfireNextWeek: week + 1 } })], [true, false, false, false]);
  });
  assert.equal(isBonfireDue(start({ week: 180, eventCounts: { bonfire: BONFIRE_SCENES.length } })), false);
  assert.equal(isBonfireDue(start({ team: TEAM.filter(({ id }) => id !== 'kuroda') })), false);
});

test('猫の話は、第5戦のあとの話を見た人に、1回だけ起きる', () => {
  const due = (scene) => isCatDue(start({ week: CAT_WEEKS.from, front: 'south', eventCounts: { minutes: 1 }, ...scene }));
  assert.equal(due(), true);
  [{ week: CAT_WEEKS.from - 1 }, { week: CAT_WEEKS.to + 1 }, { front: 'curse' }, { eventCounts: {} }, { eventCounts: { minutes: 1, cat: 1 } }]
    .forEach((scene) => assert.equal(due(scene), false, JSON.stringify(scene)));
});

test('条件がそろうと、実際に出来事として選ばれる', () => {
  const found = (scene) => {
    const state = start(scene);
    const seen = [];
    for (let i = 0; i < 40; i += 1) {
      const id = dueEvent(state, NEVER);
      if (!id) break;
      seen.push(id);
      state.eventCounts = { ...state.eventCounts, [id]: 99 };
    }
    return seen;
  };
  assert.ok(found({ week: 130 }).includes(BONFIRE));
  assert.ok(found({ week: 160, front: 'south', eventCounts: { minutes: 1 } }).includes(CAT));
});

test('書いてあるとおりに、もらえる', () => {
  const results = CASES.map(({ id, step }) => finish(play(id, step)))
    .map(({ stamina, morale, luck }) => [stamina - 50, morale - 50, luck - 5]);
  assert.deepEqual(results, [[10, 0, 0], [0, 5, 0], [15, 0, 1], [0, 5, 1]]);
});

test('話す人が画面にいて、飛ばしても同じ結果になる', () => {
  CASES.forEach(({ id, step }) => {
    const state = play(id, step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${id} ${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(play(id, step))), state);
  });
});
