import assert from 'node:assert/strict';
import test from 'node:test';
import { AKAI_SCENES } from '../js/akai_scenes.js';
import { ensureBench } from '../js/bench.js';
import { AKAI_CHANCE, eventPage, isAkaiDue, openEvent } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage } from '../js/flow.js';
import { autoLineup } from '../js/lineup.js';
import { syncRoster } from '../js/roster.js';
import { renderEventScreen } from '../js/ui.js';

const ALWAYS = () => 0;
const NEVER = () => 0.99;
const IDS = ['akai_1', 'akai_2', 'akai_3'];
const RESERVE_IDS = ['bench_slugger', 'bench_fielder', 'bench_runner'];
const start = (extra = {}) => ensureBench(ensureNineMembers({
  week: 50, front: 'south', screen: 'mission_result', tourWeeksLeft: 3, stamina: 50, food: 50, luck: 5, morale: 50, points: 0,
  items: [], eventCounts: { washio: 3 }, eventFlags: {}, team: createHeroAndTeam('前田', '遊'), ...extra,
}));
const watch = (state) => {
  openEvent(state, 'akai', NEVER);
  while (state.event) nextEventPage(state, NEVER);
  return state;
};
const hasMember = ({ team }, id) => team.some((member) => member.id === id);

test('第1戦のあとの17週目から、4週以上あけて、低い確率で起きる', () => {
  assert.deepEqual([16, 17].map((week) => isAkaiDue(start({ week }), ALWAYS)), [false, true]);
  assert.deepEqual([AKAI_CHANCE - 0.01, AKAI_CHANCE].map((roll) => isAkaiDue(start(), () => roll)), [true, false]);
  const state = watch(start());
  assert.deepEqual([53, 54].map((week) => isAkaiDue({ ...state, week }, ALWAYS)), [false, true]);
  assert.equal(isAkaiDue(start({ front: 'curse' }), ALWAYS), false);
  assert.equal(isAkaiDue({ ...start(), team: createHeroAndTeam('前田', '遊') }, ALWAYS), false);
});

test('1人ずつ補充兵と入れ替わり、育った能力と打順の場所を引き継ぐ。控えは補われない', () => {
  const state = start();
  const size = state.team.length;
  state.team = state.team.map((member) => (member.id === 'bench_slugger' ? { ...member, power: 77 } : member));
  state.savedLineup = { order: ['hero', 'bench_slugger'], positions: { hero: '遊', bench_slugger: '左' } };
  IDS.forEach((id, met) => {
    watch(state);
    ensureBench(state);
    assert.equal(state.team.length, size);
    assert.ok(hasMember(state, id) && !hasMember(state, RESERVE_IDS[met]));
  });
  assert.equal(state.team.find(({ id }) => id === 'akai_1').power, 77);
  assert.deepEqual(state.savedLineup, { order: ['hero', 'akai_1'], positions: { hero: '遊', akai_1: '左' } });
  assert.ok(hasMember(state, 'bench_pitcher'));
  assert.equal(autoLineup(state.team).order.length, 9);
  assert.deepEqual([state.luck, state.food, state.stamina], [4, 45, 45]);
  watch(state);
  assert.deepEqual([state.luck, state.morale, state.eventCounts.akai], [5, 55, 4]);
  assert.equal(isAkaiDue({ ...state, week: 190 }, ALWAYS), false);
  const reloaded = syncRoster(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(reloaded.team.map(({ id }) => id), state.team.map(({ id }) => id));
  assert.equal(reloaded.team.find(({ id }) => id === 'akai_1').power, 77);
});

test('赤井男と替わる控えは、初めから「炊飯係」。前のセーブの「補充兵」も直るが、試合の前と途中では変えない', () => {
  const nameIn = ({ team }) => team.find(({ id }) => id === 'bench_slugger').name;
  const state = start();
  assert.equal(nameIn(state), '炊飯係');
  const old = { ...state, team: state.team.map((member) => (member.id === 'bench_slugger' ? { ...member, name: '補充兵2' } : member)) };
  assert.equal(nameIn(syncRoster(old)), '炊飯係');
  assert.equal(nameIn(syncRoster({ ...old, matchPrep: { week: 16 } })), '補充兵2');
});

test('食糧と体力が少なくても、0より下がらず、力尽きない', () => {
  const state = start({ food: 2, stamina: 3, luck: 0 });
  IDS.forEach(() => watch(state));
  assert.deepEqual([state.food, state.stamina, state.luck], [0, 1, 0]);
});

test('主人公も赤井男なら、隊員のほうに一文字が付く', () => {
  const state = watch(start({ team: createHeroAndTeam('赤井男', '遊') }));
  assert.equal(state.team.find(({ id }) => id === 'akai_1').name, '赤井男長');
  assert.equal(syncRoster(JSON.parse(JSON.stringify(state))).team.find(({ id }) => id === 'akai_1').name, '赤井男長');
});

test('どのページにも文があり、話す人は画面の中にいて、三兄弟の寝癖の話が毎回出る', () => {
  AKAI_SCENES.forEach(({ pages: opening, outcomes }, step) => {
    const pages = [...opening, ...(outcomes?.hit.pages ?? [])];
    assert.ok(pages.some(({ text }) => text.includes('寝癖')), `${step + 1}回目`);
    for (let page = 0; page <= pages.length; page++) {
      const event = { id: 'akai', step, page };
      const { who, text, put } = eventPage({ event });
      assert.ok(text && (!who || (put[who] && put[who] !== 'off')), `${step + 1}回目の${page + 1}ページ`);
      assert.doesNotMatch(renderEventScreen(start({ screen: 'event', event })), /undefined|NaN/);
    }
  });
});
