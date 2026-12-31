import assert from 'node:assert/strict';
import test from 'node:test';
import { createTouji } from '../js/characters.js';
import { castOf, dueEvent, eventPage, PYO_GUIDE } from '../js/events.js';
import { closeMissionResult, createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { homewardLines } from '../js/homeward.js';
import { dueTaicho, hasLearner, LEARN_CHANCE, MEET_FROM_WEEK, PYO_GUIDE_ID, rollLearner, rollPyo, TAICHO, TAICHO_CHANCE, TAICHO_HOME, TAICHO_MEET, TAICHO_WEEKS } from '../js/taicho.js';
import { TAICHO_HOME_SCENES, TAICHO_MEET_SCENES, TAICHO_SCENES } from '../js/taicho_scenes.js';
import { ABILITY_DEFS } from '../js/abilities.js';
import { SPOTS } from '../js/ui_event.js';

const NEVER = () => 0.99;
const [ITEM, MOFU, PYO, LEARN, RANK, STEAL, SORTIE] = TAICHO_SCENES.map((_, step) => step);
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, points: 0, pyo: 4, pyoPending: 2, pyoTotal: 6, tourWeeksLeft: 3, items: [],
  eventFlags: {}, eventCounts: { [TAICHO_MEET]: 1, [PYO_GUIDE]: 1, smoke: 2, washio: 3 }, front: 'south', screen: 'base', visitedFronts: ['south'], team: structuredClone(TEAM), ...scene,
});
const play = (id, step = 0, extra = {}, scene = {}) => ({ ...start(scene), screen: 'event', event: { id, step, page: 0, ...extra } });
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const abilitiesOf = ({ team }, id) => team.find((member) => member.id === id).abilities.map((ability) => ability.id);
// ほかの話を起こさず、犬の話だけを引く
const OTHERS = ['food', 'find', 'leech', 'nicotine', 'watch', 'ambush', 'marco', 'kiai', 'shimazaki', 'radio', 'manzai', 'akai', 'dash', 'pair', 'buddy', 'power', 'wings', 'family', 'captain', 'tank', 'washio', 'teim', 'touji'];
const QUIET = Object.fromEntries(OTHERS.map((id) => [`${id}NextWeek`, 999]));
const DONE = { [TAICHO_MEET]: 1, [PYO_GUIDE]: 1, smoke: 2, trade: 1, cargo: 1, march: 1, washio: 3, mud: 1, shield: 1, resolve: 1, lesson_claw: 1, lesson_slide: 1 };
const quiet = (scene = {}) => start({ eventCounts: DONE, eventFlags: QUIET, ...scene });

test('出会いは、堰口と会ったあとの9週目から必ず1回起きる。鬼哭島と、2人がいないときは起きない', () => {
  const due = (scene) => dueTaicho(start({ week: MEET_FROM_WEEK, eventCounts: { smoke: 1 }, ...scene }));
  assert.equal(due(), TAICHO_MEET);
  assert.equal(due({ week: TAICHO_WEEKS.to }), TAICHO_MEET);
  [{ week: MEET_FROM_WEEK - 1 }, { week: TAICHO_WEEKS.to + 1 }, { front: 'curse' }, { eventCounts: {} }, { eventCounts: { smoke: 1, [TAICHO_MEET]: 1 } },
    ...['hirata', 'unique_shortstop'].map((away) => ({ team: TEAM.filter(({ id }) => id !== away) }))]
    .forEach((scene) => assert.equal(due(scene), null));
  const { [TAICHO_MEET]: _, ...unmet } = DONE;
  assert.equal(dueEvent(quiet({ eventCounts: unmet }), NEVER), TAICHO_MEET);
});

