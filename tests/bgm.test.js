import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { bgmFor, createBgm, jingleFor } from '../js/bgm.js';
import { BGM, JINGLES } from '../js/bgm_data.js';
import { createMatchSound } from '../js/match_sound.js';

const inMatch = (change) => ({ screen: 'royal_match', royalMatch: { inningNum: 1, done: false, ...change } });

test('試合中だけ流れ、7回から終盤の曲になる', () => {
  assert.equal(bgmFor(inMatch({ inningNum: 6 })), 'match');
  assert.equal(bgmFor(inMatch({ inningNum: 7 })), 'late');
  assert.equal(bgmFor(inMatch({ inningNum: 12 })), 'late');
  assert.equal(bgmFor(inMatch({ done: true })), null);
  assert.equal(bgmFor(inMatch({ inningNum: 9, done: true }), true), 'late', '「試合終了」が出るまでは続ける');
});

test('最終戦だけ、別の曲が流れ、7回から速い曲になる', () => {
  const final = (change) => inMatch({ enemyTeam: '帝国選抜隊', ...change });
  assert.equal(bgmFor(final()), 'final');
  assert.equal(bgmFor(final({ inningNum: 7 })), 'finalLate');
  assert.equal(bgmFor(final({ done: true })), null);
  assert.equal(bgmFor(inMatch({ enemyTeam: '黒鉄大隊' })), 'match');
});

test('結末の帰り道だけ、その曲が流れる。途中帰還の終幕では流れない', () => {
  assert.equal(bgmFor({ screen: 'ending', week: 201 }), 'homeward');
  assert.equal(bgmFor({ screen: 'ending', week: 60 }), null);
  assert.equal(bgmFor({ screen: 'versus', week: 201 }), null);
});

test('曲のファイルがあり、くり返す範囲の前後に余分がある。素材の表記も残っている', async () => {
  for (const { src, startSec, endSec } of Object.values(BGM)) {
    await access(new URL(`../${src.split('?')[0]}`, import.meta.url));
    assert.ok(startSec > 0 && endSec > startSec + 30);
  }
  for (const { src } of Object.values(JINGLES)) await access(new URL(`../${src.split('?')[0]}`, import.meta.url));
  assert.match(await readFile(new URL('../sound/README.md', import.meta.url), 'utf8'), /FluidR3[\s\S]*Attribution 3\.0/);
});

test('拠点と、そこから開く画面では拠点の曲が続く。鬼哭島・任務の結果・会話では流れない', () => {
  for (const screen of ['base', 'mission_select', 'roster', 'member_detail', 'forms', 'upgrade']) assert.equal(bgmFor({ screen, front: 'south' }), 'camp', screen);
  assert.equal(bgmFor({ screen: 'base', front: 'curse' }), null);
  for (const screen of ['mission_result', 'event', 'bomb', 'gameover']) assert.equal(bgmFor({ screen, front: 'south' }), null, screen);
});

test('入隊届と、試合前のオーダーでは、それぞれの曲が流れる', () => {
  assert.equal(bgmFor({ screen: 'create_hero' }), 'enlist');
  assert.equal(bgmFor({ screen: 'match_intro', front: 'south' }), 'order');
  assert.equal(bgmFor({ screen: 'match_intro', versus: {} }), 'order', '対戦の前も同じ');
  assert.equal(bgmFor({}), null);
});

function fakeContext() {
  const log = { from: [], started: [], stopped: 0, gains: [] };
  const context = {
    currentTime: 10,
    destination: {},
    createGain() {
      const gain = { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(value) { this.value = value; } };
      log.gains.push(gain);
      return { gain, connect() {} };
    },
    createBufferSource() {
      return { connect() {}, start(at, fromSec) { log.from.push(fromSec); log.started.push([this.buffer, this.loop, this.loopStart, this.loopEnd]); }, stop() { log.stopped += 1; } };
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

test('勝ったら勝ちの曲、負けと引き分けは負けの曲', () => {
  assert.equal(jingleFor({ team: 3, enemy: 2 }), 'win');
  assert.equal(jingleFor({ team: 2, enemy: 3 }), 'lose');
  assert.equal(jingleFor({ team: 2, enemy: 2 }), 'lose');
});

test('試合が終わると、流れていた曲が止まり、短い曲が1回だけ鳴る。途中でも止められる', async () => {
  const { context, log } = fakeContext();
  const wait = () => new Promise((resolve) => { setTimeout(resolve, 0); });
  const sound = createMatchSound({ AudioContextCtor: function Context() { return context; }, load: async () => ({}), loadBgm: async () => '曲', loadJingle: async (src) => ({ src, duration: 8 }) });
  await sound.setOn(true);
  sound.setBgm('late');
  await wait();
  sound.playJingle('win');
  await wait();
  assert.deepEqual([log.started.length, log.stopped], [2, 1]);
  assert.equal(log.started[1][0].src, JINGLES.win.src);
  assert.ok(!log.started[1][1], 'くり返さない');
  sound.stopJingle();
  sound.stopJingle();
  assert.equal(log.stopped, 2);
});

test('拠点の曲は、止めたあとに続きから鳴る。試合の曲は、いつも頭から', async () => {
  const { context, log } = fakeContext();
  const bgm = createBgm({ context, output: {}, load: async (src) => src });
  const { startSec, endSec } = BGM.camp;
  for (const name of ['camp', 'match']) {
    await bgm.play(name);
    context.currentTime += 20;
    await bgm.play(null);
    context.currentTime += 5;
  }
  await bgm.play('match');
  await bgm.play('camp');
  context.currentTime += endSec - startSec; // ひと回りすると、同じ所に戻る
  await bgm.play(null);
  await bgm.play('camp');
  assert.deepEqual(log.from.map((sec) => Number(sec.toFixed(3))), [1, 1, 1, 21, 21]);
});
