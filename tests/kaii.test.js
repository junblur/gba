import assert from 'node:assert/strict';
import test from 'node:test';
import { ambienceFor } from '../js/ambience.js';
import { advanceEvent, dueEvent, eventPage, openEvent } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, selectFront, skipTalk } from '../js/flow.js';
import { dueKaii, FIRST_SENSE, isTagPlaced, senseOf, TAG, TAG_BODY, TAG_BODY_CHANCE, TAG_BODY_LAST_WEEK, TAG_FIND, TAG_FIND_CHANCE, TAG_FIND_LAST_WEEK, TAG_SEAT, TAG_TWIN } from '../js/kaii.js';
import { KAII_SCENES } from '../js/kaii_scenes.js';
import { createBlankState } from '../js/save_store.js';
import { renderBag } from '../js/ui_bag.js';
import { SPOTS } from '../js/ui_event.js';
import { createShelfDesk } from '../js/ui_shelf.js';

const NEVER = () => 0.99;
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const TAG_ITEM = [{ id: TAG, qty: 1 }];
const start = (extra = {}) => ({
  ...createBlankState(), week: 60, food: 50, stamina: 80, luck: 4, morale: 50, tourWeeksLeft: 4, items: [], front: 'south', screen: 'mission_result',
  visitedFronts: ['north', 'west', 'south'], team: structuredClone(TEAM), eventFlags: {}, ...extra,
  eventCounts: { island: 1, hayase: 1, trade: 1, washio: 3, mud: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, pyo_guide: 1, dare: 1, well: 1, ...extra.eventCounts },
});
const placed = (extra = {}) => start({ items: TAG_ITEM, front: 'north', kaii: { isPlaced: true, sense: 0, leftWeek: 58 }, ...extra, eventCounts: { akai: 1, ...extra.eventCounts } });
const isDue = (state, id, roll) => dueKaii(state, () => roll) === id;
const readAll = (state) => {
  let isDone = false;
  while (!isDone) {
    const { who, text, put } = eventPage(state);
    assert.ok(text && (!who || (put[who] && put[who] !== 'off')), text);
    isDone = advanceEvent(state);
  }
  return state;
};
function openDesk(state) {
  const desk = createShelfDesk({ getState: () => state, commit() {} });
  const press = (action, dataset = {}) => desk.handle(action, { dataset });
  press('shelf-enter');
  return { desk, press, html: () => desk.render(state) };
}

test('札は、九つの棚を見た人だけが、南方で1%で拾う。1回だけで、180週まで', () => {
  assert.ok(isDue(start(), TAG_FIND, TAG_FIND_CHANCE - 0.001));
  assert.ok(!isDue(start(), TAG_FIND, TAG_FIND_CHANCE));
  [{ front: 'west' }, { eventCounts: { island: 0 } }, { week: TAG_FIND_LAST_WEEK + 1 }, { items: TAG_ITEM }, { eventCounts: { [TAG_FIND]: 1 } }]
    .forEach((extra) => assert.ok(!isDue(start(extra), TAG_FIND, 0), JSON.stringify(extra)));
  const state = readAll(openEvent(start(), TAG_FIND, NEVER));
  assert.deepEqual(state.items, TAG_ITEM);
});

test('任務のあとに起きる出来事の中に、怪異の話も入っている。条件がそろわなければ、乱数を使わない', () => {
  const seen = { smoke: 2, dash: 3, pair: 3, buddy: 3, power: 3, manzai: 3, akai: 4, taicho_meet: 1, bonfire: 3, family: 3, captain: 3, wings: 3 }; // 先に起きる、ほかの話
  assert.equal(dueEvent(start({ eventCounts: seen }), () => 0), TAG_FIND);
  assert.equal(dueEvent(placed({ eventCounts: seen }), () => 0), TAG_BODY);
  assert.equal(dueKaii(start({ front: 'west' }), () => assert.fail('乱数を使った')), null);
});

