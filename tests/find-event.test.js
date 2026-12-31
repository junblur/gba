import assert from 'node:assert/strict';
import test from 'node:test';
import { dueEvent, eventPage, FIND_CHANCE } from '../js/events.js';
import { FIND_SCENES } from '../js/find_scenes.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';

const NEVER = () => 0.99;
const [BALL, POTATO, LEAFLET, GRENADE] = [0, 1, 2, 3];
const DONE = { island: 3, tag_find: 1, well: 1, shelf: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, mud: 1, shield: 1, ride: 1 };
// 補充兵の番号には作った時刻が入るので、9人そろえた部隊を1回だけ作って写す
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 30, tourWeeksLeft: 4, items: [], eventFlags: { isle_nightNextWeek: 999, marcoNextWeek: 999, kiaiNextWeek: 999, taichoNextWeek: 999, shimazakiNextWeek: 999, radioNextWeek: 999, foodNextWeek: 999, leechNextWeek: 999, nicotineNextWeek: 999 },
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const find = (state, pick) => {
  const rolls = [0, pick];
  return closeMissionResult(state, () => rolls.shift() ?? 0.99);
};
const open = (step, extra) => start({ screen: 'event', event: { id: 'find', step, page: 0 }, ...extra });
const valuesOf = ({ stamina, luck, points }) => [stamina, luck, points];

test('拾い物は、7週目から確率どおりに起き、4週以上あけて何度でも起きる。同じ物は続かない', () => {
  assert.deepEqual([6, 7].map((week) => dueEvent(start({ week }), () => 0)), [null, 'find']);
  assert.deepEqual([FIND_CHANCE - 0.01, FIND_CHANCE].map((roll) => dueEvent(start(), () => roll)), ['find', null]);
  assert.equal(dueEvent(start({ front: 'curse' }), () => 0), null);
  const once = finish(find(start(), 0));
  assert.deepEqual([53, 54].map((week) => dueEvent({ ...once, week }, () => 0)), [null, 'find']);
  assert.notEqual(find({ ...once, week: 54 }, 0).event.step, BALL);
});

test('拾うまで中身がわからないように、出だしはどれも同じ', () => {
  const openings = FIND_SCENES.map(({ pages }) => JSON.stringify(pages.slice(0, 2)));
  assert.equal(new Set(openings).size, 1);
});

test('球とイモは良いことだけ、ビラはツキが減り、手榴弾は全部減る', () => {
  assert.deepEqual([BALL, POTATO, LEAFLET, GRENADE].map((step) => valuesOf(finish(open(step)))), [[60, 6, 30], [60, 6, 30], [55, 4, 30], [20, 4, 20]]);
});

test('手榴弾では力尽きず、体力が1残る。ツキと経験点も0より減らない', () => {
  [1, 20, 30].forEach((stamina) => {
    const state = finish(open(GRENADE, { stamina, luck: 0, points: 3 }));
    assert.deepEqual([...valuesOf(state), state.screen === 'gameover'], [1, 0, 0, false]);
  });
});

test('手榴弾は、最初の試合のあとに1回だけ', () => {
  const lastPick = (state) => find(state, 0.99).event.step;
  assert.deepEqual([16, 17].map((week) => lastPick(start({ week }))), [LEAFLET, GRENADE]);
  const found = finish(find(start(), 0.99));
  const next = finish(find({ ...found, week: 60 }, 0)); // 間に別の物を拾っても
  assert.equal(lastPick({ ...next, week: 70 }), LEAFLET);
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  FIND_SCENES.forEach((_, step) => {
    const state = open(step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(step))), state);
  });
});
