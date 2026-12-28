import assert from 'node:assert/strict';
import test from 'node:test';
import { BROKEN_KEY, keepBroken, rescueState, startSafely } from '../js/rescue.js';

const hero = { id: 'hero', name: '前田', abilities: [{ id: 'gunsen' }] };
const saved = (extra = {}) => ({ week: 20, screen: 'royal_match', stamina: 40, points: 12, items: [{ id: 'fruit', qty: 1 }], team: [hero], royalMatch: { inningNum: 5 }, event: { id: 'x' }, ...extra });

test('途中の試合や会話だけをやめて、週・隊員・道具は残す', () => {
  const state = rescueState(saved());
  assert.deepEqual([state.screen, state.royalMatch, state.event], ['base', null, null]);
  assert.deepEqual([state.week, state.stamina, state.points, state.items, state.team], [20, 40, 12, [{ id: 'fruit', qty: 1 }], [hero]]);
});

test('試合の週は試合の前、200週のあとは結末、隊員がいなければ入隊届から始める', () => {
  const screens = [{ week: 16 }, { week: 200 }, { week: 201 }, { team: [] }, { team: undefined }].map((extra) => rescueState(saved(extra)).screen);
  assert.deepEqual(screens, ['match_intro', 'match_intro', 'ending', 'create_hero', 'create_hero']);
});

function run({ failures, isFresh }) {
  const log = [];
  const { error } = console;
  console.error = () => {};
  try {
    startSafely({ start() { log.push('start'); if (failures-- > 0) throw new Error('古い記録'); }, repair: () => log.push('repair'), isFresh });
  } catch (problem) {
    log.push(problem.message);
  } finally {
    console.error = error;
  }
  return log;
}

test('始まれば何もしない。新しい部品だけで始めてもだめなときだけ、直してもう一度始める', () => {
  assert.deepEqual(run({ failures: 0, isFresh: true }), ['start']);
  assert.deepEqual(run({ failures: 1, isFresh: false }), ['start', '古い記録'], '部品が混ざっているだけかもしれないので、記録を直さない');
  assert.deepEqual(run({ failures: 1, isFresh: true }), ['start', 'repair', 'start']);
  assert.deepEqual(run({ failures: 2, isFresh: true }), ['start', 'repair', 'start', '古い記録'], '2回目もだめなら、くり返さない');
});

test('元の記録は、別の名前で残す。残せなくても止まらない', () => {
  const store = { save: '元の記録' };
  keepBroken('save', { getItem: (key) => store[key], setItem: (key, value) => { store[key] = value; } });
  assert.equal(store[BROKEN_KEY], '元の記録');
  keepBroken('save', { getItem() { throw new Error('denied'); } });
});
