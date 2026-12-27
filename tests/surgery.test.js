import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { TREATMENTS } from '../js/clinic.js';
import { SIGN_MS } from '../js/clinic_consent.js';
import { createInserts } from '../js/insert.js';
import { renderSurgery, SURGERY_MS } from '../js/surgery.js';
import { SURGERY_SOUNDS } from '../js/surgery_data.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

test('手術の差し込みは、どの手術にも長さ・絵・音があり、成功か失敗かを先に見せない', () => {
  assert.deepEqual(Object.keys(SURGERY_MS), Object.keys(TREATMENTS));
  Object.keys(TREATMENTS).forEach((id) => {
    assert.ok(SURGERY_SOUNDS[`surgery_${id}`]);
    assert.doesNotMatch(renderSurgery(id), /成功|失敗/);
  });
  Object.values(SURGERY_SOUNDS).forEach(({ src }) => {
    const [path, version] = src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, `${path}: tools/sound/surgery.py を実行してください`);
  });
});

test('手術の音は、絵と同じ長さと速さで作ってある', () => {
  const tool = read('tools/sound/surgery.py').toString();
  const screen = read('js/surgery.js').toString();
  const table = (name) => Object.fromEntries([...tool.match(new RegExp(`${name} = \\{(.*?)\\}`))[1].matchAll(/'(\w+)': ([\d.]+)/g)].map(([, id, value]) => [id, Number(value)]));
  const secondsOf = (name) => Number(screen.match(new RegExp(`${name} = (\\d+)`))[1]) / 1000;
  assert.deepEqual(table('TOTAL_SEC'), Object.fromEntries(Object.entries(SURGERY_MS).map(([id, ms]) => [id, ms / 1000])));
  Object.entries(table('HITS_PER_SEC')).forEach(([id, hits]) => assert.match(screen, new RegExp(`HITS_PER_SEC = \\{.*${id}: ${hits}\\b`)));
  const [, shut, hush] = tool.match(/SHUT_SEC, HUSH_SEC = ([\d.]+), ([\d.]+)/).map(Number);
  assert.deepEqual([shut, hush], [secondsOf('SHUT_MS'), secondsOf('HUSH_MS')]);
});

test('手術を選ぶと、拇印 → 手術 → 手術記録の順に進む。どちらも押して飛ばせる', () => {
  const log = [];
  const running = [];
  const print = { classList: { add: (name) => log.push(name) } };
  const inserts = createInserts({
    sound: { playBugle: (name) => log.push(name), stopBugle: () => log.push('音を止める') },
    render: () => {},
    screenOf: () => ({ querySelector: () => print }),
    start: (options) => { running.push(options); options.onStart?.(); return { tap: () => options.onDone(true) }; },
  });
  inserts.surgery('danger', () => log.push('手術記録'));
  assert.deepEqual([running[0].totalMs, log], [SIGN_MS, ['thumb', 'is-pressed']]);
  running[0].onDone(false);
  assert.deepEqual([running[1].totalMs, log.at(-1)], [SURGERY_MS.danger, 'surgery_danger']);
  inserts.tap();
  assert.deepEqual(log.slice(-2), ['音を止める', '手術記録']);
  assert.equal(inserts.tap(), false);
});
