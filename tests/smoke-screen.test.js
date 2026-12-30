import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ITEM_DEFS, useItem } from '../js/items.js';
import { SMOKE_SOUNDS } from '../js/smoke_data.js';
import { createSmokeShow, renderSmokeScreen, SMOKE_MS } from '../js/ui_smoke.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function smoked(id) {
  const state = { week: 20, front: 'west', screen: 'roster', stamina: 50, luck: 3, morale: 50, food: 20, eventFlags: {}, items: [{ id, qty: 1 }] };
  useItem(state, id);
  return state;
}

function setup(isStill = false) {
  const log = [];
  const sound = { prepareSmoke: () => log.push('prepare'), playSmoke: () => log.push('play'), stopSmoke: () => log.push('stop') };
  const classes = [];
  const node = (name) => ({ classList: { add: (value) => classes.push(`${name}:${value}`) } });
  const root = { body: { querySelector: () => true }, querySelector: (query) => ({ '.sm-stage': node('stage'), '.sm-text': node('text') }[query] ?? null), querySelectorAll: () => [] };
  return { log, classes, show: createSmokeShow({ sound, root, isStill: () => isStill }) };
}

test('使った煙草と同じ図柄の箱が出て、セリフと戻るボタンは1つずつ', () => {
  const packs = { tobacco_bat: 'bat', tobacco_homare: 'homare', tobacco_hikari: 'hikari', tobacco_star: 'star', tobacco_vane: 'vane', tobacco_sakura: 'sakura', tobacco_dune: 'dune', tobacco_vanilla: 'vanilla', tobacco_patch: 'patch' };
  const css = read('style.css').toString();
  assert.deepEqual(Object.keys(packs), Object.values(ITEM_DEFS).filter(({ isTobacco }) => isTobacco).map(({ id }) => id));
  Object.entries(packs).forEach(([id, pack]) => {
    const state = smoked(id);
    const html = renderSmokeScreen(state);
    assert.ok(css.includes(`.is-pack-${pack} {`), id);
    assert.match(html, new RegExp(`is-pack-${pack} sm-pack`), id);
    assert.equal(html.split(state.activeSmoke.line).length, 2, id);
    assert.equal(html.match(/<button/g).length, 1, id);
  });
});

test('道具袋で音を読み、使うと鳴らし、終わりまで見るとセリフが出る', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { log, classes, show } = setup();
  show.sync({ screen: 'roster', viewTab: 'items' });
  show.sync({ screen: 'smoke_insert' });
  t.mock.timers.tick(SMOKE_MS - 1);
  assert.deepEqual(classes, []);
  t.mock.timers.tick(1);
  assert.deepEqual(classes, ['text:is-done']);
  assert.deepEqual(log, ['prepare', 'play']);
});

test('とばすと、音を止めて最後の場面にする。閉じても音が残らない', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const skipped = setup();
  skipped.show.sync({ screen: 'smoke_insert' });
  skipped.show.skip();
  t.mock.timers.tick(SMOKE_MS);
  assert.deepEqual(skipped.classes, ['stage:is-skipped', 'text:is-done']);
  assert.deepEqual(skipped.log, ['play', 'stop']);

  const closed = setup();
  closed.show.sync({ screen: 'smoke_insert' });
  closed.show.sync({ screen: 'roster', viewTab: 'team' });
  t.mock.timers.tick(SMOKE_MS);
  assert.deepEqual([closed.log, closed.classes], [['play', 'stop'], []]);
});

test('動きを減らす設定なら、はじめから最後の場面にする', () => {
  const { log, classes, show } = setup(true);
  show.sync({ screen: 'smoke_insert' });
  assert.deepEqual(classes, ['stage:is-skipped', 'text:is-done']);
  assert.ok(!log.includes('play'));
});

test('煙を吐く時刻が音と絵で同じで、音のファイルと番号が合っている', () => {
  const exhale = read('tools/sound/smoke.py').toString().match(/EXHALE = [\d.]+, ([\d.]+)/)[1];
  assert.ok(read('style.css').toString().includes(`smDrift 3.6s linear calc(${exhale}s`));
  const [path, version] = SMOKE_SOUNDS.smoke.src.split('?v=');
  assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version);
});
