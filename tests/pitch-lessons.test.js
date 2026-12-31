import assert from 'node:assert/strict';
import test from 'node:test';
import { createTeim, createTouji } from '../js/characters.js';
import { castOf, dueEvent, eventPage, openEvent } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { ballsOf } from '../js/manual_view.js';
import { rollMatePitches } from '../js/mate_pitches.js';
import { canTakeLesson, dueLesson, LESSONS } from '../js/pitch_lessons.js';
import { rivalPitches, rivalSpecial, SPECIAL_BALLS } from '../js/pitch_types.js';
import { rivalTeam } from '../js/rivals.js';
import { ROYAL_MATCH_SCHEDULE } from '../js/royal_match.js';
import { renderScout } from '../js/ui_scout.js';

const NEVER = () => 0.999;
const IDS = Object.keys(LESSONS);
const DONE = { kuroda: 1, gaspar: 1, saeki: 1, bond: 1, cargo: 1, hayase: 1, feast: 1, washio: 3, trade: 1, dash: 3, march: 1, snow: 1, thaw: 1, snowman: 3, ride: 1, mud: 1, shield: 1, bare: 1, minutes: 1, marco: 1, scorpion: 3, rematch: 1, favor: 1, cat: 1, wreck_count: 1, flying: 1, no_ride: 1, smoke: 2, taicho_meet: 1, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, teim: 3, touji: 3, blood: 1, akai: 4, duel: 1, whistle: 1 };
const teamOf = (pos, mates = [createTeim('前田'), createTouji('前田')]) => [...ensureNineMembers({ team: createHeroAndTeam('前田', pos) }).team, ...mates];
const start = (id, scene = {}) => ({
  week: LESSONS[id].weeks.from, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 3, items: [],
  eventFlags: {}, eventCounts: DONE, front: LESSONS[id].front ?? 'south', screen: 'base', visitedFronts: ['south'], team: teamOf('投'), ...scene,
});
const play = (id, scene) => openEvent(start(id, scene), id, NEVER);
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const ballOf = ({ team }, id, ball) => team.find((member) => member.id === id).breakingBalls?.find(({ name }) => name === ball);

test('6試合の先発が、特別な球を1つずつ投げ、6つの話がその6つを教える', () => {
  const thrown = ROYAL_MATCH_SCHEDULE.map(({ enemyTeam }) => rivalSpecial(enemyTeam));
  assert.deepEqual([...thrown].sort(), [...SPECIAL_BALLS].sort());
  assert.deepEqual(IDS.map((id) => LESSONS[id].ball), thrown);
  ROYAL_MATCH_SCHEDULE.forEach(({ enemyTeam }) => {
    const specials = rivalPitches(enemyTeam).breakingBalls.filter(({ name }) => SPECIAL_BALLS.includes(name));
    assert.equal(specials.length, 1);
    assert.ok(renderScout(rivalTeam(enemyTeam)).includes('決め球'));
  });
});

test('決まった週に、先の話を見た人だけに、確率どおりに1回だけ起きる', () => {
  IDS.forEach((id) => {
    const { weeks, chance, after, front } = LESSONS[id];
    const can = (scene) => canTakeLesson(start(id, scene), id);
    assert.deepEqual([weeks.from - 1, weeks.from, weeks.to, weeks.to + 1].map((week) => can({ week })), [false, true, true, false], id);
    assert.equal(can({ front: 'curse' }), false);
    assert.equal(can({ eventCounts: { ...DONE, [id]: 1 } }), false);
    if (after) assert.equal(can({ eventCounts: { ...DONE, [after]: 0 } }), false);
    if (front) assert.equal(can({ front: 'south' }), false);
    const alone = { eventCounts: { ...DONE, ...Object.fromEntries(IDS.filter((other) => other !== id).map((other) => [other, 1])) } };
    assert.deepEqual([chance - 0.001, chance].map((roll) => dueLesson(start(id, alone), () => roll)), [id, null]);
  });
  assert.equal(canTakeLesson(start('lesson_claw', { eventCounts: { ...DONE, marco: 5 } }), 'lesson_claw'), false);
  assert.equal(dueEvent(start('lesson_claw'), () => 0), 'lesson_claw');
});

