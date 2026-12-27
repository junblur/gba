import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { ALARM_MS, alarmOf, renderAlarm } from '../js/alarm.js';
import { ALARM_SOUNDS } from '../js/alarm_data.js';
import { createInserts } from '../js/insert.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

test('敵襲は、爆撃の画面へ入ったときだけ。大空襲は1回目と2回目で違う', () => {
  const enter = (before, raid = null, screen = 'bomb') => alarmOf(before, { screen, raid, front: 'south' })?.kind ?? null;
  assert.equal(enter('mission_select'), 'bomb');
  assert.equal(enter('event', { wave: 0 }), 'raid');
  assert.equal(enter('bomb_fall', { wave: 1 }), 'wave');
  assert.equal(enter('bomb'), null); // 壕を選び直しているだけ
  assert.equal(enter('base', null, 'mission_result'), null);
});

test('どの種類にも題字と音があり、2回目は人を出さずに短い', () => {
  const titles = { bomb: '敵襲', raid: '大空襲', wave: '第二波' };
  Object.entries(titles).forEach(([kind, title]) => {
    const html = renderAlarm({ front: 'west', kind });
    assert.match(html, new RegExp(`so-band is-west[\\s\\S]*al-title">${title}<`));
    assert.equal(html.includes('al-runner'), kind !== 'wave');
    const [path, version] = ALARM_SOUNDS[kind].src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, `${path}: tools/sound/alarm.py を実行してください`);
  });
  assert.ok(ALARM_MS.wave < ALARM_MS.bomb);
  ['hero', 'hirata', 'siren'].forEach((name) => assert.ok(existsSync(new URL(`../img/alarm/${name}.png`, import.meta.url))));
});

test('任務のすぐあとに爆撃が来たら、出撃 → 爆撃の画面 → 敵襲の順に出す。飛ばすと音も止まる', () => {
  const log = [];
  const running = [];
  const inserts = createInserts({
    sound: { playBugle: (name) => log.push(`音 ${name}`), stopBugle: () => log.push('音を止める') },
    render: () => log.push('画面'),
    screenOf: () => null,
    start: (options) => { running.push(options); return { tap: () => options.onDone(true) }; },
  });
  inserts.show({ sortie: { front: 'north', riskId: 'safe' }, alarm: { front: 'north', kind: 'bomb' } });
  assert.deepEqual(log, ['音 safe']);
  running[0].onDone(false);
  assert.deepEqual(log, ['音 safe', '画面', '音 bomb']);
  assert.equal(inserts.tap(), true);
  assert.equal(log.at(-1), '音を止める');
  assert.equal(inserts.tap(), false); // 終わったあとの操作は、いつもどおり
});
