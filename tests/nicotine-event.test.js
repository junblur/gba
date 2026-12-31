import assert from 'node:assert/strict';
import test from 'node:test';
import { castOf, dueEvent, eventPage, NICOTINE_CHANCE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { ITEM_DEFS } from '../js/items.js';
import { NICOTINE_SCENES } from '../js/nicotine_scenes.js';

const NEVER = () => 0.99;
const DONE = { island: 3, tag_find: 1, well: 1, shelf: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: { isle_nightNextWeek: 999, marcoNextWeek: 999, kiaiNextWeek: 999, taichoNextWeek: 999, shimazakiNextWeek: 999, radioNextWeek: 999, foodNextWeek: 999, findNextWeek: 999, leechNextWeek: 999 },
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
// rolls は順に、起きるか・どの話か・どの煙草か
const meet = (state, step, tobacco = 0) => {
  const rolls = [0, (step + 0.5) / NICOTINE_SCENES.length, tobacco];
  return closeMissionResult(state, () => rolls.shift() ?? 0.99);
};
const STEPS = NICOTINE_SCENES.map((_, step) => step);
const BOX_STEPS = [4, 5];

test('煙草の欠乏は、7週目から確率どおりに、4週以上あけて何度でも起きる。同じ話は続かない', () => {
  assert.deepEqual([6, 7].map((week) => dueEvent(start({ week }), () => 0)), [null, 'nicotine']);
  assert.deepEqual([NICOTINE_CHANCE - 0.01, NICOTINE_CHANCE].map((roll) => dueEvent(start(), () => roll)), ['nicotine', null]);
  assert.equal(dueEvent(start({ front: 'curse' }), () => 0), null);
  const once = finish(meet(start(), 0));
  assert.deepEqual([53, 54].map((week) => dueEvent({ ...once, week }, () => 0)), [null, 'nicotine']);
  assert.notEqual(meet({ ...once, week: 54 }, 0).event.step, 0);
});

test('泉水と堰口は必ず出て、ほかの隊員も来る話がある。どちらかがいなければ起きない', () => {
  const guests = STEPS.map((step) => castOf({ event: { id: 'nicotine', step } }))
    .map((cast) => [cast.includes('unique_pitcher') && cast.includes('unique_shortstop'), cast.filter((id) => !['hero', 'unique_pitcher', 'unique_shortstop'].includes(id)).join()]);
  assert.deepEqual(guests, [[true, ''], [true, 'kuroda'], [true, ''], [true, 'hirata'], [true, ''], [true, 'gaspar']]);
  ['unique_pitcher', 'unique_shortstop'].forEach((away) => {
    assert.equal(dueEvent(start({ team: TEAM.filter(({ id }) => id !== away) }), () => 0), null);
  });
});

test('一服なら士気が上がり、敵に見つかると体力が減る。力尽きることはない', () => {
  const results = [0, 1, 2, 3].map((step) => finish(meet(start(), step))).map(({ morale, stamina, items }) => [morale, stamina, items.length]);
  assert.deepEqual(results, [[55, 50, 0], [55, 50, 0], [50, 45, 0], [50, 45, 0]]);
  assert.equal(finish(meet(start({ stamina: 2 }), 2)).stamina, 1);
});

test('煙草の箱からは、闇煙草のほかの、どの種類も手に入る。画面に出る名前と、道具袋に入る物が同じ', () => {
  const tobaccos = Object.values(ITEM_DEFS).filter(({ id, isTobacco }) => isTobacco && id !== 'tobacco_patch');
  assert.equal(tobaccos.length, 8);
  BOX_STEPS.forEach((step) => tobaccos.forEach(({ id, name }, index) => {
    const state = skipTalk(meet(start(), step, (index + 0.5) / tobaccos.length));
    assert.ok(eventPage(state).text.includes(name));
    assert.deepEqual(finish(state).items, [{ id, qty: 1 }]);
  }));
});

test('どの話も、話す人と煙草をくわえる人が画面にいて、飛ばしても同じ結果になる', () => {
  STEPS.forEach((step) => {
    const state = meet(start(), step, 0.5);
    while (state.screen === 'event') {
      const { who, text, put, lit } = eventPage(state);
      assert.ok(text && !text.includes('{'));
      [who, ...lit].filter(Boolean).forEach((id) => assert.ok(put[id] && put[id] !== 'off'));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(meet(start(), step, 0.5))), state);
  });
});