test('棚に置くと話が始まり、終わると九つ目の棚へ戻る。2回目からは話が出ない', () => {
  const state = start({ front: 'curse', screen: 'base', items: TAG_ITEM });
  const { desk, press, html } = openDesk(state);
  press('shelf-pick', { kind: 'ninth' });
  assert.match(html(), /道具の跡もない[\s\S]*is-cursor" data-action="shelf-tag-put"[\s\S]*三〇七札を置く/);
  press('shelf-tag-put');
  assert.deepEqual([state.screen, state.event.id, isTagPlaced(state)], ['event', TAG_SEAT, true]);
  const { week } = state;
  while (state.screen === 'event') nextEventPage(state);
  desk.showNinth();
  assert.deepEqual([state.screen, state.week], ['shelf', week]);
  assert.match(html(), /三〇七札が、置いてある。<br>おかしな所は、ない[\s\S]*is-cursor" data-action="shelf-leave"/); // はじめは「戻る」を選ぶ
  assert.doesNotMatch(html(), /kaii-sense|has-sense/);
  press('shelf-tag-lift');
  assert.ok(!isTagPlaced(state));
  assert.match(html(), /少し、重くなった/);
  press('shelf-pick', { kind: 'ninth' });
  press('shelf-tag-put');
  assert.deepEqual([state.screen, isTagPlaced(state)], ['shelf', true]);
  assert.match(html(), /また、手が勝手に/);
  press('shelf-leave');
  assert.equal(state.screen, 'base');
});

test('札がなければ、九つ目の棚は今までのまま。戦線の控えでは、置いたり取ったりできない', () => {
  const none = openDesk(start({ front: 'curse', screen: 'base' }));
  none.press('shelf-pick', { kind: 'ninth' });
  assert.doesNotMatch(none.html(), /三〇七札|shelf-tag-/);
  const state = placed({ screen: 'roster' });
  const away = openDesk(state);
  away.press('shelf-pick', { kind: 'ninth' });
  assert.match(away.html(), /置いてきた/);
  assert.doesNotMatch(away.html(), /shelf-tag-(put|lift)/);
  away.press('shelf-tag-lift');
  assert.ok(isTagPlaced(state));
});

test('白い落下傘は、札を置いて島を出て2週たち、赤井兄弟が来たあと、30%で1回だけ起きる', () => {
  assert.ok(isDue(placed(), TAG_BODY, TAG_BODY_CHANCE - 0.01));
  assert.ok(!isDue(placed(), TAG_BODY, TAG_BODY_CHANCE));
  const rejected = [
    { kaii: { isPlaced: true, leftWeek: 59 } }, { kaii: { isPlaced: true } }, { kaii: { isPlaced: false, leftWeek: 58 } }, { front: 'curse' },
    { eventCounts: { akai: 0 } }, { eventCounts: { [TAG_BODY]: 1 } }, { week: TAG_BODY_LAST_WEEK + 1 }, { team: TEAM.filter(({ id }) => id !== 'saeki') },
  ];
  rejected.forEach((extra) => assert.ok(!isDue(placed(extra), TAG_BODY, 0), JSON.stringify(extra).slice(0, 90)));
  assert.equal(readAll(openEvent(placed(), TAG_BODY, NEVER)).morale, 45);
});

test('島を出た週は、戦線を選んだときに残る。取った札や、島に戻ったときは残らない', () => {
  const leave = (kaii, front = 'north') => selectFront(start({ front: 'curse', items: TAG_ITEM, kaii }), front).kaii.leftWeek;
  assert.deepEqual([leave({ isPlaced: true, leftWeek: null }), leave({ isPlaced: false, leftWeek: null }), leave({ isPlaced: true, leftWeek: null }, 'curse')], [60, null, null]);
});

test('軍靴が見えたページから最後まで、音が止まり、だれも跳ねない', () => {
  const state = openEvent(placed(), TAG_BODY, NEVER);
  const pages = [];
  do pages.push({ ...eventPage(state), sound: ambienceFor(state) }); while (!advanceEvent(state));
  const at = pages.findIndex(({ text }) => text.includes('軍靴'));
  assert.deepEqual([pages.length, at], [21, 4]);
  assert.ok(pages.slice(0, at).every(({ sound }) => sound === 'north'));
  assert.ok(pages.slice(at).every(({ who, move, sound }) => sound === null && (!who || move === 'still')));
});

test('そのあと島に着くと、必ず二枚目の話が起き、棚に「気配」が見える。取ると、見えなくなる', () => {
  const state = selectFront(placed({ front: 'north', eventCounts: { [TAG_BODY]: 1 } }), 'curse');
  assert.equal(state.event.id, TAG_TWIN);
  const twins = [];
  while (state.screen === 'event') { twins.push([eventPage(state).gift].flat().length); nextEventPage(state, NEVER); }
  assert.ok(twins.includes(2));
  assert.deepEqual([state.screen, senseOf(state), state.tourWeeksLeft], ['shelf', FIRST_SENSE, 4]);
  const { desk, press, html } = openDesk(state);
  desk.showNinth();
  assert.match(html(), /has-sense[\s\S]*aria-label="気配 低い"[\s\S]*向きが違う/);
  assert.equal(html().match(/class="is-on"/g).length, 2);
  press('shelf-tag-lift');
  press('shelf-pick', { kind: 'ninth' });
  assert.doesNotMatch(html(), /kaii-sense|has-sense/);
  assert.notEqual(selectFront({ ...state, event: null, screen: 'command', front: 'north', kaii: { ...state.kaii, isPlaced: true } }, 'curse').event?.id, TAG_TWIN);
});

test('島にいる間に見ても、帰る週や試合の週なら、棚へ寄らずに先へ進む', () => {
  const state = placed({ front: 'curse', tourWeeksLeft: 1, eventCounts: { [TAG_BODY]: 1 } });
  closeMissionResult(state, NEVER);
  assert.equal(state.event.id, TAG_TWIN);
  state.tourWeeksLeft = 0;
  while (state.screen === 'event' && state.event.id === TAG_TWIN) nextEventPage(state, NEVER);
  assert.notEqual(state.screen, 'shelf');
});

test('「気配」の3つの段階で、文と絵が変わる', () => {
  const messageAt = (sense) => {
    const { desk, html } = openDesk(placed({ front: 'curse', screen: 'base', kaii: { isPlaced: true, sense } }));
    desk.showNinth();
    return html();
  };
  assert.match(messageAt(29), /向きが違う/);
  assert.match(messageAt(30), /誰かが、みがいている/);
  assert.match(messageAt(69), /誰かが、みがいている/);
  assert.match(messageAt(70), /自分の名前だ/);
});

test('話を飛ばしても、もらえるものと行き先は同じ', () => {
  const state = openEvent(start({ front: 'curse', items: TAG_ITEM }), TAG_SEAT, NEVER);
  skipTalk(state);
  nextEventPage(state);
  assert.equal(state.screen, 'shelf');
});

test('札を置いたままだと、「九つの棚」の黒田の「空けておけ」が変わる。外せば、もとの文', () => {
  const linesOf = (id, isPlaced) => {
    const state = openEvent(start({ front: 'curse', items: TAG_ITEM, kaii: { isPlaced }, eventCounts: { island: 2 } }), id, NEVER);
    const lines = [];
    do lines.push(eventPage(state).text); while (!advanceEvent(state));
    return lines.join();
  };
  ['island', 'last_tool'].forEach((id) => {
    assert.match(linesOf(id, true), /札だけ<\/em>にしておけ/);
    assert.doesNotMatch(linesOf(id, true), /空けておけ/);
    assert.match(linesOf(id, false), /空けておけ/);
    assert.doesNotMatch(linesOf(id, false), /札だけ/);
  });
});

test('札を置いたまま最終戦を終えると、点呼のやりとりが変わる', () => {
  const linesOf = (extra) => {
    const state = openEvent(start({ week: 201, eventFlags: { finalMatch: 'win' }, eventCounts: { island: 3 }, ...extra }), 'rollcall', NEVER);
    const lines = [];
    do lines.push(eventPage(state).text); while (!advanceEvent(state));
    return lines.join();
  };
  const tagged = linesOf({ items: TAG_ITEM, kaii: { isPlaced: true } });
  assert.match(tagged, /札を一枚<\/em>、預かって[\s\S]*一人<\/em>ではないか/);
  assert.doesNotMatch(tagged, /空けてあります/);
  assert.match(linesOf({ items: TAG_ITEM }), /空けてあります/);
});

test('札の番号に気づくのは、先に見聞きした話があるときだけ。赤井男の話と、名のない札は、どちらが先でもよい', () => {
  const linesOf = (id, eventCounts) => {
    const state = openEvent(start({ eventCounts }), id, NEVER);
    const lines = [];
    do lines.push(eventPage(state).text); while (!advanceEvent(state));
    return lines.join();
  };
  assert.match(linesOf(TAG_FIND, { akai: 1 }), /どこかで聞いた/);
  assert.match(linesOf(TAG_FIND, { akai: 0 }), /何十年も/);
  assert.match(linesOf('akai', { [TAG_FIND]: 1 }), /三〇七<\/em>です！[\s\S]*同じ番号[\s\S]*また炊いて/);
  assert.doesNotMatch(linesOf('akai', { [TAG_FIND]: 0 }), /同じ番号/);
});

test('道具袋には、札の置き場所が、棚にあるときだけ出る。立つ場所の名前は、全部ある', () => {
  assert.match(renderBag(placed({ bagKind: 'keep' })), /三〇七札<span class="item-qty">\[島の棚\]/);
  assert.match(renderBag(start({ items: TAG_ITEM, bagKind: 'keep' })), /三〇七札<span class="item-qty"><\/span>/);
  Object.values(KAII_SCENES).flat().flatMap(({ pages }) => pages).forEach(({ put = {} }) => Object.entries(put).forEach(([id, spot]) => assert.ok(SPOTS[id][spot], `${id} ${spot}`)));
});
