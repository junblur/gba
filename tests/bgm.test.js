import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { bgmFor, createBgm } from '../js/bgm.js';
import { BGM } from '../js/bgm_data.js';
import { createMatchSound } from '../js/match_sound.js';

const inMatch = (change) => ({ screen: 'royal_match', royalMatch: { inningNum: 1, done: false, ...change } });

test('試合中だけ流れ、7回から終盤の曲になる', () => {
  assert.equal(bgmFor(inMatch({ inningNum: 6 })), 'match');
  assert.equal(bgmFor(inMatch({ inningNum: 7 })), 'late');
  assert.equal(bgmFor(inMatch({ inningNum: 12 })), 'late');
  assert.equal(bgmFor(inMatch({ done: true })), null);
  assert.equal(bgmFor({ screen: 'base', royalMatch: null }), null);
});

test('曲のファイルがあり、くり返す範囲の前後に余分がある。素材の表記も残っている', async () => {
  for (const { src, startSec, endSec } of Object.values(BGM)) {
    await access(new URL(`../${src.split('?')[0]}`, import.meta.url));
    assert.ok(startSec > 0 && endSec > startSec + 30);
  }
  assert.match(await readFile(new URL('../sound/README.md', import.meta.url), 'utf8'), /FluidR3[\s\S]*Attribution 3\.0/);
});

function fakeContext() {
  const log = { started: [], stopped: 0, gains: [] };
  const context = {
    currentTime: 10,
    destination: {},
    createGain() {
      const gain = { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(value) { this.value = value; } };
      log.gains.push(gain);
      return { gain, connect() {} };
    },
    createBufferSource() {
      return { connect() {}, start() { log.started.push([this.buffer, this.loop, this.loopStart, this.loopEnd]); }, stop() { log.stopped += 1; } };
    },
    decodeAudioData: async (bytes) => bytes,
    resume: async () => {},
    suspend: async () => {},
  };
  return { context, log };
}

test('同じ曲は続け、変わったら入れ替える。1度読んだ曲は、もう読まない', async () => {
  const { context, log } = fakeContext();
  const loaded = [];
  const bgm = createBgm({ context, output: {}, load: async (src) => { loaded.push(src); return src; } });
  await bgm.play('match');
  await bgm.play('match');
  assert.deepEqual(log.started, [[BGM.match.src, true, BGM.match.startSec, BGM.match.endSec]]);
  await bgm.play('late');
  await bgm.play(null);
  await bgm.play('match');
  assert.deepEqual([loaded.length, log.started.length, log.stopped], [2, 3, 2]);
});

test('読むあいだに試合が終わったら鳴らさず、読めなくても止まらない', async () => {
  const { context, log } = fakeContext();
  let finish;
  const slow = createBgm({ context, output: {}, load: () => new Promise((resolve) => { finish = resolve; }) });
  const playing = slow.play('match');
  slow.play(null);
  finish('曲');
  await playing;
  assert.equal(log.started.length, 0);

  const { error } = console;
  console.error = () => {};
  await createBgm({ context, output: {}, load: async () => { throw new Error('offline'); } }).play('match');
  console.error = error;
  assert.equal(log.started.length, 0);
});

test('勝負どころでは小さくなり、あとで元の大きさに戻る', () => {
  const { context, log } = fakeContext();
  const bgm = createBgm({ context, output: {}, load: async () => '' });
  bgm.duck();
  assert.ok(log.gains[0].value < 0.3);
  bgm.unduck();
  assert.equal(log.gains[0].value, 1);
});

test('音が切のあいだは読まず、入にすると、いまの場面の曲が流れる', async () => {
  const { context, log } = fakeContext();
  let loads = 0;
  const sound = createMatchSound({ AudioContextCtor: function Context() { return context; }, load: async () => ({}), loadBgm: async () => { loads += 1; return '曲'; } });
  sound.setBgm('match');
  sound.duckBgm();
  sound.unduckBgm();
  assert.equal(loads, 0);
  await sound.setOn(true);
  await new Promise((resolve) => { setTimeout(resolve, 0); });
  assert.deepEqual([loads, log.started.length], [1, 1]);
});
