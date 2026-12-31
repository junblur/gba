import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { dueEvent, eventPage, openEvent, RADIO_CHANCE, RADIO_GOOD_CHANCE } from '../js/events.js';
import { createHeroAndTeam, ensureNineMembers, nextEventPage, skipTalk } from '../js/flow.js';
import { RADIO_SOUNDS } from '../js/radio_data.js';
import { RADIO_MATES, RADIO_SCENES, RADIO_WEEKS } from '../js/radio_scenes.js';
import { talkSoundOf } from '../js/talk_sound.js';
import { FACES, SPOTS } from '../js/ui_event.js';

const NEVER = () => 0.99;
const DONE = { island: 3, tag_find: 1, well: 1, shelf: 1, rematch: 1, favor: 1, bonfire: 3, duel: 1, whistle: 1, kuroda: 1, gaspar: 1, saeki: 1, bond: 1, cargo: 1, hayase: 1, washio: 3, smoke: 2, taicho_meet: 1, trade: 1, dash: 3, resolve: 1, manzai: 3, power: 3, pair: 3, buddy: 3, family: 3, captain: 3, wings: 3, scorpion: 3, mud: 1, shield: 1, ride: 1, touji: 3, teim: 3, blood: 1, march: 1, akai: 4, sheep: 3 };
const OTHERS = ['taicho', 'watch', 'isle_night', 'ace', 'raider', 'ambush', 'marco', 'kiai', 'shimazaki', 'food', 'find', 'leech', 'nicotine'];
const { team: TEAM } = ensureNineMembers({ team: createHeroAndTeam('前田', '遊') });
const start = ({ heard = 0, ...scene } = {}) => ({
  week: 60, food: 50, stamina: 50, luck: 5, morale: 50, rating: 0, points: 0, tourWeeksLeft: 4, items: [],
  eventFlags: Object.fromEntries(OTHERS.map((id) => [`${id}NextWeek`, 999])),
  front: 'south', screen: 'base', visitedFronts: [], team: structuredClone(TEAM), eventCounts: { ...DONE, radio: heard }, ...scene,
});
const open = (state, step) => {
  const talk = openEvent(state, 'radio', () => 0);
  talk.event.step = step;
  return talk;
};
const finish = (state) => {
  while (state.screen === 'event') nextEventPage(state, NEVER);
  return state;
};
const STEPS = RADIO_SCENES.map((_, step) => step);
const LOSS = STEPS.at(-1);
const pagesOf = (step) => Object.values(RADIO_SCENES[step].outcomes).flatMap(({ pages }) => pages);
const pick = (state, side) => {
  const sweep = Array.from({ length: 60 }, (_, i) => {
    const rolls = [side, i / 60];
    return openEvent(structuredClone(state), 'radio', () => rolls.shift() ?? 0.99).event.step;
  });
  return [...new Set(sweep)];
};

test('南方にいるときだけ、41〜195週に、4週以上あけて起きる', () => {
  assert.deepEqual(['south', 'west', 'north', 'curse'].map((front) => dueEvent(start({ front }), () => 0)), ['radio', null, null, null]);
  assert.deepEqual(RADIO_WEEKS, { from: 41, to: 195 });
  assert.deepEqual([RADIO_CHANCE - 0.01, RADIO_CHANCE].map((roll) => dueEvent(start(), () => roll)), ['radio', null]);
  const isDue = (week) => dueEvent(start({ week }), () => 0) === 'radio';
  assert.deepEqual([40, 41].map(isDue), [false, true]);
  const once = finish(open(start(), 0));
  assert.equal(once.eventCounts.radio, 1);
  assert.deepEqual([63, 64].map((week) => dueEvent({ ...once, week }, () => 0)), [null, 'radio']);
});

test('決まった5人が、1人でも隊にいなければ起きない', () => {
  RADIO_MATES.forEach((mate) => {
    const state = start();
    assert.equal(dueEvent({ ...state, team: state.team.filter(({ id }) => id !== mate) }, () => 0), null, mate);
  });
});

