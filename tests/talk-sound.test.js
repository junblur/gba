import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { eventPage } from '../js/events.js';
import { CRASH_SOUNDS } from '../js/crash_data.js';
import { TANK_SOUNDS } from '../js/tank_data.js';
import { createTalkSound, talkSoundOf } from '../js/talk_sound.js';

const at = (id, step, page, more = {}) => ({ screen: 'event', front: 'west', event: { id, step, page, ...more } });
const pagesOf = (id, step, more) => {
  const pages = [];
  for (let page = 0; ; page += 1) {
    const state = at(id, step, page, more);
    pages.push({ ...eventPage(state), sound: talkSoundOf(state) });
    if (pages[page].isLast) return pages;
  }
};
const STORIES = [['tank', 0], ['tank', 1], ['tank', 2], ['mud', 0, { outcome: 'met' }], ['mud', 0, { outcome: 'first' }], ['shield', 0], ['ride', 0]];
const FLIGHTS = [['flying', 0, { outcome: 'hit' }], ['flying', 0, { outcome: 'miss' }]];

const CRASHES = [['washio', 0], ['washio', 1], ['washio', 2]];

function fakeSound(clock = { ms: 0 }) {
  const log = [];
  const offsets = [];
  const param = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} };
  const context = {
    currentTime: 0,
    createGain: () => ({ connect() {}, gain: param }),
    createBufferSource: () => ({
      connect() {},
      name() { return this.buffer.src.match(/(?:tank|crash)_(\w+)/)[1]; },
      start(when, offset) { log.push(this.name()); offsets.push(offset); },
      stop() { log.push(`${this.name()}を止める`); },
    }),
    decodeAudioData: async (src) => ({ src, duration: 9 }),
  };
  return { log, offsets, sound: createTalkSound({ context, output: {}, load: async (src) => src, now: () => clock.ms }) };
}

test('音のファイルは全部あり、番号も合っていて、どれも話で使っている', () => {
  [...Object.values(TANK_SOUNDS), ...Object.values(CRASH_SOUNDS)].forEach(({ src }) => {
    const [path, version] = src.split('?v=');
    const file = new URL(`../${path}`, import.meta.url);
    assert.ok(existsSync(file), path);
    assert.equal(createHash('md5').update(readFileSync(file)).digest('hex').slice(0, 8), version, 'tools/sound/ の tank.py か crash.py を実行してください');
  });
  const used = [...STORIES, ...FLIGHTS, ...CRASHES].flatMap((story) => pagesOf(...story)).map(({ noise }) => noise).filter(Boolean);
  assert.deepEqual([...new Set([...used, 'idle', 'embers'])].sort(), Object.keys({ ...TANK_SOUNDS, ...CRASH_SOUNDS }).sort());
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
    pages.forEach(({ sound }, page) => assert.equal(sound.hasLoop, page >= come && page < broken, `${story.join()} ${page}`));
  });
});

test('空飛ぶ戦車は、発進でエンジンがかかり、浮くか池に落ちると止まる', () => {
  FLIGHTS.forEach((story) => {
    const pages = pagesOf(...story);
    const start = pages.findIndex(({ noise }) => noise === 'start');
    const stop = pages.findIndex(({ tank }) => ['fly', 'pond'].includes(tank));
    pages.forEach(({ sound }, page) => assert.equal(sound.hasLoop, page >= start && page < stop, `${story.join()} ${page}`));
  });
});

test('戦車の出ない話と、会話ではない画面では鳴らさない', () => {
  assert.equal(talkSoundOf(at('wreck_count', 0, 0)), null);
  assert.equal(talkSoundOf(at('dolls', 2, 0)), null); // 浜の舟
  assert.equal(talkSoundOf({ screen: 'base', front: 'west' }), null);
});

test('同じページを描き直しても鳴り直さず、次のページで前の音が止まる', async () => {
  const { log, sound } = fakeSound();
  const come = { set: 'tank', key: 'a', noise: 'come', hasLoop: true };
  await sound.update(come);
  await sound.update({ ...come });
  assert.deepEqual(log, ['come', 'idle']);
  await sound.update({ set: 'tank', key: 'b', noise: null, hasLoop: true });
  await sound.update({ set: 'tank', key: 'c', noise: 'bridge', hasLoop: false });
  assert.deepEqual(log, ['come', 'idle', 'comeを止める', 'idleを止める', 'bridge']);
  await sound.update(null);
  assert.equal(log.at(-1), 'bridgeを止める');
});

test('読んでいる間に次へ進んだら、前のページの音は鳴らさない', async () => {
  const { log, sound } = fakeSound();
  await Promise.all([sound.update({ set: 'tank', key: 'a', noise: 'come', hasLoop: true }), sound.update({ set: 'tank', key: 'b', noise: 'bridge', hasLoop: false })]);
  assert.deepEqual(log, ['bridge']);
});

test('会話のページを送るだけのとき（画面を作り直さない）も、音を替える', () => {
  const source = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(source.indexOf('matchSound.setTalk(') < source.indexOf('isSameTalk(document, state)'));
});

test('鷲尾の墜落は、1回目だけ目の前に落ち、残り火は続く。3回目は、仲間が帰らなかったと話すところで消える', () => {
  const [first, second, third] = CRASHES.map((story) => pagesOf(...story));
  assert.deepEqual([first, second, third].map(([page]) => [page.noise, page.falls]), [['dive', true], ['away', false], ['creak', false]]);
  assert.ok([...first.slice(1), ...second, ...third].every(({ falls }) => !falls));
  assert.ok([...first, ...second].every(({ sound }) => sound.set === 'crash' && sound.hasLoop));
  const quiet = third.findIndex(({ text }) => /誰も帰ってこなかった/.test(text));
  third.forEach(({ sound }, page) => assert.equal(sound.hasLoop, page < quiet));
});

test('地面に当たる時刻は、絵と音で同じ', () => {
  const hitAt = Number(readFileSync(new URL('../tools/sound/crash.py', import.meta.url), 'utf8').match(/^HIT_AT = ([\d.]+)/m)[1]);
  const css = readFileSync(new URL('../style.css', import.meta.url), 'utf8');
  assert.equal(Number(css.match(/tk-wreck-fall ([\d.]+)s/)[1]), hitAt);
  assert.equal(Number(css.match(/tk-crash \{ animation: bmBlast [\d.]+s ([\d.]+)s/)[1]), hitAt);
});

test('音は帰還の画面で先に読むだけにし、読むのが遅れたら、絵に追いつく所から鳴らす', async () => {
  const ready = talkSoundOf({ screen: 'mission_result', eventCounts: {} });
  const clock = { ms: 0 };
  const { log, offsets, sound } = fakeSound(clock);
  await sound.update(ready);
  assert.deepEqual(log, []);
  const late = fakeSound(clock);
  const playing = late.sound.update({ set: 'crash', key: 'a', noise: 'dive', hasLoop: false });
  clock.ms = 600;
  await playing;
  assert.deepEqual([late.log, late.offsets, offsets], [['dive'], [0.6], []]);
  assert.equal(talkSoundOf({ screen: 'mission_result', eventCounts: { washio: 1 } }), null);
});
