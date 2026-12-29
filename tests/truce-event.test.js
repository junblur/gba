// 日没の停戦（js/final_scenes.js）。帰れる理由と、サイレンの場面、帰り道の約束
import assert from 'node:assert/strict';
import test from 'node:test';
import { ambienceFor } from '../js/ambience.js';
import { CLINIC_SCENES } from '../js/clinic_scenes.js';
import { eventPage, placeOf } from '../js/events.js';
import { MUSTER_SCENES, RELEASE_SCENES, ROLLCALL_SCENES } from '../js/final_scenes.js';
import { homewardLines } from '../js/homeward.js';
import { MARCO_VISITS } from '../js/marco_scenes.js';
import { GOLD_MEDAL } from '../js/medal_defs.js';
import { talkSoundOf } from '../js/talk_sound.js';

const OUTCOMES = Object.keys(ROLLCALL_SCENES[0].outcomes);
const at = (outcome, page) => ({ screen: 'event', front: 'south', event: { id: 'rollcall', step: 0, outcome, page } });
const pagesOf = (outcome) => {
  const pages = [];
  for (let page = 0; ; page += 1) {
    const state = at(outcome, page);
    pages.push({ ...eventPage(state), place: placeOf(state), sound: talkSoundOf(state), ambience: ambienceFor(state) });
    if (pages[page].isLast) return pages;
  }
};
const indexOf = (pages, words) => pages.findIndex(({ text }) => words.test(text));

test('196週の命令と試合の朝で、日没に戦いが終わることを知らせる', () => {
  assert.match(RELEASE_SCENES[0].pages.map(({ text }) => text).join(), /日没をもって.*戦いを止める.*任を解く/);
  assert.match(MUSTER_SCENES[0].pages[0].text, /日没.*戦いが終わる/);
});

test('どの結果でも、点呼・サイレン・勲章の順に進み、サイレンは1回だけ鳴る', () => {
  OUTCOMES.forEach((outcome) => {
    const pages = pagesOf(outcome);
    const order = [/全員、いる</, /サイレン/, /伏せなくていい/, /聞きに行っても/, /全員で、帰った/].map((words) => indexOf(pages, words));
    assert.ok(order.every((index, i) => index > (order[i - 1] ?? -1)), outcome);
    const rings = pages.filter(({ noise }) => noise);
    assert.equal(rings.length, 1, outcome);
    assert.deepEqual([rings[0].sound.set, rings[0].sound.noise, rings[0].shakes], ['siren', 'siren', true]);
  });
});

test('日が沈むところから、景色と音が夕方に替わり、勲記と結末の道まで続く', () => {
  const pages = pagesOf('win');
  const dusk = indexOf(pages, /沈んでいく/);
  assert.deepEqual([pages[dusk - 1].place, pages[dusk - 1].ambience], ['hq', 'hq']);
  assert.ok(pages.slice(dusk).every(({ place, ambience }) => place === 'hq_dusk' && ambience === 'homeward'));
  assert.equal(ambienceFor({ screen: 'medal', citation: GOLD_MEDAL }), 'homeward');
  assert.equal(ambienceFor({ screen: 'medal', citation: 'medal_silver' }), 'hq');
});

test('伏せた人は、黒田が「起きろ」と言うまで立たない', () => {
  const pages = pagesOf('win');
  const [down, up] = [indexOf(pages, /地面へ伏せた/), indexOf(pages, /伏せなくていい/)];
  pages.slice(down, up).forEach(({ put }) => assert.deepEqual([put.hero, put.shishidou, put.amagi], ['duck', 'duck', 'duck']));
  assert.ok(!Object.values(pages[up].put).includes('duck'));
});

test('帰り道の約束は、その話を最後まで見た人にだけ出る', () => {
  const text = (eventCounts) => homewardLines({ team: [], eventCounts }).join();
  assert.match(text({ marco: MARCO_VISITS, dolls: CLINIC_SCENES.length }), /マルコの店.*大きい舟/);
  assert.doesNotMatch(text({ marco: MARCO_VISITS - 1, dolls: CLINIC_SCENES.length - 1 }), /マルコの店|大きい舟/);
  assert.doesNotMatch(text(undefined), /マルコの店|大きい舟/);
});
