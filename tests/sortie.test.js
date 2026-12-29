import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { createBugle } from '../js/bugle.js';
import { ALARM_SOUNDS } from '../js/alarm_data.js';
import { BUGLE_SOUNDS } from '../js/bugle_data.js';
import { STAMP_SOUNDS } from '../js/stamp_data.js';
import { SURGERY_SOUNDS } from '../js/surgery_data.js';
import { BATH_SOUNDS } from '../js/bath_data.js';
import { VOYAGE_SOUNDS } from '../js/voyage_data.js';
import { WELL_SOUNDS } from '../js/well_data.js';
import { FACEOFF_SOUNDS } from '../js/faceoff_data.js';
import { MISSIONS } from '../js/config.js';
import { createMatchSound } from '../js/match_sound.js';
import { marchPace, renderSortie } from '../js/sortie.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function fakeBugle(load = async (src) => src) {
  const log = { started: [], stopped: 0 };
  const context = {
    currentTime: 0,
    createGain: () => ({ connect() {}, gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} } }),
    createBufferSource: () => ({ connect() {}, start() { log.started.push(this.buffer.src); }, stop() { log.stopped += 1; } }),
    decodeAudioData: async (src) => ({ src, duration: 2.7 }),
  };
  return { log, bugle: createBugle({ context, output: {}, load }) };
}

test('どの任務にもラッパがあり、ファイルと番号が合っている', () => {
  Object.keys(MISSIONS).forEach((riskId) => {
    const [path, version] = BUGLE_SOUNDS[riskId].src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, `${path}: tools/sound/bugle.py を実行してください`);
  });
});

test('危険な任務ほど速く歩き、景色も速く流れる', () => {
  const [safe, normal, danger] = ['safe', 'normal', 'danger'].map(marchPace);
  assert.ok(safe.walkSec > normal.walkSec && normal.walkSec > danger.walkSec);
  assert.ok(safe.groundSec > normal.groundSec && normal.groundSec > danger.groundSec);
});

test('どの戦線でも、その戦線の景色の中を、主人公と平田が歩く', () => {
  const css = read('style.css').toString();
  ['north', 'west', 'south', 'curse'].forEach((front) => {
    const html = renderSortie(front, 'normal');
    assert.match(html, new RegExp(`so-band is-${front}`));
    assert.match(html, /is-hirata[\s\S]*is-hero/);
    assert.match(css, new RegExp(`\\.so-band\\.is-${front} \\{[^}]*img/march/${front}\\.png`));
    assert.ok(existsSync(new URL(`../img/march/${front}.png`, import.meta.url)));
  });
});

test('選んだ任務のラッパだけが鳴り、読むあいだに飛ばしたら鳴らない', async () => {
  const { log, bugle } = fakeBugle();
  await bugle.play('danger');
  assert.deepEqual(log.started, [BUGLE_SOUNDS.danger.src]);
  bugle.stop();
  assert.equal(log.stopped, 1);
  const late = bugle.play('safe');
  bugle.stop();
  await late;
  assert.equal(log.started.length, 1);
});

test('音を入にする前に拠点を開いていても、入にしたときにラッパを先に読む', async () => {
  const loads = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
  function Context() {
    return { currentTime: 0, destination: {}, createGain: () => ({ connect() {}, gain: param() }), decodeAudioData: async (src) => src, resume: async () => {} };
  }
  const sound = createMatchSound({ AudioContextCtor: Context, load: async () => ({}), loadBugle: async (src) => { loads.push(src); return src; } });
  sound.prepareBugle();
  assert.equal(loads.length, 0);
  await sound.setOn(true);
  assert.equal(loads.length, Object.keys({ ...BUGLE_SOUNDS, ...ALARM_SOUNDS, ...STAMP_SOUNDS, ...SURGERY_SOUNDS, ...WELL_SOUNDS, ...VOYAGE_SOUNDS, ...BATH_SOUNDS, ...FACEOFF_SOUNDS }).length);
});