test('良い話と悪い話は半々。「名誉ノ全滅」は初めての回には出ず、1回だけ', () => {
  assert.equal(RADIO_GOOD_CHANCE, 0.5);
  assert.deepEqual([pick(start(), 0.49), pick(start(), 0.5)], [[0, 1, 2], [3, 4]]);
  const later = start({ heard: 1 });
  assert.deepEqual(pick(later, 0.5), [3, 4, LOSS]);
  assert.deepEqual(pick({ ...later, eventFlags: { ...later.eventFlags, lastRadio: 3 } }, 0.5), [4, LOSS]);
  const after = finish(open(start({ heard: 1 }), LOSS));
  assert.deepEqual(pick({ ...after, eventFlags: { ...after.eventFlags, lastRadio: 0 } }, 0.5), [3, 4]);
});

test('ラジオを直す出だしは、初めての回だけ', () => {
  const firstText = (heard) => eventPage(open(start({ heard }), 0)).text;
  assert.match(firstText(0), /修理した/);
  assert.match(firstText(1), /また鳴りだした/);
});

test('書いてあるとおりに増減し、文の数字とも合っている', () => {
  const LABELS = { food: '食糧', morale: '士気', stamina: '体力', luck: 'ツキ' };
  STEPS.forEach((step) => {
    const before = start({ heard: 1 });
    const base = { ...before };
    const { reward } = RADIO_SCENES[step];
    const after = finish(open(before, step));
    Object.entries(LABELS).forEach(([key, label]) => {
      const change = after[key] - base[key];
      assert.equal(change, reward[key] ?? 0, `${step} ${key}`);
      assert.equal(reward.text.includes(`${label} ${change > 0 ? '+' : ''}${change}`), change !== 0, `${step} ${label}`);
    });
  });
  assert.ok(STEPS.every((step) => finish(open(start({ stamina: 1, heard: 1 }), step)).stamina >= 1));
});

test('どの話も、話す人が画面にいて、飛ばしても同じ結果になる', () => {
  [0, 1].forEach((heard) => STEPS.forEach((step) => {
    const state = open(start({ heard }), step);
    while (state.screen === 'event') {
      const { who, text, put } = eventPage(state);
      assert.ok(text);
      if (who) assert.ok(put[who] && put[who] !== 'off', `${step}: ${who}`);
      nextEventPage(state, NEVER);
    }
    assert.deepEqual(finish(skipTalk(open(start({ heard }), step))), state);
  }));
});

test('話す人は、ほかの人と同じ所に重なって立たない', () => {
  [0, 1].forEach((heard) => STEPS.forEach((step) => {
    const state = open(start({ heard }), step);
    while (state.screen === 'event') {
      const { put, text } = eventPage(state);
      const xs = Object.entries(put).filter(([id, spot]) => spot !== 'off' && !/^(radio|plane_)/.test(id)).map(([id, spot]) => SPOTS[id][spot][0]).sort((a, b) => a - b);
      xs.slice(1).forEach((x, i) => assert.ok(x - xs[i] >= 14, `${step} ${text} ${xs}`));
      nextEventPage(state, NEVER);
    }
  }));
});

test('国の名前と、戦いの終わりは放送しない', () => {
  STEPS.forEach((step) => pagesOf(step).forEach(({ text }) => assert.doesNotMatch(text, /東京|日本|米国|英国|終戦|停戦|玉音/)));
});

test('音は全部使っていて、ファイルの番号も合っている', () => {
  const used = STEPS.flatMap(pagesOf).map(({ noise }) => noise).filter(Boolean);
  assert.deepEqual([...new Set(used)].sort(), Object.keys(RADIO_SOUNDS).sort());
  Object.values(RADIO_SOUNDS).forEach(({ src }) => {
    const [path, version] = src.split('?v=');
    const file = readFileSync(new URL(`../${path}`, import.meta.url));
    assert.equal(createHash('md5').update(file).digest('hex').slice(0, 8), version, 'tools/sound/radio.py を実行してください');
  });
  const state = open(start({ heard: 1 }), 0);
  nextEventPage(state, NEVER);
  const { set, noise, hasLoop } = talkSoundOf(state);
  assert.deepEqual([set, noise, hasLoop], ['radio', 'static', false]);
});

test('立つ場所と表情は、どれも画面の表にある', () => {
  STEPS.forEach((step) => [...pagesOf(step), RADIO_SCENES[step].reward].forEach(({ put = {}, face = {} }) => {
    Object.entries(put).forEach(([id, spot]) => assert.ok(SPOTS[id][spot], `${step} ${id} ${spot}`));
    Object.values(face).forEach((name) => assert.ok(FACES.includes(name), `${step} ${name}`));
  }));
});