test('ランダムの話は、出会いのあとだけ、確率どおりに、4週以上あけて195週まで起きる', () => {
  const { [TAICHO_MEET]: _, ...unmet } = DONE;
  assert.notEqual(dueEvent(quiet({ eventCounts: unmet }), () => 0), TAICHO);
  assert.deepEqual([TAICHO_CHANCE - 0.01, TAICHO_CHANCE].map((roll) => dueEvent(quiet(), () => roll)), [TAICHO, null]);
  const met = finish(play(TAICHO_MEET, 0, {}, { eventCounts: unmet, eventFlags: QUIET }));
  assert.equal(met.eventCounts[TAICHO_MEET], 1);
  assert.deepEqual([53, 54].map((week) => dueEvent({ ...met, week }, () => 0)), [null, TAICHO]);
  assert.deepEqual([TAICHO_WEEKS.to, TAICHO_WEEKS.to + 1].map((week) => TAICHO_SCENES.every(({ weeks }) => week <= weeks.to)), [true, false]);
  assert.equal(dueEvent(quiet({ week: 196, eventCounts: { ...DONE, release: 1 } }), () => 0), null);
  assert.equal(dueEvent(quiet({ front: 'curse' }), () => 0) === TAICHO, false);
});

// rolls は順に、起きるか・めったに起きない話か・どの話か
const pickWith = (state, rolls) => { const rest = [...rolls]; return closeMissionResult(state, () => rest.shift() ?? 0).event?.step; };
test('能力を覚える話は、低い割合だけで選ばれる。ほかの話の割合には混ざらない', () => {
  assert.equal(pickWith(quiet(), [0, LEARN_CHANCE - 0.01, 0]), LEARN);
  const steps = Array.from({ length: 100 }, (_, index) => pickWith(quiet(), [0, LEARN_CHANCE, index / 100]));
  assert.deepEqual([...new Set(steps)], [ITEM, MOFU, PYO, STEAL, SORTIE]);
});

test('凍司の話は隊に入ってから1回だけ。ピョーは説明を聞いたあと、食糧の話は食糧があるときだけ', () => {
  const stepsOf = (scene) => new Set(Array.from({ length: 60 }, (_, index) => pickWith(quiet(scene), [0, 0.5, index / 60])));
  const team = [...structuredClone(TEAM), createTouji('前田')];
  assert.equal(stepsOf().has(RANK), false);
  assert.equal(stepsOf({ team }).has(RANK), true);
  const ranked = finish(play(TAICHO, RANK, {}, { team }));
  assert.deepEqual([ranked.luck, ranked.morale, ranked.eventFlags.hasBeenRanked], [6, 55, true]);
  assert.equal(stepsOf({ team, eventFlags: { ...QUIET, hasBeenRanked: true } }).has(RANK), false);
  const { [PYO_GUIDE]: _, ...untaught } = DONE;
  assert.equal(PYO_GUIDE_ID, PYO_GUIDE);
  assert.equal(stepsOf({ eventCounts: untaught }).has(PYO), false);
  assert.equal(stepsOf({ food: 0 }).has(STEAL), false);
});

test('ツキ・食糧・体力が決めた数だけ変わり、力尽きることはない', () => {
  const mofu = finish(play(TAICHO, MOFU));
  assert.deepEqual([mofu.luck, mofu.stamina], [6, 55]);
  assert.equal(finish(play(TAICHO, STEAL)).food, 42);
  assert.equal(finish(play(TAICHO, STEAL, {}, { food: 3 })).food, 0);
  assert.deepEqual([50, 2].map((stamina) => finish(play(TAICHO, SORTIE, {}, { stamina })).stamina), [45, 1]);
});

test('持ってくる物は、画面に出る名前と、道具袋に入る物が同じ', () => {
  TAICHO_SCENES[ITEM].randomItems.forEach((item) => {
    assert.deepEqual(finish(play(TAICHO, ITEM, { item })).items, [{ id: item, qty: 1 }]);
  });
});

test('ピョーの額は決めた割合で変わり、司令本部へ帰るまで預かりになる', () => {
  const found = Array.from({ length: 100 }, (_, index) => rollPyo(() => (index + 0.5) / 100));
  const countOf = (pyo) => found.filter((other) => other === pyo).length;
  assert.deepEqual([1, 2, 3, 5, 10].map(countOf), [20, 20, 20, 30, 10]);
  const state = skipTalk(play(TAICHO, PYO, { pyo: 5 }));
  assert.match(eventPage(state).text, /ピョー \+5/);
  finish(state);
  assert.deepEqual([state.pyo, state.pyoPending, state.pyoTotal], [4, 7, 11]);
});

