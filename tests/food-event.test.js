import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, FOOD_CHANCE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { FOOD_SCENES } from '../js/food_scenes.js';
import { ITEM_DEFS, useItem } from '../js/items.js';

const NEVER = () => 0.99;
const DONE = { island: 3, tag_find: 1, well: 1, shelf: 1, bonfire: 3, kuroda: 1, gaspar: 1, invite: 1, glove: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, roast: 1, touji: 3 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: { isle_nightNextWeek: 999, marcoNextWeek: 999, kiaiNextWeek: 999, taichoNextWeek: 999, shimazakiNextWeek: 999, radioNextWeek: 999, findNextWeek: 999, leechNextWeek: 999, nicotineNextWeek: 999, watchNextWeek: 999, ambushNextWeek: 999 },
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
// 出来事を起こす。rolls は順に、起きるか・どの食べ物か・うまくいくか
const find = (state, pick, risk = 0) => {
  const rolls = [0, pick, risk];
  return closeMissionResult(state, () => rolls.shift() ?? 0.99);
};
const PICKS = [0, 0.3, 0.55, 0.8];
const foodsAt = (week, extra) => PICKS.map((pick) => FOOD_SCENES[find(start({ week, ...extra }), pick).event.step])
  .map(({ reward, outcomes }) => (reward ?? outcomes.hit.reward).item.id);

test('食べ物の話は、7週目から確率どおりに起き、4週以上あけて何度でも起きる。鬼哭島では起きない', () => {
  assert.deepEqual([6, 7].map((week) => dueEvent(start({ week }), () => 0)), [null, 'food']);
  assert.deepEqual([FOOD_CHANCE - 0.01, FOOD_CHANCE].map((roll) => dueEvent(start(), () => roll)), ['food', null]);
  assert.equal(dueEvent(start({ front: 'curse' }), () => 0), null);
  const once = finish(find(start(), 0));
  assert.deepEqual([53, 54].map((week) => dueEvent({ ...once, week }, () => 0)), [null, 'food']);
  assert.equal(finish(find({ ...once, week: 54 }, 0)).eventCounts.food, 2);
});

test('週が進むほど質素になり、いつでも4種類から見つかる。同じものは続かない', () => {
  assert.deepEqual(foodsAt(76), ['enemy_ration', 'fruit', 'field_crop', 'lizard']);
  assert.deepEqual(foodsAt(77), ['fruit', 'field_crop', 'lizard', 'rat']);
  assert.deepEqual(foodsAt(128), ['field_crop', 'lizard', 'rat', 'slug']);
  assert.deepEqual([...new Set(foodsAt(128, { front: 'north' }))], ['field_crop', 'rat']); // 雪の中に、トカゲとなめくじはいない
  const once = finish(find(start(), 0));
  assert.notEqual(find({ ...once, week: 60 }, 0).event.step, 0);
});

test('どの話も、話す人が画面にいて、最後まで見ても飛ばしても、同じ食べ物が道具袋に入る', () => {
  FOOD_SCENES.forEach(({ weeks, outcomes }, step) => (outcomes ? ['hit', 'miss'] : [undefined]).forEach((outcome) => {
    const open = () => start({ week: weeks.to, screen: 'event', event: { id: 'food', step, page: 0, ...(outcome && { outcome }) } });
    const state = open();
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open())), state);
    assert.equal(state.items.length, outcome === 'miss' ? 0 : 1);
    assert.ok(state.items.every(({ id, qty }) => ITEM_DEFS[id].category === 'consumable' && qty === 1));
  }));
});

test('畑で撃たれるのは、102週からの半分だけ。撃たれても、力尽きない', () => {
  const field = (week, risk, extra) => finish(find(start({ week, ...extra }), week < 77 ? 0.55 : 0.3, risk));
  assert.equal(field(101, 0.99).items[0].id, 'field_crop');
  assert.equal(field(102, 0.49).items[0].id, 'field_crop');
  const shot = field(102, 0.5, { stamina: 1, luck: 0 });
  assert.deepEqual([shot.items, shot.stamina, shot.luck], [[], 1, 0]);
});

test('食べ物のツキは星10個での数で、10より増えない', () => {
  const eat = (id, week, extra = {}) => {
    const state = start({ week, items: [{ id, qty: 1 }], eventCounts: {}, ...extra });
    const { msg } = useItem(state, id);
    assert.equal(msg.includes('ツキ'), state.luck !== (extra.luck ?? 5) || extra.luck === 10);
    return [state.stamina - 50, state.luck];
  };
  assert.deepEqual([eat('enemy_ration', 1), eat('enemy_ration', 1, { luck: 2 }), eat('fruit', 1), eat('fruit', 1, { luck: 10 })], [[20, 6], [20, 4], [10, 6], [10, 10]]);
  assert.deepEqual([eat('field_crop', 150), eat('lizard', 121), eat('lizard', 122)], [[12, 5], [6, 5], [6, 6]]);
  assert.deepEqual([eat('rat', 101), eat('rat', 101, { eventCounts: { rat: 1 } }), eat('rat', 102)], [[2, 5], [4, 5], [7, 6]]);
  assert.deepEqual([eat('slug', 141), eat('slug', 141, { eventCounts: { slug: 1 } }), eat('slug', 142), eat('slug', 172)], [[1, 4], [2, 5], [1, 5], [1, 6]]);
});