test('投手の主人公と仲間が、持っている球を残したまま Lv2 で覚える。元の隊員の記録は書き換えない', () => {
  IDS.forEach((id) => {
    const { ball, mates: [mate] } = LESSONS[id];
    const state = play(id);
    const before = structuredClone(state.team);
    const { team: old } = state;
    finish(state);
    assert.deepEqual([ballOf(state, 'hero', ball), ballOf(state, mate, ball)], [{ name: ball, lv: 2 }, { name: ball, lv: 2 }], id);
    before.find((member) => member.id === mate).breakingBalls.forEach((known) => assert.deepEqual(ballOf(state, mate, known.name), known));
    assert.deepEqual(old, before);
    assert.equal(state.points, 0);
    assert.equal(state.eventCounts[id], 1);
  });
});

test('野手の主人公は、球を覚えず、経験点を20もらう', () => {
  IDS.forEach((id) => {
    const state = finish(play(id, { team: teamOf('遊') }));
    assert.deepEqual([state.points, ballOf(state, 'hero', LESSONS[id].ball)], [20, undefined], id);
    assert.ok(ballOf(state, LESSONS[id].mates[0], LESSONS[id].ball));
  });
});

test('テイムや凍司がいなければ泉水が代わる。黒サソリの話は、テイムがいないと起きない', () => {
  const team = teamOf('投', []);
  assert.equal(canTakeLesson(start('lesson_jam', { team }), 'lesson_jam'), false);
  ['lesson_sink', 'lesson_sway', 'lesson_rise'].forEach((id) => {
    const state = play(id, { team });
    assert.ok(castOf(state).includes('unique_pitcher'));
    assert.ok(ballOf(finish(state), 'unique_pitcher', LESSONS[id].ball), id);
  });
});

test('話す人と動く人が画面にいて、言葉が全部そろい、飛ばしても同じ結果になる', () => {
  IDS.forEach((id) => [teamOf('投'), teamOf('遊'), ...(id === 'lesson_jam' ? [] : [teamOf('投', [])])].forEach((team) => {
    const state = play(id, { team });
    while (state.screen === 'event') {
      const { who, text, put, face } = eventPage(state);
      assert.ok(text && !text.includes('undefined'), id);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${id}: ${who}`);
      Object.keys(face).forEach((person) => assert.ok(put[person], `${id}: ${person} の表情`));
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(play(id, { team }))), state);
  }));
});

test('最終戦の前、あの夜の中尉に会っていた人にだけ、天城が約束を果たす', () => {
  const talk = (eventCounts) => {
    const state = openEvent({ ...start('lesson_rise'), week: 200, eventCounts }, 'muster', NEVER);
    const texts = [];
    while (state.screen === 'event') {
      texts.push(eventPage(state).text);
      nextEventPage(state, NEVER);
    }
    return texts;
  };
  const [plain, met] = [talk(DONE), talk({ ...DONE, lesson_rise: 1 })];
  assert.equal(met.length, plain.length + 2);
  const at = met.findIndex((text) => text.includes('あの夜の'));
  assert.ok(met[at + 1].includes('約束だ') && met[at + 2].includes('天城'));
  assert.ok(!plain.some((text) => text.includes('あの夜の')));
});

test('特別な球は、仲間が覚えられる球の数に入らず、自操作式で必ず選べる', () => {
  const basics = ['カーブ', 'シュート', 'フォーク'].map((name) => ({ name, lv: 7 }));
  const mate = { id: 'unique_pitcher', pos: '投', breakingBalls: [...basics, { name: 'ナックル', lv: 7 }] };
  const [growth] = rollMatePitches({ team: [{ id: 'hero' }, mate] }, {}, () => 0);
  assert.ok(growth.isNew && !SPECIAL_BALLS.includes(growth.ball));
  const many = ['カーブ', 'シュート', 'フォーク', 'シンカー', 'スライダー'].map((name, i) => ({ name, lv: 7 - i }));
  assert.deepEqual(ballsOf({ breakingBalls: [...many, { name: '昇球', lv: 2 }] }), [null, 'カーブ', 'シュート', 'フォーク', 'シンカー', '昇球']);
});
