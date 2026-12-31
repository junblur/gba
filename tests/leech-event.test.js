import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, LEECH_CHANCE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { LEECH_SCENES } from '../js/leech_scenes.js';

const NEVER = () => 0.99;
const DONE = { island: 3, tag_find: 1, well: 1, shelf: 1, bonfire: 3, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1, teim: 3, touji: 3 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [], eventFlags: { isle_nightNextWeek: 999, marcoNextWeek: 999, kiaiNextWeek: 999, taichoNextWeek: 999, shimazakiNextWeek: 999, radioNextWeek: 999, foodNextWeek: 999, findNextWeek: 999, nicotineNextWeek: 999, watchNextWeek: 999, ambushNextWeek: 999 },
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
// rolls は順に、起きるか・どちらの話か・平田にもついているか
const meet = (state, pick = 0, both = 0.99) => {
  const rolls = [0, pick, both];
  return closeMissionResult(state, () => rolls.shift() ?? 0.99);
};
const valuesOf = ({ stamina, luck }) => [stamina, luck];

test('ヒルは、7週目から確率どおりに起きる。雪の北方戦線と鬼哭島では起きない', () => {
  assert.deepEqual([6, 7].map((week) => dueEvent(start({ week }), () => 0)), [null, 'leech']);
  assert.deepEqual([LEECH_CHANCE - 0.01, LEECH_CHANCE].map((roll) => dueEvent(start(), () => roll)), ['leech', null]);
  assert.deepEqual(['south', 'west', 'north', 'curse'].map((front) => dueEvent(start({ front }), () => 0)), ['leech', 'leech', null, null]);
});

test('4週以上あけて何度でも起き、2つの話が交互に出る', () => {
  let state = start();
  const steps = [50, 54, 58, 62].map((week) => {
    state = meet({ ...state, week });
    const { step } = state.event;
    finish(state);
    assert.equal(dueEvent({ ...state, week: week + 3 }, () => 0), null);
    return step;
  });
  assert.deepEqual(steps, [0, 1, 0, 1]);
  assert.equal(state.eventCounts.leech, 4);
});

test('20%で平田にもついていて、体力とツキが増える。主人公だけなら体力が減るが、力尽きない', () => {
  [0, 0.9].forEach((pick) => {
    assert.deepEqual(valuesOf(finish(meet(start(), pick, 0.19))), [55, 6]);
    assert.deepEqual(valuesOf(finish(meet(start(), pick, 0.2))), [45, 5]);
    assert.deepEqual(valuesOf(finish(meet(start({ stamina: 3 }), pick, 0.2))), [1, 5]);
  });
});

test('どの結果でも、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  LEECH_SCENES.forEach((_, step) => ['hit', 'miss'].forEach((outcome) => {
    const open = () => start({ screen: 'event', event: { id: 'leech', step, page: 0, outcome } });
    const state = open();
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open())), state);
  }));
});
