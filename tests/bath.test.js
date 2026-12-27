import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ALARM_MS } from '../js/alarm.js';
import { BATH_MS, HOT_CHANCE, pickBath, renderBath } from '../js/bath.js';
import { BATH_SOUNDS } from '../js/bath_data.js';
import { createInserts } from '../js/insert.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function setup(kind) {
  const log = [];
  const running = [];
  const inserts = createInserts({
    sound: { playBugle: (name) => log.push(name), stopBugle: () => log.push('音を止める') },
    render: () => log.push('画面'), screenOf: () => null, pickRest: () => kind,
    start: (options) => { running.push(options); return { tap: () => options.onDone(true) }; },
  });
  return { log, running, inserts };
}

test('ふだんはほっこり版で、熱い版は低い確率でだけ出る', () => {
  assert.equal(pickBath(() => HOT_CHANCE - 0.001), 'hot');
  assert.equal(pickBath(() => HOT_CHANCE), 'cozy');
  assert.ok(HOT_CHANCE <= 0.1);
});

test('どちらの版にも、長さ・音・いまの戦線の景色がある', () => {
  Object.keys(BATH_MS).forEach((kind) => {
    const { src } = BATH_SOUNDS[`rest_${kind}`];
    const [path, version] = src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version, 'tools/sound/bath.py を実行してください');
    assert.match(renderBath('north', kind), new RegExp(`is-${kind}.*--total:${BATH_MS[kind]}ms[\\s\\S]*ba-band is-north`));
  });
  assert.match(renderBath('south', 'cozy'), /極楽/);
  assert.doesNotMatch(renderBath('south', 'hot'), /極楽/);
});

test('休養では、出撃ではなく風呂を見せてから結果の画面に替わる', () => {
  const { log, running, inserts } = setup('cozy');
  inserts.show({ sortie: { front: 'south', riskId: 'rest' }, alarm: null });
  assert.deepEqual([log, running[0].totalMs], [['rest_cozy'], BATH_MS.cozy]);
  running[0].onDone(false);
  assert.deepEqual(log, ['rest_cozy', '画面']);
});

test('押すと飛ばせて、爆撃が来ていれば敵襲の帯が続く', () => {
  const { log, running, inserts } = setup('hot');
  inserts.show({ sortie: { front: 'west', riskId: 'rest' }, alarm: { front: 'west', kind: 'bomb' } });
  inserts.tap();
  assert.deepEqual(log, ['rest_hot', '音を止める', '画面', 'bomb']);
  assert.equal(running[1].totalMs, ALARM_MS.bomb);
});