test('主人公・平田・堰口のだれか1人だけが、持っていない丙の能力を1つ覚える', () => {
  ['遊', '投'].forEach((pos) => {
    const { team } = ensureNineMembers({ team: createHeroAndTeam('前田', pos) });
    const learners = new Set();
    for (let i = 0; i < 30; i += 1) {
      const rolls = [(i % 3 + 0.5) / 3, 0, i / 30];
      const learner = rollLearner(start({ team }), () => rolls.shift() ?? 0.5);
      learners.add(learner.id);
      assert.equal(ABILITY_DEFS[learner.ability].rank, 'hei');
      const before = start({ team: structuredClone(team) });
      assert.equal(abilitiesOf(before, learner.id).includes(learner.ability), false);
      const after = finish(play(TAICHO, LEARN, { learner }, { team: structuredClone(team) }));
      assert.deepEqual(abilitiesOf(after, learner.id), [...abilitiesOf(before, learner.id), learner.ability]);
      team.filter(({ id }) => id !== learner.id).forEach(({ id }) => assert.deepEqual(abilitiesOf(after, id), abilitiesOf(before, id)));
    }
    assert.deepEqual([...learners].sort(), ['hero', 'hirata', 'unique_shortstop']);
  });
});

test('3人とも丙を全部覚えていたら、能力の話は起きない', () => {
  const all = Object.values(ABILITY_DEFS).filter(({ rank }) => rank === 'hei');
  const team = TEAM.map((member) => ({ ...member, abilities: all }));
  assert.equal(hasLearner({ team }), false);
  assert.notEqual(pickWith(quiet({ team }), [0, 0, 0]), LEARN);
});

test('堰口が引き取る話は、最後の命令のあとの197〜199週に1回だけ', () => {
  const due = (scene) => dueTaicho(start({ week: 197, eventCounts: { [TAICHO_MEET]: 1, release: 1 }, ...scene }));
  assert.deepEqual([196, 197, 199, 200].map((week) => due({ week })), [null, TAICHO_HOME, TAICHO_HOME, null]);
  assert.equal(due({ eventCounts: { [TAICHO_MEET]: 1 } }), null);
  assert.equal(due({ eventCounts: { release: 1 } }), null);
  assert.equal(due({ eventCounts: { [TAICHO_MEET]: 1, release: 1, [TAICHO_HOME]: 1 } }), null);
  assert.equal(finish(play(TAICHO_HOME)).morale, 55);
});

test('結末の帰り道に、タイチョーに会った人だけ、堰口と歩く文が出る', () => {
  const text = (eventCounts, team = TEAM) => homewardLines({ week: 201, team, eventCounts, eventFlags: {} }).join();
  assert.match(text({ [TAICHO_MEET]: 1 }), /堰口の横を、<em>タイチョー/);
  assert.doesNotMatch(text({}), /タイチョー/);
  assert.doesNotMatch(text({ [TAICHO_MEET]: 1 }, TEAM.filter(({ id }) => id !== 'unique_shortstop')), /タイチョー/);
});

test('どの話も、話す人が画面にいて、立つ場所があり、文が短く、飛ばしても同じ結果になる', () => {
  const extra = { item: 'onigiri', pyo: 3, learner: { id: 'hero', ability: 'fukuhei' } };
  const extraFor = ({ randomItems, hasPyo, hasLearner: learns }) => ({ ...(randomItems && { item: extra.item }), ...(hasPyo && { pyo: extra.pyo }), ...(learns && { learner: extra.learner }) });
  const cases = [[TAICHO_MEET, TAICHO_MEET_SCENES], [TAICHO, TAICHO_SCENES], [TAICHO_HOME, TAICHO_HOME_SCENES]].flatMap(([id, scenes]) => scenes.map((scene, step) => [id, step, extraFor(scene)]));
  const team = [...structuredClone(TEAM), createTouji('前田')];
  cases.forEach(([id, step, more]) => {
    const open = () => play(id, step, more, { team: structuredClone(team) });
    const state = open();
    assert.ok(castOf(state).every((person) => person === 'taicho' || team.some((member) => member.id === person)));
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text.split('<br>').every((line) => [...line.replace(/<[^>]+>/g, '')].length <= 34), text);
      assert.doesNotMatch(text.replace('{hero}', ''), /[{}]/);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${id} ${step} ${who}`);
      Object.entries(put).forEach(([person, spot]) => assert.ok(SPOTS[person][spot], `${person} ${spot}`));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open())), state);
  });
});
