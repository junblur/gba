import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ambienceFor } from '../js/ambience.js';
import { bombCues, createBombSound, cueStart } from '../js/bomb_sound.js';
import { BOMB_SOUNDS } from '../js/bomb_sound_data.js';
import { FALL_TIME, renderBombFallStage } from '../js/ui_bomb.js';

const DURATION = 4.7;
const START = 1000;

function fakeBombSound({ nowMs = START, load = async (src) => src } = {}) {
  const log = { started: [], stopped: 0 };
  const context = {
    currentTime: 10,
    createGain: () => ({ connect() {}, gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} } }),
    createBufferSource: () => ({
      connect() {},
      start(when, offset) { log.started.push([this.buffer.src, when, offset]); },
      stop() { log.stopped += 1; },
    }),
    decodeAudioData: async (src) => ({ src, duration: DURATION }),
  };
  return { log, sound: createBombSound({ context, output: {}, load, now: () => nowMs, isStill: () => false }) };
}

test('落ちる音は、絵の爆弾が落ち始める時刻に鳴る', () => {
  [0, 1, 2, 3].forEach((hit) => {
    const html = renderBombFallStage({ front: 'south', bomb: { choice: 0, hit, at: 0 } }, 0);
    const drawnAt = Number(html.match(/class="bm-bomb"[^>]*--at:([\d.]+)s/)[1]);
    const cue = bombCues({ choice: 0, hit }).find(({ name }) => name === 'blast');
    assert.ok(Math.abs(cue.at - drawnAt) < 0.01, `${hit}`);
  });
});

test('直撃のほうが大きく、動きを減らす設定では、爆発だけがすぐ鳴る', () => {
  const blastOf = (bomb) => bombCues(bomb).find(({ name }) => name === 'blast').volume;
  assert.ok(blastOf({ choice: 1, hit: 1 }) > blastOf({ choice: 1, hit: 2 }));
  const still = bombCues({ choice: 1, hit: 1 }, true);
  assert.deepEqual(still.map(({ name, at, skip }) => [name, at, skip]), [['blast', 0, FALL_TIME]]);
});

test('遅れて鳴らし始めたら、絵に追いつく所から鳴らす', () => {
  assert.deepEqual(cueStart({ at: 2, skip: 0 }, 0.5), { delay: 1.5, offset: 0 });
  assert.deepEqual(cueStart({ at: 2, skip: 0 }, 3), { delay: 0, offset: 1 });
});

test('同じ爆撃は1回だけ鳴り、画面を離れると止まり、次の爆撃でまた鳴る', async () => {
  const { log, sound } = fakeBombSound();
  await sound.update({});
  assert.equal(log.started.length, 0);
  await sound.update({ choice: 0, hit: 1, at: START });
  await sound.update({ choice: 0, hit: 1, at: START });
  assert.equal(log.started.length, 2);
  await sound.update(null);
  assert.equal(log.stopped, 2);
  await sound.update({ choice: 0, hit: 1, at: START + 1 });
  assert.equal(log.started.length, 4);
});

test('とっくに終わった爆撃の音は、開き直しても鳴らさない', async () => {
  const { log, sound } = fakeBombSound({ nowMs: START + 60000 });
  await sound.update({ choice: 0, hit: 1, at: START });
  assert.equal(log.started.length, 0);
});

test('読むあいだに画面を離れたら、鳴らさない', async () => {
  const { log, sound } = fakeBombSound();
  const fall = sound.update({ choice: 0, hit: 1, at: START });
  await sound.update(null);
  await fall;
  assert.equal(log.started.length, 0);
});

test('大空襲の直前の会話は空襲警報、壕を選ぶ画面から落ちる画面までは同じ音が続く', () => {
  assert.equal(ambienceFor({ screen: 'event', front: 'south', event: { id: 'siren', step: 0, page: 0 } }), 'siren');
  assert.equal(ambienceFor({ screen: 'bomb', front: 'south' }), 'bomb');
  assert.equal(ambienceFor({ screen: 'bomb_fall', front: 'south' }), 'bomb');
});

test('音のファイルと番号が合っている', () => {
  Object.values(BOMB_SOUNDS).forEach(({ src, volume }) => {
    const [path, version] = src.split('?v=');
    const bytes = readFileSync(new URL(`../${path}`, import.meta.url));
    assert.equal(createHash('md5').update(bytes).digest('hex').slice(0, 8), version, `${path}: tools/sound/bomb_effects.py を実行してください`);
    assert.ok(volume > 0 && volume < 1, path);
  });
});
