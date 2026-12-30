import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DICE_SOUNDS } from '../js/dice_data.js';
import { createHeroAndTeam } from '../js/flow.js';
import { createDenHandler, FIRST_MS, renderDenScreen, ROLL_MS, tagsOf } from '../js/ui_den.js';
import { showMs } from '../js/ui_den_show.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

function setup() {
  const state = { week: 60, front: 'curse', screen: 'base', luck: 9, stamina: 50, food: 50, morale: 50, eventCounts: { well: 1, island: 1 }, eventFlags: {}, team: createHeroAndTeam('前田', '遊') };
  const log = [];
  const sound = { prepareDice: () => log.push('prepare'), playDice: (name) => log.push(name), stopDice: () => log.push('stop') };
  return { state, log, handle: createDenHandler({ getState: () => state, commit() {}, sound }) };
}
const button = (dataset = {}) => ({ dataset });

test('出目の札は、偶数なら丁、奇数なら半。もう1枚は、以下・以上・総取りになる', () => {
  assert.deepEqual([2, 5, 7, 9, 12].map(tagsOf), [['chou', 'low'], ['han', 'low'], ['han', 'house'], ['han', 'high'], ['chou', 'high']]);
});

// 出目を決めて張る。目は1つずつ順に使う
function betWith(t, handle, side, dice) {
  const values = dice.map((face) => (face - 0.5) / 6);
  t.mock.method(Math, 'random', () => values.shift() ?? 0.3);
  handle('den-bet', button({ side }));
  t.mock.restoreAll();
}

test('1つ目が止まると、まだ出る目だけが光る。2つ目が止まると演出が出て、終わると札が落ちてくる', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'high', [5, 6]);
  assert.doesNotMatch(renderDenScreen(state), /is-live|dn-tags|dn-fx/);

  t.mock.timers.tick(FIRST_MS);
  const totals = (look) => [...renderDenScreen(state).matchAll(new RegExp(`dn-cell [^"]*${look}[^>]*data-total="(\\d+)"`, 'g'))].map(([, total]) => Number(total));
  assert.deepEqual([totals('is-live'), totals('is-off')], [[6, 8, 9, 10, 11], [2, 3, 4, 5, 12]]);

  t.mock.timers.tick(60000); // 選ぶまで、進まない
  assert.match(renderDenScreen(state), /どうする？[\s\S]*is-2 is-unknown" style="--die:0"[\s\S]*平田の勘/);
  handle('den-stay', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /dn-fx is-kou from-high/);
  assert.doesNotMatch(renderDenScreen(state), /dn-tags|dn-slot/); // 雑嚢へ入るのは、演出のあと
  handle('den-peek', button({ total: '3' }));
  assert.equal(state.den.peek, null); // 演出の間は、描き直さない

  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /dn-tags is-falling/);
  assert.match(renderDenScreen(state), /class="dn-slot"/);
  assert.match(renderDenScreen(state), /1つ持ち帰る/);
  handle('den-peek', button({ total: '3' }));
  assert.doesNotMatch(renderDenScreen(state), /is-falling/); // 説明を見ても、札は落ち直さない
  assert.deepEqual(log, ['prepare', 'roll', 'stop', 'settle', 'grand']);
});

test('途中で押すと、音を止めて先へ進む。七なら、雑嚢の中身が消えて見える', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [1, 1]);
  handle('den-half', button());
  handle('den-stay', button());
  handle('den-open', button());
  handle('den-done', button());
  handle('den-next', button());
  assert.match(renderDenScreen(state), /1つ没収/);
  betWith(t, handle, 'low', [3, 4]);
  t.mock.timers.tick(FIRST_MS);
  handle('den-stay', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /dn-bag is-seized[\s\S]*dn-lost/);
  t.mock.timers.tick(showMs(state.den.game));
  assert.match(renderDenScreen(state), /雑嚢の1つを、没収された/);
  assert.doesNotMatch(renderDenScreen(state), /dn-slot/);
  assert.deepEqual(log, ['prepare', 'roll', 'stop', 'stop', 'settle', 'stop', 'grand', 'stop', 'roll', 'stop', 'settle', 'seize']);
});

test('引き揚げると、覚えた能力を紙に並べてから、拠点へ戻る', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [1, 1]);
  handle('den-half', button());
  handle('den-stay', button());
  handle('den-open', button());
  handle('den-done', button());
  handle('den-leave', button());
  assert.match(renderDenScreen(state), /雑嚢ヲ改メル[\s\S]*を覚えた！/);
  handle('den-leave', button());
  assert.equal(state.screen, 'base');
});

test('サイコロの音の長さは、絵が止まるまでと同じで、音のファイルは番号と合っている', () => {
  const source = read('tools/sound/dice.py').toString();
  const secOf = (name) => Number(source.match(new RegExp(`^${name} = ([\\d.]+)`, 'm'))[1]) * 1000;
  assert.deepEqual([secOf('FIRST_SEC'), secOf('ROLL_SEC')], [FIRST_MS, ROLL_MS]);
  assert.deepEqual(Object.keys(DICE_SOUNDS), ['roll', 'settle', 'hit', 'grand', 'weak', 'seize']);
  for (const { src } of Object.values(DICE_SOUNDS)) {
    const [path, version] = src.split('?v=');
    assert.equal(createHash('md5').update(read(path)).digest('hex').slice(0, 8), version);
  }
});

test('降りると、総取りの演出も音もなく、助かったと出る。張り替えは、1度使うとボタンが消える', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { state, log, handle } = setup();
  handle('den-enter', button());
  betWith(t, handle, 'low', [3, 4]);
  t.mock.timers.tick(FIRST_MS);
  assert.match(renderDenScreen(state), /den-stay[\s\S]*den-fold[\s\S]*den-switch/);
  handle('den-fold', button());
  t.mock.timers.tick(ROLL_MS - FIRST_MS);
  assert.match(renderDenScreen(state), /降りた[\s\S]*助かった/);
  assert.doesNotMatch(renderDenScreen(state), /dn-fx/);
  assert.equal(log.at(-1), 'settle');
  handle('den-next', button());
  betWith(t, handle, 'low', [5, 6]);
  t.mock.timers.tick(FIRST_MS);
  handle('den-switch', button());
  assert.match(renderDenScreen(state), /dn-row is-high is-bet/);
  t.mock.timers.tick(ROLL_MS);
  handle('den-done', button());
  handle('den-next', button());
  betWith(t, handle, 'low', [5, 6]);
  t.mock.timers.tick(FIRST_MS);
  assert.doesNotMatch(renderDenScreen(state), /den-switch/);
});
