import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { eventPage } from '../js/events.js';
import { TANK_SOUNDS } from '../js/tank_data.js';
import { createTankSound, tankSoundOf } from '../js/tank_sound.js';

const at = (id, step, page, more = {}) => ({ screen: 'event', front: 'west', event: { id, step, page, ...more } });
const pagesOf = (id, step, more) => {
  const pages = [];
  for (let page = 0; ; page += 1) {
    const state = at(id, step, page, more);
    pages.push({ ...eventPage(state), sound: tankSoundOf(state) });
    if (pages[page].isLast) return pages;
  }
};
const STORIES = [['tank', 0], ['tank', 1], ['tank', 2], ['mud', 0, { outcome: 'met' }], ['mud', 0, { outcome: 'first' }], ['shield', 0], ['ride', 0]];
const FLIGHTS = [['flying', 0, { outcome: 'hit' }], ['flying', 0, { outcome: 'miss' }]];

function fakeSound() {
  const log = [];
  const param = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} };
  const context = {
    currentTime: 0,
    createGain: () => ({ connect() {}, gain: param }),
    createBufferSource: () => ({
      connect() {},
      name() { return this.buffer.src.match(/tank_(\w+)/)[1]; },
      start() { log.push(this.name()); },
      stop() { log.push(`${this.name()}を止める`); },
    }),
    decodeAudioData: async (src) => ({ src, duration: 9 }),
  };
  return { log, sound: createTankSound({ context, output: {}, load: async (src) => src }) };
}

test('音のファイルは全部あり、番号も合っていて、どれも話で使っている', () => {
  Object.values(TANK_SOUNDS).forEach(({ src }) => {
    const [path, version] = src.split('?v=');
    const file = new URL(`../${path}`, import.meta.url);
    assert.ok(existsSync(file), path);
    assert.equal(createHash('md5').update(readFileSync(file)).digest('hex').slice(0, 8), version, 'tools/sound/tank.py を実行してください');
  });
  const used = [...STORIES, ...FLIGHTS].flatMap((story) => pagesOf(...story)).map(({ noise }) => noise).filter(Boolean);
  assert.deepEqual([...new Set([...used, 'idle'])].sort(), Object.keys(TANK_SOUNDS).sort());
});

test('戦車が来たらエンジンが鳴り、壊れるとその回の音がして、「全員いるか」の前に止まる', () => {
  STORIES.forEach((story) => {
    const pages = pagesOf(...story);
    const come = pages.findIndex(({ tank }) => tank === 'whole');
    const broken = pages.findIndex(({ tank }) => ['wreck', 'mud'].includes(tank));
    const call = pages.findIndex(({ text }) => /全員いるか/.test(text));
    assert.equal(pages[come].noise, 'come', story.join());
    assert.ok(pages[broken].noise, story.join());
    assert.ok(come < broken && broken < call, story.join());
    pages.forEach(({ sound }, page) => assert.equal(sound.hasEngine, page >= come && page < broken, `${story.join()} ${page}`));
  });
});

test('空飛ぶ戦車は、発進でエンジンがかかり、浮くか池に落ちると止まる', () => {
  FLIGHTS.forEach((story) => {
    const pages = pagesOf(...story);
    const start = pages.findIndex(({ noise }) => noise === 'start');
    const stop = pages.findIndex(({ tank }) => ['fly', 'pond'].includes(tank));
    pages.forEach(({ sound }, page) => assert.equal(sound.hasEngine, page >= start && page < stop, `${story.join()} ${page}`));
  });
});

test('戦車の出ない話と、会話ではない画面では鳴らさない', () => {
  assert.equal(tankSoundOf(at('wreck_count', 0, 0)), null);
  assert.equal(tankSoundOf(at('dolls', 2, 0)), null); // 浜の舟
  assert.equal(tankSoundOf({ screen: 'base', front: 'west' }), null);
});

test('同じページを描き直しても鳴り直さず、次のページで前の音が止まる', async () => {
  const { log, sound } = fakeSound();
  const come = { key: 'a', noise: 'come', hasEngine: true };
  await sound.update(come);
  await sound.update({ ...come });
  assert.deepEqual(log, ['come', 'idle']);
  await sound.update({ key: 'b', noise: null, hasEngine: true });
  await sound.update({ key: 'c', noise: 'bridge', hasEngine: false });
  assert.deepEqual(log, ['come', 'idle', 'comeを止める', 'idleを止める', 'bridge']);
  await sound.update(null);
  assert.equal(log.at(-1), 'bridgeを止める');
});

test('読んでいる間に次へ進んだら、前のページの音は鳴らさない', async () => {
  const { log, sound } = fakeSound();
  await Promise.all([sound.update({ key: 'a', noise: 'come', hasEngine: true }), sound.update({ key: 'b', noise: 'bridge', hasEngine: false })]);
  assert.deepEqual(log, ['bridge']);
});

test('会話のページを送るだけのとき（画面を作り直さない）も、音を替える', () => {
  const source = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(source.indexOf('matchSound.setTank(') < source.indexOf('isSameTalk(document, state)'));
});
