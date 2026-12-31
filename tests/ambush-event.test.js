import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AMBUSH_SCENES } from '../js/ambush_scenes.js';
import { AMBUSH_CHANCE, AMBUSH_GOOD_CHANCE, AMBUSH_LATE, dueEvent, eventPage, openEvent } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { GUNFIRE_SOUNDS } from '../js/gunfire_data.js';
import { talkSoundOf } from '../js/talk_sound.js';
import { FACES, SPOTS } from '../js/ui_event.js';

const NEVER = () => 0.99;
const DONE = { island: 3, tag_find: 1, well: 1, shelf: 1, rematch: 1, favor: 1, bonfire: 3, duel: 1, whistle: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, cargo: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, mud: 1, shield: 1, ride: 1, touji: 3, teim: 3, blood: 1, march: 1, akai: 4 };
const OTHERS = ['taicho', 'watch', 'isle_night', 'ace', 'raider', 'marco', 'kiai', 'shimazaki', 'radio', 'food', 'find', 'leech', 'nicotine'];
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = (scene = {}) => ({
  week: 50, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [],
  eventFlags: Object.fromEntries(OTHERS.map((id) => [`${id}NextWeek`, 999])),
  front: 'north', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: DONE, ...scene,
});
const open = (state, step) => {
  const talk = openEvent(state, 'ambush', () => 0);
  talk.event.step = step;
  return talk;
};
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const STEPS = AMBUSH_SCENES.map((_, step) => step);
const HURT = STEPS.at(-1);

test('北方にいるときだけ、7週目から、4週以上あけて起きる。100週からは起きやすい', () => {
  assert.deepEqual(['north', 'west', 'south', 'curse'].map((front) => dueEvent(start({ front }), () => 0)), ['ambush', null, null, null]);
  assert.deepEqual([6, 7].map((week) => dueEvent(start({ week }), () => 0)), [null, 'ambush']);
  const isDue = (week, roll) => dueEvent(start({ week }), () => roll) === 'ambush';
  assert.deepEqual([[99, AMBUSH_CHANCE - 0.01], [99, AMBUSH_CHANCE], [110, AMBUSH_CHANCE], [110, AMBUSH_LATE.chance]].map((pair) => isDue(...pair)), [true, false, true, false]);
  const once = finish(open(start(), 0));
  assert.deepEqual([53, 54].map((week) => dueEvent({ ...once, week }, () => 0)), [null, 'ambush']);
});

test('良い話が4割、悪い話が6割になるように、先に良いか悪いかを決める。前と同じ話は出ない', () => {
  assert.equal(AMBUSH_GOOD_CHANCE, 0.4);
  const pick = (side, roll, last) => {
    const rolls = [side, roll];
    return openEvent(start({ eventFlags: { lastAmbush: last } }), 'ambush', () => rolls.shift() ?? 0.99).event.step;
  };
  const sweep = (side, last) => [...new Set(Array.from({ length: 60 }, (_, i) => pick(side, i / 60, last)))];
  assert.deepEqual(sweep(0.39), [0, 1, 2, 3]);
  assert.deepEqual(sweep(0.4), [4, 5, 6, 7, 8, 9]);
  assert.deepEqual(sweep(0.39, 2), [0, 1, 3]);
});

test('書いてあるとおりに増減し、文の数字とも合っている', () => {
  const LABELS = { food: '食糧', points: '経験点', morale: '士気', stamina: '体力', luck: 'ツキ' };
  STEPS.forEach((step) => {
    const before = start();
    const base = Object.fromEntries(Object.keys(LABELS).map((key) => [key, before[key]]));
    const { reward } = AMBUSH_SCENES[step];
    const after = finish(open(before, step));
    Object.entries(LABELS).forEach(([key, label]) => {
      const change = after[key] - base[key];
      assert.equal(change, reward[key] ?? 0, `${step} ${key}`);
      assert.equal(reward.text.includes(`${label} ${change > 0 ? '+' : ''}${change}`), change !== 0, `${step} ${label}`);
    });
  });
});

test('体力は1より下がらないので、この話で力尽きることはない', () => {
  STEPS.forEach((step) => assert.ok(finish(open(start({ stamina: 1 }), step)).stamina >= 1));
});

test('最後の話では佐伯だけが負傷し、佐伯が元気なときにしか選ばれない', () => {
  const after = finish(open(start(), HURT));
  assert.deepEqual(after.team.filter(({ status }) => status === '負傷').map(({ id }) => id), ['saeki']);
  const team = structuredClone(TEAM).map((member) => (member.id === 'saeki' ? { ...member, status: '風邪' } : member));
  const picked = Array.from({ length: 60 }, (_, i) => {
    const rolls = [0.5, i / 60];
    return openEvent(start({ team }), 'ambush', () => rolls.shift() ?? 0.99).event.step;
  });
  assert.ok(!picked.includes(HURT));
});

test('出だしの3ページは、どの話も同じ', () => {
  AMBUSH_SCENES.forEach(({ pages }) => assert.deepEqual(pages.slice(0, 3), AMBUSH_SCENES[0].pages.slice(0, 3)));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  STEPS.forEach((step) => {
    const state = open(start(), step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(start(), step))), state);
  });
});

test('銃声などの音は全部使っていて、ファイルの番号も合っている', () => {
  const used = AMBUSH_SCENES.flatMap(({ pages }) => pages.map(({ noise }) => noise)).filter(Boolean);
  assert.deepEqual([...new Set(used)].sort(), Object.keys(GUNFIRE_SOUNDS).sort());
  Object.values(GUNFIRE_SOUNDS).forEach(({ src }) => {
    const [path, version] = src.split('?v=');
    const file = readFileSync(new URL(`../${path}`, import.meta.url));
    assert.equal(createHash('md5').update(file).digest('hex').slice(0, 8), version, 'tools/sound/gunfire.py を実行してください');
  });
  const state = open(start(), 0);
  nextEventPage(state, NEVER);
  const { set, noise, hasLoop } = talkSoundOf(state);
  assert.deepEqual([set, noise, hasLoop], ['gun', 'shot', false]);
});

test('立つ場所と表情は、どれも画面の表にある', () => {
  AMBUSH_SCENES.forEach(({ pages, reward }, step) => [...pages, reward].forEach(({ put = {}, face = {} }) => {
    Object.entries(put).forEach(([id, spot]) => assert.ok(SPOTS[id][spot], `${step} ${id} ${spot}`));
    Object.values(face).forEach((name) => assert.ok(FACES.includes(name), `${step} ${name}`));
  }));
});
