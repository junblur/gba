import assert from 'node:assert/strict';
import test from 'node:test';
import { createEnlistment, renderEnlistScreen, STAMP_MS } from '../js/ui_enlist.js';

function setup(isStill = false) {
  const input = { value: '前田' };
  const sent = [];
  const clock = { now: 0 };
  const root = { querySelector: (query) => (query === '#hero-name-input' ? input : null) };
  return { input, sent, clock, enlistment: createEnlistment({ submit: (draft) => sent.push(draft), root, now: () => clock.now, isStill: () => isStill }) };
}

test('選んだ守備と利き手だけが丸で囲まれ、賞罰には受け継いだ勲章が出る', () => {
  const html = renderEnlistScreen({ name: '前田', pos: '遊', hands: { throws: 'L', bats: 'S' } });
  assert.deepEqual([...html.matchAll(/is-chosen"[^>]*>(.)/g)].map(([, text]) => text), ['遊', '左', '両', '巧']);
  assert.match(html, /en-honor">なし/);
  assert.match(renderEnlistScreen(undefined, ['kunshou']), /en-honor">生還勲章/);
  assert.match(renderEnlistScreen(undefined, ['kunshou', 'futae', 'ikai']), /en-honor">生還勲章　二重人格<br>異界還リ/);
});

test('得手を選ぶと、欄の下に効き目が出る。魔球のときだけ、球種も選べる', () => {
  const { enlistment } = setup();
  const show = () => renderEnlistScreen(enlistment.draft());
  assert.match(show(), /得手を丸で囲め/);
  assert.doesNotMatch(show(), /data-ball/);
  enlistment.pick({ strength: 'breaking' });
  enlistment.pick({ ball: 'シンカー' });
  assert.match(show(), /沈球（シンカー）がLv2から始まる/);
  assert.equal(show().match(/data-ball=/g).length, 6);
  enlistment.pick({ pos: '遊' });
  assert.equal(enlistment.draft().strength, 'meet', '投手の得手は、野手では選べない');
  assert.doesNotMatch(show(), /data-ball/);
  enlistment.pick({ strength: 'speed' });
  enlistment.pick({ pos: '捕' });
  assert.equal(enlistment.draft().strength, 'speed', '野手どうしなら、そのまま');
});

test('名前に記号が入っても、欄が崩れない', () => {
  const html = renderEnlistScreen({ name: '山"田<', pos: '投', hands: { throws: 'R', bats: 'R' } });
  assert.match(html, /value="山&quot;田&lt;"/);
});

test('守備や利き手を選んでも、書きかけの名前が残る', () => {
  const { input, enlistment } = setup();
  input.value = ' 山本 ';
  enlistment.pick({ pos: '捕' });
  enlistment.pick({ hand: 'bats', value: 'L' });
  const { name, pos, hands } = enlistment.draft();
  assert.deepEqual({ name, pos, hands }, { name: '山本', pos: '捕', hands: { throws: 'R', bats: 'L' } });
});

test('判を見せてから1回だけ入隊する。すぐの2度押しでは飛ばず、少したてば飛ばせる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const waited = setup();
  waited.enlistment.stamp();
  waited.enlistment.skip();
  assert.deepEqual([waited.enlistment.isStamping(), waited.sent.length], [true, 0]);
  t.mock.timers.tick(STAMP_MS);
  assert.deepEqual([waited.enlistment.isStamping(), waited.sent.length], [false, 1]);

  const skipped = setup();
  skipped.enlistment.stamp();
  skipped.clock.now = 300;
  skipped.enlistment.skip();
  t.mock.timers.tick(STAMP_MS);
  assert.equal(skipped.sent.length, 1);
});

test('名前が空なら前田になり、動きを減らす設定なら、すぐ入隊する', () => {
  const { input, sent, enlistment } = setup(true);
  input.value = '  ';
  enlistment.stamp();
  assert.equal(sent[0].name, '前田');
});
