import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { ambienceFor, createAmbience } from '../js/ambience.js';
import { AMBIENCE_SOUNDS, LOOP } from '../js/ambience_data.js';
import { createMatchSound } from '../js/match_sound.js';

test('戦線にいるときは、その戦線の音を流す', () => {
  ['north', 'west', 'south', 'curse'].forEach((front) => {
    assert.equal(ambienceFor({ screen: 'base', front }), front);
    assert.equal(ambienceFor({ screen: 'mission_select', front }), front);
  });
});

test('試合と、途中で帰る終幕では、前の音を止める', () => {
  ['royal_match', 'match_reward', 'ending', 'create_hero'].forEach((screen) => {
    assert.equal(ambienceFor({ screen, front: 'north' }, 'north'), null, screen);
  });
});

test('戦線を選ぶ地図は司令本部、手術の画面は軍医の孤島の音にする', () => {
  assert.equal(ambienceFor({ screen: 'command', front: 'north' }, 'north'), 'hq');
  assert.equal(ambienceFor({ screen: 'clinic', front: 'north' }, 'hq'), 'karakuri');
});

test('帰還は天幕の中、爆撃は編隊のうなり、ゲームオーバーは雨、結末の道はひぐらしにする', () => {
  assert.equal(ambienceFor({ screen: 'mission_result', front: 'north' }, 'north'), 'tent');
  assert.equal(ambienceFor({ screen: 'bomb', front: 'south' }, 'south'), 'bomb');
  assert.equal(ambienceFor({ screen: 'bomb_fall', front: 'south' }, 'bomb'), 'bomb');
  assert.equal(ambienceFor({ screen: 'gameover', front: 'south' }, 'bomb'), 'rain');
  assert.equal(ambienceFor({ screen: 'ending', week: 201 }, 'hq'), 'homeward');
  assert.equal(ambienceFor({ screen: 'ending', week: 60 }, 'hq'), null);
});

test('会話に出てくる景色には、全部、音がある', () => {
  const scenes = readdirSync(new URL('../js/', import.meta.url)).filter((file) => file.endsWith('_scenes.js'));
  const places = scenes.flatMap((file) => [...readFileSync(new URL(`../js/${file}`, import.meta.url), 'utf8').matchAll(/place: '(\w+)'/g)].map(([, place]) => place));
  assert.ok(places.length > 10);
  places.forEach((place) => assert.ok(ambienceFor({ screen: 'base', front: place }), place));
});

test('名簿などを開いても、前の音を続ける', () => {
  ['roster', 'member_detail', 'upgrade', 'smoke_insert'].forEach((screen) => {
    assert.equal(ambienceFor({ screen, front: 'west' }, 'west'), 'west', screen);
    assert.equal(ambienceFor({ screen, front: 'west' }, null), null, screen);
  });
});

test('会話では、戦線ではなく、いまの景色の音にする', () => {
  const talk = (id, step, front) => ambienceFor({ screen: 'event', front, event: { id, step, page: 0 } });
  assert.equal(talk('watch', 0, 'north'), 'north_night');
  assert.equal(talk('alarm', 0, 'north'), 'depot_night');
  assert.equal(talk('snow', 0, 'south'), 'north'); // 冬服の話は、どこにいても北方の景色
  assert.equal(talk('roast', 0, 'north'), 'west');
  assert.equal(talk('hayase', 0, 'west'), 'south'); // 第1戦の相手は、いつも南方
  assert.equal(talk('washio', 0, 'west'), 'west'); // 決まった景色がない話は、いまの戦線
  assert.equal(talk('kuroda', 0, 'west'), 'depot');
});

test('音のファイルと番号が合っていて、大きすぎない', () => {
  Object.values(AMBIENCE_SOUNDS).forEach(({ src, volume }) => {
    const [path, version] = src.split('?v=');
    const bytes = readFileSync(new URL(`../${path}`, import.meta.url));
    assert.equal(createHash('md5').update(bytes).digest('hex').slice(0, 8), version, `${path}: tools/sound/ambience.py を実行してください`);
    assert.ok(bytes.length < 250_000, path);
    assert.ok(volume > 0 && volume < 1, path);
  });
});

function fakeContext() {
  const log = { started: [], stopped: [], loads: [] };
  const context = {
    currentTime: 5,
    destination: {},
    createGain: () => ({ connect() {}, gain: { value: 0, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(value) { this.value = value; } } }),
    createBufferSource: () => ({
      connect() {},
      start() { log.started.push([this.buffer, this.loop, this.loopStart, this.loopEnd]); },
      stop(at) { log.stopped.push([this.buffer, at]); },
    }),
    decodeAudioData: async (bytes) => bytes,
    resume: async () => {},
    suspend: async () => {},
  };
  const load = async (src) => { log.loads.push(src); return src; };
  return { log, context, load };
}

const srcOf = (name) => AMBIENCE_SOUNDS[name].src;

test('同じ音は流し直さず、別の音には、1秒かけて替える', async () => {
  const { log, context, load } = fakeContext();
  const ambience = createAmbience({ context, output: {}, load });
  await ambience.play('north');
  await ambience.play('north');
  assert.deepEqual(log.started, [[srcOf('north'), true, LOOP.startSec, LOOP.endSec]]);
  await ambience.play('west');
  await ambience.play(null);
  await ambience.play('north');
  assert.deepEqual(log.stopped, [[srcOf('north'), 6], [srcOf('west'), 6]]);
  assert.deepEqual(log.loads, [srcOf('north'), srcOf('west')]); // 一度読んだ音は、読み直さない
  assert.equal(log.started.length, 3);
});

test('読むあいだに場面が変わったら、前の場面の音は鳴らさない', async () => {
  const { log, context, load } = fakeContext();
  const ambience = createAmbience({ context, output: {}, load });
  await Promise.all([ambience.play('north'), ambience.play('south')]);
  assert.deepEqual(log.started.map(([src]) => src), [srcOf('south')]);
});

test('読めなくても止まらず、次に流すとき、もう一度読む', async () => {
  const { error } = console;
  console.error = () => {};
  const { log, context, load } = fakeContext();
  let isBroken = true;
  const ambience = createAmbience({ context, output: {}, load: async (src) => { if (isBroken) throw new Error('通信できない'); return load(src); } });
  await ambience.play('north');
  isBroken = false;
  await ambience.play('north');
  console.error = error;
  assert.equal(log.started.length, 1);
});

test('音が切のあいだは読まず、入にしたとき、いまの場面の音を流す', async () => {
  const { log, context, load } = fakeContext();
  function Context() { return context; }
  const sound = createMatchSound({ AudioContextCtor: Context, load: async () => ({}), loadAmbience: load });
  sound.setAmbience('north');
  sound.setAmbience('west');
  assert.equal(log.loads.length, 0);
  await sound.setOn(true);
  assert.deepEqual(log.started.map(([src]) => src), [srcOf('west')]);
});
