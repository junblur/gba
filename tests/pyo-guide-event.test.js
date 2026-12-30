import assert from 'node:assert/strict';
import test from 'node:test';
import { AWARD, dueEvent, eventPage, isPyoGuideDue, PYO_GUIDE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { ITEM_DEFS } from '../js/items.js';
import { PYO_GUIDE_SCENES } from '../js/pyo_scenes.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const MET = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, washio: 3 };
const start = (scene = {}) => ({
  week: 5, food: 50, stamina: 50, luck: 5, morale: 50, points: 0, pyo: 0, pyoPending: 6, pyoTotal: 6, tourWeeksLeft: 0, items: [{ id: 'tobacco_bat', qty: 2 }],
  eventFlags: {}, front: 'south', screen: 'mission_result', visitedFronts: ['south'], team: structuredClone(TEAM), eventCounts: MET, ...scene,
});
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const held = ({ items }, id) => items.find((item) => item.id === id)?.qty ?? 0;

test('初めて司令本部へ帰ると必ず起き、蝙蝠を1つもらって、戦線を選ぶ画面へ進む', () => {
  const state = closeMissionResult(start(), NEVER);
  assert.equal(state.event.id, PYO_GUIDE);
  const { stamina, food, luck, message } = state;
  finish(state);
  assert.deepEqual([state.screen, state.message, held(state, 'tobacco_bat')], ['command', `${message}『交』で、ピョーを品物に換えられる。`, 3]);
  assert.deepEqual([state.stamina, state.food, state.luck, state.pyo, state.pyoPending], [stamina, food, luck, 6, 0]);
});

test('1回だけ起きる。会話を飛ばしても、箱はもらえる', () => {
  const state = finish(skipTalk(closeMissionResult(start(), NEVER)));
  assert.equal(held(state, 'tobacco_bat'), 3);
  assert.equal(isPyoGuideDue(state), false);
  Object.assign(state, { week: 9, tourWeeksLeft: 0, eventFlags: { smokeNextWeek: 999 }, eventCounts: { ...state.eventCounts, smoke: 1 }, screen: 'mission_result' });
  assert.notEqual(closeMissionResult(state, NEVER).event?.id, PYO_GUIDE);
});

test('任務のあとには起きず、平田か堰口がいなければ起きない', () => {
  ['north', 'west', 'south', 'curse'].forEach((front) => assert.notEqual(dueEvent(start({ front }), () => 0), PYO_GUIDE));
  ['hirata', 'unique_shortstop'].forEach((id) => assert.equal(isPyoGuideDue(start({ team: TEAM.filter((member) => member.id !== id) })), false));
});

test('勲章授与と重なったら、次の帰還に回る', () => {
  const state = closeMissionResult(start({ medalCounts: { missions: 50 } }), NEVER);
  assert.equal(state.event.id, AWARD);
  assert.equal(isPyoGuideDue(state), true);
});

test('箱の絵は、最後のせりふと、もらえるもののページに出る', () => {
  const [{ pages, reward }] = PYO_GUIDE_SCENES;
  assert.equal(pages.length, 11);
  const giftAt = (page) => eventPage({ event: { id: PYO_GUIDE, step: 0, page } }).gift;
  assert.deepEqual([9, 10, 11].map(giftAt), [null, 'tobacco_bat', 'tobacco_bat']);
  assert.ok(reward.text.includes(ITEM_DEFS.tobacco_bat.name));
});
